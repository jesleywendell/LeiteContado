import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { deviceKeySchema, syncRequestSchema } from '../src/api/contract';
import { syncProducer } from './community';
import { loadConfig, type Config } from './config';
import { openDatabase, type Db } from './db';
import { bearerToken, HttpError, RateLimiter, readJson, SECURITY_HEADERS } from './http';
import { seedDemo } from './demo';

export type App = {
  server: Server;
  db: Db;
  /** Stops listening and closes the database. */
  close: () => Promise<void>;
};

type Options = {
  config?: Partial<Config>;
  now?: () => number;
  /** Where each request is logged. Tests silence it. */
  log?: (line: Record<string, unknown>) => void;
  db?: Db;
};

type Handled = { status?: number; body: unknown };

const REQUESTS_PER_WINDOW = 60;
const REQUEST_WINDOW_MS = 10 * 60_000;
const UNKNOWN_CODES_PER_WINDOW = 10;
const UNKNOWN_CODE_WINDOW_MS = 60 * 60_000;
const TOO_MANY = new HttpError(429, 'too_many_requests', 'Muitas tentativas. Espere alguns minutos e tente de novo.');

function clientIp(req: IncomingMessage, trustProxy: boolean): string {
  if (trustProxy) {
    const forwarded = req.headers['x-forwarded-for'];
    const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.socket.remoteAddress ?? 'unknown';
}

function send(res: ServerResponse, handled: Handled, requestId: string): number {
  const status = handled.status ?? 200;
  const payload = JSON.stringify(handled.body);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'X-Request-Id': requestId,
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
  });
  res.end(payload);
  return status;
}

export function createApp(options: Options = {}): App {
  const config: Config = { ...loadConfig({ DB_PATH: ':memory:' }), ...options.config };
  const now = options.now ?? (() => Date.now());
  const log = options.log ?? ((line) => console.log(JSON.stringify(line)));
  const db = options.db ?? openDatabase(config.dbPath);
  if (config.demoMode) seedDemo(db, now());

  const requests = new RateLimiter(REQUESTS_PER_WINDOW, REQUEST_WINDOW_MS, now);
  const unknownCodes = new RateLimiter(UNKNOWN_CODES_PER_WINDOW, UNKNOWN_CODE_WINDOW_MS, now);

  async function sync(req: IncomingMessage, ip: string): Promise<Handled> {
    if (requests.isBlocked(ip) || unknownCodes.isBlocked(ip)) throw TOO_MANY;
    requests.record(ip);

    const deviceKey = deviceKeySchema.safeParse(bearerToken(req));
    if (!deviceKey.success) throw new HttpError(401, 'unauthenticated', 'Aparelho não identificado.');

    const request = await readJson(req, syncRequestSchema);
    const result = syncProducer(db, { deviceKey: deviceKey.data, request, now: now() });
    if (result.ok) return { body: result.response };

    if (result.reason === 'wrong-clock') {
      throw new HttpError(400, 'wrong_clock', 'Confira a data e a hora do celular.');
    }
    unknownCodes.record(ip);
    throw new HttpError(404, 'unknown_community', 'Não encontrei essa comunidade. Confira o código.');
  }

  async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const started = Date.now();
    const requestId = randomUUID();
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    const route = `${req.method ?? 'GET'} ${pathname}`;
    let status = 500;

    try {
      const handlers: Record<string, () => Promise<Handled> | Handled> = {
        'GET /api/health': () => ({ body: { ok: true } }),
        'POST /api/sync': () => sync(req, clientIp(req, config.trustProxy)),
      };
      const handler = handlers[route];
      if (!handler) throw new HttpError(404, 'not_found', 'Não encontrei isso.');
      status = send(res, await handler(), requestId);
    } catch (error) {
      if (error instanceof HttpError) {
        const body = { error: { code: error.code, message: error.message } };
        status = send(res, { status: error.status, body }, requestId);
      } else {
        // Unexpected: the person sees a plain message, the log keeps the cause.
        log({ level: 'error', requestId, route, error: error instanceof Error ? { message: error.message, stack: error.stack } : String(error) });
        const body = { error: { code: 'internal', message: 'Algo deu errado do nosso lado. Tente de novo.' } };
        status = send(res, { status: 500, body }, requestId);
      }
    } finally {
      // Ids and timings only. No totals, no keys, no bodies.
      log({ level: 'info', requestId, route, status, ms: Date.now() - started });
    }
  }

  const server = createServer((req, res) => void handle(req, res));
  return {
    server,
    db,
    close: () =>
      new Promise((resolve) => {
        server.close(() => {
          db.close();
          resolve();
        });
        server.closeAllConnections();
      }),
  };
}

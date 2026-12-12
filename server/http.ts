import type { IncomingMessage } from 'node:http';
import type { z } from 'zod';

/** An error whose message is plain Portuguese, safe to show on the screen. */
export class HttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
} as const;

const MAX_BODY_BYTES = 16 * 1024;

async function readBody(req: IncomingMessage): Promise<Buffer> {
  const tooLarge = new HttpError(413, 'too_large', 'O pedido é grande demais.');
  if (Number(req.headers['content-length'] ?? 0) > MAX_BODY_BYTES) throw tooLarge;

  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const piece = chunk as Buffer;
    size += piece.length;
    if (size > MAX_BODY_BYTES) throw tooLarge;
    chunks.push(piece);
  }
  return Buffer.concat(chunks);
}

/** Parses the JSON body and refuses whatever does not fit the schema. */
export async function readJson<Schema extends z.ZodType>(req: IncomingMessage, schema: Schema): Promise<z.infer<Schema>> {
  const type = req.headers['content-type'] ?? '';
  if (!type.toLowerCase().startsWith('application/json')) {
    throw new HttpError(415, 'unsupported_media_type', 'Pedido inválido.');
  }

  let value: unknown;
  try {
    value = JSON.parse((await readBody(req)).toString('utf8') || 'null');
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'bad_request', 'Pedido inválido.');
  }

  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    // The first complaint, in the producer's words when the schema has them.
    throw new HttpError(400, 'bad_request', parsed.error.issues[0]?.message ?? 'Confira o que foi enviado.');
  }
  return parsed.data;
}

export function bearerToken(req: IncomingMessage): string | null {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

export class RateLimiter {
  private readonly hits = new Map<string, { count: number; since: number }>();
  private readonly max: number;
  private readonly windowMs: number;
  private readonly now: () => number;

  constructor(max: number, windowMs: number, now: () => number) {
    this.max = max;
    this.windowMs = windowMs;
    this.now = now;
  }

  isBlocked(key: string): boolean {
    const entry = this.hits.get(key);
    return entry !== undefined && this.now() - entry.since < this.windowMs && entry.count >= this.max;
  }

  record(key: string): void {
    const now = this.now();
    const entry = this.hits.get(key);
    if (entry && now - entry.since < this.windowMs) {
      entry.count += 1;
      return;
    }
    this.hits.set(key, { count: 1, since: now });
    this.sweep(now);
  }

  private sweep(now: number): void {
    if (this.hits.size < 5_000) return;
    for (const [key, entry] of this.hits) if (now - entry.since >= this.windowMs) this.hits.delete(key);
  }
}

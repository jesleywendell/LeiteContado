/**
 * Relay between the iPhone and the web app, which has no server of its own.
 *
 *   POST /v1/channels/:channel/phrases   the iPhone hands over a transcribed phrase
 *   GET  /v1/channels/:channel/events    the web app listens (Server-Sent Events)
 *   GET  /healthz
 *
 * The relay keeps nothing on disk. It holds each channel's recent phrases in memory
 * for a while, so a web app that was closed or offline still receives them when it
 * comes back, and it ignores a phrase whose id it has already seen, so the iPhone
 * can retry freely.
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { CHANNEL, parsePhraseMessage, type RelayedPhrase } from '../protocol/message.ts';

export type RelayOptions = {
  /** Origins allowed to listen from a browser. ['*'] accepts any. */
  allowedOrigins: string[];
  /** How long a phrase waits for the web app. */
  retentionMs: number;
  maxPhrasesPerChannel: number;
  maxChannels: number;
  heartbeatMs: number;
  now: () => Date;
};

export const DEFAULT_OPTIONS: RelayOptions = {
  allowedOrigins: ['*'],
  retentionMs: 30 * 60_000,
  maxPhrasesPerChannel: 50,
  maxChannels: 1_000,
  heartbeatMs: 25_000,
  now: () => new Date(),
};

const MAX_BODY_BYTES = 4 * 1024;
const ROUTE = /^\/v1\/channels\/([^/]+)\/(phrases|events)$/;

type Channel = {
  phrases: RelayedPhrase[];
  listeners: Set<ServerResponse>;
  nextSequence: number;
  lastUsed: number;
};

class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function createRelay(overrides: Partial<RelayOptions> = {}): Server {
  const options = { ...DEFAULT_OPTIONS, ...overrides };
  const channels = new Map<string, Channel>();

  function forget(channel: Channel) {
    const oldest = options.now().getTime() - options.retentionMs;
    channel.phrases = channel.phrases.filter((phrase) => Date.parse(phrase.receivedAt) >= oldest);
  }

  function channelFor(id: string): Channel {
    let channel = channels.get(id);
    if (!channel) {
      if (channels.size >= options.maxChannels) evictIdleChannel();
      channel = { phrases: [], listeners: new Set(), nextSequence: 1, lastUsed: 0 };
      channels.set(id, channel);
    }
    channel.lastUsed = options.now().getTime();
    forget(channel);
    return channel;
  }

  function evictIdleChannel() {
    let idlest: [string, Channel] | undefined;
    for (const entry of channels) {
      if (entry[1].listeners.size > 0) continue;
      if (!idlest || entry[1].lastUsed < idlest[1].lastUsed) idlest = entry;
    }
    if (!idlest) throw new HttpError(503, 'relay is full');
    channels.delete(idlest[0]);
  }

  function allowOrigin(request: IncomingMessage, response: ServerResponse) {
    const origin = request.headers.origin;
    if (options.allowedOrigins.includes('*')) response.setHeader('Access-Control-Allow-Origin', '*');
    else if (origin && options.allowedOrigins.includes(origin)) {
      response.setHeader('Access-Control-Allow-Origin', origin);
      response.setHeader('Vary', 'Origin');
    }
  }

  async function readJson(request: IncomingMessage): Promise<unknown> {
    if (!request.headers['content-type']?.startsWith('application/json')) {
      throw new HttpError(415, 'content-type must be application/json');
    }
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of request as AsyncIterable<Buffer>) {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) throw new HttpError(413, 'body is too large');
      chunks.push(chunk);
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
    } catch {
      throw new HttpError(400, 'body is not valid JSON');
    }
  }

  function send(response: ServerResponse, phrase: RelayedPhrase) {
    response.write(`id: ${phrase.sequence}\nevent: phrase\ndata: ${JSON.stringify(phrase)}\n\n`);
  }

  async function receivePhrase(channelId: string, request: IncomingMessage, response: ServerResponse) {
    const parsed = parsePhraseMessage(await readJson(request));
    if (!parsed.ok) throw new HttpError(422, parsed.error);

    const channel = channelFor(channelId);
    const known = channel.phrases.find((phrase) => phrase.id === parsed.value.id);
    if (known) return json(response, 200, { accepted: true, duplicate: true, sequence: known.sequence });

    const phrase: RelayedPhrase = {
      ...parsed.value,
      sequence: channel.nextSequence++,
      receivedAt: options.now().toISOString(),
    };
    channel.phrases.push(phrase);
    if (channel.phrases.length > options.maxPhrasesPerChannel) channel.phrases.shift();
    for (const listener of channel.listeners) send(listener, phrase);

    json(response, 202, {
      accepted: true,
      duplicate: false,
      sequence: phrase.sequence,
      /** The iPhone shows "na tela" or "esperando o app abrir". */
      listeners: channel.listeners.size,
    });
  }

  function listen(channelId: string, request: IncomingMessage, response: ServerResponse) {
    const channel = channelFor(channelId);
    const url = new URL(request.url ?? '/', 'http://relay');
    // EventSource sends Last-Event-ID by itself when it reconnects.
    const lastSeen = Number(request.headers['last-event-id'] ?? url.searchParams.get('after') ?? 0) || 0;

    response.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    response.write('retry: 3000\n\n');
    // A relay that restarted counts from 1 again: then everything held is new.
    const restarted = lastSeen >= channel.nextSequence;
    for (const phrase of channel.phrases) if (restarted || phrase.sequence > lastSeen) send(response, phrase);

    channel.listeners.add(response);
    const heartbeat = setInterval(() => response.write(': ok\n\n'), options.heartbeatMs);
    request.on('close', () => {
      clearInterval(heartbeat);
      channel.listeners.delete(response);
      channel.lastUsed = options.now().getTime();
    });
  }

  function json(response: ServerResponse, status: number, body: unknown) {
    response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify(body));
  }

  async function handle(request: IncomingMessage, response: ServerResponse) {
    allowOrigin(request, response);
    const path = new URL(request.url ?? '/', 'http://relay').pathname;

    if (request.method === 'OPTIONS') {
      response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Last-Event-ID');
      response.writeHead(204).end();
      return;
    }
    if (path === '/healthz' && request.method === 'GET') return json(response, 200, { ok: true });

    const match = ROUTE.exec(path);
    if (!match) throw new HttpError(404, 'not found');
    const [, channelId = '', action] = match;
    if (!CHANNEL.test(channelId)) throw new HttpError(400, 'channel must be 16 to 64 letters, digits, - or _');

    if (action === 'phrases' && request.method === 'POST') return receivePhrase(channelId, request, response);
    if (action === 'events' && request.method === 'GET') return listen(channelId, request, response);
    throw new HttpError(405, 'method not allowed');
  }

  return createServer((request, response) => {
    handle(request, response).catch((error: unknown) => {
      const status = error instanceof HttpError ? error.status : 500;
      if (status === 500) console.error(error);
      if (response.headersSent) return response.end();
      json(response, status, { accepted: false, error: error instanceof HttpError ? error.message : 'internal error' });
    });
  });
}

if (import.meta.filename === process.argv[1]) {
  const port = Number(process.env.PORT ?? 8787);
  const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? '*').split(',').map((origin) => origin.trim());
  const relay = createRelay({ allowedOrigins });
  relay.listen(port, () => console.log(`Relay ouvindo em http://localhost:${port} (origens: ${allowedOrigins.join(', ')})`));
  const stop = () => {
    relay.close(() => process.exit(0));
    relay.closeAllConnections();
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

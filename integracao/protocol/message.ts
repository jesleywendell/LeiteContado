/**
 * Contract shared by the relay and the web app. The Swift side mirrors it in
 * apple/Shared/PhraseMessage.swift: change both together and bump PROTOCOL_VERSION.
 */
export const PROTOCOL_VERSION = 1;

export const MAX_TEXT_LENGTH = 500;

/** Which screen of the web app the phrase is meant for. Null: whatever screen is open. */
export const TARGETS = ['operador', 'produtor', 'vacas'] as const;
export type Target = (typeof TARGETS)[number];

export const RECOGNIZERS = ['watch-dictation', 'speech-on-device', 'speech-server', 'typed'] as const;
export type Recognizer = (typeof RECOGNIZERS)[number];

export type PhraseMessage = {
  version: typeof PROTOCOL_VERSION;
  /** UUID made on the watch. The same command retried keeps the same id. */
  id: string;
  /** The sentence as heard, exactly what the producer would have typed in the app. */
  text: string;
  target: Target | null;
  /** ISO 8601, when the person spoke, not when it arrived. */
  spokenAt: string;
  recognizer: Recognizer;
};

/** What the relay sends to the web app: the phrase plus the order it arrived in. */
export type RelayedPhrase = PhraseMessage & { sequence: number; receivedAt: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A channel id is the shared secret between one iPhone and one web app: long and unguessable. */
export const CHANNEL = /^[A-Za-z0-9_-]{16,64}$/;

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isOneOf<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value);
}

/** Checks a phrase coming from outside. The text is trimmed; nothing else is changed. */
export function parsePhraseMessage(input: unknown): Parsed<PhraseMessage> {
  if (!isRecord(input)) return { ok: false, error: 'body must be a JSON object' };
  const { version, id, text, target, spokenAt, recognizer } = input;

  if (version !== PROTOCOL_VERSION) return { ok: false, error: `version must be ${PROTOCOL_VERSION}` };
  if (typeof id !== 'string' || !UUID.test(id)) return { ok: false, error: 'id must be a UUID' };
  if (typeof text !== 'string' || !text.trim()) return { ok: false, error: 'text is empty' };
  if (text.length > MAX_TEXT_LENGTH) return { ok: false, error: `text is longer than ${MAX_TEXT_LENGTH}` };
  if (target !== null && target !== undefined && !isOneOf(TARGETS, target)) {
    return { ok: false, error: `target must be one of ${TARGETS.join(', ')} or null` };
  }
  if (typeof spokenAt !== 'string' || Number.isNaN(Date.parse(spokenAt))) {
    return { ok: false, error: 'spokenAt must be an ISO 8601 date' };
  }
  if (!isOneOf(RECOGNIZERS, recognizer)) return { ok: false, error: `recognizer must be one of ${RECOGNIZERS.join(', ')}` };

  return {
    ok: true,
    value: { version, id: id.toLowerCase(), text: text.trim(), target: target ?? null, spokenAt, recognizer },
  };
}

export function parseRelayedPhrase(input: unknown): Parsed<RelayedPhrase> {
  const phrase = parsePhraseMessage(input);
  if (!phrase.ok || !isRecord(input)) return phrase.ok ? { ok: false, error: 'not an object' } : phrase;
  const { sequence, receivedAt } = input;
  if (typeof sequence !== 'number' || !Number.isInteger(sequence) || sequence < 1) {
    return { ok: false, error: 'sequence must be a positive integer' };
  }
  if (typeof receivedAt !== 'string') return { ok: false, error: 'receivedAt is missing' };
  return { ok: true, value: { ...phrase.value, sequence, receivedAt } };
}

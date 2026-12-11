/**
 * React side of the integration. To plug it into the app, in
 * src/ui/components/voice-input.tsx:
 *
 *   const watch = useWatchPhrases(handleTranscript, target);
 *
 * and show `watch.status` near the microphone button if you want. The phrase then
 * follows exactly the path of a phrase spoken in the browser.
 */
import { useEffect, useRef, useState } from 'react';
import type { Target } from '../protocol/message.ts';
import { subscribeToPhrases, type RelayConfig, type RelayStatus } from './relay-client.ts';

const CONFIG_KEY = 'leite-contado:relay-config';

export function readRelayConfig(): RelayConfig | null {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(CONFIG_KEY) ?? 'null');
    if (typeof stored !== 'object' || stored === null) return null;
    const { relayUrl, channel } = stored as Record<string, unknown>;
    return typeof relayUrl === 'string' && typeof channel === 'string' ? { relayUrl, channel } : null;
  } catch {
    return null;
  }
}

export function saveRelayConfig(config: RelayConfig | null) {
  if (config) localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  else localStorage.removeItem(CONFIG_KEY);
}

export function useWatchPhrases(onSentence: (sentence: string) => void, target?: Target) {
  const [status, setStatus] = useState<RelayStatus | 'not-paired'>('not-paired');
  const [config] = useState(readRelayConfig);
  // The latest callback, without reconnecting every time the screen re-renders.
  const onSentenceRef = useRef(onSentence);
  useEffect(() => {
    onSentenceRef.current = onSentence;
  }, [onSentence]);

  useEffect(() => {
    if (!config) return;
    return subscribeToPhrases({
      ...config,
      target,
      onStatus: setStatus,
      onPhrase: (phrase) => onSentenceRef.current(phrase.text),
    });
  }, [config, target]);

  return { status, isPaired: config !== null };
}

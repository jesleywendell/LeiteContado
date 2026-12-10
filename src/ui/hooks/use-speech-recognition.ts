import { useCallback, useEffect, useRef, useState } from 'react';
import { logError } from '../../data/error-log';

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type RecognitionConstructor = new () => Recognition;

declare global {
  interface Window {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  }
}

const MESSAGES = {
  unsupported: 'Este navegador não entende voz. Escreva no campo abaixo.',
  insecure: 'O microfone só funciona no endereço seguro, que começa com https. Escreva no campo abaixo.',
  offline: 'Para falar é preciso internet. Escreva no campo abaixo.',
  denied: 'O microfone está bloqueado. Libere o microfone no navegador, ou escreva no campo abaixo.',
  silence: 'Não ouvi nada. Aperte e fale de novo.',
  noMicrophone: 'Não achei o microfone. Escreva no campo abaixo.',
  failed: 'Não consegui ouvir. Tente de novo ou escreva.',
};

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': MESSAGES.denied,
  'service-not-allowed': MESSAGES.denied,
  network: MESSAGES.offline,
  'no-speech': MESSAGES.silence,
  'audio-capture': MESSAGES.noMicrophone,
};

function findRecognition(): RecognitionConstructor | undefined {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition;
}

function blockedReason(): string | null {
  if (!window.isSecureContext) return MESSAGES.insecure;
  if (!findRecognition()) return MESSAGES.unsupported;
  return navigator.onLine ? null : MESSAGES.offline;
}

export function useSpeechRecognition(onTranscript: (transcript: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const recognitionRef = useRef<Recognition | null>(null);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  const start = useCallback(() => {
    const blocked = blockedReason();
    const RecognitionClass = findRecognition();
    setErrorMessage(blocked);
    if (blocked || !RecognitionClass) return;

    const recognition = new RecognitionClass();
    recognition.lang = 'pt-BR';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) onTranscript(transcript);
    };
    recognition.onerror = ({ error }) => {
      if (error !== 'aborted') setErrorMessage(ERROR_MESSAGES[error] ?? MESSAGES.failed);
    };
    recognition.onend = () => setIsListening(false);

    recognitionRef.current?.abort();
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setIsListening(true);
    } catch (error) {
      void logError(error);
      setErrorMessage(MESSAGES.failed);
    }
  }, [onTranscript]);

  const stop = useCallback(() => recognitionRef.current?.stop(), []);

  return { isListening, errorMessage, start, stop };
}

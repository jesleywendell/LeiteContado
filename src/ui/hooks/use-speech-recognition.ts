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
  needsInternet:
    'O microfone do navegador precisou de internet e não conseguiu ouvir. Escreva no campo abaixo ou use o microfone do teclado do celular.',
  denied: 'O microfone está bloqueado. Libere o microfone no navegador, ou escreva no campo abaixo.',
  silence: 'Não ouvi nada. Aperte e fale de novo.',
  noMicrophone: 'Não achei o microfone. Escreva no campo abaixo.',
  failed: 'Não consegui ouvir. Tente de novo ou escreva.',
};

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': MESSAGES.denied,
  'service-not-allowed': MESSAGES.denied,
  network: MESSAGES.needsInternet,
  'no-speech': MESSAGES.silence,
  'audio-capture': MESSAGES.noMicrophone,
};

/** The browser listens once per page, so a session can outlive the component that opened it. */
let openSession: Recognition | null = null;

function findRecognition(): RecognitionConstructor | undefined {
  return window.SpeechRecognition ?? window.webkitSpeechRecognition;
}

/** Being offline does not block it: some devices listen on the device itself. If this one cannot, the browser says so. */
function blockedReason(): string | null {
  if (!window.isSecureContext) return MESSAGES.insecure;
  return findRecognition() ? null : MESSAGES.unsupported;
}

export function useSpeechRecognition(onTranscript: (transcript: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  /** What the browser has understood so far in the sentence being spoken. */
  const [heardSoFar, setHeardSoFar] = useState('');
  const recognitionRef = useRef<Recognition | null>(null);
  /** True once the session was asked to stop and is closing by itself. */
  const isStoppingRef = useRef(false);

  // Aborting a session that is already closing can leave the browser deaf to the next one.
  useEffect(
    () => () => {
      const recognition = recognitionRef.current;
      if (!recognition) return;
      // Nothing said on a screen the person has left may be saved.
      recognition.onresult = null;
      recognition.onend = null;
      if (openSession === recognition) openSession = null;
      if (!isStoppingRef.current) recognition.abort();
    },
    [],
  );

  const start = useCallback(() => {
    const blocked = blockedReason();
    const RecognitionClass = findRecognition();
    setErrorMessage(blocked);
    if (blocked || !RecognitionClass) return;

    const recognition = new RecognitionClass();
    recognition.lang = 'pt-BR';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    let heard = '';
    let wasAnswered = false;
    recognition.onresult = (event) => {
      const results = Array.from(event.results);
      heard = results.map((result) => result[0]?.transcript ?? '').join('').trim();
      if (wasAnswered || !heard) return;
      if (!results.every((result) => result.isFinal)) {
        setHeardSoFar(heard);
        return;
      }
      wasAnswered = true;
      // Release the microphone now: the answer may remove this component from the screen.
      isStoppingRef.current = true;
      recognition.stop();
      onTranscript(heard);
    };
    recognition.onerror = ({ error }) => {
      if (error === 'aborted') return;
      wasAnswered = true;
      setErrorMessage(ERROR_MESSAGES[error] ?? MESSAGES.failed);
    };
    recognition.onend = () => {
      if (openSession !== recognition) return;
      openSession = null;
      setIsListening(false);
      setHeardSoFar('');
      if (wasAnswered) return;
      // Safari is slow to settle on a sentence and may end without doing it.
      if (heard) onTranscript(heard);
      // A session that ends without a word or an error would look like a dead button.
      else setErrorMessage(isStoppingRef.current ? MESSAGES.silence : MESSAGES.failed);
    };

    setHeardSoFar('');
    openSession?.abort();
    openSession = recognition;
    recognitionRef.current = recognition;
    isStoppingRef.current = false;
    try {
      recognition.start();
      setIsListening(true);
    } catch (error) {
      void logError(error);
      setErrorMessage(MESSAGES.failed);
    }
  }, [onTranscript]);

  const stop = useCallback(() => {
    isStoppingRef.current = true;
    recognitionRef.current?.stop();
  }, []);

  return { isListening, heardSoFar, errorMessage, start, stop };
}

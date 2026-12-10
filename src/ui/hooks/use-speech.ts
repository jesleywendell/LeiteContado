import { useCallback, useEffect, useState } from 'react';

/** A voice installed on the device keeps working without internet. */
function pickVoice(): SpeechSynthesisVoice | undefined {
  const portuguese = window.speechSynthesis
    .getVoices()
    .filter((voice) => voice.lang.replace('_', '-').toLowerCase() === 'pt-br');
  return portuguese.find((voice) => voice.localService) ?? portuguese[0];
}

export function useSpeech() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const isSupported = 'speechSynthesis' in window;

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, [isSupported]);

  useEffect(() => {
    if (!isSupported) return;
    window.speechSynthesis.getVoices();
    return () => window.speechSynthesis.cancel();
  }, [isSupported]);

  /** One utterance per sentence: some browsers cut off long ones. */
  const speak = useCallback(
    (sentences: readonly string[]) => {
      if (!isSupported) return;
      window.speechSynthesis.cancel();
      const voice = pickVoice();

      sentences.forEach((sentence, index) => {
        const utterance = new SpeechSynthesisUtterance(sentence);
        utterance.lang = 'pt-BR';
        utterance.rate = 0.95;
        if (voice) utterance.voice = voice;
        if (index === sentences.length - 1) {
          utterance.onend = () => setIsSpeaking(false);
          utterance.onerror = () => setIsSpeaking(false);
        }
        window.speechSynthesis.speak(utterance);
      });
      setIsSpeaking(true);
    },
    [isSupported],
  );

  return { isSupported, isSpeaking, speak, stop };
}

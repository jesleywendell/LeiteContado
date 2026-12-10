import { Mic, Send, Square } from 'lucide-react';
import { useCallback, useId, useState } from 'react';
import { useSpeechRecognition } from '../hooks/use-speech-recognition';
import { Button } from './button';
import { CONTROL_CLASSES } from './field';
import { Notice } from './notice';

type VoiceInputProps = {
  speakLabel: string;
  example: string;
  /** What else can be said, besides the example. */
  hint?: string;
  /** Called with what was spoken or typed. */
  onSentence: (sentence: string) => void;
};

export function VoiceInput({ speakLabel, example, hint, onSentence }: VoiceInputProps) {
  const [text, setText] = useState('');
  const fieldId = useId();

  const handleTranscript = useCallback(
    (transcript: string) => {
      setText(transcript);
      onSentence(transcript);
    },
    [onSentence],
  );
  const { isListening, heardSoFar, errorMessage, start, stop } = useSpeechRecognition(handleTranscript);

  return (
    <div className="flex flex-col gap-3">
      <Button
        icon={isListening ? Square : Mic}
        variant={isListening ? 'danger' : 'primary'}
        className="min-h-20 text-xl"
        onClick={isListening ? stop : start}
      >
        {isListening ? 'Ouvindo… toque para parar' : speakLabel}
      </Button>
      {isListening && (
        <p aria-live="polite" className="text-xl font-bold">
          {heardSoFar ? `“${heardSoFar}”` : 'Pode falar…'}
        </p>
      )}
      <p>
        Fale assim: <strong>“{example}”</strong>. Para falar é preciso internet; o resto funciona sem.
      </p>
      {hint && <p>{hint}</p>}
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}

      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim()) onSentence(text);
        }}
      >
        <label htmlFor={fieldId} className="font-bold">
          Ou escreva aqui
        </label>
        <input
          id={fieldId}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={example}
          className={CONTROL_CLASSES}
        />
        <Button type="submit" variant="secondary" icon={Send} disabled={!text.trim()}>
          Entender o que escrevi
        </Button>
      </form>
    </div>
  );
}

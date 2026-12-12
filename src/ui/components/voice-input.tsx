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
  /** A sentence that arrived from elsewhere, such as a shortcut or a gadget. */
  initialText?: string;
  /** Called with what was spoken or typed. */
  onSentence: (sentence: string) => void;
};

export function VoiceInput({ speakLabel, example, hint, initialText = '', onSentence }: VoiceInputProps) {
  const [text, setText] = useState(initialText);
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
        Fale assim: <strong>“{example}”</strong>. Vale o microfone do celular ou o de um fone, com fio ou Bluetooth.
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
        <p id={`${fieldId}-help`}>Sem internet, escreva, ou use o microfone do teclado do celular.</p>
        <input
          id={fieldId}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={example}
          aria-describedby={`${fieldId}-help`}
          className={CONTROL_CLASSES}
        />
        <Button type="submit" variant="secondary" icon={Send} disabled={!text.trim()}>
          Entender o que escrevi
        </Button>
      </form>
    </div>
  );
}

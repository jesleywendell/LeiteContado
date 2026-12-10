import { Square, Volume2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Reply } from '../../domain/replies';
import { speakAmounts } from '../../domain/spoken-bulletin';
import { useSpeech } from '../hooks/use-speech';
import { Button } from './button';
import { Card } from './card';

/** What the app answers: on screen, and aloud with the same words. */
export function ReplyCard({ reply }: { reply: Reply }) {
  const { isSupported, isSpeaking, speak, stop } = useSpeech();
  const cardRef = useRef<HTMLDivElement>(null);
  const text = reply.sentences.join(' ');

  useEffect(() => {
    cardRef.current?.scrollIntoView({ block: 'nearest' });
  }, [text]);

  return (
    <div ref={cardRef}>
      <Card title={reply.isAlert ? 'Preste atenção' : undefined} tone={reply.isAlert ? 'manteiga' : 'folha'}>
        <div role="status" aria-label="Resposta" className="flex flex-col gap-2 text-xl">
          {reply.sentences.map((sentence) => (
            <p key={sentence}>{sentence}</p>
          ))}
        </div>
        {isSupported && (
          <Button
            variant="secondary"
            icon={isSpeaking ? Square : Volume2}
            onClick={() => (isSpeaking ? stop() : speak(reply.sentences.map(speakAmounts)))}
          >
            {isSpeaking ? 'Parar' : 'Ouvir a resposta'}
          </Button>
        )}
      </Card>
    </div>
  );
}

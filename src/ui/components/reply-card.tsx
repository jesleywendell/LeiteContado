import { Square, Volume2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { Reply } from '../../domain/replies';
import { speakAmounts } from '../../domain/spoken-money';
import { useSpeech } from '../hooks/use-speech';
import { Button } from './button';
import { Card } from './card';

type ReplyCardProps = {
  reply: Reply;
  /** Yellow asks for attention; green is a plain answer. */
  tone?: 'folha' | 'manteiga';
  listenLabel?: string;
  /** Brings the card into view when the answer changes, for answers that appear below the fold. */
  revealOnChange?: boolean;
};

/** What the app says: on screen, and aloud with the same words. */
export function ReplyCard({ reply, tone = 'folha', listenLabel = 'Ouvir a resposta', revealOnChange = false }: ReplyCardProps) {
  const { isSupported, isSpeaking, speak, stop } = useSpeech();
  const cardRef = useRef<HTMLDivElement>(null);
  const text = reply.join(' ');

  useEffect(() => {
    if (revealOnChange) cardRef.current?.scrollIntoView({ block: 'nearest' });
  }, [text, revealOnChange]);

  return (
    <div ref={cardRef}>
      <Card tone={tone}>
        <div role="status" aria-label="Resposta" className="flex flex-col gap-2 text-xl">
          {reply.map((sentence) => (
            <p key={sentence}>{sentence}</p>
          ))}
        </div>
        {isSupported && (
          <Button
            variant="secondary"
            icon={isSpeaking ? Square : Volume2}
            onClick={() => (isSpeaking ? stop() : speak(reply.map(speakAmounts)))}
          >
            {isSpeaking ? 'Parar' : listenLabel}
          </Button>
        )}
      </Card>
    </div>
  );
}

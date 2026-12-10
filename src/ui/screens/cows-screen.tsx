import { Lightbulb, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { MAX_LITRES_PER_COW, removeCowRecord, saveCowRecords, updateCowRation } from '../../data/repository';
import { cowTip, parseCows } from '../../domain/cows';
import { formatLitres, toDayKey } from '../../domain/format';
import { parseDecimal } from '../../domain/numbers';
import type { CowRecord, Producer } from '../../domain/types';
import { Card } from '../components/card';
import { ConfirmButton } from '../components/confirm-button';
import { CONTROL_CLASSES, Field } from '../components/field';
import { Notice } from '../components/notice';
import { Screen } from '../components/screen';
import { VoiceInput } from '../components/voice-input';
import { useAction } from '../hooks/use-action';
import type { AppData } from '../hooks/use-app-data';

const formatDayKey = (day: string): string => day.split('-').reverse().join('/');

function CowRow({ record, biggest }: { record: CowRecord; biggest: number }) {
  const { id, cowName, litres, rationKg } = record;
  const { errorMessage, run } = useAction();

  return (
    <li className="flex flex-col gap-2 py-3">
      <p className="flex justify-between gap-3">
        <strong className="text-xl">{cowName}</strong>
        <strong className="text-xl">{formatLitres(litres)}</strong>
      </p>
      <svg aria-hidden className="h-3 w-full border-l-2 border-slate-400">
        <rect width={`${(litres / biggest) * 100}%`} height="100%" rx="4" className="fill-leite" />
        <rect width="4" height="100%" className="fill-leite" />
      </svg>
      <div className="flex items-end justify-between gap-2">
        <div className="w-40">
          <Field
            label="Ração (kg)"
            aria-label={`Ração da ${cowName}, em quilos`}
            inputMode="decimal"
            key={rationKg}
            defaultValue={rationKg === null ? '' : String(rationKg).replace('.', ',')}
            onBlur={(event) => void run(() => updateCowRation(id, parseDecimal(event.target.value)))}
          />
        </div>
        <ConfirmButton
          label="Apagar"
          accessibleLabel={`Apagar ${cowName}`}
          question={`Apagar ${cowName}?`}
          confirmLabel="Apagar"
          icon={Trash2}
          variant="danger"
          onConfirm={() => void run(() => removeCowRecord(id))}
        />
      </div>
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
    </li>
  );
}

export function CowsScreen({ data, producer }: { data: AppData; producer: Producer }) {
  const today = toDayKey(Date.now());
  const [day, setDay] = useState(today);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const { errorMessage, run } = useAction();
  const dayId = useId();

  const ownRecords = data.cowRecords.filter((record) => record.producerId === producer.id);
  const days = [...new Set([today, ...ownRecords.map((record) => record.date)])].sort().reverse();
  const records = ownRecords.filter((record) => record.date === day);
  const biggest = Math.max(...records.map((record) => record.litres), 0);
  const tip = cowTip(records);

  async function understand(sentence: string) {
    const cows = parseCows(sentence);
    if (cows.length === 0) {
      setFeedback({ tone: 'error', text: 'Não entendi. Diga o nome da vaca e os litros. Exemplo: Mimosa, 3 litros.' });
      return;
    }
    const saved = await run(() =>
      saveCowRecords(cows.map((cow) => ({ ...cow, producerId: producer.id, date: day }))),
    );
    const summary = cows.map((cow) => `${cow.cowName}, ${formatLitres(cow.litres)}`).join('; ');
    setFeedback(saved ? { tone: 'success', text: `Anotado: ${summary}.` } : null);
  }

  return (
    <Screen title={`Vacas de ${producer.name}`} backTo={{ page: 'produtor', producerId: producer.id }}>
      <div className="flex flex-col gap-1">
        <label htmlFor={dayId} className="font-bold">
          Dia de controle
        </label>
        <select
          id={dayId}
          className={CONTROL_CLASSES}
          value={day}
          onChange={(event) => {
            setDay(event.target.value);
            setFeedback(null);
          }}
        >
          {days.map((option) => (
            <option key={option} value={option}>
              {option === today ? `Hoje, ${formatDayKey(option)}` : formatDayKey(option)}
            </option>
          ))}
        </select>
      </div>

      <Card title="Anotar uma vaca">
        <VoiceInput
          speakLabel="Falar o leite da vaca"
          example="Mimosa, 3 litros"
          onSentence={(sentence) => void understand(sentence)}
        />
        <p>Cada vaca vai até {MAX_LITRES_PER_COW} litros. Repetir o nome corrige o que foi anotado.</p>
        {feedback && <Notice tone={feedback.tone}>{feedback.text}</Notice>}
        {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
      </Card>

      {tip && (
        <div className="flex gap-3 rounded-3xl border-2 border-ouro bg-ouro-claro p-4">
          <Lightbulb aria-hidden className="mt-1 size-8 shrink-0" />
          <p className="text-xl font-bold">{tip}</p>
        </div>
      )}

      <Card title="Leite de cada vaca">
        {records.length === 0 ? (
          <p>Nenhuma vaca anotada neste dia.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-slate-300">
            {records.map((record) => (
              <CowRow key={record.id} record={record} biggest={biggest} />
            ))}
          </ul>
        )}
      </Card>
    </Screen>
  );
}

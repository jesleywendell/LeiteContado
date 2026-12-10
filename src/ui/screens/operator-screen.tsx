import { Check, ClipboardCheck, Minus, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { addDelivery, closeFortnight, removeDelivery, reopenFortnight } from '../../data/repository';
import { sumLitres } from '../../domain/calculations';
import { fortnightToClose } from '../../domain/closing';
import { parseDelivery } from '../../domain/delivery-parser';
import { formatLitres, formatTime, toDateTimeInput, toDayKey } from '../../domain/format';
import { fortnightLabel, fortnightOf, type FortnightId } from '../../domain/fortnight';
import { parseDecimal, toDecimalText } from '../../domain/numbers';
import { Button } from '../components/button';
import { buttonClasses } from '../components/button-classes';
import { Card } from '../components/card';
import { ConfirmButton } from '../components/confirm-button';
import { CONTROL_CLASSES, Field } from '../components/field';
import { Notice } from '../components/notice';
import { Screen } from '../components/screen';
import { Tally } from '../components/tally';
import { VoiceInput } from '../components/voice-input';
import { useAction } from '../hooks/use-action';
import type { AppData } from '../hooks/use-app-data';
import { toHash } from '../navigation';

const QUICK_LITRES = [10, 20, 30, 40, 50];

type Message = { tone: 'success' | 'error' | 'info'; text: string };

function DeliveryForm({ data }: { data: AppData }) {
  const [producerId, setProducerId] = useState<number | null>(null);
  const [litresText, setLitresText] = useState('');
  const [customMoment, setCustomMoment] = useState<string | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const { errorMessage, run } = useAction();
  const confirmationRef = useRef<HTMLDivElement>(null);

  const producer = data.producers.find(({ id }) => id === producerId);
  const litres = parseDecimal(litresText);

  // After speaking, bring the answer and the save button into view.
  useEffect(() => {
    if (message && message.tone !== 'success') confirmationRef.current?.scrollIntoView({ block: 'center' });
  }, [message]);

  function understand(sentence: string) {
    const spoken = parseDelivery(sentence, data.producers);
    if (spoken.producerId !== null) setProducerId(spoken.producerId);
    if (spoken.litres !== null) setLitresText(toDecimalText(spoken.litres));

    if (spoken.producerId !== null && spoken.litres !== null) {
      setMessage({ tone: 'info', text: 'Entendi. Confira e aperte “Salvar entrega”.' });
    } else if (spoken.isAmbiguous) {
      setMessage({ tone: 'error', text: 'Há mais de um produtor com esse nome. Toque no produtor certo.' });
    } else {
      setMessage({
        tone: 'error',
        text: 'Não entendi tudo. Repita com o nome e os litros, ou toque nos botões.',
      });
    }
  }

  async function save() {
    if (!producer || litres === null) return;
    const deliveredAt = customMoment ? new Date(customMoment).getTime() : Date.now();
    const saved = await run(() => addDelivery({ producerId: producer.id, litres, deliveredAt }));
    setMessage(
      saved ? { tone: 'success', text: `Anotado: ${producer.name}, ${formatLitres(litres)}.` } : null,
    );
    if (!saved) return;
    setProducerId(null);
    setLitresText('');
    setCustomMoment(null);
  }

  return (
    <>
      <Card title="Falar a entrega" tone="pessego">
        <VoiceInput speakLabel="Falar a entrega" example="José entregou 42 litros" onSentence={understand} />
      </Card>

      <Card title="Anotar entrega">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-bold">1. Quem entregou?</legend>
          <div className="grid grid-cols-2 gap-2">
            {data.producers.map(({ id, name }) => (
              <Button
                key={id}
                variant={id === producerId ? 'primary' : 'secondary'}
                className="px-2"
                icon={id === producerId ? Check : undefined}
                aria-pressed={id === producerId}
                onClick={() => {
                  setProducerId(id);
                  setMessage(null);
                }}
              >
                {name}
              </Button>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor="litres" className="font-bold">
            2. Quantos litros?
          </label>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              icon={Minus}
              aria-label="Um litro a menos"
              onClick={() => setLitresText(toDecimalText(Math.max(0, (litres ?? 0) - 1)))}
            />
            <input
              id="litres"
              inputMode="decimal"
              value={litresText}
              onChange={(event) => setLitresText(event.target.value)}
              className={`${CONTROL_CLASSES} min-w-0 titulo text-center text-3xl`}
            />
            <Button
              variant="secondary"
              icon={Plus}
              aria-label="Um litro a mais"
              onClick={() => setLitresText(toDecimalText((litres ?? 0) + 1))}
            />
          </div>
          <div className="grid grid-cols-5 gap-2">
            {QUICK_LITRES.map((quick) => (
              <Button key={quick} variant="secondary" className="px-1" onClick={() => setLitresText(String(quick))}>
                {quick}
              </Button>
            ))}
          </div>
        </div>

        {customMoment === null ? (
          <Button variant="secondary" onClick={() => setCustomMoment(toDateTimeInput(Date.now()))}>
            Mudar dia ou hora (agora)
          </Button>
        ) : (
          <Field
            label="Dia e hora da entrega"
            type="datetime-local"
            value={customMoment}
            onChange={(event) => setCustomMoment(event.target.value)}
          />
        )}

        <div ref={confirmationRef} className="flex flex-col gap-3">
          {message && <Notice tone={message.tone}>{message.text}</Notice>}
          {errorMessage && <Notice tone="error">{errorMessage}</Notice>}

          <Button
            variant="success"
            icon={Check}
            className="min-h-20 text-xl"
            disabled={!producer || litres === null}
            onClick={() => void save()}
          >
            Salvar entrega
          </Button>
        </div>
      </Card>
    </>
  );
}

function TodayDeliveries({ data }: { data: AppData }) {
  const { errorMessage, run } = useAction();
  const today = toDayKey(Date.now());
  const deliveries = data.deliveries
    .filter(({ deliveredAt }) => toDayKey(deliveredAt) === today)
    .sort((a, b) => b.deliveredAt - a.deliveredAt);
  const nameOf = (producerId: number) => data.producers.find(({ id }) => id === producerId)?.name ?? '';

  return (
    <Card title="Entregas de hoje">
      {deliveries.length === 0 ? (
        <p>Nenhuma entrega anotada hoje.</p>
      ) : (
        <ul className="flex flex-col divide-y-2 divide-white">
          {deliveries.map(({ id, producerId, litres, deliveredAt }) => (
            <li key={id} className="flex flex-col gap-2 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="flex flex-col">
                  <strong>{nameOf(producerId)}</strong>
                  <span>às {formatTime(deliveredAt)}</span>
                </span>
                <span className="titulo text-2xl whitespace-nowrap">{formatLitres(litres)}</span>
              </div>
              <div className="self-end">
                <ConfirmButton
                  label="Apagar"
                  accessibleLabel={`Apagar entrega de ${nameOf(producerId)}`}
                  question={`Apagar ${formatLitres(litres)} de ${nameOf(producerId)}?`}
                  confirmLabel="Apagar"
                  icon={Trash2}
                  variant="danger"
                  onConfirm={() => void run(() => removeDelivery(id))}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-2 rounded-3xl bg-manteiga p-4">
        <p className="titulo text-xl">Total de hoje: {formatLitres(sumLitres(deliveries))}</p>
        <Tally count={deliveries.length} />
        {deliveries.length > 0 && (
          <p>
            {deliveries.length} {deliveries.length === 1 ? 'entrega' : 'entregas'} hoje
          </p>
        )}
      </div>
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
    </Card>
  );
}

function FortnightClosing({ data }: { data: AppData }) {
  const { errorMessage, run } = useAction();
  const [justClosed, setJustClosed] = useState<FortnightId | null>(null);
  const current = fortnightOf(Date.now());
  const toClose = fortnightToClose(data.deliveries, data.closures);
  const closed = [justClosed, current].find((candidate) =>
    data.closures.some(({ fortnightId }) => fortnightId === candidate),
  );
  const litresOf = (fortnightId: FortnightId) =>
    sumLitres(data.deliveries.filter(({ deliveredAt }) => fortnightOf(deliveredAt) === fortnightId));

  return (
    <Card title="Fechar quinzena">
      {toClose && (
        <>
          <p>
            Quinzena de <strong>{fortnightLabel(toClose)}</strong>: {formatLitres(litresOf(toClose))} no tanque.
          </p>
          <ConfirmButton
            label="Fechar quinzena"
            question="Fechar a quinzena e gerar os boletins?"
            confirmLabel="Fechar"
            icon={ClipboardCheck}
            variant="primary"
            onConfirm={() =>
              void run(() => closeFortnight(toClose)).then((saved) => setJustClosed(saved ? toClose : null))
            }
          />
        </>
      )}
      {closed && (
        <>
          <Notice tone="success">
            A quinzena de {fortnightLabel(closed)} está fechada. Os boletins estão prontos.
          </Notice>
          <a
            href={toHash({ page: 'produtores' })}
            className={buttonClasses('success')}
          >
            Ver os boletins
          </a>
          <ConfirmButton
            label="Reabrir quinzena"
            question="Reabrir para anotar mais leite?"
            confirmLabel="Reabrir"
            icon={RotateCcw}
            onConfirm={() => void run(() => reopenFortnight(closed))}
          />
        </>
      )}
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
    </Card>
  );
}

export function OperatorScreen({ data }: { data: AppData }) {
  return (
    <Screen title="Operador do tanque" backTo={{ page: 'inicio' }}>
      <DeliveryForm data={data} />
      <TodayDeliveries data={data} />
      <FortnightClosing data={data} />
    </Screen>
  );
}

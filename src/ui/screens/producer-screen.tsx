import { Image, Milk, Newspaper, PencilLine, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { removeExpense } from '../../data/repository';
import { parseExpense, type ExpenseParse } from '../../domain/expense-parser';
import { formatDay, formatMoney } from '../../domain/format';
import { fortnightOf, previousFortnight } from '../../domain/fortnight';
import { CATEGORY_LABELS, type Expense, type Producer } from '../../domain/types';
import { Button } from '../components/button';
import { Card } from '../components/card';
import { ConfirmButton } from '../components/confirm-button';
import { EMPTY_DRAFT, ExpenseForm, type ExpenseDraft } from '../components/expense-form';
import { Notice } from '../components/notice';
import { Photo, PhotoPicker } from '../components/photo';
import { Screen } from '../components/screen';
import { VoiceInput } from '../components/voice-input';
import { useAction } from '../hooks/use-action';
import type { AppData } from '../hooks/use-app-data';
import { toHash } from '../navigation';

type Failure = Extract<ExpenseParse, { ok: false }>;

const FAILURE_MESSAGES: Record<Failure['reason'], string> = {
  'not-understood': 'Não entendi. Pode repetir? Diga o que comprou e quanto custou.',
  'missing-amount': 'Entendi o que foi, mas não o valor. Repita dizendo quanto custou.',
  'many-amounts': 'Ouvi mais de um valor. Fale um gasto de cada vez.',
};

function ExpenseRow({ expense }: { expense: Expense }) {
  const [isPhotoOpen, setIsPhotoOpen] = useState(false);
  const { errorMessage, run } = useAction();
  const { id, item, amount, category, quantity, unit, spentAt, photo } = expense;
  const detail = quantity === null ? '' : ` · ${quantity.toLocaleString('pt-BR')} ${unit ?? ''}`;

  return (
    <li className="flex flex-col gap-2 py-3">
      <div className="flex items-start justify-between gap-3">
        <span className="flex flex-col">
          <strong>{item}</strong>
          <span>
            {formatDay(spentAt)} · {CATEGORY_LABELS[category]}
            {detail}
          </span>
        </span>
        <span className="text-xl font-extrabold whitespace-nowrap">{formatMoney(amount)}</span>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {photo && (
          <Button variant="secondary" icon={Image} aria-expanded={isPhotoOpen} onClick={() => setIsPhotoOpen(!isPhotoOpen)}>
            {isPhotoOpen ? 'Esconder foto' : 'Ver foto'}
          </Button>
        )}
        <ConfirmButton
          label="Apagar"
          accessibleLabel={`Apagar ${item} de ${formatMoney(amount)}`}
          question={`Apagar ${item}, ${formatMoney(amount)}?`}
          confirmLabel="Apagar"
          icon={Trash2}
          variant="danger"
          onConfirm={() => void run(() => removeExpense(id))}
        />
      </div>
      {photo && isPhotoOpen && <Photo photo={photo} />}
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
    </li>
  );
}

export function ProducerScreen({ data, producer }: { data: AppData; producer: Producer }) {
  const [draft, setDraft] = useState<ExpenseDraft | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [wasSaved, setWasSaved] = useState(false);

  const current = fortnightOf(Date.now());
  const recent = new Set([current, previousFortnight(current)]);
  const expenses = data.expenses
    .filter((expense) => expense.producerId === producer.id && recent.has(fortnightOf(expense.spentAt)))
    .sort((a, b) => b.spentAt - a.spentAt);

  function openForm(next: ExpenseDraft) {
    setDraft(next);
    setFailure(null);
    setWasSaved(false);
  }

  function understand(sentence: string) {
    const parsed = parseExpense(sentence);
    if (parsed.ok) {
      openForm({ ...parsed.expense, photo: null });
    } else {
      setFailure(parsed);
      setWasSaved(false);
    }
  }

  return (
    <Screen title={producer.name} backTo={{ page: 'produtores' }}>
      {draft ? (
        <ExpenseForm
          producerId={producer.id}
          draft={draft}
          onSaved={() => {
            setDraft(null);
            setWasSaved(true);
          }}
          onCancel={() => setDraft(null)}
        />
      ) : (
        <>
          {wasSaved && <Notice tone="success">Gasto salvo.</Notice>}
          <a
            href={toHash({ page: 'boletim', producerId: producer.id })}
            className="flex min-h-20 items-center justify-center gap-3 rounded-2xl bg-campo-escuro px-4 text-xl font-extrabold text-white"
          >
            <Newspaper aria-hidden className="size-8 shrink-0" />
            Ver meu boletim do leite
          </a>
          <Card title="Registrar um gasto">
            <VoiceInput
              speakLabel="Falar um gasto"
              example="Comprei 2 sacos de ração por 180 reais"
              onSentence={understand}
            />
            {failure && (
              <>
                <Notice tone="error">{FAILURE_MESSAGES[failure.reason]}</Notice>
                <Button
                  variant="secondary"
                  icon={PencilLine}
                  onClick={() => openForm({ ...failure.expense, photo: null })}
                >
                  Preencher na mão
                </Button>
              </>
            )}
            <PhotoPicker label="Foto da nota" onPick={(photo) => openForm({ ...EMPTY_DRAFT, photo })} />
          </Card>

          <a
            href={toHash({ page: 'vacas', producerId: producer.id })}
            className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border-2 border-leite bg-white px-4 font-bold text-leite"
          >
            <Milk aria-hidden className="size-6 shrink-0" />
            Dia de controle das vacas
          </a>

          <Card title="Gastos anotados">
            {expenses.length === 0 ? (
              <p>Nenhum gasto anotado nas duas últimas quinzenas.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-slate-300">
                {expenses.map((expense) => (
                  <ExpenseRow key={expense.id} expense={expense} />
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </Screen>
  );
}

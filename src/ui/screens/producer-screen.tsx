import { Image, PencilLine, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { removeExpense } from '../../data/repository';
import { buildBulletin } from '../../domain/bulletin';
import { forgottenCategories, fortnightToClose, isNearClosing, latestPayment } from '../../domain/closing';
import type { CompleteExpense, ExpenseFailure, ParsedExpense } from '../../domain/expense-parser';
import { formatDay, formatMoney } from '../../domain/format';
import { fortnightLabel, fortnightOf, previousFortnight } from '../../domain/fortnight';
import { parseIntent, type SpokenGoal } from '../../domain/intent';
import {
  mergeReplies,
  PLANNED_PURCHASE_REPLY,
  replyToExpense,
  replyToQuestion,
  replyToSimulation,
  type Reply,
} from '../../domain/replies';
import { CATEGORY_LABELS, type Expense, type Producer } from '../../domain/types';
import { Button } from '../components/button';
import { buttonClasses } from '../components/button-classes';
import { Card } from '../components/card';
import { ConfirmButton } from '../components/confirm-button';
import { EMPTY_DRAFT, ExpenseForm, type ExpenseDraft } from '../components/expense-form';
import { GoalCard, GoalForm } from '../components/goal-card';
import { Notice } from '../components/notice';
import { Photo, PhotoPicker } from '../components/photo';
import { CowPictogram } from '../components/pictograms';
import { ReplyCard } from '../components/reply-card';
import { Screen } from '../components/screen';
import { VoiceInput } from '../components/voice-input';
import { useAction } from '../hooks/use-action';
import type { AppData } from '../hooks/use-app-data';
import { toHash } from '../navigation';

/** What is happening between the producer and the app right now. */
type Talk =
  | { step: 'idle' }
  /** Each expense said is checked and saved on its own screen. */
  | { step: 'confirming'; drafts: ExpenseDraft[]; total: number; savedIds: number[] }
  | { step: 'saved'; ids: number[] }
  | { step: 'failed'; failure: ExpenseFailure }
  | { step: 'answered'; reply: Reply; expense: CompleteExpense | null }
  | { step: 'choosing-goal'; start: SpokenGoal }
  | { step: 'goal-saved' };

const FAILURE_MESSAGES: Record<ExpenseFailure['reason'], string> = {
  'not-understood': 'Não entendi. Pode repetir? Diga o que comprou e quanto custou.',
  'missing-amount': 'Entendi o que foi, mas não o valor. Repita dizendo quanto custou.',
  'many-amounts': 'Ouvi mais de um valor e não separei. Diga o que foi cada um, ou fale um de cada vez.',
};

const confirming = (drafts: ExpenseDraft[]): Talk => ({
  step: 'confirming',
  drafts,
  total: drafts.length,
  savedIds: [],
});

const toDraft = (expense: ParsedExpense): ExpenseDraft => ({ ...expense, photo: null });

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
        <span className="titulo text-2xl whitespace-nowrap">{formatMoney(amount)}</span>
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
  const [talk, setTalk] = useState<Talk>({ step: 'idle' });

  const now = Date.now();
  const current = fortnightOf(now);
  const recent = new Set([current, previousFortnight(current)]);
  const ownExpenses = data.expenses.filter((expense) => expense.producerId === producer.id);
  const expenses = ownExpenses
    .filter((expense) => recent.has(fortnightOf(expense.spentAt)))
    .sort((a, b) => b.spentAt - a.spentAt);

  const goal = data.goals.find((candidate) => candidate.producerId === producer.id) ?? null;
  const lastClosed = buildBulletin(data, producer.id, latestPayment(data.closures, now));
  const toClose = fortnightToClose(data.deliveries, data.closures);
  const forgotten = toClose && isNearClosing(toClose, now) ? forgottenCategories(ownExpenses, toClose) : [];

  const savedIds = talk.step === 'saved' ? talk.ids : [];
  const savedReplies = ownExpenses
    .filter(({ id }) => savedIds.includes(id))
    .map((expense) => replyToExpense(expense, ownExpenses, goal));

  function nextStep(sentence: string): Talk {
    const intent = parseIntent(sentence);
    switch (intent.kind) {
      case 'gastos':
        return confirming(intent.expenses.map(toDraft));
      case 'incompleto':
        return { step: 'failed', failure: intent.failure };
      case 'meta':
        return { step: 'choosing-goal', start: intent.goal };
      case 'simulacao':
        return { step: 'answered', reply: replyToSimulation(lastClosed, intent.scenario, goal), expense: null };
      case 'pergunta': {
        const running = buildBulletin(data, producer.id, current);
        return { step: 'answered', reply: replyToQuestion(lastClosed, running, goal), expense: intent.expense };
      }
      case 'compra-futura':
        return { step: 'answered', reply: PLANNED_PURCHASE_REPLY, expense: intent.expense };
    }
  }

  /** Moves to the next expense said, after this one was saved or dropped. */
  function finishDraft(savedId: number | null) {
    if (talk.step !== 'confirming') return;
    const drafts = talk.drafts.slice(1);
    const ids = savedId === null ? talk.savedIds : [...talk.savedIds, savedId];

    if (drafts.length > 0) setTalk({ ...talk, drafts, savedIds: ids });
    else setTalk(ids.length > 0 ? { step: 'saved', ids } : { step: 'idle' });
  }

  function renderFullScreenStep() {
    if (talk.step === 'confirming') {
      const [draft] = talk.drafts;
      const position = talk.total - talk.drafts.length + 1;
      if (!draft) return null;
      return (
        <ExpenseForm
          key={position}
          producerId={producer.id}
          title={talk.total > 1 ? `Confira o gasto ${position} de ${talk.total}` : undefined}
          draft={draft}
          onSaved={finishDraft}
          onCancel={() => finishDraft(null)}
        />
      );
    }
    if (talk.step === 'choosing-goal') {
      return (
        <GoalForm
          producerId={producer.id}
          start={talk.start}
          bulletin={lastClosed}
          onSaved={() => setTalk({ step: 'goal-saved' })}
          onCancel={() => setTalk({ step: 'idle' })}
        />
      );
    }
    return null;
  }

  return (
    <Screen title={producer.name} backTo={{ page: 'produtores' }}>
      {talk.step === 'confirming' || talk.step === 'choosing-goal' ? (
        renderFullScreenStep()
      ) : (
        <>
          {talk.step === 'goal-saved' && <Notice tone="success">Meta salva.</Notice>}
          {talk.step === 'saved' && (
            <>
              <Notice tone="success">
                {talk.ids.length === 1 ? 'Gasto salvo.' : `${talk.ids.length} gastos salvos.`}
              </Notice>
              {savedReplies.length > 0 && <ReplyCard reply={mergeReplies(savedReplies)} />}
            </>
          )}
          <a
            href={toHash({ page: 'boletim', producerId: producer.id })}
            className="titulo flex min-h-24 items-center justify-center gap-3 rounded-[1.75rem] bg-marca px-4 text-center text-2xl text-white active:scale-[0.98]"
          >
            Ver meu boletim do leite
          </a>
          {toClose && forgotten.length > 0 && (
            <Notice tone="info">
              Antes de fechar a quinzena de {fortnightLabel(toClose)}: você ainda não anotou{' '}
              {forgotten.map((category) => CATEGORY_LABELS[category]).join(', ')}. Teve algum desses gastos?
            </Notice>
          )}
          <Card title="Registrar um gasto" tone="pessego">
            <VoiceInput
              speakLabel="Falar um gasto"
              example="Comprei 2 sacos de ração por 180 reais"
              hint="Também pode perguntar “quanto sobrou?”, testar “e se o leite cair 20 centavos?” ou dizer sua meta."
              onSentence={(sentence) => setTalk(nextStep(sentence))}
            />
            {talk.step === 'failed' && (
              <>
                <Notice tone="error">{FAILURE_MESSAGES[talk.failure.reason]}</Notice>
                <Button
                  variant="secondary"
                  icon={PencilLine}
                  onClick={() => setTalk(confirming([toDraft(talk.failure.expense)]))}
                >
                  Preencher na mão
                </Button>
              </>
            )}
            <PhotoPicker label="Foto da nota" onPick={(photo) => setTalk(confirming([{ ...EMPTY_DRAFT, photo }]))} />
          </Card>

          {talk.step === 'answered' && (
            <>
              <ReplyCard reply={talk.reply} />
              {talk.expense && (
                <Button
                  variant="secondary"
                  icon={PencilLine}
                  onClick={() => talk.expense && setTalk(confirming([toDraft(talk.expense)]))}
                >
                  Já paguei: anotar como gasto
                </Button>
              )}
            </>
          )}

          <GoalCard
            producerId={producer.id}
            goal={goal}
            bulletin={lastClosed}
            onEdit={(start) => setTalk({ step: 'choosing-goal', start })}
          />

          <a
            href={toHash({ page: 'vacas', producerId: producer.id })}
            className={buttonClasses('secondary')}
          >
            <CowPictogram aria-hidden className="size-8 shrink-0" />
            Dia de controle das vacas
          </a>

          <Card title="Gastos anotados">
            {expenses.length === 0 ? (
              <p>Nenhum gasto anotado nas duas últimas quinzenas.</p>
            ) : (
              <ul className="flex flex-col divide-y-2 divide-white">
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

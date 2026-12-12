import { PencilLine } from 'lucide-react';
import { useState } from 'react';
import type { CompleteExpense, ExpenseFailure, ParsedExpense } from '../../domain/expense-parser';
import { parseIntent } from '../../domain/intent';
import { monthOf } from '../../domain/month';
import { NOT_AN_EXPENSE_REPLY, replyToExpense } from '../../domain/replies';
import { totalsByMonth } from '../../domain/totals';
import { Button } from '../components/button';
import { buttonClasses } from '../components/button-classes';
import { Card } from '../components/card';
import { EMPTY_EXPENSE, ExpenseForm } from '../components/expense-form';
import { Notice } from '../components/notice';
import { ReplyCard } from '../components/reply-card';
import { Screen } from '../components/screen';
import { VoiceInput } from '../components/voice-input';
import type { SignedInData } from '../hooks/use-app-data';
import { toHash } from '../navigation';

/** What is happening between the producer and the app right now. */
type Talk =
  | { step: 'idle' }
  /** Each expense said is checked and saved on its own screen: nothing is saved without a confirmation. */
  | { step: 'confirming'; drafts: ParsedExpense[]; total: number; savedIds: number[] }
  | { step: 'saved'; ids: number[] }
  | { step: 'failed'; failure: ExpenseFailure }
  | { step: 'not-an-expense'; expense: CompleteExpense | null };

const FAILURE_MESSAGES: Record<ExpenseFailure['reason'], string> = {
  'not-understood': 'Não entendi. Pode repetir? Diga o que comprou e quanto custou.',
  'missing-amount': 'Entendi o que foi, mas não o valor. Repita dizendo quanto custou.',
  'many-amounts': 'Ouvi mais de um valor e não separei. Diga o que foi cada um, ou fale um de cada vez.',
};

const confirming = (drafts: ParsedExpense[]): Talk => ({ step: 'confirming', drafts, total: drafts.length, savedIds: [] });

function talkAbout(sentence: string): Talk {
  const intent = parseIntent(sentence);
  switch (intent.kind) {
    case 'gastos':
      return confirming(intent.expenses);
    case 'incompleto':
      return { step: 'failed', failure: intent.failure };
    case 'nao-e-gasto':
      return { step: 'not-an-expense', expense: intent.expense };
  }
}

type AddScreenProps = {
  data: SignedInData;
  /** A sentence that came from a gadget or a shortcut. It is understood, but still has to be confirmed. */
  phrase: string | null;
};

export function AddScreen({ data, phrase }: AddScreenProps) {
  const [talk, setTalk] = useState<Talk>(() => (phrase ? talkAbout(phrase) : { step: 'idle' }));

  /** Moves to the next expense said, after this one was saved or dropped. */
  function finishDraft(savedId: number | null) {
    if (talk.step !== 'confirming') return;
    const drafts = talk.drafts.slice(1);
    const ids = savedId === null ? talk.savedIds : [...talk.savedIds, savedId];

    if (drafts.length > 0) setTalk({ ...talk, drafts, savedIds: ids });
    else setTalk(ids.length > 0 ? { step: 'saved', ids } : { step: 'idle' });
  }

  const [draft] = talk.step === 'confirming' ? talk.drafts : [];
  if (talk.step === 'confirming' && draft) {
    const position = talk.total - talk.drafts.length + 1;
    return (
      <Screen title="Anotar um gasto" backTo={{ page: 'inicio' }} isDemo={data.profile.isDemo}>
        <ExpenseForm
          key={position}
          title={talk.total > 1 ? `Confira o gasto ${position} de ${talk.total}` : undefined}
          draft={draft}
          onSaved={finishDraft}
          onCancel={() => finishDraft(null)}
        />
      </Screen>
    );
  }

  const totalsOfMonths = totalsByMonth(data.expenses);
  const savedReplies =
    talk.step === 'saved'
      ? data.expenses
          .filter(({ id }) => talk.ids.includes(id))
          .flatMap((expense) => {
            const month = monthOf(expense.spentAt);
            const average = data.syncState?.averages.months[month]?.average[expense.category] ?? null;
            return replyToExpense(expense, totalsOfMonths[month]?.[expense.category] ?? 0, average);
          })
      : [];

  return (
    <Screen title="Anotar um gasto" backTo={{ page: 'inicio' }} isDemo={data.profile.isDemo}>
      {talk.step === 'saved' && (
        <>
          <Notice tone="success">{talk.ids.length === 1 ? 'Gasto salvo.' : `${talk.ids.length} gastos salvos.`}</Notice>
          {savedReplies.length > 0 && <ReplyCard reply={savedReplies} revealOnChange />}
          <a href={toHash({ page: 'inicio' })} className={buttonClasses('primary')}>
            Ver minha comparação
          </a>
        </>
      )}

      <Card title="Falar ou escrever" tone="pessego">
        <VoiceInput
          speakLabel="Falar um gasto"
          example="Comprei 2 sacos de ração por 180 reais"
          initialText={phrase ?? ''}
          onSentence={(sentence) => setTalk(talkAbout(sentence))}
        />
        {talk.step === 'failed' && <Notice tone="error">{FAILURE_MESSAGES[talk.failure.reason]}</Notice>}
        <Button
          variant="secondary"
          icon={PencilLine}
          onClick={() => setTalk(confirming([talk.step === 'failed' ? talk.failure.expense : EMPTY_EXPENSE]))}
        >
          Preencher na mão
        </Button>
      </Card>

      {talk.step === 'not-an-expense' && (
        <>
          <ReplyCard reply={NOT_AN_EXPENSE_REPLY} tone="manteiga" revealOnChange />
          {talk.expense && (
            <Button variant="secondary" icon={PencilLine} onClick={() => talk.expense && setTalk(confirming([talk.expense]))}>
              Já paguei: anotar como gasto
            </Button>
          )}
        </>
      )}
    </Screen>
  );
}

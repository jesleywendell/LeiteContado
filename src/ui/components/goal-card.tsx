import { Check, Target, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { removeGoal, saveGoal } from '../../data/repository';
import type { Bulletin } from '../../domain/bulletin';
import { formatMoney } from '../../domain/format';
import { fortnightLabel } from '../../domain/fortnight';
import type { SpokenGoal } from '../../domain/intent';
import { parseDecimal, toDecimalText } from '../../domain/numbers';
import type { Goal, GoalKind } from '../../domain/types';
import { useAction } from '../hooks/use-action';
import { Button } from './button';
import { Card } from './card';
import { ConfirmButton } from './confirm-button';
import { Field } from './field';
import { GoalMeter } from './goal-meter';
import { Notice } from './notice';

const KINDS: Record<GoalKind, { choice: string; question: string }> = {
  sobra: { choice: 'Sobrar mais dinheiro', question: 'Quanto quer que sobre na quinzena? (R$)' },
  custo: { choice: 'Baixar o custo do litro', question: 'O litro deve custar no máximo (R$)' },
};

/** Where the producer is now, so the number typed is not a guess. */
function describeStartingPoint(kind: GoalKind, bulletin: Bulletin): string | null {
  const { costPerLitre, revenue, totalExpenses, fortnightId, isClosed } = bulletin;
  if (!isClosed || costPerLitre === null) return null;

  const when = `Na quinzena de ${fortnightLabel(fortnightId)}`;
  if (kind === 'custo') return `${when}, o litro custou ${formatMoney(costPerLitre)}.`;
  const left = revenue - totalExpenses;
  return `${when}, ${left < 0 ? 'faltaram' : 'sobraram'} ${formatMoney(Math.abs(left))}.`;
}

type GoalFormProps = {
  producerId: number;
  start: SpokenGoal;
  bulletin: Bulletin;
  onSaved: () => void;
  onCancel: () => void;
};

/** Nothing becomes a goal before the producer confirms it here. */
export function GoalForm({ producerId, start, bulletin, onSaved, onCancel }: GoalFormProps) {
  const [kind, setKind] = useState<GoalKind>(start.kind ?? 'sobra');
  const [targetText, setTargetText] = useState(toDecimalText(start.target));
  const { errorMessage, run } = useAction();
  const formRef = useRef<HTMLDivElement>(null);
  const startingPoint = describeStartingPoint(kind, bulletin);

  useEffect(() => {
    formRef.current?.scrollIntoView({ block: 'center' });
  }, []);

  async function save() {
    const saved = await run(() => saveGoal({ producerId, kind, target: parseDecimal(targetText) ?? 0 }));
    if (saved) onSaved();
  }

  return (
    <div ref={formRef}>
      <Card title="Confira sua meta" tone="manteiga">
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 font-bold">O que você quer melhorar?</legend>
            {(['sobra', 'custo'] as const).map((option) => (
              <Button
                key={option}
                variant={kind === option ? 'primary' : 'secondary'}
                aria-pressed={kind === option}
                onClick={() => {
                  // The same number means something else in the other kind of goal.
                  if (option !== kind) setTargetText('');
                  setKind(option);
                }}
              >
                {KINDS[option].choice}
              </Button>
            ))}
          </fieldset>
          {startingPoint && <p>{startingPoint}</p>}
          <Field
            label={KINDS[kind].question}
            inputMode="decimal"
            className="text-3xl font-extrabold"
            value={targetText}
            onChange={(event) => setTargetText(event.target.value)}
          />
          {start.wasMonthly && kind === 'sobra' && (
            <Notice tone="info">Você falou por mês. Aqui a conta é por quinzena, então ficou a metade.</Notice>
          )}
          {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
          <Button type="submit" variant="success" icon={Check}>
            Salvar meta
          </Button>
          <Button variant="secondary" icon={X} onClick={onCancel}>
            Cancelar
          </Button>
        </form>
      </Card>
    </div>
  );
}

type GoalCardProps = {
  producerId: number;
  goal: Goal | null;
  bulletin: Bulletin;
  onEdit: (start: SpokenGoal) => void;
};

export function GoalCard({ producerId, goal, bulletin, onEdit }: GoalCardProps) {
  const { errorMessage, run } = useAction();

  if (!goal) {
    return (
      <Card title="Minha meta" tone="manteiga">
        <p>O que você quer melhorar? Escolha aqui ou fale: “quero que sobre 400 reais”.</p>
        <Button
          variant="secondary"
          icon={Target}
          onClick={() => onEdit({ kind: null, target: null, wasMonthly: false })}
        >
          Escolher uma meta
        </Button>
      </Card>
    );
  }

  return (
    <Card title="Minha meta" tone="manteiga">
      <GoalMeter goal={goal} bulletin={bulletin} />
      {bulletin.isClosed && <p>Medida na quinzena de {fortnightLabel(bulletin.fortnightId)}.</p>}
      <Button
        variant="secondary"
        icon={Target}
        onClick={() => onEdit({ kind: goal.kind, target: goal.target, wasMonthly: false })}
      >
        Mudar a meta
      </Button>
      <ConfirmButton
        label="Tirar a meta"
        question="Tirar a meta?"
        confirmLabel="Tirar"
        icon={Trash2}
        variant="danger"
        onConfirm={() => void run(() => removeGoal(producerId))}
      />
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
    </Card>
  );
}

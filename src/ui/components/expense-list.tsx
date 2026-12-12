import { Trash2 } from 'lucide-react';
import { removeExpense } from '../../data/repository';
import { formatDay, formatMoney } from '../../domain/format';
import { monthLabel, type MonthId } from '../../domain/month';
import { CATEGORY_LABELS, type Expense } from '../../domain/types';
import { useAction } from '../hooks/use-action';
import { Card } from './card';
import { ConfirmButton } from './confirm-button';
import { Notice } from './notice';

function ExpenseRow({ expense }: { expense: Expense }) {
  const { errorMessage, run } = useAction();
  const { id, item, amount, category, quantity, unit, spentAt } = expense;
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
      <div className="flex justify-end">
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
      {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
    </li>
  );
}

/** The expenses of one month, newest first. */
export function ExpenseList({ expenses, month }: { expenses: readonly Expense[]; month: MonthId }) {
  return (
    <Card title="Gastos do mês">
      {expenses.length === 0 ? (
        <p>Nenhum gasto anotado em {monthLabel(month)}.</p>
      ) : (
        <ul className="divide-y divide-tinta/10">
          {expenses.map((expense) => (
            <ExpenseRow key={expense.id} expense={expense} />
          ))}
        </ul>
      )}
    </Card>
  );
}

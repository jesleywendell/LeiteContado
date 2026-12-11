import { Check, X } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { addExpense } from '../../data/repository';
import type { ParsedExpense } from '../../domain/expense-parser';
import { toDayKey } from '../../domain/format';
import { parseDecimal, toDecimalText } from '../../domain/numbers';
import { CATEGORY_IDS, CATEGORY_LABELS, type CategoryId } from '../../domain/types';
import { useAction } from '../hooks/use-action';
import { Button } from './button';
import { Card } from './card';
import { CONTROL_CLASSES, Field } from './field';
import { Notice } from './notice';
import { Photo, PhotoPicker } from './photo';

export type ExpenseDraft = ParsedExpense & { photo: Blob | null };

export const EMPTY_DRAFT: ExpenseDraft = {
  item: '',
  quantity: null,
  unit: null,
  amount: null,
  category: 'outros',
  day: null,
  photo: null,
};

type ExpenseFormProps = {
  producerId: number;
  title?: string;
  draft: ExpenseDraft;
  onSaved: (expenseId: number) => void;
  onCancel: () => void;
};

/** Today keeps the current time; another day is stored at noon. */
function toTimestamp(day: string): number {
  const now = Date.now();
  return day === toDayKey(now) || !day ? now : new Date(`${day}T12:00`).getTime();
}

const isCategory = (value: string): value is CategoryId => (CATEGORY_IDS as readonly string[]).includes(value);

export function ExpenseForm({
  producerId,
  title = 'Confira antes de salvar',
  draft,
  onSaved,
  onCancel,
}: ExpenseFormProps) {
  const [item, setItem] = useState(draft.item);
  const [category, setCategory] = useState(draft.category);
  const [quantityText, setQuantityText] = useState(toDecimalText(draft.quantity));
  const [amountText, setAmountText] = useState(toDecimalText(draft.amount));
  const [day, setDay] = useState(() => draft.day ?? toDayKey(Date.now()));
  const [photo, setPhoto] = useState(draft.photo);
  const { errorMessage, run } = useAction();
  const categoryId = useId();

  // Braces matter: recent browsers return a Promise from scrolling, which React would call on unmount.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  async function save() {
    await run(async () =>
      onSaved(
        await addExpense({
          producerId,
          item: item.trim(),
          category,
          quantity: parseDecimal(quantityText),
          unit: draft.unit,
          amount: parseDecimal(amountText) ?? 0,
          spentAt: toTimestamp(day),
          photo,
        }),
      ),
    );
  }

  return (
    <Card title={title}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
      >
        <Field label="O que foi?" value={item} onChange={(event) => setItem(event.target.value)} />
        <Field
          label="Quanto custou? (R$)"
          inputMode="decimal"
          className="text-3xl font-extrabold"
          value={amountText}
          onChange={(event) => setAmountText(event.target.value)}
        />
        <Field
          label={draft.unit ? `Quantidade (${draft.unit})` : 'Quantidade (se quiser)'}
          inputMode="decimal"
          value={quantityText}
          onChange={(event) => setQuantityText(event.target.value)}
        />
        <div className="flex flex-col gap-1">
          <label htmlFor={categoryId} className="font-bold">
            Tipo de gasto
          </label>
          <select
            id={categoryId}
            className={CONTROL_CLASSES}
            value={category}
            onChange={(event) => {
              if (isCategory(event.target.value)) setCategory(event.target.value);
            }}
          >
            {CATEGORY_IDS.map((id) => (
              <option key={id} value={id}>
                {CATEGORY_LABELS[id]}
              </option>
            ))}
          </select>
        </div>
        <Field
          label="Quando foi?"
          type="date"
          max={toDayKey(Date.now())}
          value={day}
          onChange={(event) => setDay(event.target.value)}
        />

        {photo && <Photo photo={photo} />}
        <PhotoPicker label={photo ? 'Trocar a foto' : 'Juntar foto da nota'} onPick={setPhoto} />

        {errorMessage && <Notice tone="error">{errorMessage}</Notice>}
        <Button type="submit" variant="success" icon={Check} className="min-h-20 text-xl">
          Salvar gasto
        </Button>
        <Button variant="secondary" icon={X} onClick={onCancel}>
          Cancelar
        </Button>
      </form>
    </Card>
  );
}

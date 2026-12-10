import { useId } from 'react';
import { fortnightLabel, type FortnightId } from '../../domain/fortnight';
import { CONTROL_CLASSES } from './field';

type FortnightSelectProps = {
  options: readonly FortnightId[];
  closedIds: ReadonlySet<FortnightId>;
  value: FortnightId;
  onChange: (fortnightId: FortnightId) => void;
};

export function FortnightSelect({ options, closedIds, value, onChange }: FortnightSelectProps) {
  const id = useId();

  return (
    <div className="flex flex-col gap-1 print:hidden">
      <label htmlFor={id} className="font-bold">
        Quinzena
      </label>
      <select id={id} className={CONTROL_CLASSES} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option} value={option}>
            {fortnightLabel(option)}
            {closedIds.has(option) ? '' : ' (aberta)'}
          </option>
        ))}
      </select>
    </div>
  );
}

/** A calendar month as "2026-11". */
export type MonthId = string;

export const MONTH_ID_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

const MONTH_NAMES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

export function monthOf(timestamp: number): MonthId {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonth(id: MonthId, offset: number): MonthId {
  const [year = 0, month = 1] = id.split('-').map(Number);
  return monthOf(new Date(year, month - 1 + offset, 1).getTime());
}

/** The last `count` months up to the one of `now`, oldest first. */
export function recentMonths(now: number, count: number): MonthId[] {
  const current = monthOf(now);
  return Array.from({ length: count }, (_, index) => shiftMonth(current, index - (count - 1)));
}

/** "novembro de 2026" */
export function monthLabel(id: MonthId): string {
  const [year = 0, month = 1] = id.split('-').map(Number);
  return `${MONTH_NAMES[month - 1] ?? ''} de ${year}`;
}

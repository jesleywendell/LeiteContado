/** A pay period: "2026-11-2" is the second half of November 2026. */
export type FortnightId = string;

const SECOND_HALF_START_DAY = 16;

const MONTHS = [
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

type FortnightRange = {
  start: Date;
  /** First instant after the fortnight. */
  end: Date;
};

export function fortnightOf(timestamp: number): FortnightId {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const half = date.getDate() < SECOND_HALF_START_DAY ? 1 : 2;
  return `${date.getFullYear()}-${month}-${half}`;
}

export function fortnightRange(id: FortnightId): FortnightRange {
  const [year = 0, month = 1, half = 1] = id.split('-').map(Number);
  if (half === 1) {
    return { start: new Date(year, month - 1, 1), end: new Date(year, month - 1, SECOND_HALF_START_DAY) };
  }
  return { start: new Date(year, month - 1, SECOND_HALF_START_DAY), end: new Date(year, month, 1) };
}

export function previousFortnight(id: FortnightId): FortnightId {
  return fortnightOf(fortnightRange(id).start.getTime() - 1);
}

export function fortnightDays(id: FortnightId): number {
  const { start, end } = fortnightRange(id);
  const lastDay = new Date(end.getTime() - 1);
  return lastDay.getDate() - start.getDate() + 1;
}

export function fortnightLabel(id: FortnightId): string {
  const { start, end } = fortnightRange(id);
  const lastDay = new Date(end.getTime() - 1).getDate();
  return `${start.getDate()} a ${lastDay} de ${MONTHS[start.getMonth()] ?? ''} de ${start.getFullYear()}`;
}

const MONEY = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const DAY = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' });
const HOUR_AND_MINUTE = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

export function formatMoney(value: number): string {
  return MONEY.format(value);
}

export function formatDay(timestamp: number): string {
  return DAY.format(timestamp);
}

/** "20/11 às 10:05" */
export function formatMoment(timestamp: number): string {
  return `${formatDay(timestamp)} às ${HOUR_AND_MINUTE.format(timestamp)}`;
}

/** The value an <input type="datetime-local"> expects, in local time. */
export function toDateTimeInput(timestamp: number): string {
  const offsetMs = new Date(timestamp).getTimezoneOffset() * 60_000;
  return new Date(timestamp - offsetMs).toISOString().slice(0, 16);
}

/** The local calendar day, as YYYY-MM-DD. */
export function toDayKey(timestamp: number): string {
  return toDateTimeInput(timestamp).slice(0, 10);
}

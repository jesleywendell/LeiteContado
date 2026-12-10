import type { TankRecords } from './bulletin';
import { computeRevenue, sumLitres } from './calculations';
import { fortnightOf, type FortnightId } from './fortnight';

const AMOUNT = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
});

/** Spreadsheets run cells that start with these as formulas. */
const FORMULA_START = /^[=+\-@\t\r]/;

function toCell(text: string): string {
  const safe = FORMULA_START.test(text) ? `'${text}` : text;
  return /[;"\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

/**
 * What the association pays for the fortnight, in the format Excel in Portuguese opens
 * directly. Expenses stay out on purpose: they belong to each producer.
 */
export function buildClosingCsv(records: TankRecords, fortnightId: FortnightId): string {
  const closure = records.closures.find((candidate) => candidate.fortnightId === fortnightId);
  const price = closure?.pricePerLitre ?? records.settings.pricePerLitre;

  const rows = records.producers.flatMap((producer) => {
    const deliveries = records.deliveries.filter(
      (delivery) => delivery.producerId === producer.id && fortnightOf(delivery.deliveredAt) === fortnightId,
    );
    return deliveries.length === 0
      ? []
      : [{ name: producer.name, count: deliveries.length, litres: sumLitres(deliveries) }];
  });
  const totalLitres = sumLitres(rows);
  const totalCount = rows.reduce((total, row) => total + row.count, 0);

  const toLine = (name: string, count: number, litres: number) =>
    [
      toCell(name),
      String(count),
      AMOUNT.format(litres),
      AMOUNT.format(price),
      AMOUNT.format(computeRevenue(litres, price)),
    ].join(';');

  return [
    'Produtor;Entregas;Litros;Preço por litro (R$);Valor a receber (R$)',
    ...rows.map((row) => toLine(row.name, row.count, row.litres)),
    toLine('Total', totalCount, totalLitres),
  ].join('\r\n');
}

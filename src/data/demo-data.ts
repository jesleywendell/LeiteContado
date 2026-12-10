// Everything in this file is FICTITIOUS: the association, the people, the cows and the numbers.
import { fortnightDays, fortnightOf, fortnightRange, previousFortnight } from '../domain/fortnight';
import type { CategoryId, Closure, CowRecord, Delivery, Expense, Producer, Settings } from '../domain/types';

export const DEMO_SETTINGS: Settings = {
  associationName: 'Associação Leiteira Carnaúba Verde (fictícia)',
  pricePerLitre: 2.5,
  greenMarginRatio: 0.2,
  yellowMarginRatio: 0,
};

type DemoExpense = [day: number, item: string, quantity: number | null, unit: string | null, amount: number, category: CategoryId];

type DemoProducer = {
  name: string;
  /** Litres delivered in the last complete fortnight. */
  litres: number;
  expenses: DemoExpense[];
};

const DEMO_PRODUCERS: DemoProducer[] = [
  {
    name: 'José Bento',
    litres: 420,
    expenses: [
      [2, 'Ração', 3, 'sacos', 270, 'racao'],
      [3, 'Sal mineral', 1, 'saco', 80, 'sal-mineral'],
      [5, 'Vacina', 1, 'frasco', 60, 'sanidade'],
      [9, 'Ração', 3, 'sacos', 270, 'racao'],
      [12, 'Conta de luz', null, null, 100, 'energia'],
    ],
  },
  {
    name: 'Maria do Carmo',
    litres: 600,
    expenses: [
      [1, 'Ração', 7, 'sacos', 630, 'racao'],
      [4, 'Sal mineral', 1, 'saco', 90, 'sal-mineral'],
      [13, 'Diária de vaqueiro', 4, 'diárias', 240, 'mao-de-obra'],
    ],
  },
  {
    name: 'Raimundo Alves',
    litres: 300,
    expenses: [
      [2, 'Ração', 5, 'sacos', 450, 'racao'],
      [6, 'Veterinário', null, null, 150, 'sanidade'],
      [11, 'Conta de luz', null, null, 90, 'energia'],
    ],
  },
  {
    name: 'Francisca Lima',
    litres: 360,
    expenses: [
      [1, 'Ração', 4, 'sacos', 360, 'racao'],
      [3, 'Remédio', null, null, 180, 'sanidade'],
      [8, 'Ração', 4, 'sacos', 360, 'racao'],
      [10, 'Diesel', 16, 'litros', 100, 'energia'],
    ],
  },
  {
    name: 'Antônio Pereira',
    litres: 510,
    expenses: [
      [2, 'Farelo de milho', 7, 'sacos', 630, 'racao'],
      [5, 'Sal mineral', 1, 'saco', 80, 'sal-mineral'],
      [12, 'Diária de ajudante', 5, 'diárias', 300, 'mao-de-obra'],
    ],
  },
  {
    name: 'Luzia Moura',
    litres: 270,
    expenses: [
      [2, 'Ração', 4, 'sacos', 360, 'racao'],
      [4, 'Sal mineral', 1, 'saco', 60, 'sal-mineral'],
      [9, 'Arame', 1, 'rolo', 170, 'outros'],
    ],
  },
  {
    name: 'Sebastião Rocha',
    litres: 750,
    expenses: [
      [1, 'Ração', 10, 'sacos', 900, 'racao'],
      [7, 'Diária de vaqueiro', 6, 'diárias', 360, 'mao-de-obra'],
      [11, 'Conta de luz', null, null, 120, 'energia'],
    ],
  },
  {
    name: 'Rita Nascimento',
    litres: 240,
    expenses: [
      [2, 'Ração', 3, 'sacos', 270, 'racao'],
      [5, 'Sal mineral', 1, 'saco', 45, 'sal-mineral'],
      [8, 'Vermífugo', 3, 'doses', 135, 'sanidade'],
    ],
  },
];

const DEMO_COWS: [cowName: string, litres: number][] = [
  ['Mimosa', 3],
  ['Estrela', 8],
  ['Pintada', 6],
  ['Boneca', 5],
  ['Princesa', 6],
];

const DAILY_VARIATION = [2, -2, 1, -1, 0, 0];
const PRODUCERS_ALREADY_DELIVERED_TODAY = ['Maria do Carmo', 'Raimundo Alves', 'Antônio Pereira'];

export type DemoData = {
  producers: Producer[];
  deliveries: Omit<Delivery, 'id'>[];
  expenses: Omit<Expense, 'id'>[];
  cowRecords: Omit<CowRecord, 'id'>[];
  closures: Closure[];
};

/** Splits a total into whole daily amounts that vary a little and add up exactly. */
export function spreadLitres(total: number, days: number): number[] {
  const base = Math.floor(total / days);
  const remainder = total - base * days;
  const pairedDays = days - (days % 2);

  return Array.from({ length: days }, (_, day) => {
    const variation = day < pairedDays ? (DAILY_VARIATION[day % DAILY_VARIATION.length] ?? 0) : 0;
    return base + (day < remainder ? 1 : 0) + variation;
  });
}

function atDay(start: Date, dayNumber: number, hour: number, minute: number): number {
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() + dayNumber - 1, hour, minute).getTime();
}

/**
 * One closed fortnight, with the numbers the demo talks about, and the running one
 * filled up to now. Dates are relative to `now`, so the demo never looks stale.
 */
export function buildDemoData(now: Date): DemoData {
  const currentId = fortnightOf(now.getTime());
  const closedId = previousFortnight(currentId);
  const closedStart = fortnightRange(closedId).start;
  const closedDays = fortnightDays(closedId);
  const currentStart = fortnightRange(currentId).start;
  const today = now.getDate() - currentStart.getDate() + 1;

  const producers = DEMO_PRODUCERS.map(({ name }, index) => ({ id: index + 1, name }));

  const deliveries = DEMO_PRODUCERS.flatMap((producer, index) => {
    const producerId = index + 1;
    const daily = spreadLitres(producer.litres, closedDays);
    const delivery = (start: Date, day: number, litres: number) => ({
      producerId,
      litres,
      deliveredAt: atDay(start, day, 6, index * 5),
    });

    const closed = daily.map((litres, day) => delivery(closedStart, day + 1, litres));
    const current = daily.slice(0, today - 1).map((litres, day) => delivery(currentStart, day + 1, litres));
    if (!PRODUCERS_ALREADY_DELIVERED_TODAY.includes(producer.name)) return [...closed, ...current];

    const todays = delivery(currentStart, today, daily[0] ?? 0);
    return [...closed, ...current, { ...todays, deliveredAt: Math.min(todays.deliveredAt, now.getTime()) }];
  });

  const expenses = DEMO_PRODUCERS.flatMap((producer, index) => {
    const expense =
      (start: Date) =>
      ([day, item, quantity, unit, amount, category]: DemoExpense) => ({
        producerId: index + 1,
        item,
        quantity,
        unit,
        amount,
        category,
        spentAt: atDay(start, day, 12, 0),
        photo: null,
      });

    return [
      ...producer.expenses.map(expense(closedStart)),
      ...producer.expenses.filter(([day]) => day < today).map(expense(currentStart)),
    ];
  });

  const controlDay = new Date(atDay(closedStart, 5, 12, 0));
  const date = [controlDay.getFullYear(), controlDay.getMonth() + 1, controlDay.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
  const cowRecords = DEMO_COWS.map(([cowName, litres]) => ({ producerId: 1, date, cowName, litres, rationKg: 3 }));

  const closures = [
    {
      fortnightId: closedId,
      closedAt: fortnightRange(closedId).end.getTime(),
      pricePerLitre: DEMO_SETTINGS.pricePerLitre,
    },
  ];

  return { producers, deliveries, expenses, cowRecords, closures };
}

import type { Bulletin } from './bulletin';
import { fortnightLabel } from './fortnight';
import { formatNumber } from './format';
import { describeProgress, goalTitle } from './goal';
import { chooseTip } from './tip';
import type { Goal } from './types';

const WHOLE = new Intl.NumberFormat('pt-BR');

const STATUS_SENTENCES = {
  verde: 'Sinal verde: está sobrando dinheiro.',
  amarelo: 'Sinal amarelo: está sobrando pouco.',
  vermelho: 'Sinal vermelho: está faltando dinheiro.',
};

/** "1 real e 86 centavos", which a voice reads better than "R$ 1,86". */
export function moneyToSpeech(value: number): string {
  const totalCents = Math.round(Math.abs(value) * 100);
  const reais = Math.floor(totalCents / 100);
  const cents = totalCents % 100;

  const parts = [
    reais > 0 || cents === 0 ? `${WHOLE.format(reais)} ${reais === 1 ? 'real' : 'reais'}` : '',
    cents > 0 ? `${cents} ${cents === 1 ? 'centavo' : 'centavos'}` : '',
  ];
  return parts.filter(Boolean).join(' e ');
}

/** Rewrites every "R$ 1,86" of a sentence, so the voice says what the screen shows. */
export function speakAmounts(text: string): string {
  return text.replace(/R\$\s*([\d.]+,\d{2})/g, (_, amount: string) =>
    moneyToSpeech(Number(amount.replaceAll('.', '').replace(',', '.'))),
  );
}

/** The bulletin as short sentences, ready for a voice to read. */
export function buildSpokenBulletin(bulletin: Bulletin, producerName: string, goal: Goal | null = null): string[] {
  const { litres, revenue, totalExpenses, costPerLitre, marginPerLitre, status, fortnightId, isClosed } = bulletin;
  const firstName = producerName.split(' ')[0] ?? producerName;

  const result =
    costPerLitre === null || marginPerLitre === null || status === null
      ? []
      : [
          `Cada litro custou ${moneyToSpeech(costPerLitre)}.`,
          `${marginPerLitre < 0 ? 'Faltaram' : 'Sobraram'} ${moneyToSpeech(marginPerLitre)} por litro.`,
          STATUS_SENTENCES[status],
        ];

  return [
    `Olá, ${firstName}. Este é o boletim do leite, de ${fortnightLabel(fortnightId)}.`,
    `Você entregou ${formatNumber(litres)} litros.`,
    `${isClosed ? 'Você recebe' : 'Até agora, você tem a receber'} ${moneyToSpeech(revenue)}.`,
    `Você anotou ${moneyToSpeech(totalExpenses)} de gastos.`,
    ...result,
    ...(goal ? [`Sua meta é ${goalTitle(goal)}.`, describeProgress(goal, bulletin)].map(speakAmounts) : []),
    `Dica: ${speakAmounts(chooseTip(bulletin).text)}`,
  ];
}

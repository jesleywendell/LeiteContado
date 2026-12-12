const WHOLE = new Intl.NumberFormat('pt-BR');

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

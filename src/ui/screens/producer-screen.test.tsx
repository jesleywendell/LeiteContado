// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../data/db';
import { resetDemo } from '../../data/seed';
import { App } from '../app';

async function write(sentence: string) {
  const user = userEvent.setup();
  render(<App />);
  await user.type(await screen.findByLabelText('Ou escreva aqui'), sentence);
  await user.click(screen.getByRole('button', { name: 'Entender o que escrevi' }));
  return user;
}

describe('producer screen', () => {
  beforeEach(async () => {
    // Only the date is frozen: the database still needs real timers.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 12, 10, 0));
    await resetDemo();
    window.location.hash = '#/produtor/1';
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('saves an expense only after the confirmation screen', async () => {
    const before = await db.expenses.count();
    const user = await write('comprei 2 sacos de ração por 180 reais');

    expect(screen.getByLabelText<HTMLInputElement>('Quanto custou? (R$)').value).toBe('180');
    expect(await db.expenses.count()).toBe(before);

    await user.click(screen.getByRole('button', { name: 'Salvar gasto' }));

    expect(await screen.findByText('Gasto salvo.')).toBeDefined();
    const saved = await db.expenses.orderBy('id').last();
    expect(saved).toMatchObject({ producerId: 1, item: 'Ração', quantity: 2, amount: 180, category: 'racao' });
  });

  it('saves the expense on the day that was said', async () => {
    const user = await write('ontem comprei ração por 180 reais');

    expect(screen.getByLabelText<HTMLInputElement>('Quando foi?').value).toBe('2026-12-11');
    await user.click(screen.getByRole('button', { name: 'Salvar gasto' }));
    await screen.findByText('Gasto salvo.');

    const saved = await db.expenses.orderBy('id').last();
    expect(saved?.spentAt).toBe(new Date(2026, 11, 11, 12, 0).getTime());
  });

  it('assumes today when no day was said', async () => {
    await write('comprei ração por 180 reais');

    expect(screen.getByLabelText<HTMLInputElement>('Quando foi?').value).toBe('2026-12-12');
  });

  it('asks to repeat when it does not understand', async () => {
    await write('bom dia');

    expect(screen.getByRole('alert').textContent).toContain('Pode repetir?');
  });

  it('keeps the form open when the amount is missing', async () => {
    const user = await write('comprei ração');

    await user.click(screen.getByRole('button', { name: 'Preencher na mão' }));
    await user.click(screen.getByRole('button', { name: 'Salvar gasto' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Diga quanto custou');
  });

  it('warns that the ration got more expensive after saving', async () => {
    const user = await write('Hoje comprei cinco sacos de ração por 600 reais');
    await user.click(screen.getByRole('button', { name: 'Salvar gasto' }));

    const reply = await screen.findByRole('status', { name: 'Resposta' });

    expect(reply.textContent.replace(/\s/g, ' ')).toContain('São R$ 150,00 a mais nesta compra.');
  });

  it('checks and saves two expenses one at a time', async () => {
    const before = await db.expenses.count();
    const user = await write('gastei 600 reais de ração e 80 de combustível');

    expect(screen.getByRole('heading', { name: 'Confira o gasto 1 de 2' })).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Salvar gasto' }));
    await screen.findByRole('heading', { name: 'Confira o gasto 2 de 2' });
    expect(screen.getByLabelText<HTMLInputElement>('Quanto custou? (R$)').value).toBe('80');
    await user.click(screen.getByRole('button', { name: 'Salvar gasto' }));

    expect(await screen.findByText('2 gastos salvos.')).toBeDefined();
    expect(await db.expenses.count()).toBe(before + 2);
  });

  it('keeps the other expense when one is cancelled', async () => {
    const before = await db.expenses.count();
    const user = await write('gastei 600 reais de ração e 80 de combustível');

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await user.click(screen.getByRole('button', { name: 'Salvar gasto' }));

    expect(await screen.findByText('Gasto salvo.')).toBeDefined();
    expect(await db.expenses.count()).toBe(before + 1);
    expect((await db.expenses.orderBy('id').last())?.amount).toBe(80);
  });

  it('answers a simulation without recording anything', async () => {
    const before = await db.expenses.count();
    await write('se eu gastar mais 300 reais com ração, quanto vai sobrar?');

    const reply = screen.getByRole('status', { name: 'Resposta' });

    expect(reply.textContent.replace(/\s/g, ' ')).toContain('faltariam R$ 30,00');
    expect(await db.expenses.count()).toBe(before);
  });

  it('does not record a purchase that was not made, but lets the producer insist', async () => {
    const user = await write('vou pagar o veterinário amanhã, 150 reais');

    expect(screen.getByRole('status', { name: 'Resposta' }).textContent).toContain('não anotei');
    await user.click(screen.getByRole('button', { name: 'Já paguei: anotar como gasto' }));

    expect(screen.getByLabelText<HTMLInputElement>('Quanto custou? (R$)').value).toBe('150');
  });

  it('sets a spoken goal only after confirmation, and shows how far it is', async () => {
    const user = await write('quero que sobre 400 reais');

    expect(screen.getByLabelText<HTMLInputElement>('Quanto quer que sobre na quinzena? (R$)').value).toBe('400');
    expect(await db.goals.count()).toBe(0);

    await user.click(screen.getByRole('button', { name: 'Salvar meta' }));

    expect(await screen.findByText('Sobraram R$ 270,00. Para a meta, faltaram R$ 130,00.')).toBeDefined();
    expect(await db.goals.get(1)).toEqual({ producerId: 1, kind: 'sobra', target: 400 });
  });

  it('refuses a goal without a value', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Escolher uma meta' }));
    await user.click(screen.getByRole('button', { name: 'Salvar meta' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Diga o valor da meta');
  });

  it('reminds what was recorded last fortnight and is still missing', async () => {
    render(<App />);

    const reminder = await screen.findByText(/Antes de fechar a quinzena/);

    expect(reminder.textContent).toContain('Energia e combustível');
  });

  it('does not remind early in the fortnight', async () => {
    vi.setSystemTime(new Date(2026, 11, 3, 10, 0));
    await resetDemo();
    render(<App />);

    await screen.findByLabelText('Ou escreva aqui');

    expect(screen.queryByText(/Antes de fechar a quinzena/)).toBeNull();
  });
});

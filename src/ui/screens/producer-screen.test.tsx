// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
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
    await resetDemo();
    window.location.hash = '#/produtor/1';
  });
  afterEach(cleanup);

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
});

// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../data/db';
import { resetDemo } from '../../data/seed';
import { App } from '../app';

describe('operator screen', () => {
  beforeEach(async () => {
    await resetDemo();
    window.location.hash = '#/operador';
  });
  afterEach(cleanup);

  it('records a delivery from a written sentence after confirmation', async () => {
    const user = userEvent.setup();
    render(<App />);
    const before = await db.deliveries.count();

    await user.type(await screen.findByLabelText('Ou escreva aqui'), 'José entregou 42 litros');
    await user.click(screen.getByRole('button', { name: 'Entender o que escrevi' }));
    expect(await db.deliveries.count()).toBe(before);

    await user.click(screen.getByRole('button', { name: 'Salvar entrega' }));

    expect(await screen.findByText('Anotado: José Bento, 42 L.')).toBeDefined();
    expect(await db.deliveries.count()).toBe(before + 1);
  });

  it('refuses new milk after the fortnight is closed', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: '10' }));
    await user.click(screen.getByRole('button', { name: 'José Bento' }));
    await user.click(screen.getByRole('button', { name: 'Salvar entrega' }));
    await user.click(await screen.findByRole('button', { name: 'Fechar quinzena' }));
    await user.click(screen.getByRole('button', { name: 'Fechar' }));
    await screen.findByText(/está fechada/);

    await user.click(screen.getByRole('button', { name: '10' }));
    await user.click(screen.getByRole('button', { name: 'José Bento' }));
    await user.click(screen.getByRole('button', { name: 'Salvar entrega' }));

    expect(within(await screen.findByRole('alert')).getByText(/já foi fechada/)).toBeDefined();
  });
});

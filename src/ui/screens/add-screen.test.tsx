// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../data/db';
import { startDemo } from '../../data/demo';
import { createProfile, eraseEverything } from '../../data/repository';
import { App } from '../app';

const NOW = new Date(2026, 10, 20, 10, 0).getTime();

const amountField = () => screen.findByLabelText('Quanto custou? (R$)');

describe('recording an expense', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch')));
    await eraseEverything();
    await createProfile('Maria');
    window.location.hash = '#/anotar';
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('understands a written sentence, asks to confirm, and only then saves', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(await screen.findByLabelText('Ou escreva aqui'), 'Comprei dois sacos de ração por 180 reais');
    await user.click(screen.getByRole('button', { name: 'Entender o que escrevi' }));

    expect(await amountField()).toHaveProperty('value', '180');
    expect(await db.expenses.count()).toBe(0);

    await user.click(screen.getByRole('button', { name: 'Salvar gasto' }));

    expect(await screen.findByText('Gasto salvo.')).toBeDefined();
    expect(await db.expenses.toArray()).toMatchObject([{ amount: 180, category: 'racao' }]);
  });

  it('opens the confirmation by itself when a gadget sends the sentence, without saving anything', async () => {
    window.location.hash = `#/anotar?frase=${encodeURIComponent('Comprei sal mineral por 45 reais')}`;
    render(<App />);

    expect(await amountField()).toHaveProperty('value', '45');
    expect(await screen.findByLabelText('O que foi?')).toHaveProperty('value', 'Sal mineral');
    expect(await db.expenses.count()).toBe(0);
  });

  it('saves nothing when the producer cancels', async () => {
    const user = userEvent.setup();
    window.location.hash = `#/anotar?frase=${encodeURIComponent('Comprei sal mineral por 45 reais')}`;
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Cancelar' }));

    expect(await screen.findByLabelText('Ou escreva aqui')).toHaveProperty('value', 'Comprei sal mineral por 45 reais');
    expect(await db.expenses.count()).toBe(0);
  });

  it('tells what is missing when no value was said, and lets the producer fill it in', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(await screen.findByLabelText('Ou escreva aqui'), 'Comprei ração');
    await user.click(screen.getByRole('button', { name: 'Entender o que escrevi' }));

    expect((await screen.findByRole('alert')).textContent).toMatch(/não o valor/);
    await user.click(screen.getByRole('button', { name: 'Preencher na mão' }));
    expect(await screen.findByLabelText('O que foi?')).toHaveProperty('value', 'Ração');
  });

  it('does not record a plan, and offers to record it if it was already paid', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(await screen.findByLabelText('Ou escreva aqui'), 'Vou comprar ração por 180 reais');
    await user.click(screen.getByRole('button', { name: 'Entender o que escrevi' }));

    expect(await screen.findByText(/não parece um gasto que já foi pago/)).toBeDefined();
    expect(await db.expenses.count()).toBe(0);

    await user.click(screen.getByRole('button', { name: 'Já paguei: anotar como gasto' }));
    expect(await amountField()).toHaveProperty('value', '180');
  });

  it('refuses a value of zero and says why', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Preencher na mão' }));
    await user.type(await screen.findByLabelText('O que foi?'), 'Ração');
    await user.type(screen.getByLabelText('Quanto custou? (R$)'), '0');
    await user.click(screen.getByRole('button', { name: 'Salvar gasto' }));

    expect((await screen.findByRole('alert')).textContent).toMatch(/maior que zero/);
    expect(await db.expenses.count()).toBe(0);
  });

  it('records several expenses said at once, one confirmation each', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(
      await screen.findByLabelText('Ou escreva aqui'),
      'Comprei ração por 180 reais e sal mineral por 45 reais',
    );
    await user.click(screen.getByRole('button', { name: 'Entender o que escrevi' }));

    expect(await screen.findByText('Confira o gasto 1 de 2')).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Salvar gasto' }));
    expect(await screen.findByText('Confira o gasto 2 de 2')).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Salvar gasto' }));

    expect(await screen.findByText('2 gastos salvos.')).toBeDefined();
    expect(await db.expenses.count()).toBe(2);
  });

  it('says where the category stands this month, and what the others spent', async () => {
    const user = userEvent.setup();
    await startDemo(NOW);
    window.location.hash = '#/anotar';
    render(<App />);

    await user.type(await screen.findByLabelText('Ou escreva aqui'), 'Comprei ração por 100 reais');
    await user.click(screen.getByRole('button', { name: 'Entender o que escrevi' }));
    await user.click(await screen.findByRole('button', { name: 'Salvar gasto' }));

    expect(await screen.findByText(/Neste mês, em ração, você já gastou/)).toBeDefined();
    expect(screen.getByText(/A média dos outros produtores é/)).toBeDefined();
  });
});

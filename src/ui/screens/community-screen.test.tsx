// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db, PROFILE_ID } from '../../data/db';
import { addExpense, createProfile, eraseEverything, joinCommunity } from '../../data/repository';
import { perCategory, type CommunityAverages } from '../../domain/types';
import { App } from '../app';

const NOW = new Date(2026, 10, 20, 10, 0).getTime();

const ANSWER: CommunityAverages = {
  communityName: 'Serra Verde',
  syncedAt: NOW,
  months: { '2026-11': { others: 3, average: perCategory(() => 100) } },
};

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const fetchMock = vi.fn<typeof fetch>();

function bodySentInCall(call: number): string {
  const body = fetchMock.mock.calls[call]?.[1]?.body;
  if (typeof body !== 'string') throw new Error('the request was sent without a text body');
  return body;
}

describe('community', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    fetchMock.mockReset();
    fetchMock.mockImplementation(() => Promise.resolve(answer(ANSWER)));
    vi.stubGlobal('fetch', fetchMock);
    await eraseEverything();
    await createProfile('Maria');
    window.location.hash = '#/comunidade';
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('joins with the code as it was written on paper, and brings the averages at once', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(await screen.findByLabelText('Código da comunidade'), 'serra-2026');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('Serra Verde')).toBeDefined();
    expect((await db.profile.get(PROFILE_ID))?.communityCode).toBe('SERRA2026');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not keep a code the server does not know, and says it where it was typed', async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValue(
      answer({ error: { code: 'unknown_community', message: 'Não encontrei essa comunidade. Confira o código.' } }, 404),
    );
    render(<App />);

    await user.type(await screen.findByLabelText('Código da comunidade'), 'ERRADO123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect((await screen.findByRole('alert')).textContent).toBe('Não encontrei essa comunidade. Confira o código.');
    expect(screen.getByLabelText('Código da comunidade')).toBeDefined();
    expect((await db.profile.get(PROFILE_ID))?.communityCode).toBeNull();
  });

  it('tells what leaves the phone, and what never does', async () => {
    render(<App />);

    expect(await screen.findByText(/Só o total de cada tipo de gasto/)).toBeDefined();
    expect(screen.getByText(/Nunca saem seu nome, o que você comprou, o dia da compra nem fotos/)).toBeDefined();
  });

  it('leaves the community after asking, keeping what was recorded', async () => {
    const user = userEvent.setup();
    await joinCommunity('SERRA2026');
    await addExpense({ item: 'Ração', quantity: null, unit: null, amount: 100, category: 'racao', spentAt: NOW }, NOW);
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Sair da comunidade' }));
    await user.click(within(screen.getByRole('group', { name: /^Sair da comunidade/ })).getByRole('button', { name: 'Sair' }));

    expect(await screen.findByLabelText('Código da comunidade')).toBeDefined();
    expect((await db.profile.get(PROFILE_ID))?.communityCode).toBeNull();
    expect(await db.expenses.count()).toBe(1);
  });

  it('erases everything from the phone after asking, and goes back to the start', async () => {
    const user = userEvent.setup();
    await addExpense({ item: 'Ração', quantity: null, unit: null, amount: 100, category: 'racao', spentAt: NOW }, NOW);
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Apagar tudo deste celular' }));
    await user.click(within(screen.getByRole('group', { name: /^Apagar todos os gastos/ })).getByRole('button', { name: 'Apagar tudo' }));

    expect(await screen.findByLabelText('Seu nome')).toBeDefined();
    expect([await db.profile.count(), await db.expenses.count()]).toEqual([0, 0]);
  });
});

describe('automatic sync', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    fetchMock.mockReset();
    fetchMock.mockImplementation(() => Promise.resolve(answer(ANSWER)));
    vi.stubGlobal('fetch', fetchMock);
    await eraseEverything();
    await createProfile('Maria');
    await joinCommunity('SERRA2026');
    window.location.hash = '#/';
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('syncs by itself when the app opens with internet and never synced', async () => {
    render(<App />);

    expect(await screen.findByText(/Última sincronização: 20\/11 às 10:00/)).toBeDefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('does not ask again when nothing changed', async () => {
    const view = render(<App />);
    await screen.findByText(/Última sincronização/);
    view.unmount();

    render(<App />);
    await screen.findByText(/Tudo enviado\./);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends a new expense as soon as it is recorded', async () => {
    render(<App />);
    await screen.findByText(/Última sincronização/);

    await addExpense({ item: 'Sal', quantity: null, unit: null, amount: 40, category: 'sal-mineral', spentAt: NOW }, NOW);

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(bodySentInCall(1)).toContain('"sal-mineral":40');
  });

  it('waits for the internet, and syncs when it comes back', async () => {
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    render(<App />);
    await screen.findByText('Sem internet');
    expect(fetchMock).not.toHaveBeenCalled();

    online.mockReturnValue(true);
    window.dispatchEvent(new Event('online'));

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });
});

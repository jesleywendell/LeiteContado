// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db, SYNC_STATE_ID } from '../../data/db';
import { startDemo } from '../../data/demo';
import { createProfile, eraseEverything, joinCommunity } from '../../data/repository';
import { App } from '../app';

const NOW = new Date(2026, 10, 20, 10, 0).getTime();

/** A card is found by its title: the same words also appear in other cards. */
function cardTitled(title: string): HTMLElement {
  const card = screen.getByRole('heading', { name: title }).closest('section');
  if (!card) throw new Error(`no card titled "${title}"`);
  return card;
}

function categoryRow(label: string): HTMLElement {
  const row = within(cardTitled('Comparação de novembro de 2026'))
    .getAllByRole('listitem')
    .find((candidate) => candidate.querySelector('strong')?.textContent === label);
  if (!row) throw new Error(`no comparison row for "${label}"`);
  return row;
}

describe('home', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch')));
    await eraseEverything();
    window.location.hash = '#/';
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  describe('with the demonstration', () => {
    beforeEach(async () => {
      await startDemo(NOW);
    });

    it('compares the month with the community and points where it differs most', async () => {
      render(<App />);

      expect(await screen.findByText('Comparação de novembro de 2026')).toBeDefined();
      expect(screen.getByText(/A média dos outros 7 produtores foi/)).toBeDefined();
      expect(screen.getByText(/Sua maior diferença está em ração/)).toBeDefined();
    });

    it('writes how each category stands in words, not only in bars', async () => {
      render(<App />);
      await screen.findByText('Comparação de novembro de 2026');

      expect(within(categoryRow('Ração')).getByText(/a mais/)).toBeDefined();
      expect(within(categoryRow('Mão de obra')).getByText(/a menos/)).toBeDefined();
    });

    it('shows the expenses of the month, newest first', async () => {
      render(<App />);
      await screen.findByText('Gastos do mês');

      const items = within(cardTitled('Gastos do mês'))
        .getAllByRole('listitem')
        .map((row) => row.querySelector('strong')?.textContent);

      expect(items).toEqual(['Vermífugo', 'Farelo de soja', 'Conta de luz', 'Sal mineral', 'Ração']);
    });

    it('shows another month when it is chosen', async () => {
      const user = userEvent.setup();
      render(<App />);

      await user.selectOptions(await screen.findByLabelText('Mês'), 'outubro de 2026');

      expect(screen.getByText('Comparação de outubro de 2026')).toBeDefined();
      expect(screen.getAllByText(/^20\/10 ·/).length).toBeGreaterThan(0);
    });

    it('asks before removing an expense, and then the total follows', async () => {
      const user = userEvent.setup();
      render(<App />);
      const before = await db.expenses.count();
      expect(await screen.findByText(/^R\$\s970,00$/)).toBeDefined();

      await user.click(await screen.findByRole('button', { name: /^Apagar Ração de/ }));
      expect(await db.expenses.count()).toBe(before);
      await user.click(within(screen.getByRole('group', { name: /^Apagar Ração/ })).getByRole('button', { name: 'Apagar' }));

      await vi.waitFor(async () => expect(await db.expenses.count()).toBe(before - 1));
      expect(await screen.findByText(/^R\$\s490,00$/)).toBeDefined();
      expect(within(cardTitled('Gastos do mês')).queryByText('Ração', { selector: 'strong' })).toBeNull();
    });

    it('keeps comparing with the last averages when there is no internet, and says so', async () => {
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      render(<App />);

      expect(await screen.findByText('Sem internet')).toBeDefined();
      expect(screen.getByText('Comparação de novembro de 2026')).toBeDefined();
      expect(screen.getByRole('button', { name: 'Sincronizar agora' }).hasAttribute('disabled')).toBe(true);
    });

    it('notices when the internet comes back', async () => {
      const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      render(<App />);
      await screen.findByText('Sem internet');

      online.mockReturnValue(true);
      act(() => {
        window.dispatchEvent(new Event('online'));
      });

      expect(await screen.findByText('Com internet')).toBeDefined();
      expect(screen.getByRole('button', { name: 'Sincronizar agora' }).hasAttribute('disabled')).toBe(false);
    });

    it('says in plain words when the manual sync fails, without losing anything', async () => {
      const user = userEvent.setup();
      render(<App />);

      await user.click(await screen.findByRole('button', { name: 'Sincronizar agora' }));

      expect((await screen.findByRole('alert')).textContent).toMatch(/Não consegui falar com o servidor/);
      expect(await db.expenses.count()).toBeGreaterThan(0);
    });
  });

  describe('without the demonstration', () => {
    beforeEach(async () => {
      await createProfile('Maria');
    });

    it('invites to join a community, and still shows how much was spent', async () => {
      render(<App />);

      expect(await screen.findByRole('link', { name: 'Entrar em uma comunidade' })).toBeDefined();
      expect(screen.getByText(/Você gastou/)).toBeDefined();
      expect(screen.queryByText('Sincronização')).toBeNull();
    });

    it('explains that the first sync is what brings the comparison', async () => {
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      await joinCommunity('SERRA2026');
      render(<App />);

      expect(await screen.findByText(/depois da primeira sincronização/)).toBeDefined();
      expect(screen.getByText(/Ainda não sincronizou/)).toBeDefined();
    });

    it('explains that the average needs more producers when the month has none', async () => {
      await joinCommunity('SERRA2026');
      await db.syncState.add({
        id: SYNC_STATE_ID,
        averages: { communityName: 'Serra Verde', syncedAt: NOW, months: {} },
        sentDigest: 'x',
      });
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      render(<App />);

      expect(await screen.findByText(/pelo menos 3 outros produtores/)).toBeDefined();
    });
  });
});

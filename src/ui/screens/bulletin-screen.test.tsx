// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetDemo } from '../../data/seed';
import { App } from '../app';

describe('bulletin screen', () => {
  beforeEach(async () => {
    await resetDemo();
    window.location.hash = '#/produtor/1/boletim';
  });
  afterEach(cleanup);

  it('opens on the last payment with the numbers of José', async () => {
    render(<App />);
    const chat = await screen.findByRole('article', { name: 'Boletim em formato de conversa' });

    for (const text of ['420 L', 'R$ 1.050,00', 'R$ 780,00', 'R$ 1,86', 'R$ 0,64', 'Verde: está sobrando']) {
      expect(within(chat).getByText(text)).toBeDefined();
    }
  });

  it('switches to the printed sheet', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Ficha impressa' }));

    expect(screen.getByRole('article', { name: 'Ficha impressa' }).textContent).toContain('José Bento');
    expect(screen.getByRole('button', { name: 'Imprimir ficha' })).toBeDefined();
  });
});

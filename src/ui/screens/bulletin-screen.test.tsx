// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { saveGoal } from '../../data/repository';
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
    const summary = await screen.findByRole('article', { name: 'Boletim na tela' });

    for (const text of ['420 L', 'R$ 1.050,00', 'R$ 780,00', 'R$ 1,86', 'R$ 0,64', 'Verde: está sobrando']) {
      expect(within(summary).getByText(text)).toBeDefined();
    }
  });

  it('tells Francisca that money is missing on each litre', async () => {
    window.location.hash = '#/produtor/4/boletim';

    render(<App />);

    expect(await screen.findByText('Vermelho: está faltando')).toBeDefined();
    expect(screen.getByText('faltando em cada litro')).toBeDefined();
  });

  it('switches to the printed sheet', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Ficha impressa' }));

    expect(screen.getByRole('article', { name: 'Ficha impressa' }).textContent).toContain('José Bento');
    expect(screen.getByRole('button', { name: 'Imprimir ficha' })).toBeDefined();
  });

  it('shows the goal on screen and on the printed sheet', async () => {
    await saveGoal({ producerId: 1, kind: 'sobra', target: 400 });
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('Sobraram R$ 270,00. Para a meta, faltaram R$ 130,00.')).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Ficha impressa' }));

    expect(screen.getByRole('article', { name: 'Ficha impressa' }).textContent).toContain('Meta: sobrar');
  });
});

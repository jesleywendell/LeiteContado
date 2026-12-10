// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetDemo } from '../../data/seed';
import { App } from '../app';

describe('association panel', () => {
  beforeEach(async () => {
    await resetDemo();
    window.location.hash = '#/painel';
  });
  afterEach(cleanup);

  it('summarizes the last payment without naming producers', async () => {
    render(<App />);

    expect(await screen.findByText('3.450 L')).toBeDefined();
    expect(screen.getByText('5 produtores')).toBeDefined();
    expect(screen.getByText('1 produtor')).toBeDefined();
    expect(screen.queryByText(/José/)).toBeNull();
  });

  it('refuses a price of zero', async () => {
    const user = userEvent.setup();
    render(<App />);

    const price = await screen.findByLabelText('Preço do litro (R$)');
    await user.clear(price);
    await user.type(price, '0');
    await user.click(screen.getByRole('button', { name: 'Salvar ajustes' }));

    expect((await screen.findByRole('alert')).textContent).toContain('maior que zero');
  });
});

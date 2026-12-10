// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../data/db';
import { resetDemo } from '../../data/seed';
import { App } from '../app';

describe('control day screen', () => {
  beforeEach(async () => {
    await resetDemo();
    window.location.hash = '#/produtor/1/vacas';
  });
  afterEach(cleanup);

  it('records each cow, corrects a repeated name and gives one tip', async () => {
    const user = userEvent.setup();
    render(<App />);
    const before = await db.cowRecords.count();
    const field = await screen.findByLabelText('Ou escreva aqui');
    const write = async (sentence: string) => {
      await user.clear(field);
      await user.type(field, sentence);
      await user.click(screen.getByRole('button', { name: 'Entender o que escrevi' }));
    };

    await write('Mimosa 4 litros e 3 quilos, Estrela 8 litros e 3 quilos, Pintada 7 litros e 3 quilos');
    await write('Mimosa, 3 litros');

    expect(await screen.findByText(/A Mimosa deu 3 L e come a mesma ração/)).toBeDefined();
    expect(await db.cowRecords.count()).toBe(before + 3);
  });
});

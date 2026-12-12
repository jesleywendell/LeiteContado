// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { db, PROFILE_ID } from '../../data/db';
import { eraseEverything } from '../../data/repository';
import { App } from '../app';

describe('first use', () => {
  beforeEach(async () => {
    await eraseEverything();
    window.location.hash = '#/';
  });
  afterEach(cleanup);

  it('asks only for a name, and opens the home without a community', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(await screen.findByLabelText('Seu nome'), 'Maria das Dores');
    await user.click(screen.getByRole('button', { name: 'Começar' }));

    expect(await screen.findByText('Olá, Maria das Dores')).toBeDefined();
    expect(await db.profile.get(PROFILE_ID)).toMatchObject({ name: 'Maria das Dores', communityCode: null });
  });

  it('says what is wrong when the name is missing', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Começar' }));

    expect((await screen.findByRole('alert')).textContent).toContain('Escreva seu nome');
    expect(await db.profile.count()).toBe(0);
  });

  it('shows the demonstration marked as fictitious', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Ver com dados de demonstração' }));

    expect(await screen.findByText('Olá, José Bento')).toBeDefined();
    expect(screen.getByText('Dados de demonstração')).toBeDefined();
  });
});

// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VoiceInput } from './voice-input';

/** Stands in for the browser: the test decides which events each session fires. */
class FakeRecognition {
  static sessions: FakeRecognition[] = [];
  onresult: ((event: { results: unknown }) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  interimResults = false;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn();

  constructor() {
    FakeRecognition.sessions.push(this);
  }

  /** `isFinal: false` is a guess the browser may still change while the person talks. */
  hear(transcript: string, { isFinal = true } = {}) {
    const result = Object.assign([{ transcript }], { isFinal });
    act(() => this.onresult?.({ results: [result] }));
  }

  end() {
    act(() => this.onend?.());
  }
}

function speak(): FakeRecognition {
  fireEvent.click(screen.getByRole('button', { name: 'Falar um gasto' }));
  const session = FakeRecognition.sessions.at(-1);
  if (!session) throw new Error('no recognition session was started');
  return session;
}

const renderInput = (onSentence = vi.fn()) =>
  render(<VoiceInput speakLabel="Falar um gasto" example="Ração, 180 reais" onSentence={onSentence} />);

describe('VoiceInput microphone', () => {
  beforeEach(() => {
    FakeRecognition.sessions = [];
    vi.stubGlobal('isSecureContext', true);
    vi.stubGlobal('SpeechRecognition', FakeRecognition);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('closes the session cleanly when the answer replaces the microphone, and listens again', () => {
    const onSentence = vi.fn();
    const first = renderInput(onSentence);
    const session = speak();

    session.hear('ração 180 reais');
    first.unmount();

    expect(onSentence).toHaveBeenCalledWith('ração 180 reais');
    expect(session.stop).toHaveBeenCalled();
    expect(session.abort).not.toHaveBeenCalled();

    renderInput(onSentence);
    speak().hear('sal 40 reais');

    expect(onSentence).toHaveBeenLastCalledWith('sal 40 reais');
  });

  it('shows the words while the person is still talking', () => {
    const onSentence = vi.fn();
    renderInput(onSentence);

    const session = speak();
    session.hear('ração 180', { isFinal: false });

    expect(session.interimResults).toBe(true);
    expect(screen.getByText('“ração 180”')).toBeTruthy();
    expect(onSentence).not.toHaveBeenCalled();
  });

  it('uses what was heard when the session ends before the browser settles on a sentence', () => {
    const onSentence = vi.fn();
    renderInput(onSentence);
    const session = speak();

    session.hear('ração 180 reais', { isFinal: false });
    fireEvent.click(screen.getByRole('button', { name: /Ouvindo/ }));
    session.end();

    expect(onSentence).toHaveBeenCalledExactlyOnceWith('ração 180 reais');
    expect(screen.queryByText('Não ouvi nada. Aperte e fale de novo.')).toBeNull();
  });

  it('drops what was heard when the screen is left in the middle of a sentence', () => {
    const onSentence = vi.fn();
    const view = renderInput(onSentence);
    const session = speak();

    session.hear('Mimosa 3', { isFinal: false });
    view.unmount();
    session.end();

    expect(onSentence).not.toHaveBeenCalled();
  });

  it('aborts when the screen is left while still listening', () => {
    const view = renderInput();
    const session = speak();

    view.unmount();

    expect(session.abort).toHaveBeenCalled();
  });

  it('says so when the browser gives up without an answer', () => {
    renderInput();
    const session = speak();

    act(() => {
      session.onerror?.({ error: 'aborted' });
      session.onend?.();
    });

    expect(screen.getByText('Não consegui ouvir. Tente de novo ou escreva.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Falar um gasto' })).toBeTruthy();
  });

  it('says nothing was heard when stopping brings no answer', () => {
    renderInput();
    const session = speak();

    fireEvent.click(screen.getByRole('button', { name: /Ouvindo/ }));
    act(() => session.onend?.());

    expect(screen.getByText('Não ouvi nada. Aperte e fale de novo.')).toBeTruthy();
  });

  it('listens even when the browser says there is no internet, since some devices understand speech on their own', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    renderInput();

    const session = speak();

    expect(session.start).toHaveBeenCalled();
  });

  it('points to typing and to the keyboard microphone when the browser needed internet to understand', () => {
    renderInput();
    const session = speak();

    act(() => {
      session.onerror?.({ error: 'network' });
      session.onend?.();
    });

    expect(screen.getByText(/precisou de internet.*microfone do teclado/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Falar um gasto' })).toBeTruthy();
  });

  it('starts with the sentence that a shortcut or a gadget sent', () => {
    render(
      <VoiceInput
        speakLabel="Falar um gasto"
        example="Ração, 180 reais"
        initialText="Comprei sal por 45 reais"
        onSentence={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Ou escreva aqui')).toHaveProperty('value', 'Comprei sal por 45 reais');
  });
});

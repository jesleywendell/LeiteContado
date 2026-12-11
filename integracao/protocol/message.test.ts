import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parsePhraseMessage, parseRelayedPhrase } from './message.ts';

const valid = {
  version: 1,
  id: '3F2504E0-4F89-41D3-9A0C-0305E82C3301',
  text: '  quero que sobre 400 reais  ',
  spokenAt: '2026-12-11T10:00:00-03:00',
  recognizer: 'watch-dictation',
};

describe('phrase message', () => {
  test('accepts a phrase with no target and tidies it', () => {
    const parsed = parsePhraseMessage(valid);
    assert.ok(parsed.ok);
    assert.equal(parsed.value.text, 'quero que sobre 400 reais');
    assert.equal(parsed.value.id, '3f2504e0-4f89-41d3-9a0c-0305e82c3301');
    assert.equal(parsed.value.target, null);
  });

  test('says what is wrong', () => {
    assert.deepEqual(parsePhraseMessage([]), { ok: false, error: 'body must be a JSON object' });
    assert.equal(parsePhraseMessage({ ...valid, spokenAt: 'ontem' }).ok, false);
    assert.equal(parsePhraseMessage({ ...valid, recognizer: 'siri' }).ok, false);
  });

  test('a relayed phrase needs its sequence', () => {
    assert.equal(parseRelayedPhrase(valid).ok, false);
    assert.ok(parseRelayedPhrase({ ...valid, sequence: 3, receivedAt: '2026-12-11T13:00:01Z' }).ok);
  });
});

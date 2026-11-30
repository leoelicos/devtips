import { describe, expect, it } from 'vitest';
import {
  clean,
  cleanMultiline,
  isBot,
  isUuid,
  LIMITS,
  MESSAGES,
  parseFeedback,
  parseTip,
  sanitiseErrorMap,
} from '~/lib/validation';

const goodTip = { username: 'Leo Wong', topic: 'ux', tip: 'Use kebab-case for CSS class names!' };

describe('parseTip', () => {
  it('accepts a valid tip and normalises whitespace', () => {
    const result = parseTip({ ...goodTip, username: '  Leo   Wong ' });
    expect(result).toEqual({
      ok: true,
      value: { username: 'Leo Wong', topic: 'ux', body: goodTip.tip },
    });
  });

  it('keeps the original messages for the README examples', () => {
    // "Tip: Use kebab-case for CSS! User: Leo" from the 2022 README.
    const result = parseTip({ username: 'Leo', topic: 'UX', tip: 'Use kebab-case for CSS!' });
    expect(result).toEqual({ ok: false, errors: { username: MESSAGES.usernameShort } });
    const short = parseTip({ username: 'Leonard', topic: 'ux', tip: 'Too short' });
    expect(short).toEqual({ ok: false, errors: { tip: 'Tip must be at least 15 characters' } });
  });

  it('accepts topic labels in any case', () => {
    const result = parseTip({ ...goodTip, topic: 'Accessibility' });
    expect(result.ok && result.value.topic).toBe('a11y');
  });

  it('reports every failing field at once', () => {
    expect(parseTip({ username: '', topic: 'cooking', tip: '' })).toEqual({
      ok: false,
      errors: { username: MESSAGES.usernameShort, topic: MESSAGES.topic, tip: MESSAGES.tipShort },
    });
  });

  it('enforces upper limits and counts characters, not UTF-16 units', () => {
    const long = parseTip({ ...goodTip, tip: 'x'.repeat(LIMITS.tipMax + 1) });
    expect(long).toEqual({ ok: false, errors: { tip: MESSAGES.tipLong } });
    const emoji = parseTip({ ...goodTip, tip: '🚀'.repeat(LIMITS.tipMin) });
    expect(emoji.ok).toBe(true);
    const name = parseTip({ ...goodTip, username: 'n'.repeat(LIMITS.usernameMax + 1) });
    expect(name).toEqual({ ok: false, errors: { username: MESSAGES.usernameLong } });
  });

  it('ignores non-string input', () => {
    expect(parseTip({ username: 1234, topic: ['ux'], tip: { a: 1 } }).ok).toBe(false);
  });
});

describe('parseFeedback', () => {
  it('accepts feedback with or without an email', () => {
    expect(parseFeedback({ kind: 'idea', message: 'Add a dark mode please' })).toEqual({
      ok: true,
      value: { kind: 'idea', message: 'Add a dark mode please', email: null },
    });
    const withEmail = parseFeedback({
      kind: 'bug',
      message: 'Button is broken',
      email: ' a@b.co ',
    });
    expect(withEmail.ok && withEmail.value.email).toBe('a@b.co');
  });

  it('rejects bad kinds, short messages and malformed emails', () => {
    expect(parseFeedback({ kind: 'rant', message: 'short', email: 'nope' })).toEqual({
      ok: false,
      errors: { kind: MESSAGES.kind, message: MESSAGES.messageShort, email: MESSAGES.email },
    });
  });
});

describe('helpers', () => {
  it('clean collapses whitespace; cleanMultiline keeps up to one blank line', () => {
    expect(clean('  a \n\t b ')).toBe('a b');
    expect(cleanMultiline('a  b\r\n\r\n\r\n\r\nc ')).toBe('a b\n\nc');
    expect(clean(undefined)).toBe('');
  });

  it('isBot detects a filled honeypot', () => {
    expect(isBot({ website: 'http://spam' })).toBe(true);
    expect(isBot({ website: '' })).toBe(false);
    expect(isBot({})).toBe(false);
  });

  it('sanitiseErrorMap trims, caps and drops empties', () => {
    expect(
      sanitiseErrorMap({ 'tip:': 'Too short', topic: '', 'bad key!': 'x'.repeat(500) }),
    ).toEqual({ tip: 'Too short', badkey: 'x'.repeat(120) });
    expect(sanitiseErrorMap(null)).toBeNull();
    expect(sanitiseErrorMap(['a'])).toBeNull();
    expect(sanitiseErrorMap({ topic: '' })).toBeNull();
  });

  it('isUuid', () => {
    expect(isUuid('3fe5d166-2f9e-4e3d-87a7-25a561207c6c')).toBe(true);
    expect(isUuid('nope')).toBe(false);
    expect(isUuid(42)).toBe(false);
  });
});

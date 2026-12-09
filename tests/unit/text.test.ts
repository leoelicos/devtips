import { describe, expect, it } from 'vitest';
import { formatDate, hue, initials, plural, safeRedirect, timeAgo } from '~/lib/text';
import { isTopic, parseTopic, topicLabel, TOPICS } from '~/lib/topics';

describe('text helpers', () => {
  it('initials', () => {
    expect(initials('Sarah Connor')).toBe('SC');
    expect(initials('CoolGuy1')).toBe('CG');
    expect(initials('j')).toBe('J');
    expect(initials('Leo!')).toBe('L');
    expect(initials('mei_lin')).toBe('ML');
    expect(initials('!!!')).toBe('?');
  });

  it('hue is stable and in range', () => {
    expect(hue('Leo')).toBe(hue('Leo'));
    for (const name of ['a', 'Leo Wong', 'CoolGuy1', '🚀']) {
      expect(hue(name)).toBeGreaterThanOrEqual(0);
      expect(hue(name)).toBeLessThan(360);
    }
  });

  it('timeAgo', () => {
    const now = Date.UTC(2026, 11, 1);
    expect(timeAgo(new Date(now - 10_000), now)).toBe('just now');
    expect(timeAgo(new Date(now - 5 * 60_000), now)).toBe('5 minutes ago');
    expect(timeAgo(new Date(now - 86_400_000), now)).toBe('yesterday');
    expect(timeAgo(new Date(now - 3 * 365 * 86_400_000), now)).toBe('3 years ago');
  });

  it('formatDate uses Sydney time', () => {
    expect(formatDate('2022-05-25T13:49:00Z')).toMatch(/25 May 2022, 11:49\spm/);
  });

  it('safeRedirect only allows same-site paths', () => {
    expect(safeRedirect('/feedback?sent=1')).toBe('/feedback?sent=1');
    expect(safeRedirect('//evil.com')).toBe('/');
    expect(safeRedirect('https://evil.com')).toBe('/');
    expect(safeRedirect('/\\evil')).toBe('/');
    expect(safeRedirect(null, '/x')).toBe('/x');
  });

  it('plural', () => {
    expect(plural(1, 'tip')).toBe('1 tip');
    expect(plural(1200, 'tip')).toBe('1,200 tips');
    expect(plural(2, 'entry', 'entries')).toBe('2 entries');
  });
});

describe('topics', () => {
  it('has unique slugs and labels', () => {
    expect(new Set(TOPICS.map((t) => t.slug)).size).toBe(TOPICS.length);
    expect(new Set(TOPICS.map((t) => t.label)).size).toBe(TOPICS.length);
  });

  it('keeps the original UX and UI topics', () => {
    expect(isTopic('ux')).toBe(true);
    expect(isTopic('ui')).toBe(true);
    expect(topicLabel('ux')).toBe('UX');
  });

  it('parseTopic accepts slugs and labels', () => {
    expect(parseTopic('UX')).toBe('ux');
    expect(parseTopic(' typescript ')).toBe('ts');
    expect(parseTopic('cooking')).toBeNull();
    expect(parseTopic(3)).toBeNull();
    expect(topicLabel('unknown')).toBe('unknown');
  });
});

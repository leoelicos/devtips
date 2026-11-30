import type { TopicSlug } from './topics';

export interface SeedTip {
  username: string;
  topic: TopicSlug;
  body: string;
  /** ISO date the tip was shared. */
  at: string;
}

/**
 * The first four are the original 2022 tips from db/tips.json (lightly
 * punctuated). The rest are a curated starter set so the board isn't empty.
 */
export const seedTips: SeedTip[] = [
  { username: 'j', topic: 'ux', body: "Don't use Comic Sans.", at: '2022-05-20T01:00:00Z' },
  {
    username: 'Sarah',
    topic: 'ui',
    body: 'Make your application accessible by adding alt properties to elements.',
    at: '2022-05-21T02:30:00Z',
  },
  {
    username: 'CoolGuy1',
    topic: 'ux',
    body: "Don't use three different fonts on the same page.",
    at: '2022-05-22T04:10:00Z',
  },
  { username: 'Leo!', topic: 'ux', body: "Don't use serif fonts.", at: '2022-05-25T13:49:00Z' },
  {
    username: 'Priya',
    topic: 'a11y',
    body: 'Every input needs a visible <label>. Placeholder text disappears the moment someone starts typing, and screen readers may skip it.',
    at: '2023-02-03T22:15:00Z',
  },
  {
    username: 'Marcus',
    topic: 'css',
    body: 'Reach for gap on flex and grid containers instead of margins on children. No more :last-child hacks.',
    at: '2023-04-11T06:40:00Z',
  },
  {
    username: 'Aiko',
    topic: 'js',
    body: 'Use AbortController to cancel stale fetches when a search box changes. It stops slow responses overwriting fresh ones.',
    at: '2023-08-19T09:05:00Z',
  },
  {
    username: 'Dev Dana',
    topic: 'ts',
    body: 'Turn on noUncheckedIndexedAccess. array[0] becomes T | undefined, which is what it really is.',
    at: '2024-01-07T03:20:00Z',
  },
  {
    username: 'Tomasz',
    topic: 'testing',
    body: 'Query by role and accessible name in UI tests. If the test cannot find the button, neither can a screen reader user.',
    at: '2024-03-28T23:55:00Z',
  },
  {
    username: 'Nadia',
    topic: 'git',
    body: 'Write commit messages that finish the sentence "If applied, this commit will…". Future you will search for them.',
    at: '2024-06-14T05:30:00Z',
  },
  {
    username: 'Kofi',
    topic: 'perf',
    body: 'Set width and height on images so the browser reserves space. It removes most layout shift for free.',
    at: '2024-09-02T07:45:00Z',
  },
  {
    username: 'Elena',
    topic: 'career',
    body: 'Keep a brag document: one line a week about what you shipped or unblocked. Reviews and CVs write themselves.',
    at: '2024-11-21T10:10:00Z',
  },
  {
    username: 'Rafael',
    topic: 'ux',
    body: 'Write error messages that say what happened and how to fix it. "Invalid input" helps nobody.',
    at: '2025-02-09T00:25:00Z',
  },
  {
    username: 'Mei Lin',
    topic: 'ui',
    body: 'Pick one spacing scale (4, 8, 12, 16, 24, 32…) and stick to it. Consistent rhythm looks designed even without a designer.',
    at: '2025-04-30T04:00:00Z',
  },
  {
    username: 'Oliver',
    topic: 'a11y',
    body: 'Never remove focus outlines without replacing them. Style :focus-visible so keyboard users can always see where they are.',
    at: '2025-07-16T08:35:00Z',
  },
  {
    username: 'Sana',
    topic: 'css',
    body: 'clamp() gives you fluid type in one line: font-size: clamp(1rem, 0.9rem + 0.5vw, 1.25rem).',
    at: '2025-09-05T11:50:00Z',
  },
  {
    username: 'Grace',
    topic: 'js',
    body: 'structuredClone() deep-copies objects, Maps, Dates and more. Retire JSON.parse(JSON.stringify(x)).',
    at: '2025-11-12T02:05:00Z',
  },
  {
    username: 'Hamza',
    topic: 'testing',
    body: 'When a bug is reported, write the failing test first. It proves the fix and stops the bug coming back.',
    at: '2026-02-18T06:15:00Z',
  },
  {
    username: 'Ingrid',
    topic: 'perf',
    body: 'Measure before you optimise. A Lighthouse run or the Performance panel beats guessing every time.',
    at: '2026-06-23T09:30:00Z',
  },
  {
    username: 'Leo Wong',
    topic: 'career',
    body: 'Rebuild an old project every few years. You will be surprised how much you have learned, and it makes a great portfolio story.',
    at: '2026-11-30T12:00:00Z',
  },
];

/** The two entries from the original db/diagnostics.json. */
export const seedDiagnostics: { form: string; errors: Record<string, string>; at: string }[] = [
  {
    form: 'tip',
    errors: { tip: 'Tip must be at least 15 characters long' },
    at: new Date(1616087196372).toISOString(),
  },
  {
    form: 'tip',
    errors: { username: 'Invalid username!' },
    at: new Date(1653486562679).toISOString(),
  },
];

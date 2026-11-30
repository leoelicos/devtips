/** The topics a tip can be filed under. The original app only had UX and UI. */
export const TOPICS = [
  { slug: 'ux', label: 'UX', blurb: 'Flows, copy and how things feel' },
  { slug: 'ui', label: 'UI', blurb: 'Layout, type, colour and components' },
  { slug: 'a11y', label: 'Accessibility', blurb: 'Building for everyone' },
  { slug: 'css', label: 'CSS', blurb: 'Styling and layout tricks' },
  { slug: 'js', label: 'JavaScript', blurb: 'The language and the browser' },
  { slug: 'ts', label: 'TypeScript', blurb: 'Types that pull their weight' },
  { slug: 'testing', label: 'Testing', blurb: 'Confidence without the pain' },
  { slug: 'git', label: 'Git', blurb: 'History, branches and reviews' },
  { slug: 'perf', label: 'Performance', blurb: 'Fast pages and lean bundles' },
  { slug: 'career', label: 'Career', blurb: 'Habits, learning and teamwork' },
] as const;

export type TopicSlug = (typeof TOPICS)[number]['slug'];

const BY_SLUG = new Map<string, (typeof TOPICS)[number]>(TOPICS.map((t) => [t.slug, t]));

export function isTopic(value: unknown): value is TopicSlug {
  return typeof value === 'string' && BY_SLUG.has(value);
}

export function topicLabel(slug: string): string {
  return BY_SLUG.get(slug)?.label ?? slug;
}

/** Accepts a slug or a label in any case ("UX", "ux", "Accessibility"). */
export function parseTopic(value: unknown): TopicSlug | null {
  if (typeof value !== 'string') return null;
  const v = value.trim().toLowerCase();
  if (isTopic(v)) return v;
  const match = TOPICS.find((t) => t.label.toLowerCase() === v);
  return match ? match.slug : null;
}

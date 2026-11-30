export const SITE = 'DevTips';
export const TAGLINE = 'Practical advice from other developers.';

export function pageTitle(title?: string): string {
  return title ? `${title} · ${SITE}` : `${SITE} · ${TAGLINE}`;
}

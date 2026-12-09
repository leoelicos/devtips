/** Up to two initials for an avatar: "Sarah Connor" -> "SC", "CoolGuy1" -> "CG", "j" -> "J". */
export function initials(name: string): string {
  const words = name
    .trim()
    .split(/[\s_.-]+/)
    .filter(Boolean);
  if (words.length >= 2) return ((words[0]?.[0] ?? '') + (words[1]?.[0] ?? '')).toUpperCase();
  const word = words[0] ?? '';
  const caps = word.replace(/[^A-Z]/g, '');
  if (caps.length >= 2) return caps.slice(0, 2);
  const letters = word.replace(/[^\p{L}\p{N}]/gu, '');
  return letters.slice(0, 1).toUpperCase() || '?';
}

/** Stable hue (0-359) per name so each person keeps their avatar colour. */
export function hue(name: string): number {
  let h = 0;
  for (const ch of name) h = (h * 31 + (ch.codePointAt(0) ?? 0)) % 360;
  return h;
}

export function timeAgo(date: Date | string, now = Date.now()): string {
  const seconds = Math.max(0, Math.round((now - new Date(date).getTime()) / 1000));
  if (seconds < 45) return 'just now';
  const units: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, 'minute'],
    [3600, 'hour'],
    [86_400, 'day'],
    [2_592_000, 'month'],
    [31_536_000, 'year'],
  ];
  const fmt = new Intl.RelativeTimeFormat('en-AU', { numeric: 'auto' });
  let chosen: [number, Intl.RelativeTimeFormatUnit] = [60, 'minute'];
  for (const unit of units) if (seconds >= unit[0]) chosen = unit;
  return fmt.format(-Math.round(seconds / chosen[0]), chosen[1]);
}

/** "12 Mar 2023, 2:05 pm" in Sydney time, the same on server and client. */
export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat('en-AU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Australia/Sydney',
  }).format(new Date(date));
}

/** Only allow same-site relative paths, never `//evil.com` or absolute URLs. */
export function safeRedirect(to: string | null | undefined, fallback = '/'): string {
  if (!to || !to.startsWith('/') || to.startsWith('//') || to.startsWith('/\\')) return fallback;
  return to;
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n.toLocaleString('en-AU')} ${n === 1 ? one : many}`;
}

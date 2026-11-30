import { parseTopic, type TopicSlug } from './topics';

export const LIMITS = {
  usernameMin: 4,
  usernameMax: 40,
  tipMin: 15,
  tipMax: 400,
  messageMin: 10,
  messageMax: 1000,
  emailMax: 254,
} as const;

/** The original app's messages, kept word for word where they existed. */
export const MESSAGES = {
  usernameShort: `Invalid username! Min. ${LIMITS.usernameMin} characters`,
  usernameLong: `Username must be ${LIMITS.usernameMax} characters or fewer`,
  topic: 'Choose a topic from the list',
  tipShort: `Tip must be at least ${LIMITS.tipMin} characters`,
  tipLong: `Tip must be ${LIMITS.tipMax} characters or fewer`,
  duplicate: 'That exact tip is already on the board',
  kind: 'Choose what kind of feedback this is',
  messageShort: `Feedback must be at least ${LIMITS.messageMin} characters`,
  messageLong: `Feedback must be ${LIMITS.messageMax} characters or fewer`,
  email: 'Enter an email like name@example.com, or leave it blank',
} as const;

export const FEEDBACK_KINDS = [
  { value: 'praise', label: 'Praise' },
  { value: 'idea', label: 'Idea' },
  { value: 'bug', label: 'Bug' },
  { value: 'complaint', label: 'Complaint' },
] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number]['value'];

export type TipField = 'username' | 'topic' | 'tip';
export type FeedbackField = 'kind' | 'message' | 'email';
export type FieldErrors<F extends string> = Partial<Record<F, string>>;

export type Parsed<T, F extends string> =
  | { ok: true; value: T }
  | { ok: false; errors: FieldErrors<F> };

export interface NewTip {
  username: string;
  topic: TopicSlug;
  body: string;
}

export interface NewFeedback {
  kind: FeedbackKind;
  message: string;
  email: string | null;
}

/** Collapses runs of whitespace and trims. Counts characters, not UTF-16 units. */
export function clean(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

/** Like `clean` but keeps line breaks (max two in a row) for multi-line text. */
export function cleanMultiline(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[^\S\n]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export const length = (s: string) => [...s].length;

export function parseTip(input: Record<string, unknown>): Parsed<NewTip, TipField> {
  const errors: FieldErrors<TipField> = {};
  const username = clean(input.username);
  const body = cleanMultiline(input.tip);
  const topic = parseTopic(input.topic);

  if (length(username) < LIMITS.usernameMin) errors.username = MESSAGES.usernameShort;
  else if (length(username) > LIMITS.usernameMax) errors.username = MESSAGES.usernameLong;
  if (!topic) errors.topic = MESSAGES.topic;
  if (length(body) < LIMITS.tipMin) errors.tip = MESSAGES.tipShort;
  else if (length(body) > LIMITS.tipMax) errors.tip = MESSAGES.tipLong;

  if (Object.keys(errors).length || !topic) return { ok: false, errors };
  return { ok: true, value: { username, topic, body } };
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function parseFeedback(input: Record<string, unknown>): Parsed<NewFeedback, FeedbackField> {
  const errors: FieldErrors<FeedbackField> = {};
  const kind = FEEDBACK_KINDS.find((k) => k.value === input.kind)?.value;
  const message = cleanMultiline(input.message);
  const email = clean(input.email);

  if (!kind) errors.kind = MESSAGES.kind;
  if (length(message) < LIMITS.messageMin) errors.message = MESSAGES.messageShort;
  else if (length(message) > LIMITS.messageMax) errors.message = MESSAGES.messageLong;
  if (email && (email.length > LIMITS.emailMax || !EMAIL.test(email)))
    errors.email = MESSAGES.email;

  if (Object.keys(errors).length || !kind) return { ok: false, errors };
  return { ok: true, value: { kind, message, email: email || null } };
}

/** Honeypot: real people never see or fill the `website` field. */
export function isBot(input: Record<string, unknown>): boolean {
  return typeof input.website === 'string' && input.website.trim() !== '';
}

/**
 * Sanitises an `errors` object posted to the legacy /api/diagnostics endpoint:
 * at most 10 string fields, keys and values trimmed and capped, empties dropped.
 */
export function sanitiseErrorMap(value: unknown): Record<string, string> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const out: Record<string, string> = {};
  for (const [rawKey, rawValue] of Object.entries(value).slice(0, 10)) {
    const key = clean(rawKey)
      .replace(/[^\w-]/g, '')
      .slice(0, 32);
    const message = clean(rawValue).slice(0, 120);
    if (key && message) out[key] = message;
  }
  return Object.keys(out).length ? out : null;
}

export function isUuid(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

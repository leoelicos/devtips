import { sql } from 'drizzle-orm';
import { check, index, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

/** A tip shared on the board. `topic` is a slug from `topics.ts`. The 4-character
 * username minimum is enforced in validation, not here, so the original 2022 tips
 * (one by "j") still fit. */
export const tips = pgTable(
  'tips',
  {
    id: uuid().primaryKey().defaultRandom(),
    username: text().notNull(),
    topic: text().notNull(),
    body: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('tips_created_idx').on(t.createdAt),
    index('tips_topic_idx').on(t.topic),
    check('tips_username_len', sql`char_length(${t.username}) between 1 and 40`),
    check('tips_body_len', sql`char_length(${t.body}) between 15 and 400`),
  ],
);

/** Private feedback about the site. The email (optional) is never shown publicly. */
export const feedback = pgTable(
  'feedback',
  {
    id: uuid().primaryKey().defaultRandom(),
    kind: text().notNull(),
    message: text().notNull(),
    email: text(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check('feedback_message_len', sql`char_length(${t.message}) between 10 and 1000`)],
);

/**
 * One row per rejected form submission: which form, and the validation message
 * for each failing field. Only our own fixed messages are stored, never what the
 * person typed, so the log is safe to show publicly.
 */
export const diagnostics = pgTable(
  'diagnostics',
  {
    id: uuid().primaryKey().defaultRandom(),
    form: text().notNull(),
    errors: jsonb().$type<Record<string, string>>().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('diagnostics_created_idx').on(t.createdAt)],
);

export type Tip = typeof tips.$inferSelect;
export type Diagnostic = typeof diagnostics.$inferSelect;

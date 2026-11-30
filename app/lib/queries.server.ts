import { and, count, desc, asc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import type { Database } from './db-types';
import { diagnostics, feedback, tips, type Tip } from './schema';
import { isTopic, TOPICS, type TopicSlug } from './topics';
import { MESSAGES, type NewFeedback, type NewTip } from './validation';

export type Sort = 'new' | 'old';

export interface TipQuery {
  q?: string | undefined;
  topic?: string | undefined;
  sort?: Sort | undefined;
  limit?: number | undefined;
}

/** Escapes LIKE wildcards so a search for "100%" matches literally. */
export function likePattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

function tipFilter({ q, topic }: TipQuery): SQL | undefined {
  const parts: SQL[] = [];
  if (topic && isTopic(topic)) parts.push(eq(tips.topic, topic));
  const term = q?.trim().slice(0, 80);
  if (term) {
    const pattern = likePattern(term);
    const match = or(ilike(tips.body, pattern), ilike(tips.username, pattern));
    if (match) parts.push(match);
  }
  return parts.length ? and(...parts) : undefined;
}

export async function listTips(
  db: Database,
  query: TipQuery = {},
): Promise<{ tips: Tip[]; total: number }> {
  const where = tipFilter(query);
  const limit = Math.min(Math.max(query.limit ?? 24, 1), 200);
  const order = query.sort === 'old' ? asc(tips.createdAt) : desc(tips.createdAt);
  const [rows, [totalRow]] = await Promise.all([
    db.select().from(tips).where(where).orderBy(order, asc(tips.id)).limit(limit),
    db.select({ value: count() }).from(tips).where(where),
  ]);
  return { tips: rows, total: totalRow?.value ?? 0 };
}

export async function getTip(db: Database, id: string): Promise<Tip | null> {
  const [row] = await db.select().from(tips).where(eq(tips.id, id)).limit(1);
  return row ?? null;
}

/** Tip counts per topic, every topic present (zero if empty), in catalogue order. */
export async function topicCounts(
  db: Database,
): Promise<{ slug: TopicSlug; label: string; count: number }[]> {
  const rows = await db
    .select({ topic: tips.topic, value: count() })
    .from(tips)
    .groupBy(tips.topic);
  const byTopic = new Map(rows.map((r) => [r.topic, r.value]));
  return TOPICS.map((t) => ({ slug: t.slug, label: t.label, count: byTopic.get(t.slug) ?? 0 }));
}

export async function getStats(db: Database) {
  const [[t], [c], [d]] = await Promise.all([
    db.select({ value: count() }).from(tips),
    db
      .select({ value: sql<number>`count(distinct lower(${tips.username}))`.mapWith(Number) })
      .from(tips),
    db.select({ value: count() }).from(diagnostics),
  ]);
  return { tips: t?.value ?? 0, contributors: c?.value ?? 0, diagnostics: d?.value ?? 0 };
}

export type CreateTipResult = { ok: true; tip: Tip } | { ok: false; error: string };

/** Inserts a tip unless the exact same text (ignoring case) is already on the board. */
export async function createTip(db: Database, input: NewTip): Promise<CreateTipResult> {
  const [dupe] = await db
    .select({ id: tips.id })
    .from(tips)
    .where(sql`lower(${tips.body}) = lower(${input.body})`)
    .limit(1);
  if (dupe) return { ok: false, error: MESSAGES.duplicate };
  const [tip] = await db.insert(tips).values(input).returning();
  if (!tip) throw new Error('Insert returned no row');
  return { ok: true, tip };
}

export async function createFeedback(db: Database, input: NewFeedback): Promise<{ id: string }> {
  const [row] = await db.insert(feedback).values(input).returning({ id: feedback.id });
  if (!row) throw new Error('Insert returned no row');
  return row;
}

/** Counts per feedback kind. Messages and emails stay private. */
export async function feedbackSummary(db: Database) {
  const rows = await db
    .select({ kind: feedback.kind, value: count() })
    .from(feedback)
    .groupBy(feedback.kind);
  return {
    total: rows.reduce((sum, r) => sum + r.value, 0),
    byKind: Object.fromEntries(rows.map((r) => [r.kind, r.value])) as Record<string, number>,
  };
}

export async function logDiagnostic(
  db: Database,
  form: string,
  errors: Record<string, string>,
): Promise<{ id: string; createdAt: Date }> {
  const [row] = await db
    .insert(diagnostics)
    .values({ form, errors })
    .returning({ id: diagnostics.id, createdAt: diagnostics.createdAt });
  if (!row) throw new Error('Insert returned no row');
  return row;
}

export async function listDiagnostics(db: Database, limit = 50) {
  return db
    .select()
    .from(diagnostics)
    .orderBy(desc(diagnostics.createdAt), asc(diagnostics.id))
    .limit(Math.min(Math.max(limit, 1), 200));
}

/** How often each field caused a rejection, most common first. */
export async function diagnosticFieldCounts(db: Database) {
  const result = (await db.execute(
    sql`select key as field, count(*)::int as count from ${diagnostics}, jsonb_object_keys(${diagnostics.errors}) as key group by key order by count desc, key asc`,
  )) as unknown as { rows: { field: string; count: number }[] };
  return result.rows.map((r) => ({ field: r.field, count: Number(r.count) }));
}

export async function countDiagnostics(db: Database): Promise<number> {
  const [row] = await db.select({ value: count() }).from(diagnostics);
  return row?.value ?? 0;
}

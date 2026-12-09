import { beforeAll, describe, expect, it } from 'vitest';
import { bootstrapDatabase, createPgliteDatabase, type Database } from '~/lib/db.server';
import {
  countDiagnostics,
  createFeedback,
  createTip,
  diagnosticFieldCounts,
  feedbackSummary,
  getStats,
  getTip,
  likePattern,
  listDiagnostics,
  listTips,
  logDiagnostic,
  topicCounts,
} from '~/lib/queries.server';
import { seedDiagnostics, seedTips } from '~/lib/seed-data';
import { TOPICS } from '~/lib/topics';
import { MESSAGES } from '~/lib/validation';

let db: Database;

beforeAll(async () => {
  db = await createPgliteDatabase();
});

describe('bootstrap', () => {
  it('migrates and seeds once, then is a no-op', async () => {
    expect((await listTips(db, { limit: 200 })).total).toBe(seedTips.length);
    expect(await countDiagnostics(db)).toBe(seedDiagnostics.length);
    expect(await bootstrapDatabase(db)).toEqual({ migrated: [], seeded: false });
  });

  it('keeps the original 2022 tips', async () => {
    const { tips } = await listTips(db, { q: 'Comic Sans' });
    expect(tips).toHaveLength(1);
    expect(tips[0]?.username).toBe('j');
  });
});

describe('listTips', () => {
  it('sorts newest first by default and oldest first on request', async () => {
    const newest = (await listTips(db, { limit: 2 })).tips;
    const oldest = (await listTips(db, { sort: 'old', limit: 1 })).tips;
    expect(newest[0]!.createdAt.getTime()).toBeGreaterThanOrEqual(newest[1]!.createdAt.getTime());
    expect(oldest[0]?.body).toBe("Don't use Comic Sans.");
  });

  it('filters by topic and ignores unknown topics', async () => {
    const ux = await listTips(db, { topic: 'ux', limit: 200 });
    expect(ux.tips.every((t) => t.topic === 'ux')).toBe(true);
    expect(ux.total).toBe(seedTips.filter((t) => t.topic === 'ux').length);
    expect((await listTips(db, { topic: 'nope' })).total).toBeGreaterThanOrEqual(seedTips.length);
  });

  it('searches body and username case-insensitively, wildcards literal', async () => {
    expect((await listTips(db, { q: 'sarah' })).total).toBe(1);
    expect((await listTips(db, { q: 'ABORTCONTROLLER' })).total).toBe(1);
    expect((await listTips(db, { q: '%' })).total).toBe(0);
    expect(likePattern('50%_off')).toBe('%50\\%\\_off%');
  });

  it('clamps the limit', async () => {
    expect((await listTips(db, { limit: 0 })).tips).toHaveLength(1);
    expect((await listTips(db, { limit: 3 })).tips).toHaveLength(3);
  });
});

describe('createTip', () => {
  it('inserts, returns and can be fetched', async () => {
    const result = await createTip(db, {
      username: 'Tester',
      topic: 'testing',
      body: 'Unit tests run against real Postgres via PGlite.',
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(await getTip(db, result.tip.id)).toMatchObject({ username: 'Tester' });
    expect((await listTips(db, { limit: 1 })).tips[0]?.id).toBe(result.tip.id);
  });

  it('rejects an exact duplicate, ignoring case', async () => {
    const result = await createTip(db, {
      username: 'Copycat',
      topic: 'ux',
      body: "DON'T USE COMIC SANS.",
    });
    expect(result).toEqual({ ok: false, error: MESSAGES.duplicate });
  });

  it('database constraints back up validation', async () => {
    await expect(createTip(db, { username: 'Shorty', topic: 'ux', body: 'short' })).rejects.toThrow(
      /Failed query/,
    );
  });

  it('getTip returns null for a missing id', async () => {
    expect(await getTip(db, '00000000-0000-4000-8000-000000000000')).toBeNull();
  });
});

describe('stats', () => {
  it('counts every topic, including empty ones', async () => {
    const counts = await topicCounts(db);
    expect(counts.map((c) => c.slug)).toEqual(TOPICS.map((t) => t.slug));
    const total = (await listTips(db, { limit: 200 })).total;
    expect(counts.reduce((s, c) => s + c.count, 0)).toBe(total);
  });

  it('getStats counts distinct contributors case-insensitively', async () => {
    const before = await getStats(db);
    await createTip(db, { username: 'TESTER', topic: 'git', body: 'Same person, different case.' });
    const after = await getStats(db);
    expect(after.tips).toBe(before.tips + 1);
    expect(after.contributors).toBe(before.contributors);
  });
});

describe('feedback and diagnostics', () => {
  it('stores feedback privately and summarises by kind', async () => {
    await createFeedback(db, { kind: 'praise', message: 'Lovely rebuild!', email: 'a@b.co' });
    await createFeedback(db, { kind: 'praise', message: 'Still lovely!!', email: null });
    const summary = await feedbackSummary(db);
    expect(summary.total).toBe(2);
    expect(summary.byKind).toEqual({ praise: 2 });
    expect(JSON.stringify(summary)).not.toContain('a@b.co');
  });

  it('logs diagnostics newest first and counts by field', async () => {
    const before = await countDiagnostics(db);
    const logged = await logDiagnostic(db, 'tip', { username: MESSAGES.usernameShort });
    expect(await countDiagnostics(db)).toBe(before + 1);
    expect((await listDiagnostics(db, 1))[0]?.id).toBe(logged.id);
    const fields = await diagnosticFieldCounts(db);
    expect(fields.find((f) => f.field === 'username')?.count).toBe(2);
    expect(fields[0]!.count).toBeGreaterThanOrEqual(fields.at(-1)!.count);
  });
});

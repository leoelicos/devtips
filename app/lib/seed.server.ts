import { count } from 'drizzle-orm';
import type { Database } from './db-types';
import { diagnostics, tips } from './schema';
import { seedDiagnostics, seedTips } from './seed-data';

/** Seeds the starter tips and original diagnostics. No-op once any tip exists. */
export async function seedDatabase(db: Database): Promise<boolean> {
  const [existing] = await db.select({ value: count() }).from(tips);
  if ((existing?.value ?? 0) > 0) return false;

  await db.insert(tips).values(
    seedTips.map((t) => ({
      username: t.username,
      topic: t.topic,
      body: t.body,
      createdAt: new Date(t.at),
    })),
  );
  await db
    .insert(diagnostics)
    .values(
      seedDiagnostics.map((d) => ({ form: d.form, errors: d.errors, createdAt: new Date(d.at) })),
    );
  return true;
}

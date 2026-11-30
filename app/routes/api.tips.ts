import type { Route } from './+types/api.tips';
import { getDb } from '~/lib/db.server';
import { bodyError, json, methodNotAllowed, readBody } from '~/lib/http.server';
import { createTip, listTips, logDiagnostic } from '~/lib/queries.server';
import { tipJson } from '~/lib/serialise';
import { isBot, parseTip } from '~/lib/validation';

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const limit = Number(url.searchParams.get('limit') ?? 50);
  const { tips, total } = await listTips(await getDb(), {
    q: url.searchParams.get('q') ?? undefined,
    topic: url.searchParams.get('topic') ?? undefined,
    sort: url.searchParams.get('sort') === 'old' ? 'old' : 'new',
    limit: Number.isFinite(limit) ? limit : 50,
  });
  return json({ total, tips: tips.map(tipJson) });
}

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== 'POST') return methodNotAllowed('GET, POST');
  let body: Record<string, unknown>;
  try {
    body = await readBody(request);
  } catch (error) {
    return bodyError(error);
  }
  if (isBot(body)) return json({ status: 'ignored' }, 202);
  const db = await getDb();
  const parsed = parseTip(body);
  if (!parsed.ok) {
    const logged = await logDiagnostic(db, 'tip', parsed.errors);
    return json({ status: 'error', errors: parsed.errors, error_id: logged.id }, 422);
  }
  const result = await createTip(db, parsed.value);
  if (!result.ok) {
    const logged = await logDiagnostic(db, 'tip', { tip: result.error });
    return json({ status: 'error', errors: { tip: result.error }, error_id: logged.id }, 409);
  }
  return json({ status: 'success', body: tipJson(result.tip) }, 201);
}

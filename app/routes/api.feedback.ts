import type { Route } from './+types/api.feedback';
import { getDb } from '~/lib/db.server';
import { bodyError, json, methodNotAllowed, readBody } from '~/lib/http.server';
import { createFeedback, feedbackSummary, logDiagnostic } from '~/lib/queries.server';
import { isBot, parseFeedback } from '~/lib/validation';

/** Only counts are public: feedback text and emails are private. */
export async function loader() {
  return json(await feedbackSummary(await getDb()));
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
  // The original API took `feedback` + `feedbackType`; accept those names too.
  const parsed = parseFeedback({
    kind: typeof body.kind === 'string' ? body.kind : String(body.feedbackType ?? '').toLowerCase(),
    message: body.message ?? body.feedback,
    email: body.email,
  });
  if (!parsed.ok) {
    const logged = await logDiagnostic(db, 'feedback', parsed.errors);
    return json({ status: 'error', errors: parsed.errors, error_id: logged.id }, 422);
  }
  const { id } = await createFeedback(db, parsed.value);
  return json({ status: 'success', feedback_id: id }, 201);
}

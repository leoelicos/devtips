import type { Route } from './+types/api.diagnostics';
import { getDb } from '~/lib/db.server';
import { bodyError, json, methodNotAllowed, readBody } from '~/lib/http.server';
import { listDiagnostics, logDiagnostic } from '~/lib/queries.server';
import { diagnosticJson } from '~/lib/serialise';
import { sanitiseErrorMap } from '~/lib/validation';

export async function loader({ request }: Route.LoaderArgs) {
  const limit = Number(new URL(request.url).searchParams.get('limit') ?? 100);
  const rows = await listDiagnostics(await getDb(), Number.isFinite(limit) ? limit : 100);
  return json(rows.map(diagnosticJson));
}

/** The original contract: POST `{ isValid, errors }`; invalid submissions are logged. */
export async function action({ request }: Route.ActionArgs) {
  if (request.method !== 'POST') return methodNotAllowed('GET, POST');
  let body: Record<string, unknown>;
  try {
    body = await readBody(request);
  } catch (error) {
    return bodyError(error);
  }
  if (body.isValid === true) {
    return json({ message: 'Object is valid, not logging. Check front end implementation' });
  }
  const errors = sanitiseErrorMap(body.errors);
  if (!errors) {
    return json({ status: 'error', message: 'errors must be an object of field: message' }, 400);
  }
  const logged = await logDiagnostic(await getDb(), 'api', errors);
  return json({ status: 'logged', error_id: logged.id }, 201);
}

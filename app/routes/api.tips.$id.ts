import type { Route } from './+types/api.tips.$id';
import { getDb } from '~/lib/db.server';
import { json } from '~/lib/http.server';
import { getTip } from '~/lib/queries.server';
import { tipJson } from '~/lib/serialise';
import { isUuid } from '~/lib/validation';

export async function loader({ params }: Route.LoaderArgs) {
  const tip = isUuid(params.id) ? await getTip(await getDb(), params.id) : null;
  if (!tip) return json({ status: 'error', message: 'Tip not found' }, 404);
  return json(tipJson(tip));
}

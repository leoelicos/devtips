import type { Diagnostic, Tip } from './schema';
import { topicLabel } from './topics';

/** Public JSON shape for a tip. `tip` and `tip_id` match the original 2022 API. */
export function tipJson(tip: Tip) {
  return {
    id: tip.id,
    tip_id: tip.id,
    username: tip.username,
    topic: tip.topic,
    topicLabel: topicLabel(tip.topic),
    tip: tip.body,
    createdAt: new Date(tip.createdAt).toISOString(),
  };
}

/** Public JSON shape for a diagnostic. `time` and `error_id` match the original API. */
export function diagnosticJson(d: Diagnostic) {
  return {
    error_id: d.id,
    form: d.form,
    time: new Date(d.createdAt).getTime(),
    errors: d.errors,
  };
}

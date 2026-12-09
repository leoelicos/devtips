import { Link } from 'react-router';
import type { Route } from './+types/diagnostics';
import { PulseIcon } from '~/components/icons';
import { getDb } from '~/lib/db.server';
import { pageTitle } from '~/lib/meta';
import { countDiagnostics, diagnosticFieldCounts, listDiagnostics } from '~/lib/queries.server';
import { formatDate, plural, timeAgo } from '~/lib/text';

const FIELD_LABELS: Record<string, string> = {
  username: 'Name',
  tip: 'Tip',
  topic: 'Topic',
  kind: 'Feedback type',
  message: 'Feedback text',
  email: 'Email',
};
const FORM_LABELS: Record<string, string> = {
  tip: 'Tip form',
  feedback: 'Feedback form',
  api: 'API',
};

export function meta() {
  return [{ title: pageTitle('Diagnostics') }];
}

export async function loader() {
  const db = await getDb();
  const [recent, fields, total] = await Promise.all([
    listDiagnostics(db, 30),
    diagnosticFieldCounts(db),
    countDiagnostics(db),
  ]);
  return { recent, fields, total, now: Date.now() };
}

export default function Diagnostics({ loaderData }: Route.ComponentProps) {
  const { recent, fields, total, now } = loaderData;
  const max = Math.max(1, ...fields.map((f) => f.count));
  return (
    <div className="container page-pad">
      <p className="eyebrow">
        <PulseIcon /> Diagnostics
      </p>
      <h1>Where people get stuck</h1>
      <p className="lede narrow-text">
        Every time a form is rejected, we log which rules failed (never what was typed). It shows
        which fields need clearer hints. {plural(total, 'rejected submission')} logged so far.
      </p>

      <div className="diag-grid">
        <section className="panel" aria-labelledby="fields-title">
          <h2 id="fields-title">Errors by field</h2>
          {fields.length ? (
            <ul className="bars">
              {fields.map((f) => (
                <li key={f.field}>
                  <span className="bars__label">{FIELD_LABELS[f.field] ?? f.field}</span>
                  <span className="bars__track" aria-hidden="true">
                    <span
                      className="bars__fill"
                      style={{ inlineSize: `${(f.count / max) * 100}%` }}
                    />
                  </span>
                  <span className="bars__n">{f.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p>Nothing logged yet.</p>
          )}
        </section>

        <section className="panel" aria-labelledby="recent-title">
          <h2 id="recent-title">Recent rejections</h2>
          {recent.length ? (
            <ol className="diag-list">
              {recent.map((d) => (
                <li key={d.id} id={`d-${d.id}`} className="diag-item">
                  <p className="diag-item__meta">
                    <span className="diag-item__form">{FORM_LABELS[d.form] ?? d.form}</span>
                    <time
                      dateTime={new Date(d.createdAt).toISOString()}
                      title={formatDate(d.createdAt)}
                    >
                      {timeAgo(d.createdAt, now)}
                    </time>
                    <code className="diag-item__id" title={d.id}>
                      {d.id.slice(0, 8)}
                    </code>
                  </p>
                  <ul className="diag-item__errors">
                    {Object.entries(d.errors).map(([field, message]) => (
                      <li key={field}>
                        <strong>{FIELD_LABELS[field] ?? field}:</strong> {message}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          ) : (
            <p>Nothing logged yet.</p>
          )}
        </section>
      </div>
      <p className="muted small">
        Raw data: <a href="/api/diagnostics">/api/diagnostics</a>.{' '}
        <Link to="/">Back to the tips</Link>.
      </p>
    </div>
  );
}

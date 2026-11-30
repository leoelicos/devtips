import { data, Link } from 'react-router';
import type { Route } from './+types/tip';
import { ArrowLeftIcon } from '~/components/icons';
import { TipCard } from '~/components/TipCard';
import { getDb } from '~/lib/db.server';
import { pageTitle } from '~/lib/meta';
import { getTip, listTips } from '~/lib/queries.server';
import { topicLabel } from '~/lib/topics';
import { isUuid } from '~/lib/validation';

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: pageTitle('Tip not found') }];
  return [
    { title: pageTitle(`Tip from ${d.tip.username}`) },
    { name: 'description', content: d.tip.body },
  ];
}

export async function loader({ params }: Route.LoaderArgs) {
  const db = await getDb();
  const tip = isUuid(params.id) ? await getTip(db, params.id) : null;
  if (!tip) throw data(null, { status: 404, statusText: 'Not Found' });
  const related = (await listTips(db, { topic: tip.topic, limit: 4 })).tips
    .filter((t) => t.id !== tip.id)
    .slice(0, 3);
  return { tip, related, now: Date.now() };
}

export default function TipPage({ loaderData }: Route.ComponentProps) {
  const { tip, related, now } = loaderData;
  const label = topicLabel(tip.topic);
  return (
    <div className="container narrow">
      <p>
        <Link to="/" className="back-link">
          <ArrowLeftIcon /> All tips
        </Link>
      </p>
      <h1 className="page-title">
        A {label} tip from {tip.username}
      </h1>
      <div className="tip-solo">
        <TipCard tip={tip} now={now} headingLevel={2} />
      </div>
      {related.length ? (
        <section aria-labelledby="related-title" className="related">
          <h2 id="related-title">More {label} tips</h2>
          <ul className="tip-grid tip-grid--stack">
            {related.map((t) => (
              <li key={t.id}>
                <TipCard tip={t} now={now} headingLevel={3} />
              </li>
            ))}
          </ul>
          <p>
            <Link to={`/?topic=${tip.topic}`}>See every {label} tip</Link>
          </p>
        </section>
      ) : null}
    </div>
  );
}

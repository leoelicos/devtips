import { useEffect, useRef } from 'react';
import { data, Form, Link, redirect, useSubmit } from 'react-router';
import type { Route } from './+types/home';
import { SearchIcon, CheckIcon } from '~/components/icons';
import { TipCard } from '~/components/TipCard';
import { TipForm } from '~/components/TipForm';
import { getDb } from '~/lib/db.server';
import { pageTitle } from '~/lib/meta';
import {
  createTip,
  getStats,
  getTip,
  listTips,
  logDiagnostic,
  topicCounts,
  type Sort,
} from '~/lib/queries.server';
import { plural } from '~/lib/text';
import { isTopic, topicLabel } from '~/lib/topics';
import { isBot, isUuid, parseTip } from '~/lib/validation';

const PAGE = 12;

export function meta({ loaderData: d }: Route.MetaArgs) {
  const topic = d?.filters.topic;
  return [{ title: pageTitle(topic ? `${topicLabel(topic)} tips` : undefined) }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const q = (url.searchParams.get('q') ?? '').trim().slice(0, 80);
  const rawTopic = url.searchParams.get('topic') ?? '';
  const topic = isTopic(rawTopic) ? rawTopic : '';
  const sort: Sort = url.searchParams.get('sort') === 'old' ? 'old' : 'new';
  const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || PAGE, PAGE), 200);
  const addedId = url.searchParams.get('added');

  const db = await getDb();
  const [list, counts, stats, added] = await Promise.all([
    listTips(db, { q, topic, sort, limit }),
    topicCounts(db),
    getStats(db),
    isUuid(addedId) ? getTip(db, addedId) : null,
  ]);
  const tips =
    added && !list.tips.some((t) => t.id === added.id) ? [added, ...list.tips] : list.tips;
  return {
    tips,
    total: list.total,
    counts,
    stats,
    addedId: added?.id ?? null,
    filters: { q, topic, sort, limit },
    now: Date.now(),
  };
}

export async function action({ request }: Route.ActionArgs) {
  const form = Object.fromEntries(await request.formData());
  if (isBot(form)) throw redirect('/');
  const db = await getDb();
  const parsed = parseTip(form);
  if (!parsed.ok) {
    const logged = await logDiagnostic(db, 'tip', parsed.errors);
    return data({ errors: parsed.errors, values: form, diagnosticId: logged.id }, { status: 422 });
  }
  const result = await createTip(db, parsed.value);
  if (!result.ok) {
    const errors = { tip: result.error };
    const logged = await logDiagnostic(db, 'tip', errors);
    return data({ errors, values: form, diagnosticId: logged.id }, { status: 409 });
  }
  throw redirect(`/?added=${result.tip.id}`);
}

function hrefWith(
  filters: Record<string, string | number>,
  patch: Record<string, string | number>,
) {
  const params = new URLSearchParams();
  const merged = { ...filters, ...patch };
  for (const [k, v] of Object.entries(merged)) {
    if (v === '' || (k === 'sort' && v === 'new') || (k === 'limit' && Number(v) <= PAGE)) continue;
    params.set(k, String(v));
  }
  const s = params.toString();
  return s ? `/?${s}` : '/';
}

export default function Home({ loaderData, actionData }: Route.ComponentProps) {
  const { tips, total, counts, stats, addedId, filters, now } = loaderData;
  const submit = useSubmit();
  const statusRef = useRef<HTMLParagraphElement>(null);
  const allCount = counts.reduce((sum, c) => sum + c.count, 0);
  const base = { q: filters.q, topic: filters.topic, sort: filters.sort, limit: filters.limit };
  const filtered = Boolean(filters.q || filters.topic);

  useEffect(() => {
    if (addedId) statusRef.current?.focus();
  }, [addedId]);

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero__grid">
          <div className="hero__copy">
            <p className="eyebrow">
              <span className="term-dim">~/</span>devtips
            </p>
            <h1 id="hero-title">
              Practical advice from <span className="hl">other developers</span>.
            </h1>
            <p className="lede">
              Small, battle-tested tips on UX, accessibility, CSS, TypeScript, testing and more.
              Read one, share one.
            </p>
            <dl className="stats">
              <div>
                <dt>Tips</dt>
                <dd>{stats.tips.toLocaleString('en-AU')}</dd>
              </div>
              <div>
                <dt>Contributors</dt>
                <dd>{stats.contributors.toLocaleString('en-AU')}</dd>
              </div>
              <div>
                <dt>Topics</dt>
                <dd>{counts.length}</dd>
              </div>
            </dl>
          </div>
          <div className="hero__form">
            <TipForm
              key={addedId ?? 'form'}
              errors={actionData?.errors ?? {}}
              values={actionData?.values ?? {}}
              diagnosticId={actionData?.diagnosticId}
            />
          </div>
        </div>
      </section>

      <section className="container board" aria-labelledby="board-title">
        <div className="board__head">
          <h2 id="board-title">
            {filters.topic ? `${topicLabel(filters.topic)} tips` : 'Latest tips'}
          </h2>
          <Form
            method="get"
            className="toolbar"
            role="search"
            aria-label="Search tips"
            key={`${filters.q}|${filters.topic}|${filters.sort}`}
          >
            {filters.topic ? <input type="hidden" name="topic" value={filters.topic} /> : null}
            <div className="search">
              <label htmlFor="q" className="visually-hidden">
                Search tips
              </label>
              <SearchIcon className="search__icon" />
              <input
                id="q"
                name="q"
                type="search"
                defaultValue={filters.q}
                placeholder="Search tips or names"
                maxLength={80}
              />
              <button type="submit" className="button button--small">
                Search
              </button>
            </div>
            <div className="sort">
              <label htmlFor="sort">Sort</label>
              <select
                id="sort"
                name="sort"
                defaultValue={filters.sort}
                onChange={(e) => void submit(e.currentTarget.form, { preventScrollReset: true })}
              >
                <option value="new">Newest first</option>
                <option value="old">Oldest first</option>
              </select>
            </div>
          </Form>
        </div>

        <nav aria-label="Filter by topic" className="chips">
          <ul>
            <li>
              <Link
                to={hrefWith(base, { topic: '', limit: PAGE })}
                className="chip"
                aria-current={filters.topic ? undefined : 'page'}
                preventScrollReset
              >
                All <span className="chip__n">{allCount}</span>
              </Link>
            </li>
            {counts.map((c) => (
              <li key={c.slug}>
                <Link
                  to={hrefWith(base, { topic: c.slug, limit: PAGE })}
                  className={`chip chip--${c.slug}`}
                  aria-current={filters.topic === c.slug ? 'page' : undefined}
                  preventScrollReset
                >
                  {c.label} <span className="chip__n">{c.count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {addedId ? (
          <p className="notice notice--ok" role="status" tabIndex={-1} ref={statusRef}>
            <CheckIcon /> Tip added. Thanks for sharing!
          </p>
        ) : null}

        <p className="board__count" aria-live="polite">
          {filtered
            ? `${plural(total, 'tip')} found${filters.q ? ` for “${filters.q}”` : ''}${filters.topic ? ` in ${topicLabel(filters.topic)}` : ''}.`
            : `Showing ${Math.min(tips.length, total)} of ${plural(total, 'tip')}.`}{' '}
          {filtered ? <Link to="/">Clear filters</Link> : null}
        </p>

        {tips.length ? (
          <ul className="tip-grid">
            {tips.map((tip) => (
              <li key={tip.id}>
                <TipCard tip={tip} now={now} highlight={tip.id === addedId} headingLevel={3} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty">
            <p className="empty__title">No tips match yet.</p>
            <p>
              Try another search, or <a href="#tip">be the first to share one</a>.
            </p>
          </div>
        )}

        {tips.length < total ? (
          <p className="more">
            <Link
              to={hrefWith(base, { limit: filters.limit + PAGE })}
              className="button button--ghost"
              preventScrollReset
            >
              Show more tips
            </Link>
          </p>
        ) : null}
      </section>
    </>
  );
}

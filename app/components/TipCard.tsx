import { Link } from 'react-router';
import type { Tip } from '~/lib/schema';
import { formatDate, timeAgo } from '~/lib/text';
import { topicLabel } from '~/lib/topics';
import { Avatar } from './Avatar';
import { LinkIcon } from './icons';

export function TipCard({
  tip,
  now,
  highlight = false,
  headingLevel = 2,
}: {
  tip: Tip;
  now: number;
  highlight?: boolean;
  headingLevel?: 2 | 3;
}) {
  const Heading = `h${headingLevel}` as const;
  return (
    <article
      className={`tip-card${highlight ? ' tip-card--new' : ''}`}
      id={`tip-${tip.id}`}
      aria-labelledby={`tip-${tip.id}-by`}
    >
      <header className="tip-card__head">
        <Avatar name={tip.username} />
        <div className="tip-card__who">
          <Heading className="tip-card__name" id={`tip-${tip.id}-by`}>
            <span className="visually-hidden">Tip from </span>
            {tip.username}
          </Heading>
          <p className="tip-card__meta">
            <time
              dateTime={new Date(tip.createdAt).toISOString()}
              title={formatDate(tip.createdAt)}
            >
              {timeAgo(tip.createdAt, now)}
            </time>
          </p>
        </div>
        <Link
          to={`/?topic=${tip.topic}`}
          className={`topic-chip topic-chip--${tip.topic}`}
          aria-label={`Topic: ${topicLabel(tip.topic)}. Show all ${topicLabel(tip.topic)} tips`}
        >
          {topicLabel(tip.topic)}
        </Link>
      </header>
      <p className="tip-card__body">{tip.body}</p>
      <footer className="tip-card__foot">
        {highlight ? <span className="badge-new">Just added</span> : null}
        <Link to={`/tips/${tip.id}`} className="tip-card__link">
          <LinkIcon />
          <span>
            Permalink<span className="visually-hidden"> to the tip from {tip.username}</span>
          </span>
        </Link>
      </footer>
    </article>
  );
}

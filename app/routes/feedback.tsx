import { useEffect, useRef } from 'react';
import { data, Form, Link, redirect, useNavigation } from 'react-router';
import type { Route } from './+types/feedback';
import { describedBy, ErrorSummary, FieldError, Honeypot } from '~/components/FormBits';
import { CheckIcon, MessageIcon } from '~/components/icons';
import { getDb } from '~/lib/db.server';
import { pageTitle } from '~/lib/meta';
import { createFeedback, feedbackSummary, logDiagnostic } from '~/lib/queries.server';
import { plural } from '~/lib/text';
import {
  FEEDBACK_KINDS,
  isBot,
  LIMITS,
  parseFeedback,
  type FeedbackField,
  type FieldErrors,
} from '~/lib/validation';

const LABELS: Record<FeedbackField, string> = {
  kind: 'Type of feedback',
  message: 'Your feedback',
  email: 'Email',
};

export function meta() {
  return [{ title: pageTitle('Feedback') }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const sent = new URL(request.url).searchParams.get('sent') === '1';
  return { sent, summary: await feedbackSummary(await getDb()) };
}

export async function action({ request }: Route.ActionArgs) {
  const form = Object.fromEntries(await request.formData());
  if (isBot(form)) throw redirect('/feedback?sent=1');
  const db = await getDb();
  const parsed = parseFeedback(form);
  if (!parsed.ok) {
    const logged = await logDiagnostic(db, 'feedback', parsed.errors);
    return data({ errors: parsed.errors, values: form, diagnosticId: logged.id }, { status: 422 });
  }
  await createFeedback(db, parsed.value);
  throw redirect('/feedback?sent=1');
}

export default function Feedback({ loaderData, actionData }: Route.ComponentProps) {
  const { sent, summary } = loaderData;
  const errors: FieldErrors<FeedbackField> = actionData?.errors ?? {};
  const values = actionData?.values ?? {};
  const initial = (k: string) => (typeof values[k] === 'string' ? (values[k] as string) : '');
  const navigation = useNavigation();
  const submitting = navigation.state !== 'idle' && navigation.formMethod === 'POST';
  const thanksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (sent) thanksRef.current?.focus();
  }, [sent]);

  return (
    <div className="container narrow">
      <p className="eyebrow">
        <MessageIcon /> Feedback
      </p>
      <h1>Tell us what you think</h1>
      <p className="lede">
        Found a bug, have an idea, or just like the site? Feedback goes straight to the maintainer
        and is never shown publicly.
      </p>

      {sent ? (
        <div className="notice notice--ok notice--big" role="status" tabIndex={-1} ref={thanksRef}>
          <CheckIcon />
          <div>
            <p className="notice__title">Thanks, your feedback was sent.</p>
            <p>
              <Link to="/feedback">Send more feedback</Link> or <Link to="/">browse the tips</Link>.
            </p>
          </div>
        </div>
      ) : (
        <Form method="post" noValidate className="panel feedback-form">
          <ErrorSummary errors={errors} labels={LABELS} diagnosticId={actionData?.diagnosticId} />
          <Honeypot />
          <fieldset
            className={`field kind-picker${errors.kind ? ' field--error' : ''}`}
            aria-describedby={describedBy(errors.kind && 'kind-error')}
          >
            <legend>{LABELS.kind}</legend>
            <FieldError id="kind" message={errors.kind} />
            <div className="kind-picker__options">
              {FEEDBACK_KINDS.map((k, i) => (
                <label key={k.value} className="kind-option">
                  <input
                    type="radio"
                    name="kind"
                    value={k.value}
                    id={i === 0 ? 'kind' : undefined}
                    defaultChecked={initial('kind') === k.value}
                  />
                  <span>{k.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className={`field${errors.message ? ' field--error' : ''}`}>
            <label htmlFor="message">{LABELS.message}</label>
            <p id="message-hint" className="field__hint">
              {LIMITS.messageMin}–{LIMITS.messageMax} characters.
            </p>
            <FieldError id="message" message={errors.message} />
            <textarea
              id="message"
              name="message"
              rows={6}
              defaultValue={initial('message')}
              aria-invalid={errors.message ? true : undefined}
              aria-describedby={describedBy('message-hint', errors.message && 'message-error')}
            />
          </div>
          <div className={`field${errors.email ? ' field--error' : ''}`}>
            <label htmlFor="email">
              {LABELS.email} <span className="optional">(optional)</span>
            </label>
            <p id="email-hint" className="field__hint">
              Only if you'd like a reply. Never shown or shared.
            </p>
            <FieldError id="email" message={errors.email} />
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              spellCheck={false}
              defaultValue={initial('email')}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={describedBy('email-hint', errors.email && 'email-error')}
            />
          </div>
          <button type="submit" className="button" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send feedback'}
          </button>
        </Form>
      )}
      <p className="muted small">
        {summary.total
          ? `${plural(summary.total, 'piece')} of feedback received so far.`
          : 'No feedback yet. Be the first!'}
      </p>
    </div>
  );
}

import { useState } from 'react';
import { Form, useNavigation } from 'react-router';
import { TOPICS } from '~/lib/topics';
import { LIMITS, length, type FieldErrors, type TipField } from '~/lib/validation';
import { describedBy, ErrorSummary, FieldError, Honeypot } from './FormBits';
import { PlusIcon } from './icons';

export const TIP_LABELS: Record<TipField, string> = {
  tip: 'Your tip',
  topic: 'Topic',
  username: 'Your name',
};

export function TipForm({
  errors = {},
  values = {},
  diagnosticId,
}: {
  errors?: FieldErrors<TipField>;
  values?: Record<string, unknown>;
  diagnosticId?: string | undefined;
}) {
  const navigation = useNavigation();
  const submitting =
    navigation.state !== 'idle' &&
    navigation.formMethod === 'POST' &&
    navigation.formAction === '/?index';
  const initial = (k: string) => (typeof values[k] === 'string' ? (values[k] as string) : '');
  const [count, setCount] = useState(length(initial('tip')));
  const near = count > LIMITS.tipMax - 40;
  const over = count > LIMITS.tipMax;

  return (
    <Form
      method="post"
      action="/?index"
      noValidate
      className="tip-form"
      aria-labelledby="share-title"
    >
      <h2 id="share-title" className="tip-form__title">
        Share a tip
      </h2>
      <ErrorSummary errors={errors} labels={TIP_LABELS} diagnosticId={diagnosticId} />
      <Honeypot />
      <div className={`field${errors.tip ? ' field--error' : ''}`}>
        <label htmlFor="tip">{TIP_LABELS.tip}</label>
        <p id="tip-hint" className="field__hint">
          One practical idea, {LIMITS.tipMin}–{LIMITS.tipMax} characters.
        </p>
        <FieldError id="tip" message={errors.tip} />
        <textarea
          id="tip"
          name="tip"
          rows={4}
          defaultValue={initial('tip')}
          placeholder="Here's a new tip…"
          aria-invalid={errors.tip ? true : undefined}
          aria-describedby={describedBy('tip-hint', errors.tip && 'tip-error', 'tip-count')}
          onChange={(e) => setCount(length(e.currentTarget.value.trim()))}
        />
        <p
          id="tip-count"
          className={`field__count${near ? ' field__count--near' : ''}${over ? ' field__count--over' : ''}`}
        >
          {count} / {LIMITS.tipMax}
          <span className="visually-hidden"> characters</span>
        </p>
      </div>
      <div className="tip-form__row">
        <div className={`field${errors.topic ? ' field--error' : ''}`}>
          <label htmlFor="topic">{TIP_LABELS.topic}</label>
          <FieldError id="topic" message={errors.topic} />
          <select
            id="topic"
            name="topic"
            defaultValue={initial('topic')}
            aria-invalid={errors.topic ? true : undefined}
            aria-describedby={describedBy(errors.topic && 'topic-error')}
          >
            <option value="">Choose…</option>
            {TOPICS.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className={`field${errors.username ? ' field--error' : ''}`}>
          <label htmlFor="username">{TIP_LABELS.username}</label>
          <FieldError id="username" message={errors.username} />
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="name"
            defaultValue={initial('username')}
            placeholder="Get credit for the thought"
            aria-invalid={errors.username ? true : undefined}
            aria-describedby={describedBy('username-hint', errors.username && 'username-error')}
          />
          <p id="username-hint" className="field__hint">
            At least {LIMITS.usernameMin} characters. Shown publicly.
          </p>
        </div>
      </div>
      <button type="submit" className="button button--block" disabled={submitting}>
        <PlusIcon />
        <span>{submitting ? 'Adding…' : 'Add tip'}</span>
      </button>
    </Form>
  );
}

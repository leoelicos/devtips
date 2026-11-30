import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { AlertIcon } from './icons';

/**
 * GOV.UK-style error summary: announced, focused, and each item links to the
 * field. Also shows the diagnostic id this rejection was logged under.
 */
export function ErrorSummary({
  errors,
  labels,
  diagnosticId,
}: {
  errors: Partial<Record<string, string>>;
  labels: Record<string, string>;
  diagnosticId?: string | undefined;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const keys = Object.keys(errors).filter((k) => errors[k]);
  // Focus once per rejection: diagnostic ids are unique per submission.
  const signature = keys.length ? `${diagnosticId ?? ''}:${keys.join(',')}` : '';
  useEffect(() => {
    if (signature) ref.current?.focus();
  }, [signature]);
  if (!keys.length) return null;
  return (
    <div className="error-summary" role="alert" tabIndex={-1} ref={ref}>
      <h3 className="error-summary__title">
        <AlertIcon /> Fix {keys.length === 1 ? 'this' : `these ${keys.length}`} to continue
      </h3>
      <ul>
        {keys.map((k) => (
          <li key={k}>
            <a
              href={`#${k}`}
              onClick={(event) => {
                // Focus the field in place: a real hash navigation would make the
                // router revalidate and drop the errors.
                const field = document.getElementById(k);
                if (!field) return;
                event.preventDefault();
                field.focus();
                field.scrollIntoView({ block: 'center' });
              }}
            >
              {labels[k] ?? k}: {errors[k]}
            </a>
          </li>
        ))}
      </ul>
      {diagnosticId ? (
        <p className="error-summary__diag">
          Logged as diagnostic{' '}
          <Link to={`/diagnostics#d-${diagnosticId}`}>
            <code>{diagnosticId.slice(0, 8)}</code>
          </Link>
        </p>
      ) : null}
    </div>
  );
}

export function FieldError({ id, message }: { id: string; message?: string | undefined }) {
  if (!message) return null;
  return (
    <p id={`${id}-error`} className="field__error">
      <AlertIcon />
      <span>
        <span className="visually-hidden">Error: </span>
        {message}
      </span>
    </p>
  );
}

/** Off-screen field that only bots fill in. */
export function Honeypot() {
  return (
    <div className="hp" aria-hidden="true">
      <label htmlFor="website">Leave this empty</label>
      <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
    </div>
  );
}

export function describedBy(...ids: (string | false | null | undefined)[]) {
  const list = ids.filter(Boolean).join(' ');
  return list || undefined;
}

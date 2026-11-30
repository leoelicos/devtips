# AGENTS.md: DevTips

Shared context for every contributor, human or AI. Read this first; don't rediscover the repo or rely on chat history.

## Purpose

DevTips collects practical advice from developers. Anyone can share a short tip under a topic, browse and search the board, link to a tip, and send private feedback. Every rejected form submission is logged as a _diagnostic_ (which rules failed, never the typed text) and shown on `/diagnostics`. It began in 2022 as an Express + JSON-file bootcamp app on Heroku (tips, feedback, a diagnostics route and a wildcard 404). The 2026 rebuild keeps those features and the original data, and replaces the stack. The live site is the repo homepage (Vercel).

## Stack

React Router 8 in framework mode (SSR, loaders/actions, works without JavaScript), React 19, TypeScript (strict, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), Drizzle ORM on Postgres (Neon in production, PGlite in-process for dev/tests/previews), plain CSS with tokens in `app/styles/tokens.css`. Tests: Vitest (node, real PGlite) and Playwright + `@axe-core/playwright` (Chromium, WCAG 2.2 AA). Lint oxlint, format oxfmt. Node 24.

## Repo map

```
app/
  root.tsx                 document shell, security headers, theme, demo banner, error/404 boundary
  routes.ts                route table
  routes/
    home.tsx               hero + share form (action), topic chips, search/sort, tip grid, show more
    tip.tsx                /tips/:id permalink + related tips
    feedback.tsx           feedback form (action) + thank-you state
    diagnostics.tsx        errors-by-field bars + recent rejections
    theme.ts               POST light | dark | system -> cookie
    api.*.ts               JSON API: health, tips, tips/:id, feedback, diagnostics
  lib/
    schema.ts              tips, feedback (private), diagnostics (jsonb errors)
    db.server.ts           DATABASE_URL -> Postgres, else PGlite; bootstrap under an advisory lock
    migrate.ts             tiny migrator for drizzle/*.sql (used by server and CLI)
    queries.server.ts      every DB read/write
    validation.ts          parseTip / parseFeedback, limits and messages (unit tested)
    topics.ts, text.ts, serialise.ts, http.server.ts   pure helpers
    seed-data.ts           original 2022 tips + diagnostics, curated starter tips
  components/              header, footer, theme switch, tip card, tip form, form bits, avatar, icons
  styles/                  tokens.css (colours; contrast-tested) + app.css
drizzle/                   generated SQL migrations (commit them)
scripts/                   db:migrate / db:seed CLIs
tests/unit/                Vitest
tests/e2e/                 Playwright: flows + API, a11y (axe light+dark, keyboard, text spacing), responsive
```

## Commands

- `npm run dev` serves http://localhost:6263 (strict port)
- `npm run check` = typecheck + lint + format check + unit tests
- `npm run test:e2e` builds and serves on port 6262 (override `E2E_PORT`), demo DB only
- `npm run db:generate` after editing `schema.ts`, then commit the new `drizzle/*.sql`

## Rules

- **No manual testing.** Behaviour changes need a unit or e2e test. `npm run check` and `npm run test:e2e` must be green before merge.
- **Validation lives in `validation.ts`** and runs on the server. Every rejection calls `logDiagnostic` with our fixed messages only. Never store user-typed text in diagnostics.
- **Feedback is private.** Never expose feedback messages or emails through a page or the API; only counts are public.
- **Migrations run themselves.** Every cold start calls `bootstrapDatabase` (advisory lock, idempotent). Never edit an applied migration; add a new one.
- **Accessibility is a gate.** axe must pass in light and dark, keyboard paths are tested, targets are at least 24px, and there's no sideways scroll from 320px. New colour tokens must be added to `tests/unit/contrast.test.ts`.
- **Progressive enhancement.** Forms are real `<form>`s and work with JavaScript off.
- **Secrets.** Only `DATABASE_URL`, set in Vercel (Production, sensitive). Never commit `.env` or print the value. Previews and CI run on the in-memory demo DB.
- **Unique ports.** Dev 6263, preview 6264, e2e 6262. Never kill other processes.

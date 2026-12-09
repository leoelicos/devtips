# DevTips

**Practical advice from other developers.** Share a short tip, browse by topic, send private feedback, and see which form rules people trip over.

**Live:** https://devtips-ten.vercel.app

![DevTips home at 1280px](docs/screenshots/home-1280.png)

## Why it exists

Good developer advice is scattered across threads, talks and code reviews. DevTips keeps the small, practical ideas in one place, with no sign-up:

- **Share a tip** in seconds: your tip (15–400 characters), a topic, and your name. It shows up at the top of the board, highlighted.
- **Browse** ten topics (UX, UI, Accessibility, CSS, JavaScript, TypeScript, Testing, Git, Performance, Career), search tips and names, and sort newest or oldest first.
- **Link to any tip** with its own page, plus more tips on the same topic.
- **Send feedback** (praise, idea, bug or complaint), with an optional email for a reply. Feedback is private: only counts are public.
- **Diagnostics:** every rejected submission is logged with the rules it failed (never what was typed), so you can see which fields need clearer hints. This was the point of the 2022 original, and it's kept and expanded here.

The original four tips and two diagnostics from 2022 are still in the seed data, along with a curated starter set.

## Accessible and responsive by default

- WCAG 2.2 AA: axe-core checks every page, plus error and success states, in light and dark mode in CI. Every colour pair is unit-tested for contrast.
- Works from 320px wide with no sideways scrolling. Touch targets are at least 24px, and most are 44px. WCAG 1.4.12 text spacing is tested.
- GOV.UK-style error summary: focused, announced, and each error links to its field. Inline errors use `aria-describedby`, and what you typed is kept.
- Skip link, focus moves to the heading on navigation, and success messages are announced and focused.
- Progressive enhancement: sharing a tip and sending feedback work with JavaScript turned off.
- Light, dark, or system theme, saved in a cookie so the page never flashes the wrong theme. Respects `prefers-reduced-motion` and Windows High Contrast.

| 320px                                           | 1280px                                            |
| ----------------------------------------------- | ------------------------------------------------- |
| ![Home at 320px](docs/screenshots/home-320.png) | ![Home at 1280px](docs/screenshots/home-1280.png) |

## Stack

| Layer   | Choice                                                                      |
| ------- | --------------------------------------------------------------------------- |
| App     | React Router 8 (framework mode, SSR) + React 19 + strict TypeScript         |
| Data    | Postgres via Drizzle ORM: Neon in production, PGlite (WASM) everywhere else |
| Style   | Plain CSS with design tokens, Inter + JetBrains Mono                        |
| Tests   | Vitest (unit, against real PGlite) + Playwright + axe-core                  |
| Quality | oxlint, oxfmt, GitHub Actions                                               |
| Hosting | Vercel (functions in `syd1`) + Neon free tier (AWS Sydney)                  |

The 2022 original was Express with static HTML and JSON files on disk, hosted on Heroku (now gone).

## Run it

```sh
npm install
npm run dev          # http://localhost:6263
```

No database needed: without `DATABASE_URL` the server boots an in-memory Postgres (PGlite), runs the migrations, and seeds the starter tips. Set `PGLITE_DIR=.data/pglite` in `.env` to keep data between restarts, or `DATABASE_URL` to use a real Postgres (see `.env.example`).

```sh
npm run check        # typecheck + lint + format + unit tests
npm run test:e2e     # build, serve on :6262 with the demo DB, run Playwright + axe
npm run db:generate  # after editing app/lib/schema.ts
npm run db:migrate   # apply migrations to DATABASE_URL (also happens automatically on boot)
```

## API

All JSON, no auth. Field names from the 2022 API (`tip`, `tip_id`, `error_id`, `time`, `feedbackType`, `feedback`) still work.

| Method | Path               | Body / query                                     | Notes                                         |
| ------ | ------------------ | ------------------------------------------------ | --------------------------------------------- |
| GET    | `/api/health`      |                                                  | `{ ok, database: "postgres" \| "demo" }`      |
| GET    | `/api/tips`        | `?q=&topic=ux&sort=new\|old&limit=50`            | `{ total, tips }`                             |
| POST   | `/api/tips`        | `{ "username", "topic", "tip" }`                 | 201, 422 with `errors` + `error_id`, 409 dupe |
| GET    | `/api/tips/:id`    |                                                  | one tip, or 404                               |
| GET    | `/api/feedback`    |                                                  | counts only: `{ total, byKind }`              |
| POST   | `/api/feedback`    | `{ "kind", "message", "email"? }`                | 201, or 422 with `errors` + `error_id`        |
| GET    | `/api/diagnostics` | `?limit=100`                                     | `[{ error_id, form, time, errors }]`          |
| POST   | `/api/diagnostics` | `{ "isValid": false, "errors": { field: msg } }` | 201 logged (the original contract)            |

## Deploy

The `devtips` Vercel project is connected to this repo: `main` deploys to production, and every PR gets a preview. Vercel detects React Router automatically, and `vercel.json` pins functions to Sydney (`syd1`), next to the free Neon project `devtips` (AWS `ap-southeast-2`).

| Environment | `DATABASE_URL`                      |
| ----------- | ----------------------------------- |
| Production  | Neon `devtips`, pooled, sensitive   |
| Preview     | unset: demo mode (in-memory PGlite) |

On its first request each server instance runs `bootstrapDatabase`. Inside one transaction holding a Postgres advisory lock, it applies pending migrations and seeds an empty database, so a fresh database or a new migration needs no manual step. Previews deliberately run in demo mode so test data never touches production.

## Project layout

See [AGENTS.md](AGENTS.md) for the repo map and contribution rules.

## License

© Leo Wong. Licensed under the [MIT License](./LICENSE).

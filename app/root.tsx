import {
  data,
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteLoaderData,
} from 'react-router';
import type { Route } from './+types/root';
import interUrl from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
import { RouteFocus } from './components/RouteFocus';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { getTheme } from './lib/cookies.server';
import { isDemoDatabase } from './lib/db.server';
import { SITE } from './lib/meta';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import './styles/app.css';

const securityHeaders: Route.MiddlewareFunction = async (_args, next) => {
  const response = await next();
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  return response;
};

export const middleware: Route.MiddlewareFunction[] = [securityHeaders];

export async function loader({ request }: Route.LoaderArgs) {
  return data({ theme: await getTheme(request), demo: isDemoDatabase() });
}

export const links: Route.LinksFunction = () => [
  { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
  { rel: 'manifest', href: '/site.webmanifest' },
  { rel: 'preload', href: interUrl, as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const root = useRouteLoaderData<typeof loader>('root');
  const theme = root?.theme ?? 'system';
  return (
    <html lang="en-AU" data-theme={theme === 'system' ? undefined : theme}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="color-scheme" content={theme === 'system' ? 'light dark' : theme} />
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#f7f7f4" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0d1117" />
        <meta
          name="description"
          content="DevTips: practical advice from other developers. Share a tip, browse by topic, and send feedback."
        />
        <Meta />
        <Links />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  return (
    <>
      <SiteHeader theme={loaderData.theme} />
      {loaderData.demo ? (
        <p className="demo-banner">
          Demo mode: tips live in memory on this server and reset when it restarts.
        </p>
      ) : null}
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <SiteFooter />
      <RouteFocus />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const root = useRouteLoaderData<typeof loader>('root');
  let status = 500;
  let heading = 'Something broke';
  let details = 'An unexpected error occurred. Try again, or head back to the tips.';
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    status = error.status;
    if (error.status === 404) {
      heading = 'Page not found';
      details =
        "That page doesn't exist. Even good developers mistype a URL now and then: here's a tip, check the link and try again.";
    } else {
      details = error.statusText || details;
    }
  } else if (import.meta.env.DEV && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <>
      <title>{`${status} ${heading} · ${SITE}`}</title>
      <SiteHeader theme={root?.theme ?? 'system'} />
      <main id="main" tabIndex={-1}>
        <div className="container error-page">
          <pre className="error-page__term" aria-hidden="true">
            <code>
              <span className="term-dim">$</span> GET {status === 404 ? '/this-page' : '/'}
              {'\n'}
              <span className="term-err">
                {status} {status === 404 ? 'Not Found' : 'Error'}
              </span>
            </code>
          </pre>
          <h1>{heading}</h1>
          <p>{details}</p>
          <Link className="button" to="/">
            Back to the tips
          </Link>
          {stack ? (
            <pre className="error-page__stack">
              <code>{stack}</code>
            </pre>
          ) : null}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

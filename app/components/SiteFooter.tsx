export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <p>
          DevTips began in 2022 as an Express + JSON-file bootcamp app. Rebuilt in 2026 with React
          Router, TypeScript and Postgres.
        </p>
        <p>
          <a href="https://github.com/leoelicos/devtips">Source on GitHub</a>
          <span aria-hidden="true"> · </span>
          <a href="/api/tips">JSON API</a>
          <span aria-hidden="true"> · </span>
          <a href="https://leowong.vercel.app">Made by Leo Wong</a>
        </p>
      </div>
    </footer>
  );
}

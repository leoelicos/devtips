import { Link, NavLink } from 'react-router';
import type { Theme } from '~/lib/cookies.server';
import { LogoMark, MessageIcon, PulseIcon } from './icons';
import { ThemeSwitch } from './ThemeSwitch';

export function SiteHeader({ theme }: { theme: Theme }) {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link to="/" className="brand" aria-label="DevTips home">
          <LogoMark className="brand__mark" />
          <span className="brand__word" aria-hidden="true">
            Dev<span>Tips</span>
          </span>
        </Link>
        <nav aria-label="Main" className="site-nav">
          <NavLink to="/" end className="site-nav__link">
            <span>Tips</span>
          </NavLink>
          <NavLink to="/feedback" className="site-nav__link">
            <MessageIcon />
            <span>Feedback</span>
          </NavLink>
          <NavLink to="/diagnostics" className="site-nav__link">
            <PulseIcon />
            <span>
              <span className="hide-narrow">Diagnostics</span>
              <span className="show-narrow">Stats</span>
            </span>
          </NavLink>
        </nav>
        <ThemeSwitch theme={theme} />
      </div>
    </header>
  );
}

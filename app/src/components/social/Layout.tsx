import { useMatch, useMatches, useRouterState } from '@tanstack/react-router';
import { useEffect, type ReactNode } from 'react';
import type { Track } from '../../../../src/data/social.ts';
import { SEARCH_MAX } from '../../../../src/lib/search.ts';
import { initCommands } from '../../../../src/lib/commands.ts';
import { initSearch } from '../../../../src/lib/search-dialog.ts';
import { clubHref, socialHref, socialSignInHref } from '../../lib/links.ts';
import { Logo } from '../club/Logo.tsx';
import { Avatar } from './Avatar.tsx';
import { SocialLink } from './SocialLink.tsx';
import { Symbols } from './Symbols.tsx';

/** The nav item a Social page belongs to, set as a route's staticData. */
export type Section = 'floor' | 'list' | 'problems' | 'verify' | 'notifications';

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    section?: Section;
  }
}

export interface Chrome {
  readonly member: { readonly name: string } | null;
  readonly profile: { readonly handle: string; readonly track: Track; readonly sealed: boolean } | null;
  readonly unread: number;
  /** When the page was drawn, so every “3h ago” on it is measured from one moment. */
  readonly now: string;
}

const NAV: readonly { section: Section; path: string; label: string; icon: string }[] = [
  { section: 'floor', path: '/', label: 'Floor', icon: 'i-floor' },
  { section: 'list', path: '/list', label: 'The List', icon: 'i-list' },
  { section: 'problems', path: '/problems', label: 'Problems', icon: 'i-problem' },
  { section: 'verify', path: '/verify', label: 'Get ticked', icon: 'tk' },
];

/** Social's side rail, footer and search dialog around a page. Get ticked leaves the nav once someone holds the seal. */
export function SocialLayout({ chrome, children }: { chrome: Chrome; children: ReactNode }) {
  const section = useMatches({ select: (matches) => matches.findLast((match) => match.staticData.section)?.staticData.section });
  /* The path as the visitor sees it, so signing in comes back here. */
  const here = useRouterState({ select: (state) => `${state.location.pathname.replace(/^\/social(?=\/|$)/, '') || '/'}${state.location.searchStr}` });
  const href = useRouterState({ select: (state) => state.location.href });
  const { member, profile, unread } = chrome;
  /* Asking from a room keeps the room, so the composer starts there. */
  const floor = useMatch({ from: '/social/', shouldThrow: false });

  useEffect(() => {
    initCommands();
    initSearch();
    /* iOS Safari only shows :active press states once the page listens for touches. */
    const touch = () => {};
    document.addEventListener('touchstart', touch, { passive: true });
    return () => document.removeEventListener('touchstart', touch);
  }, []);

  /* A strip that scrolls sideways on a phone keeps its current item in view, even when it sits past the edge. */
  useEffect(() => {
    for (const strip of document.querySelectorAll<HTMLElement>('.scroller')) {
      const current = strip.querySelector<HTMLElement>('[aria-current="page"]');
      if (current && strip.scrollWidth > strip.clientWidth) strip.scrollLeft = current.offsetLeft - (strip.clientWidth - current.offsetWidth) / 2;
    }
  }, [href]);

  return (
    <>
      <Symbols />
      <div className="shell">
        <header className="dock">
          <a className="brand" href={socialHref('/')} aria-label="The Rest Is Accountancy Social, home">
            <Logo brand="club" className="wordmark" />
            <span className="tape">social</span>
          </a>
          <nav className="nav" aria-label="Main">
            {NAV.filter((item) => item.section !== 'verify' || !profile?.sealed).map((item) => (
              <a key={item.section} href={socialHref(item.path)} aria-current={item.section === section ? 'page' : undefined}>
                <svg aria-hidden="true">
                  <use href={`#${item.icon}`} />
                </svg>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
          <div className="dock-end">
            <a className="icon-btn" href={socialHref('/search')} aria-keyshortcuts="Control+K Meta+K" data-search-open>
              <svg aria-hidden="true">
                <use href="#i-search" />
              </svg>
              <span className="dock-label">Search</span>
            </a>
            {member ? (
              <>
                <a className="icon-btn bell" href={socialHref('/notifications')} aria-current={section === 'notifications' ? 'page' : undefined}>
                  <svg aria-hidden="true">
                    <use href="#i-bell" />
                  </svg>
                  <span className="dock-label">Notifications</span>
                  {unread > 0 && (
                    <span className="count">
                      {unread}
                      <span className="sr-only"> unread</span>
                    </span>
                  )}
                </a>
                <a className="me" href={socialHref('/me')} aria-current={profile && here.split(/[?#]/)[0] === `/@${profile.handle}` ? 'page' : undefined}>
                  <Avatar name={member.name} track={profile?.track} sealed={profile?.sealed ?? false} size="sm" />
                  <span className="dock-label">Profile</span>
                </a>
              </>
            ) : (
              <div className="join">
                <a className="btn sm ghost" href={socialSignInHref(here)}>
                  Sign in
                </a>
                <a className="btn sm" href={socialHref('/request')}>
                  Request to join
                </a>
              </div>
            )}
          </div>
          {profile && (
            <SocialLink className="btn dock-ask" to="/social" search={{ room: floor?.search.room, feed: floor?.search.feed, jurisdiction: floor?.search.jurisdiction, compose: true }}>
              <svg aria-hidden="true">
                <use href="#i-plus" />
              </svg>
              <span className="dock-label">Ask the Floor</span>
            </SocialLink>
          )}
        </header>
        <div className="shell-main">
          <main id="main" tabIndex={-1}>
            {children}
          </main>
          <footer className="foot">
            <p>Ticks confirm credentials. They never vouch for advice.</p>
            <nav aria-label="Footer">
              <a href={socialHref('/ticks')}>What a tick means</a>
              <a href={socialHref('/nominate')}>Nominate someone</a>
              {member ? <a href={socialHref('/invites')}>Invite someone</a> : <a href={socialHref('/request')}>Request to join</a>}
              <a href={clubHref('/')}>The club</a>
              <a href={clubHref('/privacy')}>Privacy</a>
            </nav>
          </footer>
        </div>
      </div>
      {/* The dialog fetches from the host the page is on: the social host would be another origin from /social on the club's. */}
      <dialog className="modal card search" id="search" aria-labelledby="search-title" data-endpoint={socialHref('/search')} data-nominate={socialHref('/nominate')}>
        <h2 className="sr-only" id="search-title">
          Search
        </h2>
        <div className="s-box">
          <svg className="ic" aria-hidden="true">
            <use href="#i-search" />
          </svg>
          <input
            id="s-q"
            className="s-input"
            type="search"
            role="combobox"
            aria-expanded="false"
            aria-controls="s-list"
            aria-autocomplete="list"
            aria-label="Search people and posts"
            placeholder="Search people and posts"
            autoComplete="off"
            spellCheck={false}
            maxLength={SEARCH_MAX}
          />
        </div>
        <div id="s-list" role="listbox" aria-label="Results" />
        <p className="s-hint" id="s-hint">
          Type a name, a handle, a topic or words from a post.
        </p>
        <p className="sr-only" role="status" id="s-count" />
        <p className="s-keys small" aria-hidden="true">
          <kbd>↑</kbd> <kbd>↓</kbd> move · <kbd>Enter</kbd> open · <kbd>Esc</kbd> close
        </p>
        <button className="icon-btn close" type="button" aria-label="Close search" data-search-close>
          <svg aria-hidden="true">
            <use href="#i-x" />
          </svg>
        </button>
      </dialog>
    </>
  );
}

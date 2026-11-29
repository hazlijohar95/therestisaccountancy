import { createFileRoute, notFound, redirect } from '@tanstack/react-router';
import { z } from 'zod';
import { SocialLink } from '../../components/social/SocialLink.tsx';
import { useRef, useState, type FormEvent } from 'react';
import { SERVICES, SHELF_KINDS, SHELF_LIMITS, TICK_SOURCES, VOUCHES_TO_TICK, type TickSource } from '../../../../src/data/social.ts';
import { Avatar } from '../../components/social/Avatar.tsx';
import { BodyLogo } from '../../components/social/BodyLogo.tsx';
import { trackNames } from '../../../../src/data/social.ts';
import { CopyLinkItem } from '../../components/social/CopyLinkItem.tsx';
import { Menu } from '../../components/social/Menu.tsx';
import { useSignInHref } from '../../components/social/here.ts';
import { NoticeLine, NoticeProvider, useSay } from '../../components/social/Notice.tsx';
import { PostCard } from '../../components/social/PostCard.tsx';
import { useReport } from '../../components/social/ReportDialog.tsx';
import { Tick } from '../../components/social/Tick.tsx';
import { FieldError } from '../../components/FieldError.tsx';
import { useAction } from '../../components/useAction.ts';
import { follow, profilePage, unfollow, vouch } from '../../functions/social-profiles.ts';
import { addShelfItem, removeShelfItem, saveItem, unsaveItem } from '../../functions/social-shelf.ts';
import { socialHref } from '../../lib/links.ts';
import { socialTitle } from '../../lib/title.ts';

/** The parts of a profile, each its own tab. Credentials lead: they are why anyone reads a profile here. */
const TABS = [
  { id: 'credentials', label: 'Credentials' },
  { id: 'posts', label: 'Posts' },
  { id: 'casebook', label: 'Casebook' },
  { id: 'shelf', label: 'Shelf' },
  { id: 'saved', label: 'Saved' },
] as const;
type Tab = (typeof TABS)[number]['id'];

export const Route = createFileRoute('/social/@{$handle}')({
  validateSearch: z.object({ tab: z.enum(TABS.map((t) => t.id)).optional().catch(undefined) }),
  loader: async ({ params }) => {
    const page = await profilePage({ data: params.handle });
    if (!page) throw notFound();
    if (page.profile.handle !== params.handle) throw redirect({ to: '/social/@{$handle}', params: { handle: page.profile.handle } });
    return page;
  },
  head: ({ loaderData }) => ({
    meta: [
      ...socialTitle(loaderData ? `${loaderData.profile.name} (@${loaderData.profile.handle})` : 'Not found'),
      ...(loaderData?.profile.headline ? [{ name: 'description', content: loaderData.profile.headline }] : []),
    ],
  }),
  notFoundComponent: Missing,
  component: Profile,
});

type Page = NonNullable<Awaited<ReturnType<typeof profilePage>>>;

function Missing() {
  const { handle } = Route.useParams();
  return (
    <div className="page">
      <div className="card empty">
        <h1 className="head">No one here goes by @{handle}.</h1>
        <p>Check the spelling, or find people on The List.</p>
        <SocialLink className="btn sm" to="/social/list">
          See The List
        </SocialLink>
      </div>
    </div>
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/* Halftone by count: one entry is the lightest dot, eight or more is solid. */
const level = (n: number) => (n === 0 ? 0 : n <= 1 ? 1 : n <= 3 ? 2 : n <= 5 ? 3 : n <= 7 ? 4 : 5);

function Profile() {
  const page = Route.useLoaderData();
  const { profile, own, counts, invitedBy, signedIn, accounts } = page;
  const tabs = TABS.filter((t) => t.id !== 'saved' || own);
  const tab: Tab = tabs.find((t) => t.id === Route.useSearch().tab)?.id ?? 'credentials';
  const facts = [trackNames[profile.track], profile.sector, profile.city, profile.jurisdictions.join(' · ')].filter(Boolean);
  return (
    <div className="page profile">
      <div>
        <NoticeProvider>
          <section className="hero card" aria-labelledby="name">
            <div className="cover" />
            <div className="inner">
              <div className="hero-top">
                <Avatar name={profile.name} track={profile.track} sealed={profile.sealed} size="lg" />
                <div className="actions">
                  {own ? (
                    <SocialLink className="btn sm ghost" to="/social/edit">
                      Edit profile
                    </SocialLink>
                  ) : signedIn ? (
                    <FollowButton handle={profile.handle} name={profile.name} following={page.following} />
                  ) : (
                    <SignInToFollow />
                  )}
                  <ProfileMenu page={page} />
                </div>
              </div>
              <h1 className="display" id="name">
                {profile.name}
                {profile.sealed && (
                  <svg className="seal" role="img" aria-label="Has the seal">
                    <use href="#seal" />
                  </svg>
                )}
              </h1>
              <span className="handle">@{profile.handle}</span>
              {profile.headline ? <p className="headline">{profile.headline}</p> : own && <p className="headline small">Add a headline. One line on what you post about.</p>}
              <p className="hero-facts">
                {facts.map((fact) => (
                  <span key={fact}>{fact}</span>
                ))}
              </p>
              {accounts.length > 0 && (
                <ul className="links">
                  {accounts.map((a) => (
                    <li key={a.id}>
                      <Tick source="account" state="ticked" />
                      <a href={a.url} rel="noopener noreferrer me">
                        {a.platform} · @{a.handle}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              {profile.topics.length > 0 && (
                <div className="traits">
                  {profile.topics.map((t) => (
                    <span key={t} className="tag">
                      {t}
                    </span>
                  ))}
                </div>
              )}
              <p className="counts">
                <span>
                  <b>{counts.followers}</b> {counts.followers === 1 ? 'follower' : 'followers'}
                </span>
                <span>
                  <b>{counts.following}</b> following
                </span>
                {invitedBy && (
                  <span>
                    Invited by{' '}
                    <SocialLink to="/social/@{$handle}" params={{ handle: invitedBy.handle }}>
                      {invitedBy.name}
                    </SocialLink>
                  </span>
                )}
              </p>
              <NoticeLine />
            </div>
            <nav className="tabs profile-tabs scroller" aria-label="Profile">
              {tabs.map((t) => (
                <SocialLink key={t.id} className="tab" to="/social/@{$handle}" params={{ handle: profile.handle }} search={t.id === 'credentials' ? {} : { tab: t.id }} current={t.id === tab} resetScroll={false}>
                  {t.label}
                </SocialLink>
              ))}
            </nav>
          </section>
        </NoticeProvider>

        {tab === 'credentials' && (
          <NoticeProvider>
            <Claims page={page} />
          </NoticeProvider>
        )}
        {tab === 'casebook' && <Casebook page={page} />}
        {tab === 'saved' && own && (
          <NoticeProvider>
            <Saved page={page} />
          </NoticeProvider>
        )}
        {tab === 'shelf' && (
          <NoticeProvider>
            <Shelf page={page} />
          </NoticeProvider>
        )}
        {tab === 'posts' && (
          <NoticeProvider>
            <section className="section card" aria-labelledby="posts-title">
              <h2 className="sr-only" id="posts-title">
                Posts
              </h2>
              <NoticeLine />
              {page.posts.length ? (
                <div className="feed flush">
                  {page.posts.map((post) => (
                    <PostCard key={post.id} post={post} signedIn={signedIn} />
                  ))}
                </div>
              ) : (
                <div className="empty">
                  <p>{own ? 'You have not posted yet.' : 'No posts yet.'}</p>
                  {own && (
                    <SocialLink className="btn sm" to="/social">
                      Ask the Floor
                    </SocialLink>
                  )}
                </div>
              )}
            </section>
          </NoticeProvider>
        )}
      </div>
      <Side page={page} />
    </div>
  );
}

/** The ⋯ beside Follow: Copy link and Report for a visitor; the owner's other tools for the owner. */
function ProfileMenu({ page }: { page: Page }) {
  const { profile, own, signedIn } = page;
  const report = useReport({ target: 'profile', handle: profile.handle, about: `@${profile.handle}` });
  const canReport = signedIn && !own;
  return (
    <>
      <Menu label={own ? 'More for your profile' : `More for @${profile.handle}`} className="hero-menu">
        <CopyLinkItem path={`/@${profile.handle}`} />
        {own && (
          <>
            {profile.sealed && (
              <SocialLink className="menu-item" to="/social/badge">
                <svg aria-hidden="true">
                  <use href="#tk" />
                </svg>
                Get your badge
              </SocialLink>
            )}
            <SocialLink className="menu-item" to="/social/invites">
              <svg aria-hidden="true">
                <use href="#i-plus" />
              </svg>
              Invites
            </SocialLink>
            <a className="menu-item" href={socialHref('/casebook/new')}>
              <svg aria-hidden="true">
                <use href="#i-file" />
              </svg>
              Add to casebook
            </a>
          </>
        )}
        {canReport && (
          <button className="menu-item" type="button" onClick={report.open}>
            <svg aria-hidden="true">
              <use href="#i-flag" />
            </svg>
            Report
          </button>
        )}
      </Menu>
      {canReport && report.dialog}
    </>
  );
}

function SignInToFollow() {
  return (
    <a className="btn sm" href={useSignInHref()}>
      Sign in to follow
    </a>
  );
}

function FollowButton({ handle, name, following }: { handle: string; name: string; following: boolean }) {
  const on = useAction(follow);
  const off = useAction(unfollow);
  const say = useSay();
  const toggle = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const outcome = await (following ? off : on).run({ handle });
    if (outcome) say(outcome.ok ? { tone: 'quiet', text: following ? 'Unfollowed.' : `Following ${name}.` } : { tone: 'error', text: outcome.message });
  };
  return (
    <form method="POST" onSubmit={toggle}>
      <button className={following ? 'btn sm ghost' : 'btn sm'} type="submit">
        {following ? (
          <>
            Following<span className="sr-only">. Select to unfollow.</span>
          </>
        ) : (
          'Follow'
        )}
      </button>
    </form>
  );
}

function Claims({ page }: { page: Page }) {
  const { claims, accounts, own, canVouch, profile } = page;
  const sources = [...new Set<TickSource>([...(accounts.length ? ['account' as const] : []), ...claims.map((c) => c.source)])];
  return (
    <section className="section card" aria-labelledby="claims-title">
      <header>
        <h2 className="head" id="claims-title">
          Credentials
        </h2>
        <span className="small">
          <SocialLink to="/social/ticks">What a tick means</SocialLink>
        </span>
      </header>
      <NoticeLine />
      <div className="claims-wrap">
        {claims.length + accounts.length === 0 ? (
          <div className="empty">
            <p>No claims yet.</p>
            {own && (
              <a className="btn sm" href={socialHref('/verify')}>
                Get ticked
              </a>
            )}
          </div>
        ) : (
          <>
            <table className="claims">
              <caption className="sr-only">Claims about {profile.name}, and how each was checked</caption>
              <thead className="sr-only">
                <tr><th scope="col">Tick</th><th scope="col">Claim</th><th scope="col">How it was checked</th><th scope="col">Status</th></tr>
              </thead>
              <tbody>
                {accounts.map((a) => (
                  <tr key={`a${a.id}`} data-state="ticked">
                    <td>
                      <Tick source="account" state="ticked" />
                    </td>
                    <th scope="row" className="what">
                      {a.platform} · @{a.handle}
                    </th>
                    <td className="src">{TICK_SOURCES.account.name}</td>
                    <td className="when">Proven</td>
                  </tr>
                ))}
                {claims.map((c) => (
                  <tr key={`c${c.id}`} data-state={c.state}>
                    <td>
                      <Tick source={c.source} state={c.tick} vouches={c.vouches} />
                    </td>
                    <th scope="row" className="what">
                      <span className="with-logo">
                        {c.bodyId && <BodyLogo id={c.bodyId} />}
                        {c.label}
                      </span>
                    </th>
                    <td className="src">
                      {TICK_SOURCES[c.source].name}
                      {c.kind === 'experience' && c.vouches > 0 && ` · ${c.vouches} of ${VOUCHES_TO_TICK}`}
                    </td>
                    <td className="when">
                      {c.kind === 'experience' && c.state === 'ticked' ? `Vouched by ${c.vouches} members` : c.when}
                      {c.due !== null && (
                        <>
                          <br />
                          <span className="due-chip">
                            Lapses in {c.due} {c.due === 1 ? 'day' : 'days'}
                          </span>
                        </>
                      )}
                      {canVouch && c.kind === 'experience' && !c.vouchedByViewer && <VouchButton claim={c.id} label={c.label} />}
                      {canVouch && c.kind === 'experience' && c.vouchedByViewer && (
                        <>
                          <br />
                          You vouched
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="claims-foot">
              {sources.map((source) => (
                <span key={source}>
                  <Tick source={source} state={source === 'self' ? 'self' : 'ticked'} />
                  {TICK_SOURCES[source].name}
                </span>
              ))}
            </div>
          </>
        )}
      </div>
      <p className="small">
        Ticks confirm credentials. They never vouch for advice. A tick lapses unless it is renewed, and a lapsed one is struck through.
        {own && (
          <>
            {' '}
            Self-declared claims are ticked once {VOUCHES_TO_TICK} members with the seal vouch for them. <a href={socialHref('/verify')}>Add or renew claims</a>.
          </>
        )}
      </p>
    </section>
  );
}

function VouchButton({ claim, label }: { claim: number; label: string }) {
  const send = useAction(vouch);
  const say = useSay();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const outcome = await send.run({ claim });
    if (outcome) say(outcome.ok ? { tone: 'quiet', text: outcome.value.ticked ? 'Vouched. That was the third: it is ticked.' : 'Vouched.' } : { tone: 'error', text: outcome.message });
  };
  return (
    <form method="POST" onSubmit={submit}>
      <button className="btn sm ghost" type="submit">
        Vouch<span className="sr-only"> for {label}</span>
      </button>
    </form>
  );
}

function Casebook({ page }: { page: Page }) {
  const { heat, roles, own, firstYear, latestYear } = page;
  const span = Math.max(1, latestYear - firstYear);
  const cell = (industry: string, service: string) => heat.cells.find((c) => c.industry === industry && c.service === service) ?? { entries: 0, cosigned: 0 };
  return (
    <section className="section card" id="casebook" aria-labelledby="casebook-title">
      <header>
        <h2 className="head" id="casebook-title">
          Casebook
        </h2>
        <span className="small">Size bands and years only. No client names.</span>
      </header>
      {heat.entries > 0 ? (
        <div className="heat-wrap">
          <div className="heat" role="table" aria-label="Engagements by industry and type of work">
            <div className="hr" role="row">
              <span role="columnheader">
                <span className="sr-only">Industry</span>
              </span>
              {SERVICES.map((service) => (
                <span key={service} className="ch" role="columnheader">
                  {service}
                </span>
              ))}
            </div>
            {heat.industries.map((industry) => (
              <div key={industry} className="hr" role="row">
                <span className="rh" role="rowheader">
                  {industry}
                </span>
                {SERVICES.map((service) => {
                  const c = cell(industry, service);
                  return (
                    <span key={service} className={`cell ht-${level(c.entries)}`} role="cell" tabIndex={c.entries ? 0 : undefined} aria-label={`${industry}, ${service}: ${plural(c.entries, 'engagement', 'engagements')}, ${c.cosigned} co-signed`}>
                      {c.cosigned > 0 && (
                        <span className="cs" aria-hidden="true">
                          <svg>
                            <use href="#tk" />
                          </svg>
                        </span>
                      )}
                      {c.entries > 0 && (
                        <span className="tip" aria-hidden="true">
                          {plural(c.entries, 'engagement', 'engagements')} · {c.cosigned} co-signed
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="heat-legend" aria-hidden="true">
            <span className="scale">
              Fewer{' '}
              {[1, 2, 3, 4, 5].map((l) => (
                <i key={l} className={`ht-${l}`} />
              ))}{' '}
              More
            </span>
            <span className="scale">
              <span className="cs-key">
                <svg>
                  <use href="#tk" />
                </svg>
              </span>{' '}
              Co-signed by a colleague with the seal
            </span>
          </div>
          <div className="heat-stats">
            <div>
              <b>{heat.entries}</b>
              <small>{heat.entries === 1 ? 'engagement' : 'engagements'}</small>
            </div>
            <div>
              <b>{heat.cosigned}</b>
              <small>co-signed</small>
            </div>
            <div>
              <b>{heat.industries.length}</b>
              <small>{heat.industries.length === 1 ? 'industry' : 'industries'}</small>
            </div>
          </div>
        </div>
      ) : (
        <div className="empty">
          <p className="head">No entries yet.</p>
          <p>{own ? 'Log work by type, industry and size band. No client names.' : 'Entries show work by type, industry and size band. Never the client.'}</p>
          {own && (
            <a className="btn sm" href={socialHref('/casebook/new')}>
              <svg aria-hidden="true">
                <use href="#i-plus" />
              </svg>{' '}
              Add an entry
            </a>
          )}
        </div>
      )}
      {roles.length > 0 && (
        <div className="timeline">
          <div className="axis" aria-hidden="true">
            <span>{firstYear}</span>
            <span>{Math.round(firstYear + span / 2)}</span>
            <span>Now</span>
          </div>
          <ol className="tl-list" aria-label="Roles">
            {roles.map((role) => (
              <li key={role.id} className="tl-row">
                <div className="bar" aria-hidden="true">
                  <div className={role.to === null ? 'now' : undefined} style={{ '--x': `${((role.from - firstYear) / span) * 100}%`, '--w': `${(((role.to ?? latestYear) - role.from) / span) * 100}%` }} />
                </div>
                <p className="tl-label">
                  <b>{role.title}</b> · {role.employer}{' '}
                  <span className="pixel">
                    {role.from}–{role.to ?? 'now'}
                  </span>
                </p>
              </li>
            ))}
          </ol>
        </div>
      )}
      {own && heat.entries > 0 && (
        <a className="small" href={socialHref('/casebook/new')}>
          Add an entry or a role
        </a>
      )}
    </section>
  );
}

function Saved({ page }: { page: Page }) {
  const remove = useAction(unsaveItem);
  const say = useSay();
  const unsave = async (event: FormEvent<HTMLFormElement>, item: number) => {
    event.preventDefault();
    const outcome = await remove.run({ item });
    if (outcome) say(outcome.ok ? { tone: 'quiet', text: 'Removed from Saved.' } : { tone: 'error', text: outcome.message });
  };
  return (
    <section className="section card" id="saved" aria-labelledby="saved-title">
      <header>
        <h2 className="head" id="saved-title">
          Saved
        </h2>
        <span className="small">Only you see this.</span>
      </header>
      <NoticeLine />
      {page.saved.length ? (
        <ul className="saved-list">
          {page.saved.map((item) => (
            <li key={item.id}>
              <svg className="ic" aria-hidden="true">
                <use href="#i-file" />
              </svg>
              <span>
                <a href={item.url} rel="noopener noreferrer nofollow ugc">
                  <b>{item.title}</b>
                </a>
                <br />
                <SocialLink to="/social/@{$handle}" params={{ handle: item.owner.handle }}>
                  {item.owner.name}
                </SocialLink>{' '}
                · {item.kind}
              </span>
              <form method="POST" onSubmit={(event) => unsave(event, item.id)}>
                <button className="btn sm ghost" type="submit">
                  Remove<span className="sr-only"> {item.title} from Saved</span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty">
          <p>Nothing saved yet. Save templates and explainers from anyone’s shelf.</p>
          <SocialLink className="btn sm ghost" to="/social/list">
            Browse The List
          </SocialLink>
        </div>
      )}
    </section>
  );
}

function Shelf({ page }: { page: Page }) {
  const { shelf, own, signedIn } = page;
  return (
    <section className="section card" id="shelf" aria-labelledby="shelf-title">
      <header>
        <h2 className="head" id="shelf-title">
          Shelf
        </h2>
        <span className="small">{own ? 'Work you share in public. Link to it; we never host the file.' : 'Work they share in public.'}</span>
      </header>
      <NoticeLine />
      {shelf.length ? (
        <div className="shelf">
          {shelf.map((item) => (
            <article key={item.id} className="item" aria-labelledby={`item-${item.id}`}>
              <span className="ic" aria-hidden="true">
                <svg>
                  <use href="#i-file" />
                </svg>
              </span>
              <p className="kicker">{item.kind}</p>
              <h3 id={`item-${item.id}`}>
                <a href={item.url} rel="noopener noreferrer nofollow ugc">
                  {item.title}
                </a>
              </h3>
              <div className="nums">
                <span>
                  <svg aria-hidden="true">
                    <use href="#i-down" />
                  </svg>{' '}
                  {plural(item.saves, 'save', 'saves')}
                </span>
              </div>
              {item.mine ? <TakeDown item={item.id} title={item.title} /> : signedIn ? <SaveButton item={item.id} title={item.title} saved={item.savedByViewer} /> : null}
            </article>
          ))}
        </div>
      ) : (
        <div className="empty">
          <p>{own ? 'Nothing on your shelf yet.' : 'Nothing shared yet.'}</p>
        </div>
      )}
      {own && <AddToShelf />}
    </section>
  );
}

function TakeDown({ item, title }: { item: number; title: string }) {
  const remove = useAction(removeShelfItem);
  const say = useSay();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const outcome = await remove.run({ item });
    if (outcome) say(outcome.ok ? { tone: 'note', text: 'Taken off your shelf.' } : { tone: 'error', text: outcome.message });
  };
  return (
    <details className="remove">
      <summary className="act">
        Take down<span className="sr-only"> {title}</span>
      </summary>
      <form method="POST" onSubmit={submit}>
        <p className="small">It leaves everyone’s Saved list too.</p>
        <button className="btn sm danger" type="submit">
          Take it down
        </button>
      </form>
    </details>
  );
}

function SaveButton({ item, title, saved }: { item: number; title: string; saved: boolean }) {
  const save = useAction(saveItem);
  const unsave = useAction(unsaveItem);
  const say = useSay();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const outcome = await (saved ? unsave : save).run({ item });
    if (outcome) say(outcome.ok ? { tone: 'quiet', text: saved ? 'Removed from Saved.' : 'Saved. Only you see your Saved list.' } : { tone: 'error', text: outcome.message });
  };
  return (
    <form method="POST" onSubmit={submit}>
      <button className="btn sm ghost" type="submit" id={`save-${item}`} aria-pressed={saved}>
        {saved ? (
          <>
            <svg aria-hidden="true">
              <use href="#tk" />
            </svg>{' '}
            Saved
          </>
        ) : (
          'Save'
        )}
        <span className="sr-only"> {title}</span>
      </button>
    </form>
  );
}

function AddToShelf() {
  const details = useRef<HTMLDetailsElement>(null);
  const add = useAction(addShelfItem);
  const say = useSay();
  const [draft, setDraft] = useState({ title: '', kind: SHELF_KINDS[0] as string, url: '' });
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const outcome = await add.run(draft);
    if (!outcome?.ok) return;
    setDraft({ title: '', kind: SHELF_KINDS[0], url: '' });
    if (details.current) details.current.open = false;
    say({ tone: 'note', text: 'Added to your shelf.' });
  };
  const title = add.field('title', { id: 's-title-error' });
  const url = add.field('url', { id: 's-url-error' });
  const failure = add.failure;
  return (
    <details className="add-shelf" ref={details}>
      <summary className="btn sm ghost">
        <svg aria-hidden="true">
          <use href="#i-plus" />
        </svg>{' '}
        Add to your shelf
      </summary>
      <form method="POST" ref={add.form} onSubmit={submit} noValidate>
        {failure && (
          <p className="error" role="alert">
            {failure}
          </p>
        )}
        <div className="row2">
          <div className="field">
            <label htmlFor="s-title">Title</label>
            <input className="input" id="s-title" name="title" maxLength={SHELF_LIMITS.title} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} {...title.input} />
            <FieldError field={title} />
          </div>
          <div className="field">
            <label htmlFor="s-kind">What it is</label>
            <select className="input" id="s-kind" name="kind" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}>
              {SHELF_KINDS.map((kind) => (
                <option key={kind}>{kind}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="s-url">Link</label>
          <input className="input" id="s-url" name="url" type="url" inputMode="url" maxLength={SHELF_LIMITS.url} placeholder="https://" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} aria-invalid={url.input['aria-invalid']} aria-describedby={url.input['aria-describedby'] ?? 's-url-hint'} />
          {url.error ? (
            <FieldError field={url} />
          ) : (
            <span className="hint" id="s-url-hint">
              An https link to where it is public: a drive folder, a post, a video.
            </span>
          )}
        </div>
        <button className="btn sm" type="submit">
          Add to shelf
        </button>
      </form>
    </details>
  );
}

function Side({ page }: { page: Page }) {
  const { checklist, record, own } = page;
  const steps = checklist
    ? [
        { label: 'Get ticked', done: checklist.ticked, href: socialHref('/verify') },
        { label: 'Write a headline', done: checklist.headline, href: socialHref('/edit') },
        { label: 'Add a casebook entry', done: checklist.casebook, href: socialHref('/casebook/new') },
        { label: 'Answer a problem', done: checklist.answered, href: socialHref('/problems') },
        { label: 'Copy your badge for your bio', done: checklist.badge, href: socialHref('/badge') },
      ]
    : [];
  const stepsDone = steps.filter((step) => step.done).length;
  const share = (n: number) => (record.rated ? (n / record.rated) * 100 : 0);
  return (
    <aside className="side" aria-label="Profile summary">
      {checklist && stepsDone < steps.length && (
        <div className="card checklist">
          <p className="kicker">Set up your profile</p>
          <p className="small">
            <b>
              {stepsDone} of {steps.length}
            </b>{' '}
            done.
          </p>
          <div className="meter" role="img" aria-label={`${stepsDone} of ${steps.length} done`}>
            <i className="ht-5" style={{ width: `${(stepsDone / steps.length) * 100}%` }} />
          </div>
          <ul className="check-list">
            {steps.map((step) => (
              <li key={step.label} className={step.done ? 'done' : undefined}>
                {step.done ? (
                  <>
                    <span className="ck" aria-hidden="true">
                      <svg>
                        <use href="#tk" />
                      </svg>
                    </span>
                    <span>
                      <span className="sr-only">Done: </span>
                      {step.label}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="ck" aria-hidden="true" />
                    <a href={step.href}>{step.label}</a>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="card record">
        <p className="kicker">Judgment record</p>
        {record.rated ? (
          <>
            <div className="big">
              <b>{Math.round(share(record.sound))}%</b>
              <span className="small">
                of {plural(record.rated, 'rated answer', 'rated answers')} judged sound by members with the seal
                {record.answers > record.rated && `, out of ${plural(record.answers, 'answer', 'answers')}`}
              </span>
            </div>
            <div className="meter" role="img" aria-label={`${record.sound} sound, ${record.partly} partly sound, ${record.unsound} unsound`}>
              <i className="ht-5" style={{ width: `${share(record.sound)}%` }} />
              <i className="hatch" style={{ width: `${share(record.partly)}%` }} />
              <i style={{ flex: 1 }} />
            </div>
            <div className="heat-legend" aria-hidden="true">
              <span className="scale">
                <i className="ht-5" /> Sound
              </span>
              <span className="scale">
                <i className="hatch" /> Partly sound
              </span>
              <span className="scale">
                <i className="empty-box" /> Unsound
              </span>
            </div>
          </>
        ) : (
          <p className="small">{record.answers ? `${plural(record.answers, 'answer', 'answers')}. None rated yet.` : own ? 'No answers yet. Answer a problem and members with the seal rate your reasoning.' : 'No answers yet.'}</p>
        )}
        <a className="small" href={socialHref('/problems')}>
          {own && !record.answers ? 'Answer this week’s problem' : 'See this week’s problem'}
        </a>
      </div>
    </aside>
  );
}

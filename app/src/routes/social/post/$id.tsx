import { createFileRoute, notFound, useNavigate, useRouterState } from '@tanstack/react-router';
import { SocialLink } from '../../../components/social/SocialLink.tsx';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { z } from 'zod';
import { FLOOR_LIMITS, jurisdictionName, POST_JURISDICTIONS, roomOf, ROOMS, trackNames, type RoomId, type Track } from '../../../../../src/data/social.ts';
import { DRAFT_KEY } from '../../../../../src/lib/drafts.ts';
import type { PostCard as Post, ReplyCard, Viewer } from '../../../../../src/server/social-floor.ts';
import { Avatar } from '../../../components/social/Avatar.tsx';
import { Ago } from '../../../components/social/Ago.tsx';
import { useConfirm } from '../../../components/social/ConfirmDialog.tsx';
import { CopyLinkItem } from '../../../components/social/CopyLinkItem.tsx';
import { Menu, MenuButton } from '../../../components/social/Menu.tsx';
import { useSignInHref } from '../../../components/social/here.ts';
import { NoticeLine, NoticeProvider, useSay } from '../../../components/social/Notice.tsx';
import { PostCard } from '../../../components/social/PostCard.tsx';
import { PostText } from '../../../components/PostText.tsx';
import { useReport } from '../../../components/social/ReportDialog.tsx';
import { pageStatus } from '../../../components/social/status.ts';
import { UsefulButton } from '../../../components/social/UsefulButton.tsx';
import { WhoToFollow, type Person } from '../../../components/social/WhoToFollow.tsx';
import { FieldError } from '../../../components/FieldError.tsx';
import { useAction } from '../../../components/useAction.ts';
import { acceptReply, editFloorPost, editFloorReply, floorReply, removeFloorPost, removeFloorReply, threadPage, unacceptReply } from '../../../functions/social-floor.ts';
import { clubHref, socialHref } from '../../../lib/links.ts';
import { failureOf } from '../../../lib/outcome.ts';
import { socialTitle } from '../../../lib/title.ts';

export const Route = createFileRoute('/social/post/$id')({
  validateSearch: z.object({
    sort: z.literal('new').optional().catch(undefined),
    edit: z.string().optional().catch(undefined),
    posted: z.literal(1).optional().catch(undefined),
    done: z.literal('reply-deleted').optional().catch(undefined),
  }),
  loaderDeps: ({ search }) => ({ sort: search.sort ?? ('top' as const) }),
  loader: async ({ params, deps }) => {
    const view = await threadPage({ data: { id: Number(params.id), sort: deps.sort } });
    if (!view) throw notFound();
    if (view.state === 'locked') pageStatus(403);
    return view;
  },
  staticData: { section: 'floor' },
  head: ({ loaderData }) => ({
    meta: [
      ...socialTitle(loaderData?.state === 'open' ? loaderData.post.title : loaderData ? roomOf(loaderData.room).name : 'Not found'),
      ...(loaderData?.state === 'open' && loaderData.post.body ? [{ name: 'description', content: loaderData.post.body.slice(0, 160) }] : []),
    ],
  }),
  notFoundComponent: Gone,
  component: () => (
    <NoticeProvider>
      <Thread />
    </NoticeProvider>
  ),
});

/** The thread in the Floor's own layout: a header that leads back, the sheet, and who to follow beside it. */
function Frame({ room, people, signedIn, children }: { room: RoomId | null; people: readonly Person[]; signedIn: boolean; children: ReactNode }) {
  return (
    <div className="page floor thread">
      <section className="stream" aria-label="Thread">
        <div className="stream-head">
          <div className="thread-title">
            <SocialLink className="back" to="/social" aria-label="Back to the Floor">
              <svg aria-hidden="true">
                <use href="#i-back" />
              </svg>
            </SocialLink>
            <p className="head-title">Thread</p>
          </div>
          {room && (
            <SocialLink className="menu-pick" to="/social" search={{ room }}>
              {roomOf(room).name}
            </SocialLink>
          )}
        </div>
        {children}
      </section>
      <aside className="rail" aria-label="People to follow">
        <WhoToFollow people={people} signedIn={signedIn} />
      </aside>
    </div>
  );
}

function Gone() {
  return (
    <Frame room={null} people={[]} signedIn={false}>
      <div className="feed">
        <div className="empty">
          <h1 className="head">That post isn’t here any more.</h1>
          <SocialLink className="btn sm" to="/social">
            Back to the Floor
          </SocialLink>
        </div>
      </div>
    </Frame>
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function Thread() {
  const view = Route.useLoaderData();
  const search = Route.useSearch();
  const signIn = useSignInHref();

  useEffect(() => {
    if (!search.posted) return;
    /* The post landed, so the draft it came from is done with. */
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* Storage can be blocked. Nothing to clear then. */
    }
  }, [search.posted]);

  /* The reply a link or a new reply lands on flashes once. Not :target, which the router's pushState never updates. The
     hash can change before a new reply renders, so this waits for the thread too, and never flashes the same one twice. */
  const hash = useRouterState({ select: (state) => state.location.hash });
  const flashed = useRef('');
  useEffect(() => {
    const landed = hash.startsWith('reply-') && hash !== flashed.current ? document.getElementById(hash) : null;
    if (!landed) return;
    flashed.current = hash;
    landed.classList.add('arrived');
    landed.addEventListener('animationend', () => landed.classList.remove('arrived'), { once: true });
  }, [hash, view]);

  if (view.state === 'locked')
    return (
      <Frame room={view.room} people={view.people} signedIn={view.signedIn}>
        <div className="feed">
          {view.locked === 'licensed' ? (
            <div className="empty">
              <h1 className="head">This post is in the Practitioners’ room.</h1>
              <p>Practitioners talk shop there. It needs a ticked licence to read.</p>
              {view.signedIn ? (
                <a className="btn sm" href={socialHref('/verify?step=licence')}>
                  Get ticked
                </a>
              ) : (
                <a className="btn sm" href={signIn}>
                  Sign in
                </a>
              )}
            </div>
          ) : (
            <div className="empty">
              <h1 className="head">This post is in the Members’ room.</h1>
              <p>The Members’ room is for club members. Join the club to read it and post there.</p>
              <a className="btn sm" href={clubHref('/join')}>
                Join the club
              </a>
              {!view.signedIn && (
                <p className="small">
                  Already in the club? <a href={signIn}>Sign in</a>.
                </p>
              )}
            </div>
          )}
        </div>
      </Frame>
    );

  const { post, replies, viewer, signedIn, people, own } = view;
  const sort = search.sort ?? 'top';
  return (
    <Frame room={post.room} people={people} signedIn={signedIn}>
      {search.posted === 1 && (
        <p className="note" role="status">
          Posted to the Floor.
        </p>
      )}
      {search.done === 'reply-deleted' && (
        <p className="note" role="status">
          Reply deleted.
        </p>
      )}
      <NoticeLine />
      <div className="feed">
        {search.edit === 'post' && post.editable ? <EditPost post={post} /> : <ThreadPost post={post} viewer={viewer} signedIn={signedIn} />}
        {viewer.hasHandle ? (
          <ReplyForm post={post} sealed={viewer.sealed} own={own} />
        ) : (
          <p className="composer small">
            {signedIn ? (
              <>
                <SocialLink to="/social/edit">Claim your handle</SocialLink> to reply.
              </>
            ) : (
              <>
                <a href={signIn}>Sign in</a> to reply. New here? <SocialLink to="/social/request">Request to join</SocialLink>.
              </>
            )}
          </p>
        )}
        <section className="replies" id="replies" aria-labelledby="replies-title">
          <header className="replies-head">
            <h2 className="replies-title" id="replies-title">
              {replies.length ? plural(replies.length, 'reply', 'replies') : 'Replies'}
            </h2>
            {replies.length > 1 && (
              <nav className="tabs sm" aria-label="Sort replies">
                <SocialLink className="tab" to="/social/post/$id" params={{ id: String(post.id) }} search={{}} hash="replies" current={sort === 'top'}>
                  Top
                </SocialLink>
                <SocialLink className="tab" to="/social/post/$id" params={{ id: String(post.id) }} search={{ sort: 'new' }} hash="replies" current={sort === 'new'}>
                  Newest
                </SocialLink>
              </nav>
            )}
          </header>
          {replies.length ? (
            replies.map((reply) => <Reply key={reply.id} reply={reply} post={post} viewer={viewer} signedIn={signedIn} editing={search.edit === `reply-${reply.id}`} />)
          ) : (
            <p className="replies-empty">No replies yet. {post.mine ? 'People who know answer here.' : 'Say what you’d do, and why.'}</p>
          )}
        </section>
      </div>
    </Frame>
  );
}

function EditPost({ post }: { post: Post }) {
  const [draft, setDraft] = useState({ title: post.title, body: post.body, room: post.room, jurisdiction: post.jurisdiction });
  const save = useAction(editFloorPost);
  const navigate = useNavigate();
  const search = Route.useSearch();
  const say = useSay();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const outcome = await save.run({ post: post.id, ...draft });
    if (!outcome) return;
    if (!outcome.ok) {
      const message = failureOf(outcome);
      if (message) say({ tone: 'error', text: message });
      return;
    }
    say(null);
    await navigate({ to: '/social/post/$id', params: { id: String(post.id) }, search: { sort: search.sort } });
  };
  const title = save.field('title', { id: 'edit-title-error' });
  const body = save.field('body', { id: 'edit-body-error' });
  /* A post moves only between rooms open to the same people, so its replies never reach readers they were not written for. */
  const rooms = ROOMS.filter((room) => room.access === roomOf(post.room).access);
  return (
    <form className="edit-post edit-form" method="POST" ref={save.form} onSubmit={submit} noValidate>
      <h1 className="head">Edit your post</h1>
      <div className="field">
        <label htmlFor="edit-title">Title</label>
        <input className="input" id="edit-title" name="title" required maxLength={FLOOR_LIMITS.title} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} {...title.input} autoFocus />
        <FieldError field={title} />
      </div>
      <div className="field">
        <label htmlFor="edit-body">Details · optional</label>
        <textarea className="input" id="edit-body" name="body" rows={6} maxLength={FLOOR_LIMITS.body} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} {...body.input} />
        <FieldError field={body} />
      </div>
      <div className="row2">
        <div className="field">
          <label htmlFor="edit-room">Room</label>
          <select className="input" id="edit-room" name="room" value={draft.room} onChange={(e) => setDraft({ ...draft, room: rooms.find((room) => room.id === e.target.value)?.id ?? draft.room })}>
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="edit-jurisdiction">Jurisdiction</label>
          <select className="input" id="edit-jurisdiction" name="jurisdiction" value={draft.jurisdiction} onChange={(e) => setDraft({ ...draft, jurisdiction: POST_JURISDICTIONS.find((j) => j === e.target.value) ?? draft.jurisdiction })}>
            {POST_JURISDICTIONS.map((j) => (
              <option key={j} value={j}>
                {jurisdictionName(j)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="row-end">
        <span className="small">Edits close {FLOOR_LIMITS.editMinutes} minutes after posting.</span>
        <span className="actions">
          <SocialLink className="btn ghost" to="/social/post/$id" params={{ id: String(post.id) }} search={{ sort: search.sort }}>
            Cancel
          </SocialLink>
          <button className="btn" type="submit">
            Save
          </button>
        </span>
      </div>
    </form>
  );
}

function ThreadPost({ post, viewer, signedIn }: { post: Post; viewer: Viewer; signedIn: boolean }) {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const say = useSay();
  const removePost = useAction(removeFloorPost, { refresh: 'never' });
  const report = useReport({ target: 'post', id: post.id, about: 'this post' });
  const canRemove = post.mine || viewer.admin;
  const canReport = signedIn && !post.mine;
  const remove = useConfirm({
    title: post.mine ? 'Delete this post?' : 'Remove this post from the Floor?',
    body: 'Its replies go with it. This can’t be undone.',
    confirm: post.mine ? 'Delete post' : 'Remove post',
    onConfirm: async () => {
      const outcome = await removePost.run({ post: post.id });
      if (!outcome) return;
      if (!outcome.ok) return say({ tone: 'error', text: outcome.message });
      await navigate({ to: '/social', search: { done: 'deleted' } });
    },
  });
  return (
    <PostCard
      post={post}
      full
      signedIn={signedIn}
      menu={
        <>
          {post.editable && (
            <SocialLink className="menu-item" to="/social/post/$id" params={{ id: String(post.id) }} search={{ sort: search.sort, edit: 'post' }}>
              <svg aria-hidden="true">
                <use href="#i-edit" />
              </svg>
              Edit
            </SocialLink>
          )}
          {canRemove && (
            <MenuButton icon="i-trash" danger onClick={remove.open}>
              {post.mine ? 'Delete' : 'Remove'}
            </MenuButton>
          )}
          {canReport && (
            <MenuButton icon="i-flag" onClick={report.open}>
              Report
            </MenuButton>
          )}
        </>
      }
    >
      {canRemove && remove.dialog}
      {canReport && report.dialog}
    </PostCard>
  );
}

function Reply({ reply, post, viewer, signedIn, editing }: { reply: ReplyCard; post: Post; viewer: Viewer; signedIn: boolean; editing: boolean }) {
  const search = Route.useSearch();
  const say = useSay();
  const accept = useAction(acceptReply);
  const unaccept = useAction(unacceptReply);
  const remove = useAction(removeFloorReply);
  const navigate = useNavigate();
  const canAccept = post.mine && !reply.mine;

  const toggleAccept = async () => {
    const outcome = await (reply.accepted ? unaccept : accept).run({ reply: reply.id });
    if (outcome) say(outcome.ok ? { tone: 'quiet', text: reply.accepted ? 'No longer the accepted answer.' : 'Accepted as the answer.' } : { tone: 'error', text: outcome.message });
  };
  const report = useReport({ target: 'reply', id: reply.id, about: `the reply from ${reply.author.name}` });
  const canRemove = reply.mine || viewer.admin;
  const canReport = signedIn && !reply.mine;
  const removeReply = useConfirm({
    title: reply.mine ? 'Delete your reply?' : `Remove the reply from ${reply.author.name}?`,
    body: 'This can’t be undone.',
    confirm: reply.mine ? 'Delete reply' : 'Remove reply',
    onConfirm: async () => {
      const outcome = await remove.run({ reply: reply.id });
      if (!outcome) return;
      if (!outcome.ok) return say({ tone: 'error', text: outcome.message });
      say(null);
      await navigate({ to: '/social/post/$id', params: { id: String(post.id) }, search: { sort: search.sort, done: 'reply-deleted' }, hash: 'replies' });
    },
  });
  const profile = { to: '/social/@{$handle}', params: { handle: reply.author.handle } } as const;
  return (
    <article className={['reply', reply.accepted && 'pinned', reply.correction && 'corrects'].filter(Boolean).join(' ')} id={`reply-${reply.id}`} aria-label={`Reply from ${reply.author.name}`}>
      <SocialLink className="post-avatar" {...profile} tabIndex={-1} aria-hidden="true">
        <Avatar name={reply.author.name} track={reply.author.track} size="sm" />
      </SocialLink>
      <div className="post-main">
        {reply.accepted && (
          <p className="pin-label">
            <svg aria-hidden="true">
              <use href="#tk" />
            </svg>
            {reply.author.sealed ? 'Ticked answer' : 'Accepted answer'}
          </p>
        )}
        <div className="by">
          <span className="who">
            <SocialLink className="author" {...profile}>
              <span className="name-line">
                {reply.author.name}
                {reply.author.sealed && (
                  <svg className="seal" role="img" aria-label="Has the seal">
                    <use href="#seal" />
                  </svg>
                )}
              </span>
            </SocialLink>
            <span className="meta">
              <span>{trackNames[reply.author.track]}</span>
              <Ago at={reply.createdAt} />
              {reply.editedAt && <span>edited</span>}
            </span>
          </span>
          <Menu label={`More actions for the reply from ${reply.author.name}`} className="post-menu">
            <CopyLinkItem path={`/post/${post.id}#reply-${reply.id}`} />
            {reply.editable && (
              <SocialLink className="menu-item" to="/social/post/$id" params={{ id: String(post.id) }} search={{ sort: search.sort, edit: `reply-${reply.id}` }} hash={`reply-${reply.id}`}>
                <svg aria-hidden="true">
                  <use href="#i-edit" />
                </svg>
                Edit
              </SocialLink>
            )}
            {canRemove && (
              <MenuButton icon="i-trash" danger onClick={removeReply.open}>
                {reply.mine ? 'Delete' : 'Remove'}
              </MenuButton>
            )}
            {canReport && (
              <MenuButton icon="i-flag" onClick={report.open}>
                Report
              </MenuButton>
            )}
          </Menu>
        </div>
        {reply.correction && (
          <p className="correction">
            <svg aria-hidden="true">
              <use href="#i-flag" />
            </svg>
            <span>Correction from a member with the seal</span>
          </p>
        )}
        {editing && reply.editable ? <EditReply reply={reply} postId={post.id} /> : <PostText text={reply.body} />}
        <div className="foot-row">
          <UsefulButton target="reply" id={reply.id} useful={reply.useful} pressed={reply.usefulByViewer} canMark={signedIn && !reply.mine} />
          {canAccept && (
            <button className="act labelled" type="button" id={`accept-${reply.id}`} aria-pressed={reply.accepted} onClick={toggleAccept}>
              <svg aria-hidden="true">
                <use href="#tk" />
              </svg>
              Accept as the answer
            </button>
          )}
        </div>
      </div>
      {canRemove && removeReply.dialog}
      {canReport && report.dialog}
    </article>
  );
}

function EditReply({ reply, postId }: { reply: ReplyCard; postId: number }) {
  const [body, setBody] = useState(reply.body);
  const save = useAction(editFloorReply);
  const navigate = useNavigate();
  const search = Route.useSearch();
  const say = useSay();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const outcome = await save.run({ reply: reply.id, body });
    if (!outcome) return;
    if (!outcome.ok) {
      if (!outcome.fields['body']) say({ tone: 'error', text: outcome.message });
      return;
    }
    say(null);
    await navigate({ to: '/social/post/$id', params: { id: String(postId) }, search: { sort: search.sort }, hash: `reply-${reply.id}` });
  };
  const field = save.field('body', { id: `edit-reply-${reply.id}-error` });
  return (
    <form className="edit-form" method="POST" ref={save.form} onSubmit={submit} noValidate>
      <label className="label-text" htmlFor={`edit-reply-${reply.id}`}>
        Edit your reply
      </label>
      <textarea className="input" id={`edit-reply-${reply.id}`} name="body" rows={4} maxLength={FLOOR_LIMITS.body} value={body} onChange={(e) => setBody(e.target.value)} {...field.input} autoFocus />
      <FieldError field={field} />
      <div className="actions">
        <SocialLink className="btn sm ghost" to="/social/post/$id" params={{ id: String(postId) }} search={{ sort: search.sort }} hash={`reply-${reply.id}`}>
          Cancel
        </SocialLink>
        <button className="btn sm" type="submit">
          Save
        </button>
      </div>
    </form>
  );
}

function ReplyForm({ post, sealed, own }: { post: Post; sealed: boolean; own: { name: string; track: Track; sealed: boolean } | null }) {
  const [body, setBody] = useState('');
  const [correction, setCorrection] = useState(false);
  const send = useAction(floorReply);
  const navigate = useNavigate();
  const say = useSay();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const outcome = await send.run({ post: post.id, body, correction });
    if (!outcome) return;
    if (!outcome.ok) {
      if (outcome.fields['body']) document.getElementById('reply-body')?.focus();
      else say({ tone: 'error', text: outcome.message });
      return;
    }
    setBody('');
    setCorrection(false);
    /* Newest first, so the reply just sent is at the top of the list, and the page scrolls to it. */
    await navigate({ to: '/social/post/$id', params: { id: String(post.id) }, search: { sort: 'new' }, hash: `reply-${outcome.value.id}` });
    document.getElementById(`reply-${outcome.value.id}`)?.scrollIntoView({ block: 'center' });
  };
  const field = send.field('body', { id: 'reply-body-error' });
  return (
    <form className="reply-form" method="POST" onSubmit={submit} noValidate>
      {own && <Avatar name={own.name} track={own.track} size="sm" />}
      <div className="reply-field">
        <label htmlFor="reply-body" className="sr-only">
          Your reply
        </label>
        <textarea id="reply-body" name="body" rows={1} maxLength={FLOOR_LIMITS.body} placeholder={`Reply to ${post.author.name}`} value={body} onChange={(e) => setBody(e.target.value)} {...field.input} />
        <FieldError field={field} />
        {sealed && (
          <label className="check">
            <input type="checkbox" name="correction" checked={correction} onChange={(e) => setCorrection(e.target.checked)} />
            <span>
              <b>This corrects the post</b>
              It shows in red on the post, as a correction from a member with the seal.
            </span>
          </label>
        )}
        <span className="small hint">Say what you’d do and why. Cite the standard or section if you lean on one.</span>
      </div>
      <button className="btn sm" type="submit">
        Reply
      </button>
    </form>
  );
}

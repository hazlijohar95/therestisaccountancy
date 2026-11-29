import { SocialLink } from './SocialLink.tsx';
import type { ReactNode } from 'react';
import { jurisdictionName, ROOMS, trackNames } from '../../../../src/data/social.ts';
import type { PostCard as Post } from '../../../../src/server/social-floor.ts';
import { Ago } from './Ago.tsx';
import { Avatar } from './Avatar.tsx';
import { CopyLinkItem } from './CopyLinkItem.tsx';
import { Menu } from './Menu.tsx';
import { PostText } from '../PostText.tsx';
import { UsefulButton } from './UsefulButton.tsx';

const EXCERPT = 280;

/**
 * A post: the author beside it, then the question and its state. In the feed the whole post opens the thread. On its
 * thread page (full) it shows the whole body, with the title as the page's heading. `menu` adds items to its ⋯ menu,
 * after Copy link; any dialog they open goes in `children`, outside the menu.
 */
export function PostCard({ post, full = false, signedIn, menu, children }: { post: Post; full?: boolean; signedIn: boolean; menu?: ReactNode; children?: ReactNode }) {
  const to = { to: '/social/post/$id', params: { id: String(post.id) } } as const;
  const room = ROOMS.find((r) => r.id === post.room)?.name ?? '';
  const excerpt = post.body.length > EXCERPT ? `${post.body.slice(0, EXCERPT).trimEnd()}…` : post.body;
  const replies = `${post.replies} ${post.replies === 1 ? 'reply' : 'replies'}`;
  const profile = { to: '/social/@{$handle}', params: { handle: post.author.handle } } as const;
  return (
    <article className={full ? 'post full' : 'post'} aria-labelledby={`post-${post.id}-title`}>
      <SocialLink className="post-avatar" {...profile} tabIndex={-1} aria-hidden="true">
        <Avatar name={post.author.name} track={post.author.track} size="sm" />
      </SocialLink>
      <div className="post-main">
        <div className="by">
          <span className="who">
            <SocialLink className="author" {...profile}>
              <span className="name-line">
                {post.author.name}
                {post.author.sealed && (
                  <svg className="seal" role="img" aria-label="Has the seal">
                    <use href="#seal" />
                  </svg>
                )}
              </span>
            </SocialLink>
            <span className="meta">
              <span>{trackNames[post.author.track]}</span>
              <Ago at={post.createdAt} />
              <span>{room}</span>
              <span className="jur" title={jurisdictionName(post.jurisdiction)}>
                <span aria-hidden="true">{post.jurisdiction}</span>
                <span className="sr-only">{jurisdictionName(post.jurisdiction)}</span>
              </span>
              {post.editedAt && <span>edited</span>}
            </span>
          </span>
          <Menu label={`More actions for “${post.title}”`} className="post-menu">
            <CopyLinkItem path={`/post/${post.id}`} />
            {menu}
          </Menu>
        </div>
        {full ? (
          <h1 className="post-title" id={`post-${post.id}-title`}>
            {post.title}
          </h1>
        ) : (
          <h2 className="post-title" id={`post-${post.id}-title`}>
            <SocialLink className="post-link" {...to}>
              {post.title}
            </SocialLink>
          </h2>
        )}
        {post.body && (full ? <PostText text={post.body} /> : <p className="excerpt">{excerpt}</p>)}
        {post.correction && (
          <p className="correction">
            <svg aria-hidden="true">
              <use href="#i-flag" />
            </svg>
            <span>
              Corrected by a member with the seal.{' '}
              <SocialLink {...to} hash={`reply-${post.correction.replyId}`}>
                Read the correction
              </SocialLink>
            </span>
          </p>
        )}
        {post.answer && (
          <SocialLink className="answered" {...to} hash={`reply-${post.answer.replyId}`}>
            <svg className="tick" aria-hidden="true">
              <use href="#tk" />
            </svg>
            Answered by a ticked {post.answer.credential}
          </SocialLink>
        )}
        <div className="foot-row">
          {full ? (
            <span className="act" title="Replies">
              <svg aria-hidden="true">
                <use href="#i-reply" />
              </svg>
              {post.replies > 0 && <span aria-hidden="true">{post.replies}</span>}
              <span className="sr-only">{replies}</span>
            </span>
          ) : (
            <SocialLink className="act" {...to} hash="replies" aria-label={post.replies ? replies : 'Reply'} title="Replies">
              <svg aria-hidden="true">
                <use href="#i-reply" />
              </svg>
              {post.replies > 0 && post.replies}
            </SocialLink>
          )}
          <UsefulButton target="post" id={post.id} useful={post.useful} pressed={post.usefulByViewer} canMark={signedIn && !post.mine} />
        </div>
      </div>
      {children}
    </article>
  );
}

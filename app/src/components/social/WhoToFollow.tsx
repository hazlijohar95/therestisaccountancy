import type { Track } from '../../../../src/data/social.ts';
import { trackNames } from '../../../../src/data/social.ts';
import { Avatar } from './Avatar.tsx';
import { FollowButton } from './FollowButton.tsx';
import { SocialLink } from './SocialLink.tsx';

export interface Person {
  readonly handle: string;
  readonly name: string;
  readonly track: Track;
  readonly sealed: boolean;
  readonly headline: string;
}

/** The top of The List the reader doesn't follow yet, beside the Floor and a thread. Nothing when there is nobody. */
export function WhoToFollow({ people, signedIn }: { people: readonly Person[]; signedIn: boolean }) {
  if (!people.length) return null;
  return (
    <section className="people" aria-labelledby="people-title">
      <div className="people-head">
        <h2 className="kicker" id="people-title">
          Who to follow
        </h2>
        <SocialLink className="small" to="/social/list">
          See The List
        </SocialLink>
      </div>
      <ul>
        {people.map((p) => (
          <li key={p.handle} className="person">
            <Avatar name={p.name} track={p.track} sealed={p.sealed} size="sm" />
            <div className="person-main">
              <SocialLink className="person-link" to="/social/@{$handle}" params={{ handle: p.handle }}>
                <span className="name-line">
                  {p.name}
                  {p.sealed && (
                    <svg className="seal" role="img" aria-label="Has the seal">
                      <use href="#seal" />
                    </svg>
                  )}
                </span>
              </SocialLink>
              <span className="person-line">{p.headline || trackNames[p.track]}</span>
            </div>
            {signedIn && <FollowButton handle={p.handle} name={p.name} following={false} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

import type { FormEvent } from 'react';
import { follow, unfollow } from '../../functions/social-profiles.ts';
import { useAction } from '../useAction.ts';
import { useSay } from './Notice.tsx';

/** Follows or unfollows a member in place, and says what changed. */
export function FollowButton({ handle, name, following }: { handle: string; name: string; following: boolean }) {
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
          <>
            Follow<span className="sr-only"> {name}</span>
          </>
        )}
      </button>
    </form>
  );
}

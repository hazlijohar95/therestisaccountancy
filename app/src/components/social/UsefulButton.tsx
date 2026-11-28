import { markUseful, unmarkUseful } from '../../functions/social-floor.ts';
import { useSay } from './Notice.tsx';
import { useAction } from '../useAction.ts';

/**
 * The useful mark on a post or reply: an arrow with its count, the count left out at zero. A button for a signed-in
 * reader who did not write it; a count for everyone else.
 */
export function UsefulButton({ target, id, useful, pressed, canMark }: { target: 'post' | 'reply'; id: number; useful: number; pressed: boolean; canMark: boolean }) {
  const mark = useAction(markUseful);
  const unmark = useAction(unmarkUseful);
  const say = useSay();
  const count = `${useful} useful`;
  const face = (
    <>
      <svg aria-hidden="true">
        <use href="#i-up" />
      </svg>
      {useful > 0 && useful}
    </>
  );
  if (!canMark)
    return (
      <span className="act" title="Useful">
        <svg aria-hidden="true">
          <use href="#i-up" />
        </svg>
        {useful > 0 && <span aria-hidden="true">{useful}</span>}
        <span className="sr-only">{count}</span>
      </span>
    );
  const toggle = async () => {
    const action = pressed ? unmark : mark;
    const outcome = await action.run({ target, id });
    if (outcome) say(outcome.ok ? { tone: 'quiet', text: pressed ? 'No longer marked useful.' : 'Marked useful.' } : { tone: 'error', text: outcome.message });
  };
  return (
    <button className="act" type="button" id={`useful-${target}-${id}`} aria-pressed={pressed} aria-label={`Useful, ${useful}`} title={pressed ? 'You marked this useful' : 'Mark useful'} onClick={toggle}>
      {face}
    </button>
  );
}

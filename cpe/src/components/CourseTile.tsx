import { Progress } from "@base-ui/react/progress";
import { formatHours, formatTime } from "../domain/courses.ts";
import { coverage, phaseOf, progressOf } from "../domain/progress.ts";
import type { Course } from "../domain/types.ts";
import { Stretch } from "../router.tsx";
import { useAppState } from "../state.tsx";
import { Cover } from "./Cover.tsx";
import { Check } from "./Icons.tsx";
import { PlayButton } from "./PlayButton.tsx";
import { SaveButton } from "./SaveButton.tsx";
import { statusLabel } from "./Shell.tsx";
import { RatingBadge } from "./Stars.tsx";

/** A course as a tile: where the member is on it, its rating if it has one, and the controls to save or play it. */
export function CourseTile({ course: c }: { course: Course }) {
  const state = useAppState();
  const phase = phaseOf(state, c);
  const heard = coverage(progressOf(state, c), c);
  return (
    <div className="tile">
      <Stretch href={`/course/${c.id}`} label={c.title} test={`tile-${c.id}`} />
      <Cover course={c} size="sm" />
      <span className="tile__text">
        <span className="tile__title">{c.title}</span>
        <span className={`tile__meta${phase.kind === "certified" ? " is-earned" : ""}`}>
          {phase.kind === "certified" && <Check width={14} height={14} />}
          {phase.kind === "new" ? `${formatHours(c.credits)} CPE · ${formatTime(c.duration)}` : statusLabel(phase)}
        </span>
        {c.rating && <RatingBadge rating={c.rating} />}
      </span>
      {heard > 0 && phase.kind !== "certified" && (
        <Progress.Root value={Math.round(heard * 100)} aria-label={`${c.title} heard`} className="tile__progress">
          <Progress.Track className="tile__bar">
            <Progress.Indicator className="tile__fill" />
          </Progress.Track>
        </Progress.Root>
      )}
      <SaveButton course={c} />
      <PlayButton course={c} size="sm" />
    </div>
  );
}

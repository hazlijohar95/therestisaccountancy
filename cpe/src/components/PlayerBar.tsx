import { formatTime } from "../domain/courses.ts";
import { coverage, progressOf } from "../domain/progress.ts";
import { usePlayer } from "../player.tsx";
import { Link } from "../router.tsx";
import { useAppState } from "../state.tsx";
import { Cover } from "./Cover.tsx";
import { Tip } from "./Tip.tsx";
import { Back, Forward } from "./Icons.tsx";
import { PlayButton } from "./PlayButton.tsx";
import { PlayerSettings } from "./PlayerSettings.tsx";
import { Ring } from "./Ring.tsx";
import { Scrubber } from "./Scrubber.tsx";

export function PlayerBar() {
  const player = usePlayer();
  const state = useAppState();
  const course = player.course;
  if (!course) return null;
  const p = progressOf(state, course);
  const heard = coverage(p, course);
  return (
    <div className="pbar" role="region" aria-label="Now playing" data-test="player-bar">
      <div className="pbar__line" aria-hidden>
        <span style={{ width: `${(player.time / course.duration) * 100}%` }} />
      </div>
      <Link href={`/course/${course.id}`} className="pbar__now">
        <Cover course={course} size="sm" />
        <span className="pbar__text">
          <span className="pbar__title">{course.title}</span>
          <span className="pbar__show">{course.show.title}</span>
        </span>
      </Link>
      <div className="pbar__center">
        <div className="pbar__controls">
          <Tip label="Back 15s">
            <button className="ghost-icon" onClick={() => player.seek(player.time - 15)} aria-label="Back 15 seconds">
              <Back width={24} height={24} />
            </button>
          </Tip>
          <PlayButton course={course} size="sm" />
          <Tip label="Forward 15s">
            <button className="ghost-icon" onClick={() => player.seek(player.time + 15)} aria-label="Forward 15 seconds">
              <Forward width={24} height={24} />
            </button>
          </Tip>
        </div>
        <div className="pbar__scrub">
          <span className="tnum">{formatTime(player.time)}</span>
          <Scrubber course={course} time={player.time} ranges={p.ranges} answered={p.checkpoints} onSeek={player.seek} compact />
          <span className="tnum">{formatTime(course.duration)}</span>
        </div>
      </div>
      <div className="pbar__right">
        <PlayerSettings />
        <span className="pbar__heard" title="Share of the episode you have heard">
          <Ring slices={[{ value: heard, tone: "var(--cpe)" }]} total={1} size={28} stroke={4} />
          <span className="tnum">{Math.floor(heard * 100)}%</span>
        </span>
      </div>
      <div className="pbar__mobileplay">
        <PlayButton course={course} size="sm" />
      </div>
    </div>
  );
}

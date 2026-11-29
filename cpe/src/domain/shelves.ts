import { phaseOf, type AppState } from "./progress.ts";
import type { Course } from "./types.ts";

export const SHELF_SIZE = 6;
/** "Got half an hour?" holds courses that play in at most this long. */
export const SHORT_SECONDS = 30 * 60;

export interface Shelf {
  readonly id: "continue" | "saved" | "newest" | "short" | "top";
  readonly title: string;
  readonly courses: readonly Course[];
}

const byDate = (a: Course, b: Course) => (a.published < b.published ? 1 : a.published > b.published ? -1 : 0);

/** Courses the member has started and not yet passed: still listening, or with the assessment open. */
export const inProgress = (courses: readonly Course[], state: AppState): Course[] =>
  courses.filter((c) => {
    const kind = phaseOf(state, c).kind;
    return kind === "listening" || kind === "ready";
  });

/** Home's shelves in the order they show. An empty shelf is left out, so Home never promises what it has none of. */
export function shelves(courses: readonly Course[], state: AppState): Shelf[] {
  const byId = new Map(courses.map((c) => [c.id, c]));
  const all: Shelf[] = [
    {
      id: "continue",
      title: "Continue listening",
      courses: inProgress(courses, state),
    },
    { id: "saved", title: "Saved", courses: state.saved.flatMap((id) => byId.get(id) ?? []) },
    { id: "newest", title: "Newest", courses: [...courses].sort(byDate).slice(0, SHELF_SIZE) },
    { id: "short", title: "Got half an hour?", courses: courses.filter((c) => c.duration <= SHORT_SECONDS).sort((a, b) => a.duration - b.duration).slice(0, SHELF_SIZE) },
    {
      id: "top",
      title: "Top rated",
      courses: courses
        .flatMap((course) => (course.rating ? [{ course, rating: course.rating }] : []))
        .sort((a, b) => b.rating.average - a.rating.average || b.rating.count - a.rating.count)
        .map((r) => r.course)
        .slice(0, SHELF_SIZE),
    },
  ];
  return all.filter((s) => s.courses.length > 0);
}

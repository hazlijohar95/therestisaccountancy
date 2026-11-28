import type { Chapter, CourseScript, Course, Field, Presenter, Rating, Show, Timing } from "./types.ts";

export { PASS_MARK } from "./rules.ts";

export const fields: readonly Field[] = ["Ethics", "Accounting", "Auditing", "Taxation", "Practice Management"];

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The presenters a script names, in its billing order. A slug the catalogue does not hold is left out. */
export const resolvePresenters = (slugs: readonly string[], all: readonly Presenter[]): Presenter[] => slugs.flatMap((slug) => all.find((p) => p.slug === slug) ?? []);

/** "18 Nov 2026" from a stored 2026-11-18, read as that calendar day wherever the reader is. */
export function formatDate(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? day : d.toLocaleDateString("en-MY", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function formatHours(h: number): string {
  return Number.isInteger(h) ? h.toFixed(1) : String(Math.round(h * 10) / 10);
}

/**
 * The course as the app plays it, from what its author wrote and the audio's timings. Answers and explanations are
 * dropped here; review options come in the order given, which the server shuffles per listener.
 */
export function playable(
  script: CourseScript,
  version: number,
  show: Show,
  audio: { url: string; duration: number; peaks: readonly number[] },
  timing: Timing,
  /** What the catalogue resolves for the script: its presenters, in billing order, and the course's rating so far. */
  context: { presenters: readonly Presenter[]; rating: Rating | null },
  optionOrder: (checkpoint: number) => readonly number[] = (i) => script.checkpoints[i]!.options.map((_, n) => n),
): Course {
  if (timing.segments.length !== script.segments.length) throw new Error(`Timings for "${script.id}" do not match its transcript.`);
  const segments = script.segments.map((seg, i) => ({ ...seg, ...timing.segments[i]! }));
  const chapters: Chapter[] = segments.flatMap((s) => (s.chapter ? [{ title: s.chapter, start: s.start }] : []));
  return {
    id: script.id,
    version,
    show,
    title: script.title,
    dek: script.dek,
    field: script.field,
    level: script.level,
    credits: script.credits,
    motif: script.motif,
    published: script.published,
    presenters: context.presenters,
    prerequisites: script.prerequisites,
    rating: context.rating,
    objectives: script.objectives,
    glossary: script.glossary,
    audio: audio.url,
    duration: audio.duration,
    segments,
    chapters,
    checkpoints: script.checkpoints.map((c, i) => ({
      afterSegment: c.afterSegment,
      prompt: c.prompt,
      options: optionOrder(i).map((n) => c.options[n]!),
    })),
    checkpointTimes: script.checkpoints.map((c) => segments[c.afterSegment]!.end),
    quizLength: script.quiz.length,
    peaks: audio.peaks,
  };
}

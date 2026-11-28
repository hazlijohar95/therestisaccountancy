import type { MytDate } from "./calendar.ts";
import type { Activity, Profile } from "./mia.ts";
import { coverage as heardShare, LISTEN_THRESHOLD, type Range } from "./rules.ts";
import type { TagMinutes } from "./subjects.ts";
import type { Course, Field, Level } from "./types.ts";

export { LISTEN_THRESHOLD, merge, type Range } from "./rules.ts";

export interface Attempt {
  at: string;
  correct: number;
  total: number;
  passed: boolean;
}

/** Issued by the server when an assessment is passed. It carries what it certifies, so it never changes with the catalogue. */
export interface Certificate {
  id: string;
  courseId: string;
  version: number;
  issuedAt: string;
  name: string;
  correct: number;
  total: number;
  title: string;
  provider: string;
  field: Field;
  level: Level;
  credits: number;
  /** The credited minutes by subject, fixed when issued. */
  tags: TagMinutes;
  /** The MIA membership number printed on it, as the profile held it when issued. */
  miaNumber: string | null;
  /** The member's firm printed on it, as their settings held it when issued. */
  company: string | null;
}

/** A listener's evidence for the version of a course they are on. */
export interface CourseProgress {
  version: number;
  ranges: readonly Range[];
  position: number;
  /** Indices of review checkpoints answered correctly. */
  checkpoints: readonly number[];
  attempts: readonly Attempt[];
}

/** What MIA knows about the member that changes what a year asks of them, and the number printed on their certificates. */
export interface MemberProfile extends Profile {
  readonly miaNumber: string | null;
}

/** A long-standing member who is not an approved auditor: what MIA asks of most members, assumed until they say otherwise. */
export const defaultProfile: MemberProfile = { admitted: null, approvedAuditor: false, exemptions: [], miaNumber: null };

/**
 * Learning from outside the app. Self-reported: logged by hand. Unverified: a certificate a browser made before accounts,
 * brought across as a claim, never as a certificate.
 */
export interface LoggedEntry {
  id: string;
  date: MytDate;
  title: string;
  organiser: string;
  activity: Activity;
  minutes: number;
  tags: TagMinutes;
  source: "self-reported" | "unverified";
}

/** The member's own choices that are not MIA's business: what is printed on certificates and who gets a copy of their CPE emails. */
export interface Settings {
  /** Printed on certificates issued from now on and on emailed reports. */
  readonly company: string | null;
  /** One address that receives a copy of every certificate and report emailed to the member, such as their firm's CPE admin. */
  readonly cc: string | null;
}

export const defaultSettings: Settings = { company: null, cc: null };

/** One email address, and nothing that could name a second recipient or reach a mail header. */
export const isEmailAddress = (text: string): boolean => text.length <= 254 && /^[^\s@,;<>"]+@[^\s@,;<>".]+(?:\.[^\s@,;<>".]+)+$/.test(text);

export interface AppState {
  learner: string;
  progress: Readonly<Record<string, CourseProgress>>;
  certificates: readonly Certificate[];
  profile: MemberProfile;
  logged: readonly LoggedEntry[];
  /** Ids of certificates and logged entries the member has ticked as entered in the MIA portal. */
  declared: readonly string[];
  /** Ids of the courses the member saved for later, most recent first. */
  saved: readonly string[];
  settings: Settings;
}

export const emptyState: AppState = { learner: "", progress: {}, certificates: [], profile: defaultProfile, logged: [], declared: [], saved: [], settings: defaultSettings };

const blank: CourseProgress = { version: 0, ranges: [], position: 0, checkpoints: [], attempts: [] };

/** Progress on the version of the course being shown. Progress on another version is not this one's. */
export const progressOf = (state: AppState, course: Pick<Course, "id" | "version">): CourseProgress => {
  const p = state.progress[course.id];
  return p && p.version === course.version ? p : blank;
};

export const coverage = (p: Pick<CourseProgress, "ranges">, course: Pick<Course, "duration">): number => heardShare(p.ranges, course.duration);

export type Phase =
  | { kind: "new" }
  | { kind: "listening"; heard: number; checkpointsLeft: number }
  | { kind: "ready"; failedAttempts: number }
  | { kind: "certified"; certificate: Certificate };

/** The course's place on the credit path, derived from the server's evidence so it can never disagree with it. */
export function phaseOf(state: AppState, course: Course): Phase {
  const certificate = state.certificates.find((c) => c.courseId === course.id);
  if (certificate) return { kind: "certified", certificate };
  const p = progressOf(state, course);
  const heard = coverage(p, course);
  const checkpointsLeft = course.checkpoints.length - p.checkpoints.length;
  if (heard >= LISTEN_THRESHOLD && checkpointsLeft <= 0) {
    return { kind: "ready", failedAttempts: p.attempts.filter((a) => !a.passed).length };
  }
  if (heard === 0 && p.position === 0) return { kind: "new" };
  return { kind: "listening", heard, checkpointsLeft };
}

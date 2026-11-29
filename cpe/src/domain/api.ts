import type { AppState, Certificate, CourseProgress } from "./progress.ts";
import type { Range } from "./rules.ts";
import type { TagMinutes } from "./subjects.ts";
import type { Audio, Course, CourseScript, Field, Level, Presenter, PublicQuestion, Rating, Show, Timing } from "./types.ts";

/** The contract between the app and the CPE Worker. Every response is JSON in one of these shapes. */

export interface Member {
  name: string;
  email: string;
  role: "member" | "admin";
}

/** Who is here, decided by the club: signed out, signed in without paid membership, or a member with their record. */
export type Session =
  | { status: "signed-out"; signIn: string }
  | { status: "unpaid"; member: Member; pay: string }
  | { status: "member"; member: Member; state: AppState; club: string };

export interface Catalogue {
  shows: Show[];
  presenters: Presenter[];
  courses: Course[];
}

/** One member's rating of a course, as others see it: first name and last initial only. */
export interface Review {
  readonly stars: 1 | 2 | 3 | 4 | 5;
  readonly comment: string;
  readonly by: string;
  readonly at: string;
}

/** One of the signed-in member's own ratings, for their profile. */
export interface OwnReview extends Review {
  readonly courseId: string;
}

export interface Ratings {
  readonly rating: Rating | null;
  /** Reviews with a comment, newest first. */
  readonly reviews: readonly Review[];
  /** The signed-in member's own rating, or null. */
  readonly mine: Review | null;
  /** Whether the signed-in member may rate: only a member who holds the course's certificate. */
  readonly canRate: boolean;
}

/** A run of the deadline reminders: the occasion it was for, or null before 1 October, and how each member came out. */
export interface ReminderRun {
  readonly occasion: string | null;
  readonly outcomes: Readonly<Record<string, number>>;
}

/** What happened to an email the member asked for. `to` lists every address it went to, the copy included. */
export type Emailed = { readonly sent: true; readonly to: readonly string[] } | { readonly sent: false };

export interface HeardReport {
  courseId: string;
  version: number;
  ranges: Range[];
  position: number;
}

export type ReviewAnswer = { correct: true; why: string; progress: CourseProgress } | { correct: false };

export interface Sitting {
  id: string;
  questions: PublicQuestion[];
}

export interface Graded {
  correct: number;
  total: number;
  passed: boolean;
  /** Each question with its options in the author's order, what was picked, the answer and why. Sent only after grading. */
  /** Each question as sat. The correct answer and its explanation come back only once the member has passed, so a
   * failed attempt cannot be turned into a pass by copying them. */
  review: { prompt: string; options: string[]; picked: number | null; right: boolean; answer: number | null; why: string | null }[];
  /** The certificate this sitting earned, or null. */
  certificate: Certificate | null;
  state: AppState;
}

/** The public confirmation of a certificate: enough to check it is genuine, nothing more. */
export interface Verified {
  id: string;
  courseId: string;
  name: string;
  title: string;
  field: Field;
  level: Level;
  credits: number;
  tags: TagMinutes;
  issuedAt: string;
  version: number;
}

/** The prototype's browser record as the app found it. The server checks every field and drops what does not read. */
export interface LegacyImport {
  learner?: string;
  logged: { id: string; date: string; title: string; provider: string; field: string; hours: number }[];
  certificates: { id: string; courseId: string; issuedAt: string; title: string; provider: string; field: Field; hours: number }[];
  positions: { courseId: string; position: number }[];
}

export interface ApiError {
  error: string;
}

/* The Studio, for club admins only. These carry answers: they are never sent to anyone but an admin. */

export type VersionStatus = "draft" | "published";

/** One version of a course as an author sees it, answers included. */
export interface StudioVersion {
  readonly courseId: string;
  readonly version: number;
  readonly status: VersionStatus;
  readonly script: CourseScript;
  readonly audio: Audio | null;
  readonly timing: Timing | null;
  readonly author: string;
  readonly updatedAt: string;
  readonly publishedAt: string | null;
}

export interface StudioIndex {
  courses: readonly { id: string; title: string; showId: string; versions: readonly { version: number; status: VersionStatus; updatedAt: string; publishedAt: string | null }[] }[];
  shows: Show[];
  presenters: Presenter[];
  /** Whether automatic alignment is configured. Without it, timings are set by hand. */
  aligner: string | null;
}

export interface StudioCourse {
  draft: StudioVersion | null;
  /** The newest published version, for reference while editing. */
  live: StudioVersion | null;
  /** Why the draft cannot be published yet. Empty when it can. */
  problems: string[];
  shows: Show[];
  aligner: string | null;
}

export interface UploadStart {
  key: string;
  uploadId: string;
  /** Bytes per part. Every part but the last must be exactly this size. */
  partSize: number;
}

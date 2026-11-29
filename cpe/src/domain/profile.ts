import type { OwnReview } from "./api.ts";
import { isSample } from "./facts.ts";
import type { Certificate } from "./progress.ts";

/** "Aina binti Ahmad" is "AA" and "Aina" is "A": the first letters of the first and last names. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.charAt(0) ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? "") : "";
  return (first + last).toUpperCase() || "?";
}

export const newestFirst = (certificates: readonly Certificate[]): Certificate[] => [...certificates].sort((a, b) => (a.issuedAt < b.issuedAt ? 1 : a.issuedAt > b.issuedAt ? -1 : 0));

/** The CPE hours on every certificate the member holds, as the ledger counts them: a sample course earns none. */
export const hoursEarned = (certificates: readonly Certificate[]): number => certificates.reduce((n, c) => n + (isSample(c.courseId) ? 0 : c.credits), 0);

/** Passed courses the member has not rated, newest first. Only a course still in the catalogue can be rated. */
export function awaitingRating(certificates: readonly Certificate[], reviews: readonly OwnReview[], rateable: ReadonlySet<string>): Certificate[] {
  const rated = new Set(reviews.map((r) => r.courseId));
  return newestFirst(certificates).filter((c) => rateable.has(c.courseId) && !rated.has(c.courseId));
}

/** The member's reviews after saving `review`: it replaces their earlier one of that course and goes to the top. */
export const withReview = (reviews: readonly OwnReview[], review: OwnReview): OwnReview[] => [review, ...reviews.filter((r) => r.courseId !== review.courseId)];

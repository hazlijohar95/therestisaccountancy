import type { Rating } from "./types.ts";

/** Fewer ratings than this say nothing: one vote must never read as an average. */
export const MIN_RATINGS = 3;

export const COMMENT_MAX = 1000;

/** The average and count of a course's ratings from their total stars, or null until enough members have rated. */
export function summarise(total: number, count: number): Rating | null {
  return count < MIN_RATINGS ? null : { average: total / count, count };
}

/** Only a member who holds the course's certificate has done what the course asks, so only they may rate it. */
export const mayRate = (certificates: readonly { readonly courseId: string }[], courseId: string): boolean => certificates.some((c) => c.courseId === courseId);

/** How a reviewer is shown to others: first name and last initial, so "Aina binti Ahmad" is "Aina A.". */
export function byline(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return "Member";
  const last = parts.length > 1 ? parts[parts.length - 1]!.charAt(0).toUpperCase() : "";
  return last ? `${first} ${last}.` : first;
}

export const formatRating = (r: Rating): string => `${r.average.toFixed(1)} (${r.count})`;

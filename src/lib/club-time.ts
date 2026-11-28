/*
 * The club keeps Malaysian time, wherever its members are: its days, weeks, months, quarters and years turn over in
 * Kuala Lumpur. Every rule that asks "which day is it for the club?" reads it here.
 */

/** Malaysia has kept UTC+8, with no daylight saving, since 1982, so the club's clock is a fixed offset from UTC. */
const OFFSET_MS = 8 * 3_600_000;

/** The club's wall clock at an instant: a Date whose UTC fields read the time in Kuala Lumpur. */
export const clubClock = (at: Date): Date => new Date(at.getTime() + OFFSET_MS);

/** The instant the club's wall clock reads a time given as UTC fields, such as Date.UTC(2026, 0, 1). */
export const fromClubClock = (wallMs: number): Date => new Date(wallMs - OFFSET_MS);

/** The club's calendar day at an instant, as YYYY-MM-DD. */
export const clubDate = (at: Date): string => clubClock(at).toISOString().slice(0, 10);

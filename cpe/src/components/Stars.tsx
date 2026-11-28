import { formatRating } from "../domain/ratings.ts";
import type { Rating } from "../domain/types.ts";
import { Star } from "./Icons.tsx";

/** Five stars, filled to a whole number of them. Decorative: whatever shows it also says the number in words. */
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const filled = Math.round(value);
  return (
    <span className="stars" aria-hidden>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} width={size} height={size} filled={n <= filled} />
      ))}
    </span>
  );
}

/** A course's rating as stars, the average and how many members gave it. Shown only for a rating that exists. */
export function RatingBadge({ rating }: { rating: Rating }) {
  return (
    <span className="rating tnum" role="img" aria-label={`Rated ${rating.average.toFixed(1)} out of 5 by ${rating.count} members`} data-test="rating">
      <Stars value={rating.average} size={14} />
      {formatRating(rating)}
    </span>
  );
}

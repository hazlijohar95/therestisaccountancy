import { Button } from "@base-ui/react/button";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { useEffect, useState } from "react";
import { api } from "../api.ts";
import type { Ratings } from "../domain/api.ts";
import { mytDate } from "../domain/calendar.ts";
import { formatDate } from "../domain/courses.ts";
import { COMMENT_MAX, MIN_RATINGS } from "../domain/ratings.ts";
import type { Course } from "../domain/types.ts";
import { useActions } from "../state.tsx";
import { Star } from "./Icons.tsx";
import { RatingBadge, Stars } from "./Stars.tsx";

/** What members have said about a course. Null while loading, and after a failure: ratings are never worth blocking the page for. */
function useRatings(courseId: string): [Ratings | null, (r: Ratings) => void] {
  const [ratings, setRatings] = useState<Ratings | null>(null);
  useEffect(() => {
    let live = true;
    api("GET /api/ratings/:courseId", { params: { courseId } }).then(
      (r) => live && setRatings(r),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [courseId]);
  return [ratings, setRatings];
}

export function RateForm({ course, mine, onSaved }: { course: Course; mine: Ratings["mine"]; onSaved: (r: Ratings) => void }) {
  const { rate } = useActions();
  const [stars, setStars] = useState<number>(mine?.stars ?? 0);
  const [comment, setComment] = useState(mine?.comment ?? "");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const unchanged = mine !== null && mine.stars === stars && mine.comment === comment.trim();

  const submit = async () => {
    setBusy(true);
    setProblem(null);
    try {
      onSaved(await rate(course.id, stars, comment));
      setSaved(true);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "That didn’t go through. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rateform" data-test="rate-form">
      <h3 className="label">{mine ? "Your rating" : "Rate this course"}</h3>
      <RadioGroup
        className="starpick"
        value={stars || null}
        onValueChange={(v) => {
          if (typeof v === "number") {
            setStars(v);
            setSaved(false);
          }
        }}
        aria-label="Your rating out of 5"
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <Radio.Root key={n} value={n} className="starpick__star" aria-label={`${n} ${n === 1 ? "star" : "stars"}`} data-test={`star-${n}`}>
            <Star width={28} height={28} filled={n <= stars} />
          </Radio.Root>
        ))}
      </RadioGroup>
      <label className="field">
        <span className="label">Comment (optional)</span>
        <textarea
          className="input studio-textarea"
          value={comment}
          maxLength={COMMENT_MAX}
          onChange={(e) => {
            setComment(e.target.value);
            setSaved(false);
          }}
          data-test="rate-comment"
        />
      </label>
      <p className="muted rateform__note">Others see your first name and the initial of your last name.</p>
      {problem && <p className="notice notice--alert" role="alert">{problem}</p>}
      <div className="row">
        <Button className="pill pill--ink pill--sm" onClick={() => void submit()} disabled={busy || stars === 0 || unchanged || saved} data-test="rate-save">
          {mine ? "Update rating" : "Save rating"}
        </Button>
        {(saved || unchanged) && <span className="muted" role="status">Your rating is saved.</span>}
      </div>
    </div>
  );
}

/** The rating form on its own, for the screen where a member has just passed. Nothing shows to a member who may not rate. */
export function RateCourse({ course }: { course: Course }) {
  const [ratings, setRatings] = useRatings(course.id);
  if (!ratings?.canRate) return null;
  return <RateForm key={course.id} course={course} mine={ratings.mine} onSaved={setRatings} />;
}

/** The course page's reviews: the rating, the comments, and the form for a member who earned the certificate. */
export function Reviews({ course }: { course: Course }) {
  const [ratings, setRatings] = useRatings(course.id);
  if (!ratings) return null;
  return (
    <section className="reviews" aria-labelledby="reviews-title" data-test="reviews">
      <h2 className="shelf__title" id="reviews-title">Reviews</h2>
      {ratings.rating ? (
        <p className="reviews__summary">
          <RatingBadge rating={ratings.rating} />
        </p>
      ) : (
        <p className="muted">The rating and reviews show once {MIN_RATINGS} members have rated this course.</p>
      )}
      {ratings.canRate && <RateForm key={course.id} course={course} mine={ratings.mine} onSaved={setRatings} />}
      {ratings.reviews.length > 0 && (
        <ul className="reviewlist">
          {ratings.reviews.map((r) => (
            <li key={`${r.by}:${r.at}`} className="reviewlist__item">
              <span className="reviewlist__head">
                <Stars value={r.stars} size={14} />
                <span className="sr-only">{r.stars} out of 5.</span>
                <strong>{r.by}</strong>
                <span className="muted">{formatDate(mytDate(new Date(r.at)))}</span>
              </span>
              <p>{r.comment}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

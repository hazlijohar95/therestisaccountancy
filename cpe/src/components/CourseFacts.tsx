import { CONTACT_EMAIL, CREDIT_STATEMENT, DELIVERY_METHOD, FEES, isSample, SAMPLE_STATEMENT } from "../domain/facts.ts";
import { formatDate, formatHours, PASS_MARK } from "../domain/courses.ts";
import type { Course } from "../domain/types.ts";
import { Link } from "../router.tsx";

/** The course facts an auditor checks, all in one list, with what the credit counts as in plain words below it. */
export function CourseFacts({ course }: { course: Course }) {
  const needed = Math.ceil(course.quizLength * PASS_MARK);
  return (
    <>
      <h2 className="eyebrow">Course facts</h2>
      <dl className="specs" data-test="facts">
        <div><dt>Field of study</dt><dd>{course.field}</dd></div>
        <div><dt>Knowledge level</dt><dd>{course.level}</dd></div>
        <div><dt>Credit hours</dt><dd>{formatHours(course.credits)}</dd></div>
        <div><dt>Delivery method</dt><dd>{DELIVERY_METHOD}</dd></div>
        <div>
          <dt>Prerequisites</dt>
          <dd>
            {course.prerequisites.length === 0 ? (
              "None"
            ) : (
              <ul className="specs__list">
                {course.prerequisites.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </dd>
        </div>
        {course.presenters.length > 0 && (
          <div>
            <dt>{course.presenters.length === 1 ? "Presenter" : "Presenters"}</dt>
            <dd>
              {course.presenters.map((p, i) => (
                <span key={p.slug}>
                  {i > 0 && ", "}
                  <Link href={`/presenters/${p.slug}`}>{p.name}</Link>
                </span>
              ))}
            </dd>
          </div>
        )}
        <div><dt>Published</dt><dd>{formatDate(course.published)}</dd></div>
        <div><dt>Fees</dt><dd>{FEES}</dd></div>
        <div><dt>Pass mark</dt><dd>{Math.round(PASS_MARK * 100)}% ({needed} of {course.quizLength} questions)</dd></div>
        <div><dt>Questions or complaints</dt><dd><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></dd></div>
      </dl>
      <p className="accreditation" data-test="accreditation">{isSample(course.id) ? SAMPLE_STATEMENT : CREDIT_STATEMENT}</p>
    </>
  );
}

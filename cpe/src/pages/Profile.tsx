import { Button } from "@base-ui/react/button";
import { useEffect, useState, type ReactNode } from "react";
import { api } from "../api.ts";
import { CourseTile } from "../components/CourseTile.tsx";
import { Cover } from "../components/Cover.tsx";
import { Badge, Check, Chevron, Cog, Doc, Download, External, Mail, Person } from "../components/Icons.tsx";
import { RateForm } from "../components/Reviews.tsx";
import { Ring } from "../components/Ring.tsx";
import { Stars } from "../components/Stars.tsx";
import type { OwnReview } from "../domain/api.ts";
import { formatDay, mytDate, yearOf } from "../domain/calendar.ts";
import { formatHours } from "../domain/courses.ts";
import { entriesOf, hours, standingOf, structuredOf } from "../domain/ledger.ts";
import { awaitingRating, hoursEarned, initials, newestFirst, withReview } from "../domain/profile.ts";
import type { Certificate } from "../domain/progress.ts";
import { inProgress } from "../domain/shelves.ts";
import type { Course } from "../domain/types.ts";
import { Link, Stretch } from "../router.tsx";
import { useAppState, useCatalogue, useSession } from "../state.tsx";
import { toasts as toast } from "../toasts.ts";
import { ProfileDialog, profileSummary } from "./ledger/ProfileDialog.tsx";
import { downloadCsv, useEmailReport } from "./ledger/records.ts";
import { SettingsDialog } from "./ledger/SettingsDialog.tsx";

/** The member's own ratings. Null while loading, and after a failure: the rest of the page never waits on them. */
function useOwnReviews(): [readonly OwnReview[] | null, (r: readonly OwnReview[]) => void] {
  const [reviews, setReviews] = useState<readonly OwnReview[] | null>(null);
  useEffect(() => {
    let live = true;
    api("GET /api/ratings").then(
      (r) => live && setReviews(r),
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, []);
  return [reviews, setReviews];
}

export function Profile() {
  const session = useSession();
  const state = useAppState();
  const catalogue = useCatalogue();
  const [reviews, setReviews] = useOwnReviews();
  const [rating, setRating] = useState<string | null>(null);
  const report = useEmailReport();
  if (session.status !== "member") return null;

  const { member, club } = session;
  const today = mytDate(new Date());
  const year = yearOf(today);
  const structured = structuredOf(standingOf(state, year));
  const certificates = newestFirst(state.certificates);
  const listening = inProgress(catalogue.courses, state);
  const lines = entriesOf(state);
  const toRate = reviews ? awaitingRating(certificates, reviews, new Set(catalogue.courses.map((c) => c.id))) : [];
  const { company, cc } = state.settings;

  const saved = (courseId: string, mine: OwnReview | null) => {
    if (mine && reviews) setReviews(withReview(reviews, mine));
    setRating(null);
    toast.add({ title: "Rating saved", description: catalogue.courseById(courseId)?.title });
  };
  const rateForm = (course: Course, mine: OwnReview | null) =>
    rating === course.id && <RateForm course={course} mine={mine} onSaved={(r) => saved(course.id, r.mine && { ...r.mine, courseId: course.id })} />;

  return (
    <div className="view profile">
      <header className="me">
        <Ring slices={[{ value: structured ? Math.min(structured.have, structured.need) : 0, tone: "var(--cpe)" }]} total={structured?.need ?? 1} size={136} stroke={5}>
          <span className="me__avatar" aria-hidden>
            {initials(member.name)}
          </span>
        </Ring>
        <div className="me__who">
          <p className="label">Profile</p>
          <h1 className="me__name" data-test="profile-name">
            {member.name}
          </h1>
          <p className="me__line">
            <span>{member.email}</span>
            {company && <span>{company}</span>}
            {state.profile.miaNumber && <span>MIA {state.profile.miaNumber}</span>}
          </p>
        </div>
      </header>

      <ul className="stats" aria-label="At a glance">
        <Stat
          figure={structured ? `${hours(structured.have)} of ${hours(structured.need)}` : "None"}
          label={structured ? `Structured hours, ${year}` : `Hours MIA asks in ${year}`}
          href="/ledger"
          tone={structured && structured.have >= structured.need ? "met" : undefined}
        />
        <Stat figure={String(certificates.length)} label={certificates.length === 1 ? "Certificate" : "Certificates"} test="stat-certificates" />
        <Stat figure={formatHours(hoursEarned(certificates))} label="CPE hours earned" />
        <Stat figure={String(listening.length)} label="In progress" />
      </ul>

      <section className="shelf" aria-labelledby="p-listening">
        <h2 className="shelf__title" id="p-listening">
          In progress
        </h2>
        {listening.length > 0 ? (
          <div className="tiles">
            {listening.map((c) => (
              <CourseTile key={c.id} course={c} />
            ))}
          </div>
        ) : (
          <Empty title="Nothing on the go." body="Start a course and it waits here until you pass." action={{ href: "/home", label: "Find a course" }} />
        )}
      </section>

      <section className="shelf" aria-labelledby="p-certificates">
        <h2 className="shelf__title" id="p-certificates">
          Certificates
        </h2>
        {certificates.length > 0 ? (
          <ul className="certs" data-test="certificates">
            {certificates.map((c) => (
              <CertCard key={c.id} certificate={c} course={catalogue.courseById(c.courseId)} />
            ))}
          </ul>
        ) : (
          <Empty title="No certificates yet." body="Pass a course’s assessment and its certificate lands here, ready to print or send." />
        )}
      </section>

      <section className="shelf" aria-labelledby="p-reviews">
        <h2 className="shelf__title" id="p-reviews">
          Your reviews
        </h2>
        {toRate.length > 0 && (
          <div className="torate" data-test="to-rate">
            <p className="label">Waiting for your rating</p>
            <ul className="myreviews">
              {toRate.map((cert) => {
                const course = catalogue.courseById(cert.courseId);
                if (!course) return null;
                return (
                  <li key={cert.id} className="myreview">
                    <div className="myreview__head">
                      <Cover course={course} size="sm" />
                      <span className="myreview__text">
                        <Link href={`/course/${course.id}`} className="myreview__title">
                          {course.title}
                        </Link>
                        <span className="muted">Passed {formatDay(mytDate(new Date(cert.issuedAt)), "short")}</span>
                      </span>
                      {rating !== course.id && (
                        <Button className="pill pill--ink pill--sm" onClick={() => setRating(course.id)} data-test={`rate-${course.id}`}>
                          Rate
                        </Button>
                      )}
                    </div>
                    {rateForm(course, null)}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {reviews === null ? null : reviews.length > 0 ? (
          <ul className="myreviews" data-test="my-reviews">
            {reviews.map((r) => {
              const course = catalogue.courseById(r.courseId);
              return (
                <li key={r.courseId} className="myreview">
                  <div className="myreview__head">
                    {course && <Cover course={course} size="sm" />}
                    <span className="myreview__text">
                      {course ? (
                        <Link href={`/course/${course.id}`} className="myreview__title">
                          {course.title}
                        </Link>
                      ) : (
                        <span className="myreview__title">A course no longer listed</span>
                      )}
                      <span className="myreview__meta">
                        <Stars value={r.stars} size={14} />
                        <span className="sr-only">{r.stars} out of 5.</span>
                        <span className="muted">{formatDay(mytDate(new Date(r.at)), "short")}</span>
                      </span>
                    </span>
                    {course && rating !== course.id && (
                      <Button className="textbtn" onClick={() => setRating(course.id)} data-test={`edit-review-${course.id}`}>
                        Edit
                      </Button>
                    )}
                  </div>
                  {r.comment ? <p className="myreview__comment">{r.comment}</p> : rating !== r.courseId && <p className="myreview__comment muted">No comment.</p>}
                  {course && rateForm(course, r)}
                </li>
              );
            })}
          </ul>
        ) : (
          toRate.length === 0 && <Empty title="No reviews yet." body="Once you pass a course you can rate it. Members see your first name and last initial." />
        )}
      </section>

      <div className="linkgroups">
        <section aria-labelledby="p-records">
          <h2 className="shelf__title" id="p-records">
            Records
          </h2>
          <div className="linklist">
            <Button className="linkrow" onClick={() => void report.send(year)} disabled={report.sending} data-test="email-report">
              <RowBody icon={<Mail />} title={report.sending ? "Sending…" : `Email my ${year} report`} detail={`Your standing and every entry, to ${member.email}${cc ? ` and ${cc}` : ""}.`} />
            </Button>
            <Link href={`/ledger/${year}/pack`} className="linkrow" data-test="audit-pack">
              <RowBody icon={<Doc />} title={`${year} audit pack`} detail="The ledger and every certificate in one PDF, ready if MIA asks." />
            </Link>
            <Button className="linkrow" onClick={() => downloadCsv(lines, today)} disabled={lines.length === 0} data-test="export">
              <RowBody icon={<Download />} title="Export CSV" detail="Every entry, every year, for a spreadsheet." />
            </Button>
          </div>
        </section>
        <section aria-labelledby="p-account">
          <h2 className="shelf__title" id="p-account">
            Account
          </h2>
          <div className="linklist">
            <ProfileDialog value={state.profile} className="linkrow">
              <RowBody icon={<Badge />} title="Your MIA details" detail={profileSummary(state.profile)} />
            </ProfileDialog>
            <SettingsDialog value={state.settings} className="linkrow">
              <RowBody
                icon={<Cog />}
                title="Certificates and email"
                detail={[company && `${company} on certificates`, cc && `Copies to ${cc}`].filter(Boolean).join(". ") || "Add your firm to certificates, or send a copy of every email."}
              />
            </SettingsDialog>
            <a href={`${club}/members/account`} className="linkrow" data-test="club-account">
              <RowBody icon={<Person />} title="Club account" detail="Your name, email, membership and mail preferences." trailing={<External width={16} height={16} />} />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

function Stat({ figure, label, href, tone, test }: { figure: string; label: string; href?: string; tone?: "met"; test?: string }) {
  return (
    <li className="stat" data-tone={tone} data-test={test}>
      {href && <Stretch href={href} label={`${label}: ${figure}`} />}
      <span className="stat__figure">{figure}</span>
      <span className="stat__label">{label}</span>
      {href && <Chevron className="stat__go" width={16} height={16} />}
    </li>
  );
}

function CertCard({ certificate: c, course }: { certificate: Certificate; course: Course | undefined }) {
  return (
    <li className="certcard" data-field={c.field}>
      <Stretch href={`/certificate/${c.id}`} label={`Certificate for ${c.title}`} test={`cert-${c.id}`} />
      {course ? (
        <Cover course={course} size="sm" />
      ) : (
        <span className="certcard__seal" aria-hidden>
          <Check width={28} height={28} />
        </span>
      )}
      <span className="certcard__text">
        <span className="certcard__title">{c.title}</span>
        <span className="certcard__meta">
          <span className="is-earned">
            <Check width={12} height={12} /> {formatHours(c.credits)} h
          </span>
          <span>{c.field}</span>
          <span>{formatDay(mytDate(new Date(c.issuedAt)), "short")}</span>
        </span>
      </span>
      <Chevron className="certcard__go" />
    </li>
  );
}

function RowBody({ icon, title, detail, trailing = <Chevron /> }: { icon: ReactNode; title: string; detail: string; trailing?: ReactNode }) {
  return (
    <>
      <span className="linkrow__icon">{icon}</span>
      <span className="linkrow__text">
        <span className="linkrow__title">{title}</span>
        <span className="linkrow__detail">{detail}</span>
      </span>
      <span className="linkrow__go">{trailing}</span>
    </>
  );
}

function Empty({ title, body, action }: { title: string; body: string; action?: { href: string; label: string } }) {
  return (
    <div className="empty">
      <p className="lead">{title}</p>
      <p className="muted">{body}</p>
      {action && (
        <Link className="pill pill--ink pill--sm" href={action.href}>
          {action.label}
        </Link>
      )}
    </div>
  );
}

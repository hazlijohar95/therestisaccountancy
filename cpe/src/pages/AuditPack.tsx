import { Button } from "@base-ui/react/button";
import { Download } from "../components/Icons.tsx";
import { formatDay, mytDate, yearOf } from "../domain/calendar.ts";
import { isSample } from "../domain/facts.ts";
import { checkName, entriesOf, ethicsMinutes, headline, hours } from "../domain/ledger.ts";
import { activities, evaluate } from "../domain/mia.ts";
import { activityNames, itemOf } from "../domain/subjects.ts";
import { Link } from "../router.tsx";
import { useAppState } from "../state.tsx";
import { CertificateSheet, verifyUrl } from "./Certificate.tsx";

/**
 * One year's evidence for MIA's CPE audit, printed as one PDF: a cover with the standing, the ledger, then each
 * certificate on its own page with the address that confirms it.
 */
export function AuditPack({ year }: { year: number }) {
  const state = useAppState();
  const today = mytDate(new Date());
  const lines = entriesOf(state);
  const standing = evaluate(lines, state.profile, year);
  const answer = headline(standing, year, today);
  const inYear = lines.filter((l) => yearOf(l.date) === year);
  const certificates = state.certificates.filter((c) => !isSample(c.courseId) && yearOf(mytDate(new Date(c.issuedAt))) === year);
  const logged = inYear.filter((l) => !l.certificateId);
  const { miaNumber } = state.profile;
  const { company } = state.settings;

  return (
    <div className="page pack">
      <div className="certpage__bar noprint">
        <Link href="/ledger" className="pill pill--ghost">
          My CPE
        </Link>
        <Button className="pill pill--ink" onClick={() => window.print()} data-test="print-pack">
          <Download /> Save as PDF
        </Button>
      </div>

      <section className="pack__page pack__cover" data-test="pack-cover">
        <p className="label">CPE audit pack · {year}</p>
        <h1 className="pack__name">{state.learner || "Member"}</h1>
        <dl className="pack__facts">
          <div>
            <dt>MIA membership no.</dt>
            <dd className="tnum">{miaNumber ?? "Not given"}</dd>
          </div>
          {company && (
            <div>
              <dt>Firm</dt>
              <dd>{company}</dd>
            </div>
          )}
          <div>
            <dt>Year</dt>
            <dd className="tnum">{year}</dd>
          </div>
          <div>
            <dt>Prepared</dt>
            <dd>{formatDay(today)}</dd>
          </div>
        </dl>
        <h2 className="answer" data-test="pack-answer">
          {answer.title}
        </h2>
        {answer.notes.map((note) => (
          <p key={note} className="answer__note">
            {note}
          </p>
        ))}
        {standing.status === "required" && (
          <table className="pack__table">
            <thead>
              <tr>
                <th>Requirement</th>
                <th className="num">Hours</th>
                <th className="num">Needed</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {standing.checks.map((c) => (
                <tr key={c.id}>
                  <td>
                    {checkName(c, year)}
                    {c.have >= c.need ? " · met" : ""}
                  </td>
                  <td className="num tnum">{hours(c.have)}</td>
                  <td className="num tnum">{hours(c.need)}</td>
                  <td>{c.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="pack__contents">
          Inside: the {year} ledger, {certificates.length === 1 ? "1 certificate" : `${certificates.length} certificates`} each with the address that confirms it on the public register, and a note on MIA's audit.
        </p>
      </section>

      <section className="pack__page" data-test="pack-ledger">
        <h2 className="pack__title">Ledger, {year}</h2>
        {inYear.length === 0 ? (
          <p className="muted">No entries in {year}.</p>
        ) : (
          <div className="pack__scroll">
            <table className="pack__table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Title and organiser</th>
                  <th>Kind</th>
                  <th className="num">Hours</th>
                  <th className="num">Ethics</th>
                  <th>Record</th>
                  <th>In MIA portal</th>
                </tr>
              </thead>
              <tbody>
                {inYear.map((l) => (
                  <tr key={l.id}>
                    <td className="tnum">{formatDay(l.date, "short")}</td>
                    <td>
                      {l.title}
                      <span className="pack__sub">{l.organiser}</span>
                    </td>
                    <td>
                      {activityNames[l.activity]}
                      <span className="pack__sub">
                        {activities[l.activity].kind === "structured" ? "Structured" : "Unstructured"} · {itemOf(l.activity)}
                      </span>
                    </td>
                    <td className="num tnum">{hours(l.minutes)}</td>
                    <td className="num tnum">{ethicsMinutes(l) > 0 ? hours(ethicsMinutes(l)) : ""}</td>
                    <td className="tnum">{l.certificateId ?? (l.source === "unverified" ? "Unverified claim" : "Own record")}</td>
                    <td>{activities[l.activity].kind === "structured" ? (l.declaredToMia ? "Entered" : "Not yet") : "Not declared"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {logged.length > 0 && (
          <p className="pack__note">
            {logged.length === 1 ? "1 entry is" : `${logged.length} entries are`} your own record, not a certificate issued here. Keep the organiser's certificate of attendance or other evidence for each.
          </p>
        )}
      </section>

      {certificates.map((cert) => (
        <section key={cert.id} className="pack__page pack__cert" data-test="pack-certificate">
          <CertificateSheet cert={cert} name={state.learner} />
          <p className="pack__verify tnum">Verify at {verifyUrl(cert.id)}</p>
        </section>
      ))}

      <section className="pack__page pack__end" data-test="pack-audit">
        <h2 className="pack__title">If MIA selects you for audit</h2>
        <p>MIA audits a random sample of members each year and asks for the evidence behind their CPE (By-Laws B110.6 to B110.8). This pack is that evidence for {year}.</p>
        <p>
          If illness or another reason kept you from meeting the requirement, you may apply to MIA's Council for a temporary or partial exemption. Apply within 30 days of being selected for audit. The
          Council's decision is final (B110.9 to B110.12).
        </p>
        <p>Anyone can confirm a certificate in this pack at the verify address printed under it.</p>
      </section>
    </div>
  );
}

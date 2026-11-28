/**
 * What the course page, certificates and the register say about every course, kept in one place so the wording changes
 * together. The position on credit is docs/mia-cpe.md section 2: on the By-Laws text, an assessed online course that
 * requires participation is structured learning under Appendix V 1(i), and no accreditation comes first.
 */

export const DELIVERY_METHOD = "Self-study, audio";

export const CREDIT_STATEMENT =
  "Structured online learning under MIA By-Laws Appendix V 1(i): it requires your participation through review questions and an assessed pass, and the certificate can be checked on our public register. MIA has not reviewed this course. As with all CPE, you decide whether it is relevant to your work (B110.2) and declare it to MIA yourself.";

/** The courses the app ships with to try it out: synthetic voices and shortened audio, so their credit counts for nothing. */
export const SAMPLE_COURSES: ReadonlySet<string> = new Set(["five-threats", "five-steps-revenue", "hour-worth", "generated-evidence"]);

export const isSample = (courseId: string): boolean => SAMPLE_COURSES.has(courseId);

export const SAMPLE_STATEMENT = "Sample course, read by a synthetic voice. Its credit does not count towards MIA CPE.";


/** CPE courses are not sold one by one: they come with club membership, so there is no course fee to refund. */
export const FEES = "Included in club membership";

/** Where questions and complaints about a course go: the club's inbox, which reaches the hosts. */
export const CONTACT_EMAIL = "club@therestisaccountancy.com";

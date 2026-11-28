import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "./api.ts";
import type { Graded, HeardReport, LegacyImport, Ratings, ReviewAnswer, Session, Sitting } from "./domain/api.ts";
import { emptyState, type AppState, type CourseProgress, type LoggedEntry, type MemberProfile, type Settings } from "./domain/progress.ts";
import type { Course, Presenter, Show } from "./domain/types.ts";

/** Where the prototype kept everything, in this browser. Read once after sign-in, brought into the account, then removed. */
const LEGACY_KEY = "tria-cpe:v1";

type Loading = { status: "loading" } | { status: "error"; message: string };

interface Store {
  session: Session | Loading;
  catalogue: { shows: readonly Show[]; presenters: readonly Presenter[]; courses: readonly Course[] } | null;
  state: AppState;
}

export interface Actions {
  /** Sends what the player heard. The server's accepted ranges come back and replace the course's progress. */
  reportHeard: (report: HeardReport, keepalive?: boolean) => Promise<void>;
  answerReview: (course: Course, checkpoint: number, pick: number) => Promise<ReviewAnswer>;
  sit: (course: Course) => Promise<Sitting>;
  submit: (course: Course, sittingId: string, picks: (number | null)[]) => Promise<Graded>;
  setName: (name: string) => Promise<void>;
  setProfile: (profile: MemberProfile) => Promise<void>;
  /** `declared` puts back the portal tick of an entry restored after removal. */
  log: (entry: Omit<LoggedEntry, "id" | "source">, declared?: boolean) => Promise<void>;
  unlog: (id: string) => Promise<void>;
  /** Ticks or unticks an entry as entered in the MIA portal. */
  setDeclared: (id: string, declared: boolean) => Promise<void>;
  /** Saves the course for later, or takes it off the saved list if it is on it. */
  toggleSaved: (courseId: string) => Promise<void>;
  /** Rates a course the member holds the certificate for, and updates the rating the catalogue shows. */
  rate: (courseId: string, stars: number, comment: string) => Promise<Ratings>;
  setSettings: (settings: Settings) => Promise<void>;
}

const StoreContext = createContext<Store>({ session: { status: "loading" }, catalogue: null, state: emptyState });
const ActionsContext = createContext<Actions | null>(null);

/** The prototype's record, shaped for the server's import. Anything unreadable is left out. */
function readLegacy(courses: readonly Course[]): LegacyImport | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(LEGACY_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { logged: [], certificates: [], positions: [] };
  }
  if (typeof parsed !== "object" || parsed === null) return { logged: [], certificates: [], positions: [] };
  const o = Object.fromEntries(Object.entries(parsed));
  const arr = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.flatMap((x) => (typeof x === "object" && x !== null ? [Object.fromEntries(Object.entries(x))] : [])) : []);
  const progress = typeof o.progress === "object" && o.progress !== null ? Object.entries(o.progress) : [];
  return {
    ...(typeof o.learner === "string" ? { learner: o.learner } : {}),
    logged: arr(o.logged).map((e) => ({ id: String(e.id), date: String(e.date), title: String(e.title), provider: String(e.provider), field: String(e.field), hours: Number(e.hours) })),
    certificates: arr(o.certificates).flatMap((c) => {
      const course = courses.find((x) => x.id === c.courseId);
      if (!course) return [];
      return [{ id: String(c.id), courseId: course.id, issuedAt: String(c.issuedAt), title: course.title, provider: course.show.title, field: course.field, hours: course.credits }];
    }),
    positions: progress.flatMap(([courseId, p]) => (typeof p === "object" && p !== null && "position" in p && typeof p.position === "number" ? [{ courseId, position: p.position }] : [])),
  };
}

export function StateProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<Store>(() => ({ session: { status: "loading" }, catalogue: null, state: emptyState }));
  const setState = useCallback((state: AppState) => setStore((s) => ({ ...s, state })), []);
  const latest = useRef(store.state);
  latest.current = store.state;
  const toggling = useRef(new Set<string>());
  const setProgress = useCallback(
    (courseId: string, p: CourseProgress) => setStore((s) => ({ ...s, state: { ...s.state, progress: { ...s.state.progress, [courseId]: p } } })),
    [],
  );

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const [session, catalogue] = await Promise.all([api("GET /api/session"), api("GET /api/catalogue")]);
        let state = session.status === "member" ? session.state : emptyState;
        const legacy = session.status === "member" ? readLegacy(catalogue.courses) : null;
        if (legacy) {
          state = await api("POST /api/import", { body: legacy });
          try {
            localStorage.removeItem(LEGACY_KEY);
          } catch {
            // Storage blocked: the import is keyed by the old ids, so running it again adds nothing.
          }
        }
        if (live) setStore({ session, catalogue, state });
      } catch (error) {
        if (live) setStore((s) => ({ ...s, session: { status: "error", message: error instanceof Error ? error.message : "CPE could not load." } }));
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  const actions = useMemo<Actions>(
    () => ({
      reportHeard: async (report, keepalive = false) => {
        const p = await api("POST /api/heard", { body: report, keepalive });
        setProgress(report.courseId, p);
      },
      answerReview: async (course, checkpoint, pick) => {
        const answer = await api("POST /api/review", { body: { courseId: course.id, version: course.version, checkpoint, pick } });
        if (answer.correct) setProgress(course.id, answer.progress);
        return answer;
      },
      sit: (course) => api("POST /api/sittings", { body: { courseId: course.id, version: course.version } }),
      submit: async (course, sittingId, picks) => {
        const graded = await api("POST /api/sittings/:id", { params: { id: sittingId }, body: { courseId: course.id, version: course.version, picks } });
        setState(graded.state);
        return graded;
      },
      setName: async (name) => setState(await api("PUT /api/name", { body: { name } })),
      setProfile: async (profile) => setState(await api("PUT /api/profile", { body: { profile } })),
      log: async (entry, declared) => setState(await api("POST /api/logged", { body: declared ? { ...entry, declared } : entry })),
      unlog: async (id) => setState(await api("DELETE /api/logged/:id", { params: { id } })),
      setDeclared: async (id, declared) => setState(await api("PUT /api/declared/:id", { params: { id }, body: { declared } })),
      toggleSaved: async (courseId) => {
        // A second tap while the first is out would read the old list and undo it.
        if (toggling.current.has(courseId)) return;
        toggling.current.add(courseId);
        try {
          const saved = latest.current.saved.includes(courseId);
          setState(await api(saved ? "DELETE /api/saved/:courseId" : "PUT /api/saved/:courseId", { params: { courseId } }));
        } finally {
          toggling.current.delete(courseId);
        }
      },
      rate: async (courseId, stars, comment) => {
        const ratings = await api("PUT /api/ratings/:courseId", { params: { courseId }, body: { stars, comment } });
        setStore((s) => (s.catalogue ? { ...s, catalogue: { ...s.catalogue, courses: s.catalogue.courses.map((c) => (c.id === courseId ? { ...c, rating: ratings.rating } : c)) } } : s));
        return ratings;
      },
      setSettings: async (settings) => setState(await api("PUT /api/settings", { body: { settings } })),
    }),
    [setProgress, setState],
  );

  return (
    <StoreContext.Provider value={store}>
      <ActionsContext.Provider value={actions}>{children}</ActionsContext.Provider>
    </StoreContext.Provider>
  );
}

export const useSession = () => useContext(StoreContext).session;
export const useAppState = () => useContext(StoreContext).state;

const noCourses: readonly Course[] = [];
const noShows: readonly Show[] = [];
const noPresenters: readonly Presenter[] = [];

/** The published courses this listener sees: each on the version they are part-way through, or the newest. */
export function useCatalogue() {
  const catalogue = useContext(StoreContext).catalogue;
  const courses = catalogue?.courses ?? noCourses;
  return useMemo(
    () => ({
      loaded: catalogue !== null,
      shows: catalogue?.shows ?? noShows,
      presenters: catalogue?.presenters ?? noPresenters,
      courses,
      courseById: (id: string) => courses.find((c) => c.id === id),
    }),
    [catalogue, courses],
  );
}

export function useActions(): Actions {
  const a = useContext(ActionsContext);
  if (!a) throw new Error("useActions outside StateProvider");
  return a;
}

import { Button } from "@base-ui/react/button";
import { useState } from "react";
import { api } from "../api.ts";
import { Plus } from "../components/Icons.tsx";
import type { StudioIndex } from "../domain/api.ts";
import type { Presenter } from "../domain/types.ts";
import { Link } from "../router.tsx";
import { move, RowTools, TextField } from "./fields.tsx";

const slugify = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

interface Editing {
  presenter: Presenter;
  isNew: boolean;
  /** Once the slug is typed by hand, it stops following the name. */
  slugTyped: boolean;
}

/** The catalogue's presenters: add one, or edit one's name, credentials and bio. A slug is its address and does not change. */
export function PresenterAdmin({ presenters, onSaved }: { presenters: readonly Presenter[]; onSaved: (index: StudioIndex) => void }) {
  const [editing, setEditing] = useState<Editing | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const save = async () => {
    if (!editing) return;
    setProblem(null);
    try {
      onSaved(await api("PUT /api/studio/presenters/:slug", { params: { slug: editing.presenter.slug }, body: { presenter: editing.presenter, create: editing.isNew } }));
      setEditing(null);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Not saved.");
    }
  };
  const set = (changes: Partial<Presenter>, typedSlug = false) =>
    setEditing((e) => {
      if (!e) return e;
      const presenter = { ...e.presenter, ...changes };
      const slugTyped = e.slugTyped || typedSlug;
      return { ...e, presenter: e.isNew && !slugTyped && changes.name !== undefined ? { ...presenter, slug: slugify(changes.name) } : presenter, slugTyped };
    });

  return (
    <section className="studio-section" data-test="presenters">
      <h2 className="label">Presenters</h2>
      <ul className="studio-list">
        {presenters.map((p) => (
          <li key={p.slug} className="studio-row">
            <span className="studio-presenter">
              <Link href={`/presenters/${p.slug}`} className="studio-card__title">{p.name}</Link>
              <span className="muted">{p.credentials || p.slug}</span>
            </span>
            <Button className="textbtn" onClick={() => setEditing({ presenter: p, isNew: false, slugTyped: true })} aria-label={`Edit ${p.name}`} data-test={`edit-presenter-${p.slug}`}>
              Edit
            </Button>
          </li>
        ))}
        {!editing && (
          <li>
            <Button className="textbtn" onClick={() => setEditing({ presenter: { slug: "", name: "", credentials: "", bio: "" }, isNew: true, slugTyped: false })} data-test="add-presenter">
              <Plus width={16} height={16} /> Add a presenter
            </Button>
          </li>
        )}
      </ul>
      {editing && (
        <div className="studio-card" data-test="presenter-form">
          <TextField label="Name" value={editing.presenter.name} onChange={(name) => set({ name })} test="presenter-name" />
          <TextField label="Credentials and role" value={editing.presenter.credentials} onChange={(credentials) => set({ credentials })} placeholder="CA (M), Partner at Lim & Co" test="presenter-credentials" />
          <TextField label="Bio" value={editing.presenter.bio} onChange={(bio) => set({ bio })} long test="presenter-bio" />
          {editing.isNew ? (
            <TextField label="Address (can’t change later)" value={editing.presenter.slug} onChange={(slug) => set({ slug }, true)} placeholder="first-last" test="presenter-slug" />
          ) : (
            <p className="muted">Address: /presenters/{editing.presenter.slug}</p>
          )}
          <p className="muted">Changes show on every course that names this presenter, including versions already published.</p>
          {problem && <p className="notice notice--alert" role="alert">{problem}</p>}
          <span className="row">
            <Button className="pill pill--ink pill--sm" onClick={() => void save()} disabled={!editing.presenter.name.trim() || !editing.presenter.slug} data-test="save-presenter">
              Save presenter
            </Button>
            <Button className="textbtn" onClick={() => setEditing(null)}>
              Cancel
            </Button>
          </span>
        </div>
      )}
    </section>
  );
}

/** A course's presenters in billing order, chosen from the catalogue's list. */
export function PresenterPicker({ chosen, presenters, onChange }: { chosen: readonly string[]; presenters: readonly Presenter[]; onChange: (slugs: string[]) => void }) {
  const left = presenters.filter((p) => !chosen.includes(p.slug));
  const nameOf = (slug: string) => presenters.find((p) => p.slug === slug)?.name ?? slug;
  return (
    <div className="field" data-test="presenter-picker">
      <span className="label">Presenters, in the order they are billed</span>
      <ol className="studio-list">
        {chosen.map((slug, i) => (
          <li key={slug} className="studio-row">
            <span className="studio-presenter">{nameOf(slug)}</span>
            <RowTools i={i} n={chosen.length} label={nameOf(slug)} onMove={(d) => onChange(move(chosen, i, d))} onRemove={() => onChange(chosen.filter((s) => s !== slug))} />
          </li>
        ))}
      </ol>
      {left.length > 0 ? (
        <select
          className="input"
          value=""
          onChange={(e) => e.target.value && onChange([...chosen, e.target.value])}
          aria-label="Add a presenter"
          data-test="add-course-presenter"
        >
          <option value="">Add a presenter…</option>
          {left.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name}
            </option>
          ))}
        </select>
      ) : (
        chosen.length === 0 && <p className="muted">No presenters yet. Add one on the Studio home page.</p>
      )}
    </div>
  );
}

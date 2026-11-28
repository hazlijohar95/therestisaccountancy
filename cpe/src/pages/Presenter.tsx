import { CourseTile } from "../components/CourseTile.tsx";
import { useCatalogue } from "../state.tsx";
import { NotFound } from "./NotFound.tsx";

export function PresenterPage({ slug }: { slug: string }) {
  const { presenters, courses, loaded } = useCatalogue();
  const presenter = presenters.find((p) => p.slug === slug);
  if (!presenter) return loaded ? <NotFound /> : null;
  const list = courses.filter((c) => c.presenters.some((p) => p.slug === slug));
  return (
    <div className="view">
      <header className="hero-head">
        <div className="hero-head__text">
          <p className="eyebrow">Presenter</p>
          <h1 className="hero-head__title">{presenter.name}</h1>
          {presenter.credentials && <p className="hero-head__meta">{presenter.credentials}</p>}
        </div>
      </header>
      {presenter.bio && <p className="lead presenter__bio">{presenter.bio}</p>}
      <section className="shelf" aria-labelledby="presenter-courses">
        <h2 className="shelf__title" id="presenter-courses">Courses</h2>
        {list.length === 0 ? (
          <p className="muted">No published courses yet.</p>
        ) : (
          <div className="tiles">
            {list.map((c) => (
              <CourseTile key={c.id} course={c} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

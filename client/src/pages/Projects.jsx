import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { Seo, Img, SkeletonGrid, Empty } from '../components/ui';
import { ProjectMosaic } from '../components/ProjectCard';
import { PROJECT_FILTERS, cx } from '../lib/utils';

export default function Projects() {
  const [params, setParams] = useSearchParams();
  const active = params.get('filter') || '';
  const category = params.get('category') || '';
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    setProjects(null);
    setError(false);
    const q = category ? { category } : active ? { filter: active } : {};
    api
      .get('/projects', { params: q })
      .then(({ data }) => setProjects(data.projects))
      .catch(() => {
        setError(true);
        setProjects([]);
      });
  }, [active, category]);

  const choose = (key) => setParams(key ? { filter: key } : {}, { replace: true });
  const label = PROJECT_FILTERS.find(([k]) => k === active)?.[1];

  return (
    <>
      <Seo title="Projects" description="Luxury living rooms, bedrooms, kitchens, apartments, offices and commercial interiors by VicCraft Studio." />
      <section className="relative overflow-hidden">
        <Img
          src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=2000&q=80"
          alt=""
          eager
          className="absolute inset-0 h-full w-full"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-black/40" />
        <div className="wrap relative pb-16 pt-44 md:pb-20 md:pt-56">
          <h1 className="t-hero max-w-[14ch]">Our projects</h1>
          <p className="t-lead mt-6 max-w-2xl text-white/80">
            A portfolio of interiors — from intimate bedrooms to complete homes, offices and restaurants.
          </p>
        </div>
      </section>

      <div className="sticky top-[78px] z-30 border-y border-line bg-ink/95 backdrop-blur-md">
        <div className="wrap no-scrollbar flex gap-2.5 overflow-x-auto py-4" role="tablist" aria-label="Filter projects">
          {PROJECT_FILTERS.map(([key, l]) => (
            <button
              key={key || 'all'}
              role="tab"
              aria-selected={!category && active === key}
              onClick={() => choose(key)}
              className={cx(
                'shrink-0 rounded-full border px-5 py-2.5 text-[15px] font-medium transition-colors',
                !category && active === key ? 'border-brand bg-brand text-white' : 'border-line text-white/75 hover:border-white/40 hover:text-white'
              )}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      <section className="wrap py-20 md:py-28">
        {projects && projects.length > 0 && (
          <p className="mb-12 text-mute">
            {projects.length} project{projects.length === 1 ? '' : 's'}
            {label && !category ? ` in ${label}` : ''}
          </p>
        )}
        {projects === null && <SkeletonGrid />}
        {projects?.length === 0 && (
          <Empty
            title={error ? 'Projects could not be loaded' : 'No projects here yet'}
            text={error ? 'Please check your connection and refresh the page.' : 'Choose another category to explore more of our work.'}
            action={
              !error && (active || category) ? (
                <button className="btn-ghost btn-sm" onClick={() => choose('')}>
                  Show all projects
                </button>
              ) : null
            }
          />
        )}
        {projects?.length > 0 && <ProjectMosaic projects={projects} />}
      </section>
    </>
  );
}

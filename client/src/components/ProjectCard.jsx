import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { Img, SampleBadge } from './ui';
import { cx } from '../lib/utils';

function Meta({ project, className }) {
  return (
    <div className={cx('flex items-center justify-between gap-4 text-[14px] font-medium sm:text-[15px]', className)}>
      <span className="text-brand-light">{project.category?.name || 'Interior'}</span>
      {project.year && <span className="tabular-nums text-mute">{project.year}</span>}
    </div>
  );
}

/**
 * Portfolio card.
 * variant="standard" — image on top, text below (aspect via `aspect`)
 * variant="overlay"  — full-bleed editorial image with the text set on it
 */
export default function ProjectCard({ project, variant = 'standard', aspect = 'aspect-[4/5]', sizes, eager = false, className }) {
  const href = `/projects/${project.slug}`;

  if (variant === 'overlay') {
    return (
      <article className={cx('group relative overflow-hidden', className)}>
        <Link to={href} className="block" aria-label={`View project: ${project.title}`}>
          <Img
            src={project.coverImage?.url}
            alt={project.title}
            reveal
            eager={eager}
            sizes={sizes || '100vw'}
            className={aspect}
            imgClassName="transition-transform duration-[1600ms] ease-lux group-hover:scale-[1.035]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
          {project.isSample && <SampleBadge className="absolute left-5 top-5" />}
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 lg:p-14">
            <Meta project={project} className="max-w-xl [&>span:first-child]:text-white/90" />
            <h3 className="mt-3 max-w-[20ch] font-display text-[clamp(1.6rem,1.2rem+1.8vw,3rem)] font-bold leading-[1.1] tracking-[-0.02em] text-white">
              {project.title}
            </h3>
            {project.shortDescription && <p className="mt-4 hidden max-w-xl text-white/80 sm:block">{project.shortDescription}</p>}
            <span className="mt-6 inline-flex items-center gap-2 font-semibold text-white">
              View Project <ArrowUpRight size={18} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </div>
        </Link>
      </article>
    );
  }

  return (
    <article className={cx('group flex h-full flex-col', className)}>
      <Link to={href} className="relative block" aria-label={`View project: ${project.title}`}>
        <Img
          src={project.coverImage?.url}
          alt={project.title}
          reveal
          eager={eager}
          sizes={sizes || '(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw'}
          className={aspect}
          imgClassName="transition-transform duration-[1600ms] ease-lux group-hover:scale-[1.04]"
        />
        {project.isSample && <SampleBadge className="absolute left-4 top-4" />}
      </Link>

      <div className="flex flex-1 flex-col pt-7">
        <Meta project={project} />
        <h3 className="t-h3 mt-3 text-white">
          <Link to={href} className="transition-colors hover:text-brand-light">
            {project.title}
          </Link>
        </h3>
        {project.location && (
          <p className="mt-2 flex items-center gap-1.5 text-[15px] text-mute">
            <MapPin size={15} /> {project.location}
          </p>
        )}
        {project.shortDescription && <p className="mt-4 max-w-[52ch] text-white/75">{project.shortDescription}</p>}
        <div className="mt-auto pt-6">
          <Link to={href} className="link-arrow">
            View Project <ArrowUpRight size={18} />
          </Link>
        </div>
      </div>
    </article>
  );
}

/**
 * Magazine composition used on the homepage and the "All projects" view:
 * 1 large + 2 medium, one full-width editorial feature, a two-column pair,
 * then a calm three-column grid for the rest. The pattern repeats for long lists.
 */
export function ProjectMosaic({ projects }) {
  const blocks = [];
  let i = 0;
  let k = 0;
  while (i < projects.length) {
    const left = projects.length - i;
    if (k % 4 === 0 && left >= 3) {
      const [a, b, c] = projects.slice(i, i + 3);
      blocks.push(
        <div key={`a${i}`} className="grid gap-x-8 gap-y-16 lg:grid-cols-12">
          <ProjectCard project={a} aspect="aspect-[4/5] lg:aspect-[5/6]" sizes="(min-width:1024px) 58vw, 100vw" eager={i === 0} className="lg:col-span-7 lg:self-start" />
          <div className="grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
            <ProjectCard project={b} aspect="aspect-[4/3]" sizes="(min-width:1024px) 40vw, 50vw" />
            <ProjectCard project={c} aspect="aspect-[4/3]" sizes="(min-width:1024px) 40vw, 50vw" />
          </div>
        </div>
      );
      i += 3;
    } else if (k % 4 === 1) {
      blocks.push(<ProjectCard key={`b${i}`} project={projects[i]} variant="overlay" aspect="aspect-[4/5] sm:aspect-[16/9] lg:aspect-[21/9]" />);
      i += 1;
    } else if (k % 4 === 2 && left >= 2) {
      const [a, b] = projects.slice(i, i + 2);
      blocks.push(
        <div key={`c${i}`} className="grid gap-x-8 gap-y-16 md:grid-cols-2">
          <ProjectCard project={a} aspect="aspect-[3/2]" sizes="(min-width:768px) 50vw, 100vw" />
          <ProjectCard project={b} aspect="aspect-[3/2]" sizes="(min-width:768px) 50vw, 100vw" />
        </div>
      );
      i += 2;
    } else {
      const chunk = projects.slice(i, i + 3);
      blocks.push(
        <div key={`d${i}`} className="grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
          {chunk.map((p) => (
            <ProjectCard key={p._id} project={p} aspect="aspect-[4/5]" />
          ))}
        </div>
      );
      i += chunk.length;
    }
    k += 1;
  }
  return <div className="space-y-20 md:space-y-28">{blocks}</div>;
}

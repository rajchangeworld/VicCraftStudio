import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Expand } from 'lucide-react';
import { api } from '../api/client';
import { Seo, Img, PageLoader, Empty, SampleBadge } from '../components/ui';
import Lightbox from '../components/Lightbox';
import ProjectCard from '../components/ProjectCard';
import { VideoPlayer, BeforeAfter } from '../components/Media';
import { cx } from '../lib/utils';

function Block({ title, children }) {
  if (!children) return null;
  return (
    <div className="grid gap-4 border-t border-line py-10 md:grid-cols-12 md:gap-10">
      <h2 className="t-sub text-white md:col-span-4">{title}</h2>
      <p className="whitespace-pre-line text-white/80 md:col-span-8">{children}</p>
    </div>
  );
}

export default function ProjectDetail() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    setData(null);
    setError(null);
    api
      .get(`/projects/${slug}`)
      .then(({ data: d }) => setData(d))
      .catch((e) => setError(e.response?.status === 404 ? 'notfound' : 'error'));
  }, [slug]);

  const p = data?.project;
  const gallery = useMemo(() => (p?.images || []).filter((i) => i.type === 'gallery' || !i.type), [p]);
  const plans = useMemo(() => (p?.images || []).filter((i) => i.type === 'floorplan' || i.type === 'render'), [p]);
  const before = (p?.images || []).filter((i) => i.type === 'before');
  const after = (p?.images || []).filter((i) => i.type === 'after');
  const pairs = before.map((b, i) => [b, after[i]]).filter(([, a]) => a);
  const videos = useMemo(() => {
    const own = (p?.videos || []).filter((v) => v.url);
    const lib = (data?.libraryVideos || []).filter((v) => v.url).map((v) => ({ ...v, poster: v.thumbnail, label: v.category }));
    return [...own, ...lib];
  }, [p, data]);

  // One ordered list for the full-screen viewer
  const all = useMemo(() => {
    if (!p) return [];
    const list = [{ url: p.coverImage?.url, caption: p.title }];
    for (const im of [...gallery, ...plans, ...before, ...after]) if (im.url !== p.coverImage?.url) list.push(im);
    return list.filter((x) => x.url);
  }, [p, gallery, plans, before, after]);
  const open = (url) => setLightbox(Math.max(0, all.findIndex((i) => i.url === url)));

  if (error)
    return (
      <div className="wrap pb-28 pt-44">
        <Empty
          title={error === 'notfound' ? 'This project could not be found' : 'The project could not be loaded'}
          text={error === 'notfound' ? 'It may have been moved or unpublished.' : 'Please check your connection and refresh the page.'}
          action={<Link to="/projects" className="btn-ghost btn-sm">Back to projects</Link>}
        />
      </div>
    );
  if (!p) return <PageLoader />;

  const info = [
    ['Location', p.location],
    ['Category', p.category?.name],
    ['Year', p.year],
    ['Area', p.area],
  ].filter(([, v]) => v);

  return (
    <>
      <Seo title={p.title} description={p.shortDescription || p.overview} image={p.coverImage?.url} />

      {/* Cover */}
      <section className="relative h-[92svh] min-h-[600px]">
        <button className="absolute inset-0 h-full w-full cursor-zoom-in" onClick={() => open(p.coverImage?.url)} aria-label="View cover image full screen">
          <Img src={p.coverImage?.url} alt={p.title} eager className="h-full w-full" />
        </button>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-black/30" />
        <div className="wrap pointer-events-none absolute inset-x-0 bottom-0 pb-14">
          <div className="flex flex-wrap items-center gap-3">
            {p.category && (
              <Link to={`/projects?category=${p.category.slug}`} className="pointer-events-auto rounded-full bg-brand px-4 py-1.5 text-[14px] font-semibold text-white hover:bg-brand-light">
                {p.category.name}
              </Link>
            )}
            {p.isSample && <SampleBadge />}
          </div>
          <h1 className="t-hero mt-5 max-w-[16ch]">{p.title}</h1>
        </div>
      </section>

      {/* Info bar */}
      <section className="border-b border-line">
        <dl className={cx('wrap grid grid-cols-2', info.length >= 4 ? 'md:grid-cols-4' : 'md:grid-cols-3')}>
          {info.map(([k, v], i) => (
            <div key={k} className={cx('py-7', i > 0 && 'md:border-l md:border-line md:pl-8', i % 2 === 1 && 'border-l border-line pl-6', i > 1 && 'border-t border-line md:border-t-0')}>
              <dt className="t-label">{k}</dt>
              <dd className="mt-1.5 font-display text-[19px] font-semibold text-white sm:text-[21px]">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Story */}
      <section className="wrap py-20 md:py-28">
        {(p.overview || p.shortDescription) && (
          <p className="max-w-[34ch] font-display text-[clamp(1.5rem,1.1rem+1.6vw,2.5rem)] font-semibold leading-[1.3] tracking-[-0.015em] text-white">
            {p.overview || p.shortDescription}
          </p>
        )}
        <div className="mt-16">
          <Block title="Design concept">{p.concept}</Block>
          <Block title="Client requirements">{p.requirements}</Block>
          <Block title="Design approach">{p.approach}</Block>
          <Block title="Materials & finishes">{p.materials}</Block>
          <Block title="Furniture details">{p.furniture}</Block>
          {p.palette?.length > 0 && (
            <div className="grid gap-4 border-t border-line py-10 md:grid-cols-12 md:gap-10">
              <h2 className="t-sub text-white md:col-span-4">Colour palette</h2>
              <ul className="flex flex-wrap gap-6 md:col-span-8">
                {p.palette.map((c) => (
                  <li key={c.name + c.hex} className="w-28">
                    <span className="block aspect-square rounded-xl border border-white/10" style={{ background: c.hex || '#333' }} />
                    <span className="mt-3 block text-[15px] font-medium text-white">{c.name}</span>
                    {c.hex && <span className="block text-[13px] uppercase text-mute">{c.hex}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Gallery — editorial rhythm: wide, pair, wide… */}
      {gallery.length > 0 && (
        <section className="wrap pb-24">
          <h2 className="t-h2 mb-12">Project gallery</h2>
          <div className="grid gap-8 md:grid-cols-2">
            {gallery.map((im, i) => {
              const wide = i % 3 === 0;
              return (
                <figure key={im._id || im.url + i} className={cx(wide && 'md:col-span-2')}>
                  <button onClick={() => open(im.url)} className="group relative block w-full cursor-zoom-in" aria-label={`Open ${im.caption || 'image'} full screen`}>
                    <Img src={im.url} alt={im.caption || p.title} reveal sizes={wide ? '100vw' : '(min-width:768px) 50vw, 100vw'} className={wide ? 'aspect-[16/9]' : 'aspect-[4/5]'} />
                    <span className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-black/60 opacity-0 transition-opacity group-hover:opacity-100">
                      <Expand size={17} />
                    </span>
                  </button>
                  {im.caption && <figcaption className="mt-3 text-[15px] text-mute">{im.caption}</figcaption>}
                </figure>
              );
            })}
          </div>
        </section>
      )}

      {/* Before / after */}
      {pairs.length > 0 && (
        <section className="border-t border-line bg-slab py-24">
          <div className="wrap">
            <h2 className="t-h2">Before & after</h2>
            <p className="t-lead mt-4">Drag the handle to compare.</p>
            <div className="mt-12 space-y-14">
              {pairs.map(([b, a]) => (
                <BeforeAfter key={b.url + a.url} before={b} after={a} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Videos */}
      {videos.length > 0 && (
        <section className="border-t border-line py-24">
          <div className="wrap">
            <h2 className="t-h2">Project videos</h2>
            <div className={cx('mt-12 grid gap-12', videos.length > 1 && 'lg:grid-cols-2')}>
              {videos.map((v, i) => (
                <figure key={v._id || v.url + i}>
                  <VideoPlayer video={v} />
                  {(v.title || v.label) && (
                    <figcaption className="mt-4 flex items-baseline justify-between gap-4">
                      <span className="font-display text-[20px] font-semibold">{v.title}</span>
                      {v.label && <span className="text-[14px] text-brand-light">{v.label}</span>}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Plans & renders */}
      {plans.length > 0 && (
        <section className="wrap border-t border-line py-24">
          <h2 className="t-h2 mb-12">Plans & 3D views</h2>
          <div className="grid gap-8 md:grid-cols-2">
            {plans.map((im, i) => (
              <figure key={im._id || im.url + i}>
                <button onClick={() => open(im.url)} className="block w-full cursor-zoom-in">
                  <Img src={im.url} alt={im.caption || 'Plan'} reveal sizes="50vw" className="aspect-[3/2]" />
                </button>
                {im.caption && <figcaption className="mt-3 text-[15px] text-mute">{im.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Related */}
      {data.related?.length > 0 && (
        <section className="border-t border-line bg-slab py-24">
          <div className="wrap">
            <div className="flex items-end justify-between gap-6">
              <h2 className="t-h2">Related projects</h2>
              <Link to="/projects" className="btn-ghost btn-sm hidden sm:inline-flex">View All Projects</Link>
            </div>
            <div className="mt-14 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
              {data.related.map((r) => (
                <ProjectCard key={r._id} project={r} aspect="aspect-[4/3]" />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Prev / next */}
      {(data.prev || data.next) && (
        <nav className="border-t border-line" aria-label="More projects">
          <div className="wrap grid md:grid-cols-2">
            {[data.prev, data.next].map((x, i) =>
              x ? (
                <Link key={x.slug + i} to={`/projects/${x.slug}`} className={cx('group flex items-center gap-5 py-10', i === 1 && 'border-t border-line md:justify-end md:border-l md:border-t-0 md:pl-10 md:text-right', i === 0 && 'md:pr-10')}>
                  {i === 0 && <ArrowLeft className="shrink-0 text-mute transition-transform group-hover:-translate-x-1" />}
                  <Img src={x.coverImage?.url} alt="" width={300} sizes="120px" className={cx('h-16 w-24 shrink-0 rounded-lg', i === 1 && 'md:order-2')} />
                  <div className={cx(i === 1 && 'md:order-1')}>
                    <p className="t-label">{i === 0 ? 'Previous project' : 'Next project'}</p>
                    <p className="font-display text-[20px] font-semibold">{x.title}</p>
                  </div>
                  {i === 1 && <ArrowRight className="shrink-0 text-mute transition-transform group-hover:translate-x-1 md:order-3" />}
                </Link>
              ) : (
                <span key={i} />
              )
            )}
          </div>
        </nav>
      )}

      <section className="border-t border-line">
        <div className="wrap flex flex-col items-start justify-between gap-6 py-16 md:flex-row md:items-center">
          <p className="t-h3 max-w-[24ch]">Imagining something similar for your space?</p>
          <Link to="/start-project" className="btn-primary">Discuss Your Project</Link>
        </div>
      </section>

      <Lightbox images={all} index={lightbox} onClose={() => setLightbox(null)} onIndex={setLightbox} />
    </>
  );
}

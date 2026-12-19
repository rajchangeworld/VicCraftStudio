import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { api } from '../api/client';
import { Seo, Empty, PageLoader, SkeletonGrid, SampleBadge } from '../components/ui';
import { VideoCard, VideoPlayer } from '../components/Media';
import { VIDEO_CATEGORIES, cx, ytThumb } from '../lib/utils';

export function VideosPage() {
  const [params, setParams] = useSearchParams();
  const active = params.get('category') || '';
  const [videos, setVideos] = useState(null);

  useEffect(() => {
    setVideos(null);
    api
      .get('/videos', { params: active ? { category: active } : {} })
      .then(({ data }) => setVideos(data.videos))
      .catch(() => setVideos([]));
  }, [active]);

  const [lead, ...rest] = videos || [];

  return (
    <>
      <Seo title="Videos" description="Interior walkthroughs, 3D visualizations, luxury home tours and design transformations by VicCraft Studio." />
      <section className="wrap pb-12 pt-40 md:pt-48">
        <h1 className="t-hero max-w-[14ch]">Our work in motion</h1>
        <p className="t-lead mt-6 max-w-2xl">Walk through finished interiors, watch 3D visualizations come to life and see spaces transform.</p>
        <div className="no-scrollbar -mx-5 mt-12 flex gap-2.5 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Video categories">
          {['', ...VIDEO_CATEGORIES].map((c) => (
            <button
              key={c || 'all'}
              role="tab"
              aria-selected={active === c}
              onClick={() => setParams(c ? { category: c } : {}, { replace: true })}
              className={cx(
                'shrink-0 rounded-full border px-5 py-2.5 text-[15px] font-medium transition-colors',
                active === c ? 'border-brand bg-brand text-white' : 'border-line text-white/75 hover:border-white/40 hover:text-white'
              )}
            >
              {c || 'All Videos'}
            </button>
          ))}
        </div>
      </section>

      <section className="wrap pb-28">
        {videos === null && <SkeletonGrid count={3} />}
        {videos?.length === 0 && <Empty title="No videos in this category yet" text="New walkthroughs and project films are added regularly." />}
        {lead && (
          <>
            <div className="mb-20">
              <VideoCard video={lead} large />
            </div>
            {rest.length > 0 && (
              <div className="grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((v) => (
                  <VideoCard key={v._id} video={v} />
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}

export function VideoDetail() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    setData(null);
    setError(false);
    api
      .get(`/videos/${slug}`)
      .then(({ data: d }) => setData(d))
      .catch(() => setError(true));
  }, [slug]);

  if (error)
    return (
      <div className="wrap pb-28 pt-44">
        <Empty title="This video could not be found" action={<Link to="/videos" className="btn-ghost btn-sm">Back to videos</Link>} />
      </div>
    );
  if (!data) return <PageLoader />;
  const v = data.video;

  return (
    <>
      <Seo title={v.title} description={v.description} image={v.thumbnail || ytThumb(v.url)} />
      <section className="wrap pb-16 pt-32 md:pt-36">
        <Link to="/videos" className="inline-flex items-center gap-2 text-[15px] text-mute hover:text-white">
          <ArrowLeft size={17} /> All videos
        </Link>
        <div className="mt-8">
          <VideoPlayer video={v} />
        </div>
        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[15px] font-semibold text-brand-light">{v.category}</span>
              {v.duration && <span className="text-[15px] text-mute">{v.duration}</span>}
              {v.isSample && <SampleBadge />}
            </div>
            <h1 className="t-h2 mt-3">{v.title}</h1>
            {v.description && <p className="t-lead mt-5 max-w-[65ch] whitespace-pre-line">{v.description}</p>}
          </div>
          <div className="flex flex-col gap-3 lg:col-span-4 lg:items-end">
            {v.project && (
              <Link to={`/projects/${v.project.slug}`} className="btn-ghost btn-sm">
                View the project <ArrowUpRight size={17} />
              </Link>
            )}
            <Link to="/start-project" className="btn-primary btn-sm">
              Start Your Project
            </Link>
          </div>
        </div>
      </section>

      {data.more?.length > 0 && (
        <section className="border-t border-line bg-slab py-24">
          <div className="wrap">
            <h2 className="t-h2">More videos</h2>
            <div className="mt-14 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
              {data.more.map((m) => (
                <VideoCard key={m._id} video={m} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

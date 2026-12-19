import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Quote } from 'lucide-react';
import { api } from '../api/client';
import { useSite } from '../context/AppContext';
import { Seo, Img, Heading, SkeletonGrid, Empty } from '../components/ui';
import { ProjectMosaic } from '../components/ProjectCard';
import ServiceCard from '../components/ServiceCard';
import { VideoCard } from '../components/Media';
import { PROJECT_FILTERS, cx, img } from '../lib/utils';

const ease = [0.22, 0.7, 0.12, 1];

function Hero({ settings }) {
  const hero = settings?.hero || {};
  const exp = settings?.experience || { years: '20', label: 'Years of Design Excellence' };
  return (
    <section className="relative flex min-h-[100svh] items-end overflow-hidden">
      <Img
        src={hero.image}
        alt="Luxury living room with marble, warm wood and ambient lighting"
        eager
        className="absolute inset-0 h-full w-full"
        imgClassName="animate-[heroZoom_20s_ease-out_forwards]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-black/25" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/10 to-transparent" />

      <div className="wrap relative z-10 grid gap-12 pb-16 pt-36 md:pb-20 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <motion.h1
            className="t-hero max-w-[13ch] text-white"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1, ease }}
          >
            {hero.headline || 'Designing Spaces. Creating Experiences.'}
          </motion.h1>
          <motion.p
            className="mt-7 max-w-[54ch] text-[clamp(1.0625rem,1rem+0.35vw,1.25rem)] leading-relaxed text-white/85"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.25, ease }}
          >
            {hero.subtext ||
              'Transforming ideas into extraordinary interiors through thoughtful design, creativity, and timeless craftsmanship.'}
          </motion.p>
          <motion.div
            className="mt-10 flex flex-wrap gap-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            <Link to="/projects" className="btn-primary">
              Explore Our Projects
            </Link>
            <Link to="/start-project" className="btn-ghost bg-black/25 backdrop-blur">
              Discuss Your Project
            </Link>
          </motion.div>
        </div>

        <motion.div
          className="lg:col-span-3 lg:col-start-10"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.7, ease }}
        >
          <div className="flex items-center gap-5 border-l-2 border-brand pl-5 lg:flex-col lg:items-start lg:gap-1">
            <span className="font-display text-[56px] font-extrabold leading-none tracking-[-0.04em] text-white sm:text-[72px]">{exp.years}</span>
            <span className="max-w-[12ch] text-[16px] font-medium leading-snug text-white/85 sm:text-[17px]">{exp.label}</span>
          </div>
        </motion.div>
      </div>
      <style>{`@keyframes heroZoom{from{transform:scale(1.08)}to{transform:scale(1)}}`}</style>
    </section>
  );
}

function Intro({ settings }) {
  const a = settings?.about || {};
  return (
    <section className="section">
      <div className="wrap grid gap-14 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <p className="mb-4 text-[15px] font-semibold text-brand-light">{settings?.studioName || 'VicCraft Studio'}</p>
          <h2 className="t-h2 max-w-[18ch]">Interiors that feel personal, calm and made to last.</h2>
          <p className="t-lead mt-6 max-w-[58ch]">
            {a.philosophy ||
              'We design around the way you live and work, then bring in natural materials, considered light and fine craftsmanship to make every room feel effortless.'}
          </p>
          <Link to="/about" className="link-arrow mt-8">
            About the studio <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="grid grid-cols-5 gap-5 lg:col-span-6">
          <Img src={a.image} alt="Interior detail" reveal className="col-span-3 aspect-[3/4]" sizes="30vw" />
          <Img src={a.image2} alt="Kitchen interior" reveal className="col-span-2 mt-16 aspect-[3/4]" sizes="20vw" />
        </div>
      </div>
    </section>
  );
}

function FeaturedProjects() {
  const [filter, setFilter] = useState('');
  const [projects, setProjects] = useState(null);

  useEffect(() => {
    setProjects(null);
    api
      .get('/projects', { params: filter ? { filter, limit: 18 } : { limit: 18 } })
      .then(({ data }) => setProjects(data.projects))
      .catch(() => setProjects([]));
  }, [filter]);

  return (
    <section id="work" className="section scroll-mt-20 border-t border-line bg-slab">
      <div className="wrap">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <Heading
            kicker="Featured projects"
            title="Spaces we've shaped"
            intro="Living rooms, bedrooms, kitchens, homes and workplaces — each designed around the people who use them."
          />
          <Link to="/projects" className="btn-ghost btn-sm shrink-0">
            View All Projects <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="no-scrollbar -mx-5 mt-12 flex gap-2.5 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Filter projects">
          {PROJECT_FILTERS.map(([key, label]) => (
            <button
              key={key || 'all'}
              role="tab"
              aria-selected={filter === key}
              onClick={() => setFilter(key)}
              className={cx(
                'shrink-0 rounded-full border px-5 py-2.5 text-[15px] font-medium transition-colors',
                filter === key ? 'border-brand bg-brand text-white' : 'border-line text-white/75 hover:border-white/40 hover:text-white'
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-16">
          {projects === null && <SkeletonGrid count={3} />}
          {projects?.length === 0 && <Empty title="No projects in this category yet" text="Choose another category to explore more of our work." />}
          {projects?.length > 0 && <ProjectMosaic projects={projects} />}
        </div>

        <div className="mt-20 flex justify-center">
          <Link to="/projects" className="btn-primary">
            View All Projects
          </Link>
        </div>
      </div>
    </section>
  );
}

function Services({ services }) {
  const interior = services.filter((s) => s.group !== 'architecture').slice(0, 6);
  return (
    <section className="section">
      <div className="wrap">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <Heading kicker="Services" title="Interior design, end to end" intro="From a single room to a complete turnkey home or workplace — plus the 3D, plans and drawings that support it." />
          <Link to="/services" className="btn-ghost btn-sm shrink-0">
            All {services.length || ''} services <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {interior.map((s) => (
            <ServiceCard key={s._id} service={s} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Videos() {
  const [videos, setVideos] = useState([]);
  useEffect(() => {
    api.get('/videos', { params: { limit: 3 } }).then(({ data }) => setVideos(data.videos)).catch(() => {});
  }, []);
  if (!videos.length) return null;
  const [lead, ...rest] = videos;
  return (
    <section className="section border-t border-line bg-slab">
      <div className="wrap">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <Heading kicker="Watch" title="Walk through our spaces" intro="Project walkthroughs, 3D visualizations and design transformations." />
          <Link to="/videos" className="btn-ghost btn-sm shrink-0">
            All videos <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="mt-16 grid gap-x-8 gap-y-14 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <VideoCard video={lead} large />
          </div>
          <div className="grid gap-y-14">
            {rest.map((v) => (
              <VideoCard key={v._id} video={v} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Testimonials({ items }) {
  return (
    <section className="section">
      <div className="wrap">
        <Heading kicker="Client stories" title="In our clients' words" />
        {items?.length ? (
          <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {items.map((t, i) => (
              <figure key={i} className="flex flex-col rounded-2xl border border-line bg-slab p-8 sm:p-10">
                <Quote size={28} className="text-brand-light" />
                <blockquote className="mt-6 flex-1 text-[18px] leading-relaxed text-white/90 sm:text-[19px]">{t.text}</blockquote>
                <figcaption className="mt-8 flex items-center gap-4 border-t border-line pt-6">
                  {t.photo && <img src={img(t.photo, 160)} alt="" className="h-12 w-12 rounded-full object-cover" loading="lazy" />}
                  <div>
                    <p className="font-semibold text-white">{t.name}</p>
                    {t.projectType && <p className="text-[15px] text-mute">{t.projectType}</p>}
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-2xl border border-dashed border-line p-8 sm:p-10 md:flex-row md:items-center">
            <p className="max-w-xl text-white/75">Client feedback will be shared here as projects are completed. Worked with us? We'd love to hear from you.</p>
            <Link to="/contact" className="btn-ghost btn-sm shrink-0">
              Share your feedback
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

export function FinalCta({ image }) {
  return (
    <section className="relative overflow-hidden">
      <Img src={image} alt="" className="absolute inset-0 h-full w-full" sizes="100vw" />
      <div className="absolute inset-0 bg-black/70" />
      <div className="wrap relative py-28 text-center md:py-40">
        <h2 className="t-h2 mx-auto max-w-[20ch]">Have a space in mind? Let's design it together.</h2>
        <p className="t-lead mx-auto mt-6 max-w-xl text-white/80">Tell us about your home or workplace and we'll get back to you with ideas and a tailored quotation.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link to="/start-project" className="btn-primary">
            Start Your Project
          </Link>
          <Link to="/pricing" className="btn-ghost">
            How pricing works
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const { settings, services } = useSite();
  const s = settings || {};
  return (
    <>
      <Seo />
      <Hero settings={s} />
      <Intro settings={s} />
      <FeaturedProjects />
      <Services services={services} />
      <Videos />
      <Testimonials items={s.testimonials} />
      <FinalCta image="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2000&q=80" />
    </>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSite } from '../context/AppContext';
import { img, srcSet, FALLBACKS, cx } from '../lib/utils';

/* ---------- SEO ---------- */
export function Seo({ title, description, image }) {
  const { settings } = useSite() || {};
  const site = settings?.studioName || 'VicCraft Studio';
  const fullTitle = title ? `${title} | ${site}` : settings?.seo?.title || `${site} — Premium Interior Design`;
  const desc = description || settings?.seo?.description || '';
  const og = image || settings?.seo?.ogImage;
  return (
    <Helmet>
      <title>{fullTitle}</title>
      {desc && <meta name="description" content={desc} />}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:site_name" content={site} />
      {desc && <meta property="og:description" content={desc} />}
      {og && <meta property="og:image" content={img(og, 1200)} />}
      <meta property="og:type" content="website" />
      <meta name="twitter:card" content="summary_large_image" />
    </Helmet>
  );
}

/* ---------- Image: responsive, lazy, optional reveal, graceful fallback ---------- */
export function Img({ src, alt = '', className, imgClassName, width = 1600, sizes = '100vw', reveal = false, eager = false, ...rest }) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [inView, setInView] = useState(!reveal);
  const ref = useRef(null);
  const current = attempt === 0 ? src : FALLBACKS[(attempt - 1) % FALLBACKS.length];
  const failed = attempt > FALLBACKS.length;

  useEffect(() => {
    if (!reveal || !ref.current) return undefined;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [reveal]);

  return (
    <div ref={ref} className={cx(!/\babsolute\b/.test(className || '') && 'relative', 'overflow-hidden bg-card', className)}>
      {!failed && current && (
        <img
          src={img(current, width)}
          srcSet={srcSet(current)}
          sizes={sizes}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          fetchpriority={eager ? 'high' : undefined}
          onLoad={() => setLoaded(true)}
          onError={() => setAttempt((a) => a + 1)}
          className={cx(
            'h-full w-full object-cover',
            !reveal && 'transition-opacity duration-700',
            !reveal && (loaded ? 'opacity-100' : 'opacity-0'),
            reveal && 'reveal-img',
            reveal && inView && loaded && 'is-in',
            imgClassName
          )}
          {...rest}
        />
      )}
      {failed && <div className="absolute inset-0 grid place-items-center text-sm text-mute">Image unavailable</div>}
    </div>
  );
}

/* ---------- Section heading ---------- */
export function Heading({ kicker, title, intro, as: Tag = 'h2', className, align = 'left' }) {
  return (
    <div className={cx('max-w-3xl', align === 'center' && 'mx-auto text-center', className)}>
      {kicker && <p className="mb-4 text-[15px] font-semibold text-brand-light">{kicker}</p>}
      <Tag className="t-h2 text-white">{title}</Tag>
      {intro && <p className={cx('t-lead mt-5 max-w-[62ch]', align === 'center' && 'mx-auto')}>{intro}</p>}
    </div>
  );
}

/* ---------- Loading + empty states ---------- */
export function Spinner({ className }) {
  return (
    <span
      className={cx('inline-block h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-white', className)}
      role="status"
      aria-label="Loading"
    />
  );
}

export function PageLoader() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <Spinner className="h-8 w-8" />
    </div>
  );
}

export function SkeletonGrid({ count = 6 }) {
  return (
    <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[4/5] bg-card" />
          <div className="mt-6 h-5 w-2/3 rounded bg-card" />
          <div className="mt-3 h-4 w-1/3 rounded bg-card" />
        </div>
      ))}
    </div>
  );
}

export function Empty({ title, text, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-line px-6 py-16 text-center">
      <p className="t-sub text-white">{title}</p>
      {text && <p className="mx-auto mt-2 max-w-md text-mute">{text}</p>}
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}

export function SampleBadge({ className }) {
  return (
    <span
      title="Sample content — replace it from the admin dashboard"
      className={cx('inline-block rounded-full bg-black/60 px-3 py-1 text-[12px] font-medium text-white/85 backdrop-blur', className)}
    >
      Sample
    </span>
  );
}

const STATUS_TONE = {
  Pending: 'bg-white/10 text-white/80',
  'Under Review': 'bg-[#3d3520] text-[#f0dca0]',
  'Quotation Sent': 'bg-brand/25 text-[#9fd6ee]',
  Accepted: 'bg-[#1f3a28] text-[#a8e2b8]',
  Rejected: 'bg-[#3d2020] text-[#f0b0b0]',
  Completed: 'bg-white text-ink',
};
export function StatusPill({ status }) {
  return (
    <span className={cx('inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-medium', STATUS_TONE[status] || 'bg-white/10 text-mute')}>
      {status}
    </span>
  );
}

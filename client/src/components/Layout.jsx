import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X, Phone, Mail, MapPin, ArrowUpRight } from 'lucide-react';
import { IS_PREVIEW } from '../api/client';
import { useSite } from '../context/AppContext';
import { waLink, img, cx } from '../lib/utils';

export const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/projects', label: 'Projects' },
  { to: '/services', label: 'Services' },
  { to: '/about', label: 'About Us' },
  { to: '/videos', label: 'Videos' },
  { to: '/contact', label: 'Contact' },
];

const SOCIAL_LABELS = { instagram: 'Instagram', facebook: 'Facebook', pinterest: 'Pinterest', youtube: 'YouTube', linkedin: 'LinkedIn' };

/** Text wordmark (or uploaded logo image). The small blue square is the brand's only ornament. */
export function Brand({ className, size = 'md' }) {
  const { settings } = useSite();
  const name = settings?.studioName || 'VicCraft Studio';
  const [first, ...rest] = name.split(' ');
  return (
    <Link to="/" className={cx('group flex items-center', className)} aria-label={`${name} — home`}>
      {settings?.logo ? (
        <img src={img(settings.logo, 400)} alt={name} className={size === 'lg' ? 'h-12' : 'h-9'} />
      ) : (
        <span className={cx('font-display leading-none text-white', size === 'lg' ? 'text-[28px]' : 'text-[21px] sm:text-[22px]')}>
          <span className="font-extrabold tracking-[-0.02em]">{first}</span>
          {rest.length > 0 && <span className="ml-1.5 font-medium text-white/70">{rest.join(' ')}</span>}
          <span className="ml-1 inline-block h-[7px] w-[7px] bg-brand align-baseline" aria-hidden="true" />
        </span>
      )}
    </Link>
  );
}

function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const solid = scrolled || open;

  return (
    <header
      className={cx(
        'fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500',
        solid ? 'border-b border-line bg-ink/95 backdrop-blur-md' : 'border-b border-transparent bg-gradient-to-b from-black/55 to-transparent'
      )}
    >
      <nav className="wrap flex h-[78px] items-center justify-between gap-6" aria-label="Main">
        <Brand />
        <ul className="hidden items-center gap-9 lg:flex">
          {NAV.map((n) => (
            <li key={n.to}>
              <NavLink
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  cx(
                    'relative py-2 text-[16px] font-medium transition-colors',
                    'after:absolute after:-bottom-0.5 after:left-0 after:h-[2px] after:bg-brand after:transition-all after:duration-500',
                    isActive ? 'text-white after:w-full' : 'text-white/70 after:w-0 hover:text-white'
                  )
                }
              >
                {n.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-3">
          <Link to="/start-project" className="btn-primary btn-sm hidden sm:inline-flex">
            Start Your Project
          </Link>
          <button
            type="button"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/20 lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="h-[calc(100dvh-78px)] overflow-y-auto bg-ink lg:hidden"
          >
            <ul className="wrap flex flex-col pt-4">
              {NAV.map((n, i) => (
                <motion.li
                  key={n.to}
                  className="border-b border-line"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * i }}
                >
                  <NavLink
                    to={n.to}
                    end={n.end}
                    className={({ isActive }) =>
                      cx('flex items-center justify-between py-5 font-display text-[28px] font-bold', isActive ? 'text-white' : 'text-white/60')
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {n.label}
                        {isActive && <span className="h-2 w-2 rounded-full bg-brand" />}
                      </>
                    )}
                  </NavLink>
                </motion.li>
              ))}
              <li className="border-b border-line">
                <NavLink to="/pricing" className="block py-5 font-display text-[28px] font-bold text-white/60">
                  Pricing
                </NavLink>
              </li>
              <li className="pb-10 pt-8">
                <Link to="/start-project" className="btn-primary w-full">
                  Start Your Project
                </Link>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function Footer() {
  const { settings, services } = useSite();
  const c = settings?.contact || {};
  const social = Object.entries(settings?.social || {}).filter(([k, v]) => v && SOCIAL_LABELS[k]);
  const wa = waLink(c.whatsapp, settings?.whatsappMessage);
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-ink">
      <div className="wrap py-20">
        <div className="flex flex-col justify-between gap-8 border-b border-line pb-14 md:flex-row md:items-end">
          <p className="max-w-[18ch] font-display text-h2 font-bold text-white">
            {settings?.footerTagline || 'Thoughtfully Designed. Beautifully Crafted.'}
          </p>
          <Link to="/start-project" className="btn-primary shrink-0">
            Start Your Project <ArrowUpRight size={18} />
          </Link>
        </div>

        <div className="grid gap-12 pt-14 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Brand />
            <p className="mt-5 max-w-sm text-mute">
              {settings?.tagline || 'Premium Interior Design & Creative Spaces Studio'}. Homes, workplaces and commercial spaces designed with care
              and crafted to last.
            </p>
            {social.length > 0 && (
              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2">
                {social.map(([k, v]) => (
                  <li key={k}>
                    <a href={v} target="_blank" rel="noreferrer" className="text-[15px] font-medium text-white/80 hover:text-brand-light">
                      {SOCIAL_LABELS[k]}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="lg:col-span-2">
            <p className="t-label mb-5">Studio</p>
            <ul className="space-y-3">
              {[...NAV, { to: '/pricing', label: 'Pricing' }].map((n) => (
                <li key={n.to}>
                  <Link to={n.to} className="text-[16px] text-white/80 hover:text-white">
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <p className="t-label mb-5">Services</p>
            <ul className="space-y-3">
              {services
                .filter((s) => s.group !== 'architecture')
                .slice(0, 7)
                .map((s) => (
                  <li key={s._id}>
                    <Link to={`/services#${s.slug}`} className="text-[16px] text-white/80 hover:text-white">
                      {s.title}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <p className="t-label mb-5">Contact</p>
            <ul className="space-y-4 text-[16px] text-white/80">
              {c.phone && (
                <li>
                  <a href={`tel:${c.phone}`} className="flex items-center gap-3 hover:text-white">
                    <Phone size={17} className="text-brand-light" /> {c.phone}
                  </a>
                </li>
              )}
              {wa && (
                <li>
                  <a href={wa} target="_blank" rel="noreferrer" className="flex items-center gap-3 hover:text-white">
                    <WhatsAppIcon className="h-[17px] w-[17px] text-brand-light" /> WhatsApp
                  </a>
                </li>
              )}
              {c.email && (
                <li>
                  <a href={`mailto:${c.email}`} className="flex items-center gap-3 break-all hover:text-white">
                    <Mail size={17} className="shrink-0 text-brand-light" /> {c.email}
                  </a>
                </li>
              )}
              {c.location && (
                <li className="flex items-start gap-3">
                  <MapPin size={17} className="mt-1 shrink-0 text-brand-light" /> {c.location}
                </li>
              )}
              {!c.phone && !c.email && !wa && (
                <li>
                  <Link to="/contact" className="hover:text-white">
                    Send us a message
                  </Link>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="wrap flex flex-col gap-2 py-7 text-[14px] text-mute sm:flex-row sm:justify-between">
          <p>
            © {year} {settings?.studioName || 'VicCraft Studio'}. All rights reserved.
          </p>
          <Link to="/admin" className="hover:text-white">
            Studio login
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function WhatsAppIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88m8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.41" />
    </svg>
  );
}

function WhatsAppFloat() {
  const { settings } = useSite();
  const href = waLink(settings?.contact?.whatsapp, settings?.whatsappMessage);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with VicCraft Studio on WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex h-[58px] w-[58px] items-center justify-center rounded-full bg-brand text-white shadow-[0_10px_30px_rgba(0,105,148,.45)] transition-transform duration-300 hover:scale-105 hover:bg-brand-light"
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}

export default function SiteLayout() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350);
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-5 focus:py-2 focus:text-ink">
        Skip to content
      </a>
      <Navbar />
      {IS_PREVIEW && (
        <p className="fixed bottom-4 left-4 z-40 rounded-full border border-line bg-slab px-4 py-2 text-[13px] text-mute">
          Preview with sample projects. Forms are turned off.
        </p>
      )}
      <AnimatePresence mode="wait">
        <motion.main
          id="main"
          key={pathname}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="flex-1"
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>
      <Footer />
      <WhatsAppFloat />
    </div>
  );
}

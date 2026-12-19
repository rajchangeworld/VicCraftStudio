import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { Img } from './ui';
import { cx } from '../lib/utils';

/**
 * Service card. `layout="row"` gives the large alternating image/text rows used on the
 * Services page; the default is a tall card for grids.
 */
export default function ServiceCard({ service, layout = 'card', reverse = false, index }) {
  const quoteUrl = `/start-project?kind=quote&service=${encodeURIComponent(service.title)}`;

  if (layout === 'row') {
    return (
      <article id={service.slug} className="grid scroll-mt-28 items-center gap-10 lg:grid-cols-12 lg:gap-16">
        <Img
          src={service.image}
          alt={service.title}
          reveal
          sizes="(min-width:1024px) 55vw, 100vw"
          className={cx('aspect-[4/3] lg:col-span-7', reverse && 'lg:order-2')}
        />
        <div className={cx('lg:col-span-5', reverse && 'lg:order-1')}>
          {index !== undefined && <p className="font-display text-[15px] font-bold tabular-nums text-brand-light">{String(index + 1).padStart(2, '0')}</p>}
          <h3 className="t-h3 mt-3 text-[clamp(1.5rem,1.2rem+1.2vw,2.4rem)] text-white">{service.title}</h3>
          <p className="t-lead mt-5">{service.description}</p>
          {service.deliverables?.length > 0 && (
            <>
              <p className="mt-8 text-[15px] font-semibold text-white">Key deliverables</p>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {service.deliverables.map((d) => (
                  <li key={d} className="flex items-start gap-3 text-white/85">
                    <Check size={18} className="mt-1 shrink-0 text-brand-light" /> {d}
                  </li>
                ))}
              </ul>
            </>
          )}
          <Link to={quoteUrl} className="btn-primary mt-9">
            Request a Quote
          </Link>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-line bg-slab transition-colors duration-500 hover:border-[#3a3a3a]">
      <div className="overflow-hidden rounded-t-2xl">
        <Img
          src={service.image}
          alt={service.title}
          width={1000}
          sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
          className="aspect-[16/11]"
          imgClassName="transition-transform duration-[1200ms] ease-lux group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col p-7 sm:p-8">
        <h3 className="font-display text-[22px] font-bold leading-snug text-white sm:text-[24px]">{service.title}</h3>
        <p className="mt-3 text-white/75">{service.description}</p>
        {service.deliverables?.length > 0 && (
          <ul className="mt-6 space-y-2 border-t border-line pt-6 text-[15px] text-white/80">
            {service.deliverables.slice(0, 3).map((d) => (
              <li key={d} className="flex items-start gap-2.5">
                <Check size={17} className="mt-[3px] shrink-0 text-brand-light" /> {d}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto pt-8">
          <Link to={quoteUrl} className="btn-ghost btn-sm w-full">
            Request a Quote
          </Link>
        </div>
      </div>
    </article>
  );
}

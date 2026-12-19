// Services, About and Pricing pages
import { Link } from 'react-router-dom';
import { Check, MessagesSquare, Ruler, Tag } from 'lucide-react';
import { useSite } from '../context/AppContext';
import { Seo, Img, Heading } from '../components/ui';
import ServiceCard from '../components/ServiceCard';
import { FinalCta } from './Home';
import { money, cx } from '../lib/utils';

function PageHead({ title, intro, image }) {
  return (
    <section className="relative overflow-hidden">
      {image && (
        <>
          <Img src={image} alt="" eager className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-black/40" />
        </>
      )}
      <div className="wrap relative pb-16 pt-44 md:pb-24 md:pt-56">
        <h1 className="t-hero max-w-[16ch]">{title}</h1>
        {intro && <p className="t-lead mt-6 max-w-2xl text-white/80">{intro}</p>}
      </div>
    </section>
  );
}

/* ================= Services ================= */
export function ServicesPage() {
  const { services } = useSite();
  const interior = services.filter((s) => s.group !== 'architecture');
  const architecture = services.filter((s) => s.group === 'architecture');

  return (
    <>
      <Seo title="Services" description="Luxury and residential interior design, living rooms, bedrooms, modular kitchens, bathrooms, offices, commercial interiors and 3D visualization." />
      <PageHead
        title="Interior design services"
        intro="Complete interiors or a single room — every service is tailored to your space, your style and your budget."
        image="https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=2000&q=80"
      />

      <section className="section">
        <div className="wrap space-y-28 md:space-y-36">
          {interior.map((s, i) => (
            <ServiceCard key={s._id} service={s} layout="row" reverse={i % 2 === 1} index={i} />
          ))}
        </div>
      </section>

      {architecture.length > 0 && (
        <section className="section border-t border-line bg-slab">
          <div className="wrap">
            <Heading kicker="Supporting services" title="Exterior, plans & drawings" intro="Technical and exterior work that supports your interior project." />
            <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {architecture.map((s) => (
                <ServiceCard key={s._id} service={s} />
              ))}
            </div>
          </div>
        </section>
      )}
      <FinalCta image="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=2000&q=80" />
    </>
  );
}

/* ================= About ================= */
export function AboutPage() {
  const { settings } = useSite();
  const s = settings || {};
  const a = s.about || {};
  const exp = s.experience || {};
  const blocks = [
    ['Design philosophy', a.philosophy],
    ['Creative approach', a.approach],
    ['Experience & expertise', a.expertise],
    ['Work methodology', a.methodology],
  ].filter(([, v]) => v);

  return (
    <>
      <Seo title="About Us" description={a.intro} image={a.image} />
      <section className="wrap pb-20 pt-40 md:pt-48">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="mb-5 text-[15px] font-semibold text-brand-light">About {s.studioName || 'VicCraft Studio'}</p>
            <h1 className="t-hero max-w-[16ch]">{a.headline || 'Creating Beautiful Spaces for Over 20 Years.'}</h1>
          </div>
          <div className="lg:col-span-4 lg:col-start-9">
            <div className="flex items-center gap-5 border-l-2 border-brand pl-5">
              <span className="font-display text-[64px] font-extrabold leading-none tracking-[-0.04em]">{exp.years || '20'}</span>
              <span className="max-w-[12ch] text-[17px] font-medium leading-snug text-white/85">{exp.label || 'Years of Design Excellence'}</span>
            </div>
          </div>
        </div>
      </section>

      <Img src={a.image} alt="VicCraft Studio interior" eager className="aspect-[16/9] w-full md:aspect-[21/9]" />

      {a.intro && (
        <section className="wrap py-24 md:py-32">
          <p className="max-w-[36ch] font-display text-[clamp(1.5rem,1.1rem+1.6vw,2.5rem)] font-semibold leading-[1.3] tracking-[-0.015em]">{a.intro}</p>
        </section>
      )}

      <section className="wrap pb-24">
        {blocks.map(([k, v]) => (
          <div key={k} className="grid gap-4 border-t border-line py-12 md:grid-cols-12 md:gap-10">
            <h2 className="t-h3 md:col-span-4">{k}</h2>
            <p className="whitespace-pre-line text-white/80 md:col-span-7 md:col-start-6">{v}</p>
          </div>
        ))}
      </section>

      {a.capabilities?.length > 0 && (
        <section className="section border-t border-line bg-slab">
          <div className="wrap grid gap-14 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <Heading title="Design capabilities" intro="What we bring to every project." />
              <ul className="mt-10 space-y-4">
                {a.capabilities.map((c) => (
                  <li key={c} className="flex items-start gap-3 text-[18px] text-white/90">
                    <Check size={20} className="mt-1 shrink-0 text-brand-light" /> {c}
                  </li>
                ))}
              </ul>
            </div>
            <Img src={a.image2} alt="Interior detail" reveal className="aspect-[4/3] lg:col-span-6 lg:col-start-7" sizes="50vw" />
          </div>
        </section>
      )}

      {s.team?.length > 0 && (
        <section className="section">
          <div className="wrap">
            <Heading title="The team" />
            <div className="mt-16 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
              {s.team.map((m) => (
                <figure key={m.name}>
                  <Img src={m.photo} alt={m.name} reveal className="aspect-[4/5]" sizes="25vw" />
                  <figcaption className="mt-5">
                    <p className="font-display text-[22px] font-bold">{m.name}</p>
                    <p className="text-brand-light">{m.role}</p>
                    {m.bio && <p className="mt-3 text-[16px] text-white/75">{m.bio}</p>}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}
      <FinalCta image="https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=2000&q=80" />
    </>
  );
}

/* ================= Pricing ================= */
const STATUS_STYLE = {
  'Custom Pricing': 'bg-white/10 text-white',
  Negotiable: 'bg-brand/25 text-[#9fd6ee]',
  'Request a Quote': 'border border-white/25 text-white/85',
};

export function PricingPage() {
  const { settings } = useSite();
  const pr = settings?.pricing || {};
  const show = pr.showPrices;

  const priceText = (it) => {
    if (!show || !it.startingPrice) return null;
    const from = money(it.startingPrice, pr.currency);
    return it.maxPrice ? `${from} – ${money(it.maxPrice, pr.currency)}` : `From ${from}`;
  };

  return (
    <>
      <Seo title="Pricing" description="Custom, negotiable interior design pricing based on your space and requirements." />
      <PageHead
        title={pr.headline || 'Every Space Is Unique. So Is Its Pricing.'}
        intro={pr.intro || "Let's discuss your requirements and create a customized quotation that works for your project."}
        image="https://images.unsplash.com/photo-1600573472550-8090b5e0745e?auto=format&fit=crop&w=2000&q=80"
      />

      <section className="section">
        <div className="wrap">
          <div className="grid gap-6 md:grid-cols-3">
            {[
              [Ruler, 'Custom Pricing', 'Priced for your exact space, rooms and scope — never a one-size package.'],
              [MessagesSquare, 'Negotiable', "Scope and budget are discussed openly so the design fits what you want to invest."],
              [Tag, 'Request a Quote', 'Share your requirements and receive an itemised quotation with timeline.'],
            ].map(([Icon, t, d]) => (
              <div key={t} className="rounded-2xl border border-line bg-slab p-8 sm:p-10">
                <Icon size={28} className="text-brand-light" />
                <h2 className="mt-6 font-display text-[24px] font-bold">{t}</h2>
                <p className="mt-3 text-white/75">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {pr.items?.length > 0 && (
        <section className="section border-t border-line bg-slab">
          <div className="wrap">
            <Heading title={show ? 'Indicative pricing' : 'How each service is priced'} intro={pr.note || 'Final pricing is confirmed after a project discussion.'} />
            <ul className="mt-14 divide-y divide-line border-y border-line">
              {pr.items.map((it) => (
                <li key={it.service} className="grid gap-3 py-7 sm:grid-cols-12 sm:items-center sm:gap-6">
                  <div className="sm:col-span-5">
                    <p className="font-display text-[21px] font-semibold sm:text-[23px]">{it.service}</p>
                    {it.note && <p className="mt-1 text-[15px] text-mute">{it.note}</p>}
                  </div>
                  <p className="text-[16px] text-mute sm:col-span-2">{it.unit}</p>
                  <p className="text-[18px] font-semibold tabular-nums sm:col-span-3">{priceText(it) || 'On discussion'}</p>
                  <div className="sm:col-span-2 sm:text-right">
                    <span className={cx('inline-block rounded-full px-3.5 py-1 text-[14px] font-medium', STATUS_STYLE[it.status] || STATUS_STYLE['Request a Quote'])}>
                      {it.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Heading title="What shapes the price" intro="Your quotation is built from these factors, so you only pay for what your project needs." />
          </div>
          <ul className="grid gap-x-10 sm:grid-cols-2 lg:col-span-7">
            {(pr.factors || []).map((f) => (
              <li key={f.title} className="border-t border-line py-7">
                <h3 className="font-display text-[21px] font-bold">{f.title}</h3>
                <p className="mt-2 text-white/75">{f.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-line bg-slab">
        <div className="wrap flex flex-col items-start justify-between gap-8 py-20 md:flex-row md:items-center">
          <div>
            <h2 className="t-h3">Request a custom quotation</h2>
            <p className="mt-2 text-white/75">{pr.note || 'Final pricing is confirmed after a project discussion.'}</p>
          </div>
          <Link to="/start-project?kind=quote" className="btn-primary shrink-0">
            Request a Quote
          </Link>
        </div>
      </section>
    </>
  );
}

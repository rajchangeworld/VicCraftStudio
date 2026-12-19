import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Mail, MapPin, MessageCircle, Phone, Clock } from 'lucide-react';
import { WhatsAppIcon } from '../components/Layout';
import { api, errMsg, fieldErrors } from '../api/client';
import { useSite } from '../context/AppContext';
import { Seo, Img, Spinner } from '../components/ui';
import { waLink } from '../lib/utils';

const SOCIAL = { instagram: 'Instagram', facebook: 'Facebook', pinterest: 'Pinterest', youtube: 'YouTube', linkedin: 'LinkedIn' };

export default function Contact() {
  const { settings } = useSite();
  const c = settings?.contact || {};
  const wa = waLink(c.whatsapp, settings?.whatsappMessage);
  const social = Object.entries(settings?.social || {}).filter(([k, v]) => v && SOCIAL[k]);

  const empty = { name: '', email: '', phone: '', subject: '', message: '', company_website: '' };
  const [f, setF] = useState(empty);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const startedAt = useRef(Date.now());
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (f.name.trim().length < 2) errs.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) errs.email = 'Enter a valid email address.';
    if (f.message.trim().length < 10) errs.message = 'Write at least a short message (10+ characters).';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSending(true);
    try {
      await api.post('/contact', { ...f, startedAt: startedAt.current });
      setSent(true);
      setF(empty);
      toast.success('Message sent');
    } catch (err) {
      setErrors(fieldErrors(err));
      toast.error(errMsg(err));
    } finally {
      setSending(false);
    }
  }

  const items = [
    c.phone && { icon: Phone, label: 'Phone', value: c.phone, href: `tel:${c.phone}` },
    wa && { icon: MessageCircle, label: 'WhatsApp', value: 'Chat now', href: wa, ext: true },
    c.email && { icon: Mail, label: 'Business email', value: c.email, href: `mailto:${c.email}` },
    c.location && { icon: MapPin, label: 'Location', value: c.location },
    c.hours && { icon: Clock, label: 'Hours', value: c.hours },
  ].filter(Boolean);

  return (
    <>
      <Seo title="Contact" description="Contact VicCraft Studio about your interior design project." />
      <section className="wrap pb-28 pt-40 md:pt-48">
        <div className="grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h1 className="t-hero">Let's talk about your space</h1>
            <p className="t-lead mt-6 max-w-md">
              A new home, a single room or a complete workplace — call, message us on WhatsApp or send the form and our team will reply.
            </p>

            <ul className="mt-12 border-t border-line">
              {items.map(({ icon: Icon, label, value, href, ext }) => (
                <li key={label} className="border-b border-line">
                  {href ? (
                    <a href={href} target={ext ? '_blank' : undefined} rel={ext ? 'noreferrer' : undefined} className="flex items-center gap-4 py-5 hover:text-brand-light">
                      <Icon size={19} className="text-brand-light" />
                      <span className="w-36 shrink-0 text-[15px] text-mute">{label}</span>
                      <span className="break-all">{value}</span>
                    </a>
                  ) : (
                    <div className="flex items-start gap-4 py-5">
                      <Icon size={18} className="mt-0.5 text-brand-light" />
                      <span className="w-36 shrink-0 text-[15px] text-mute">{label}</span>
                      <span>{value}</span>
                    </div>
                  )}
                </li>
              ))}
            </ul>

            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="btn-primary mt-8">
                <WhatsAppIcon className="h-5 w-5" /> Message on WhatsApp
              </a>
            )}

            {social.length > 0 && (
              <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2">
                {social.map(([k, v]) => (
                  <a key={k} href={v} target="_blank" rel="noreferrer" className="border-b border-line pb-0.5 text-white/80 hover:border-white hover:text-white">
                    {SOCIAL[k]}
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 lg:col-start-7">
            {sent ? (
              <div className="rounded-2xl border border-line bg-slab p-10">
                <h2 className="t-h3">Message sent</h2>
                <p className="mt-3 text-mute">Thanks for writing. Our team will reply by email{c.whatsapp ? ' or WhatsApp' : ''}.</p>
                <button className="btn-ghost btn-sm mt-8" onClick={() => setSent(false)}>
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="grid gap-6 sm:grid-cols-2">
                <input type="text" name="company_website" value={f.company_website} onChange={set('company_website')} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
                <label className="block">
                  <span className="field-label">Name *</span>
                  <input className="field" value={f.name} onChange={set('name')} autoComplete="name" />
                  {errors.name && <p className="field-error">{errors.name}</p>}
                </label>
                <label className="block">
                  <span className="field-label">Email *</span>
                  <input type="email" className="field" value={f.email} onChange={set('email')} autoComplete="email" />
                  {errors.email && <p className="field-error">{errors.email}</p>}
                </label>
                <label className="block">
                  <span className="field-label">Phone</span>
                  <input type="tel" className="field" value={f.phone} onChange={set('phone')} autoComplete="tel" />
                  {errors.phone && <p className="field-error">{errors.phone}</p>}
                </label>
                <label className="block">
                  <span className="field-label">Subject</span>
                  <input className="field" value={f.subject} onChange={set('subject')} />
                </label>
                <label className="block sm:col-span-2">
                  <span className="field-label">Message *</span>
                  <textarea rows={7} className="field" value={f.message} onChange={set('message')} maxLength={5000} />
                  {errors.message && <p className="field-error">{errors.message}</p>}
                </label>
                <div className="sm:col-span-2">
                  <button type="submit" className="btn-primary min-w-[180px]" disabled={sending}>
                    {sending ? <Spinner /> : 'Send message'}
                  </button>
                </div>
              </form>
            )}
            <Img
              src="https://images.unsplash.com/photo-1600573472550-8090b5e0745e?auto=format&fit=crop&w=1600&q=80"
              alt="Living room interior"
              reveal
              className="mt-14 aspect-[16/9] rounded-2xl"
              sizes="50vw"
            />
          </div>
        </div>
      </section>
    </>
  );
}

import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Check, FileText, ImageIcon, Mail, MessageCircle, Phone, Upload, X } from 'lucide-react';
import { api, errMsg, fieldErrors } from '../api/client';
import { useSite } from '../context/AppContext';
import { Seo, Spinner } from '../components/ui';
import { PROJECT_TYPES, PROPERTY_TYPES, DESIGN_STYLES, SERVICE_OPTIONS, TIMELINES, waLink, cx } from '../lib/utils';

const STEPS = ['Your details', 'Project details', 'Required services', 'Budget', 'Timeline', 'Upload files', 'Your ideas'];

// Maps a service card title to the form's service options (and project type)
const PREFILL = {
  'Luxury Interior Design': { services: ['Complete Interior Design'] },
  'Residential Interior Design': { services: ['Complete Interior Design'] },
  'Living Room Design': { services: ['Living Room Design'], projectType: 'Single Room' },
  'Bedroom Interior Design': { services: ['Bedroom Design'], projectType: 'Single Room' },
  'Modular Kitchen Design': { services: ['Kitchen Design'] },
  'Bathroom Interior Design': { services: ['Other'], servicesOther: 'Bathroom interior design' },
  'Office Interior Design': { services: ['Office Interior'], propertyType: 'Office' },
  'Commercial Interior Design': { services: ['Commercial Interior'], projectType: 'Commercial Fit-out' },
  'Space Planning': { services: ['Floor Plans'] },
  'Furniture & Material Selection': { services: ['Other'], servicesOther: 'Furniture & material selection' },
  '3D Interior Visualization': { services: ['3D Visualization'] },
  'Exterior Design': { services: ['Other'], servicesOther: 'Exterior design' },
  '2D Floor Plans': { services: ['Floor Plans'] },
  'Architectural Drawings': { services: ['Other'], servicesOther: 'Architectural drawings' },
};

const MAX_FILES = 10;
const MAX_MB = 15;
const ACCEPT = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

function Field({ label, error, required, children, className }) {
  return (
    <label className={cx('block', className)}>
      <span className="field-label">
        {label}
        {required && <span className="text-brand-light"> *</span>}
      </span>
      {children}
      {error && <p className="field-error">{error}</p>}
    </label>
  );
}

function Choice({ checked, onChange, label, type = 'radio', name }) {
  return (
    <label
      className={cx(
        'flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-4 text-[16px] transition-colors',
        checked ? 'border-brand bg-brand/10 text-white' : 'border-line text-white/80 hover:border-[#4a4a4a]'
      )}
    >
      <input type={type} name={name} checked={checked} onChange={onChange} className="sr-only" />
      <span className={cx('grid h-5 w-5 shrink-0 place-items-center border', type === 'radio' ? 'rounded-full' : 'rounded', checked ? 'border-brand bg-brand text-white' : 'border-[#5a5a5a]')}>
        {checked && <Check size={13} strokeWidth={3} />}
      </span>
      {label}
    </label>
  );
}

export default function StartProject() {
  const { settings } = useSite();
  const [params] = useSearchParams();
  const kind = params.get('kind') === 'quote' ? 'quote' : 'project';
  const pre = PREFILL[params.get('service')] || {};

  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(null);
  const [files, setFiles] = useState([]);
  const startedAt = useRef(Date.now());
  const topRef = useRef(null);

  const [f, setF] = useState({
    fullName: '',
    email: '',
    phone: '',
    whatsapp: '',
    city: '',
    country: 'India',
    projectType: pre.projectType || '',
    propertyType: pre.propertyType || '',
    propertySize: '',
    projectLocation: '',
    rooms: '',
    style: '',
    services: pre.services || [],
    servicesOther: pre.servicesOther || '',
    budget: '',
    timeline: '',
    details: '',
    company_website: '', // honeypot
  });
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e?.target ? e.target.value : e }));
  const budgets = useMemo(() => settings?.pricing?.budgetRanges || [], [settings]);

  function validate(i) {
    const e = {};
    if (i === 0) {
      if (f.fullName.trim().length < 2) e.fullName = 'Enter your full name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) e.email = 'Enter a valid email address.';
      if (!/^[+\d][\d\s\-()]{6,20}$/.test(f.phone)) e.phone = 'Enter a valid phone number.';
      if (f.whatsapp && !/^[+\d][\d\s\-()]{6,20}$/.test(f.whatsapp)) e.whatsapp = 'Enter a valid WhatsApp number.';
    }
    if (i === 1) {
      if (!f.projectType) e.projectType = 'Choose a project type.';
    }
    if (i === 2 && !f.services.length) e.services = 'Select at least one service.';
    return e;
  }

  const scrollTop = () => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  function next() {
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    scrollTop();
  }
  function back() {
    setErrors({});
    setStep((s) => Math.max(s - 1, 0));
    scrollTop();
  }

  function addFiles(list) {
    const incoming = Array.from(list || []);
    const ok = [];
    for (const file of incoming) {
      if (!ACCEPT.includes(file.type)) {
        toast.error(`${file.name}: use JPG, PNG, WEBP or PDF.`);
        continue;
      }
      if (file.size > MAX_MB * 1024 * 1024) {
        toast.error(`${file.name} is larger than ${MAX_MB} MB.`);
        continue;
      }
      ok.push(file);
    }
    setFiles((prev) => {
      const merged = [...prev, ...ok].slice(0, MAX_FILES);
      if (prev.length + ok.length > MAX_FILES) toast.error(`You can attach up to ${MAX_FILES} files.`);
      return merged;
    });
  }

  async function submit(e) {
    e.preventDefault();
    // Re-check every step before sending
    for (let i = 0; i < STEPS.length; i++) {
      const errs = validate(i);
      if (Object.keys(errs).length) {
        setErrors(errs);
        setStep(i);
        scrollTop();
        return;
      }
    }
    const fd = new FormData();
    Object.entries(f).forEach(([k, v]) => fd.append(k, k === 'services' ? JSON.stringify(v) : v));
    fd.append('kind', kind);
    fd.append('startedAt', String(startedAt.current));
    files.forEach((file) => fd.append('files', file));

    setSending(true);
    setProgress(0);
    try {
      const { data } = await api.post('/inquiries', fd, {
        onUploadProgress: (p) => p.total && setProgress(Math.round((p.loaded / p.total) * 100)),
      });
      setDone(data);
      scrollTop();
    } catch (err) {
      const fe = fieldErrors(err);
      setErrors(fe);
      const firstStep = Object.keys(fe).length ? [0, 1, 2].find((i) => Object.keys(validate(i)).length) : null;
      if (firstStep !== undefined && firstStep !== null) setStep(firstStep);
      toast.error(errMsg(err));
    } finally {
      setSending(false);
    }
  }

  const contact = settings?.contact || {};
  const wa = waLink(contact.whatsapp, `${settings?.whatsappMessage || ''}${done ? ` (Inquiry ID: ${done.inquiryId})` : ''}`);

  /* ---------- Success screen ---------- */
  if (done) {
    return (
      <>
        <Seo title="Inquiry received" />
        <section ref={topRef} className="wrap grid min-h-[80vh] place-items-center pb-24 pt-36">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-2xl rounded-2xl border border-line bg-slab p-8 md:p-12">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-brand text-white">
              <Check />
            </span>
            <h1 className="t-h2 mt-8">Your inquiry has been received</h1>
            <p className="mt-4 text-lg text-mute">
              Thank you, {f.fullName.split(' ')[0]}. Our design team will review your requirements and get in touch soon.
              A confirmation has been sent to {f.email}.
            </p>
            <div className="mt-8 rounded-xl border border-line p-5">
              <p className="text-sm text-mute">Inquiry ID — keep this for reference</p>
              <p className="mt-1 select-all font-display text-2xl font-bold tracking-wide">{done.inquiryId}</p>
            </div>
            <p className="mt-10 text-sm text-mute">Want to talk sooner?</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" className="btn-primary btn-sm">
                  <MessageCircle size={16} /> WhatsApp
                </a>
              )}
              {contact.phone && (
                <a href={`tel:${contact.phone}`} className="btn-ghost btn-sm">
                  <Phone size={16} /> Call
                </a>
              )}
              {contact.email && (
                <a href={`mailto:${contact.email}?subject=${encodeURIComponent(`Inquiry ${done.inquiryId}`)}`} className="btn-ghost btn-sm">
                  <Mail size={16} /> Email
                </a>
              )}
              <Link to="/projects" className="btn-ghost btn-sm">
                Browse projects
              </Link>
            </div>
          </motion.div>
        </section>
      </>
    );
  }

  /* ---------- Form ---------- */
  return (
    <>
      <Seo title={kind === 'quote' ? 'Request a custom quote' : 'Start your project'} />
      <section ref={topRef} className="wrap scroll-mt-20 pb-28 pt-36 md:pt-44">
        <div className="grid gap-14 lg:grid-cols-12">
          <aside className="lg:col-span-4">
            <h1 className="t-h2">{kind === 'quote' ? 'Request a custom quote' : 'Start your project'}</h1>
            <p className="mt-5 text-mute">
              Seven short steps. The more you share, the better we can prepare ideas and a tailored quotation. Fields marked * are required.
            </p>
            <ol className="mt-10 hidden space-y-1 lg:block">
              {STEPS.map((s, i) => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => i < step && setStep(i)}
                    disabled={i > step}
                    className={cx(
                      'flex w-full items-center gap-4 py-2 text-left text-[16px] transition-colors',
                      i === step ? 'text-white' : i < step ? 'text-brand-light hover:text-white' : 'text-[#5c5c5c]'
                    )}
                  >
                    <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full border text-[13px] tabular-nums', i === step ? 'border-brand bg-brand text-white' : i < step ? 'border-brand' : 'border-line')}>
                      {i < step ? <Check size={13} /> : i + 1}
                    </span>
                    {s}
                  </button>
                </li>
              ))}
            </ol>
          </aside>

          <form onSubmit={submit} noValidate className="lg:col-span-7 lg:col-start-6">
            {/* honeypot */}
            <input type="text" name="company_website" value={f.company_website} onChange={set('company_website')} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

            <div className="mb-8">
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-white">{STEPS[step]}</span>
                <span className="tabular-nums text-mute">
                  Step {step + 1} of {STEPS.length}
                </span>
              </div>
              <div className="mt-3 h-[2px] bg-line">
                <div className="h-[2px] bg-brand transition-all duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.25 }} className="min-h-[340px]">
                {step === 0 && (
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Field label="Full name" required error={errors.fullName} className="sm:col-span-2">
                      <input className="field" value={f.fullName} onChange={set('fullName')} autoComplete="name" />
                    </Field>
                    <Field label="Email address" required error={errors.email}>
                      <input type="email" className="field" value={f.email} onChange={set('email')} autoComplete="email" />
                    </Field>
                    <Field label="Phone number" required error={errors.phone}>
                      <input type="tel" className="field" value={f.phone} onChange={set('phone')} autoComplete="tel" />
                    </Field>
                    <Field label="WhatsApp number" error={errors.whatsapp}>
                      <input type="tel" className="field" value={f.whatsapp} onChange={set('whatsapp')} placeholder="If different from phone" />
                    </Field>
                    <Field label="City">
                      <input className="field" value={f.city} onChange={set('city')} autoComplete="address-level2" />
                    </Field>
                    <Field label="Country">
                      <input className="field" value={f.country} onChange={set('country')} autoComplete="country-name" />
                    </Field>
                  </div>
                )}

                {step === 1 && (
                  <div className="space-y-8">
                    <fieldset>
                      <legend className="field-label">
                        Project type <span className="text-brand-light">*</span>
                      </legend>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {PROJECT_TYPES.map((t) => (
                          <Choice key={t} name="projectType" label={t} checked={f.projectType === t} onChange={() => set('projectType')(t)} />
                        ))}
                      </div>
                      {errors.projectType && <p className="field-error">{errors.projectType}</p>}
                    </fieldset>
                    <div className="grid gap-6 sm:grid-cols-2">
                      <Field label="Property type" error={errors.propertyType}>
                        <select className="field" value={f.propertyType} onChange={set('propertyType')}>
                          <option value="">Select</option>
                          {PROPERTY_TYPES.map((t) => <option key={t}>{t}</option>)}
                        </select>
                      </Field>
                      <Field label="Property size">
                        <input className="field" value={f.propertySize} onChange={set('propertySize')} placeholder="e.g. 3 BHK, 1,800 sq.ft" />
                      </Field>
                      <Field label="Project location">
                        <input className="field" value={f.projectLocation} onChange={set('projectLocation')} placeholder="City / area" />
                      </Field>
                      <Field label="Number of rooms">
                        <input className="field" value={f.rooms} onChange={set('rooms')} placeholder="e.g. 5 rooms + kitchen" />
                      </Field>
                      <Field label="Preferred design style" className="sm:col-span-2">
                        <select className="field" value={f.style} onChange={set('style')}>
                          <option value="">Select a style</option>
                          {DESIGN_STYLES.map((t) => <option key={t}>{t}</option>)}
                        </select>
                      </Field>
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <fieldset>
                    <legend className="field-label">
                      Select every service you need <span className="text-brand-light">*</span>
                    </legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {SERVICE_OPTIONS.map((s) => (
                        <Choice
                          key={s}
                          type="checkbox"
                          label={s}
                          checked={f.services.includes(s)}
                          onChange={() =>
                            setF((x) => ({ ...x, services: x.services.includes(s) ? x.services.filter((y) => y !== s) : [...x.services, s] }))
                          }
                        />
                      ))}
                    </div>
                    {errors.services && <p className="field-error">{errors.services}</p>}
                    {f.services.includes('Other') && (
                      <Field label="Other services" className="mt-6">
                        <input className="field" value={f.servicesOther} onChange={set('servicesOther')} />
                      </Field>
                    )}
                  </fieldset>
                )}

                {step === 3 && (
                  <fieldset>
                    <legend className="field-label">Estimated budget</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {budgets.map((b) => (
                        <Choice key={b} name="budget" label={b} checked={f.budget === b} onChange={() => set('budget')(b)} />
                      ))}
                      {!budgets.includes('Not Decided Yet') && (
                        <Choice name="budget" label="Not Decided Yet" checked={f.budget === 'Not Decided Yet'} onChange={() => set('budget')('Not Decided Yet')} />
                      )}
                    </div>
                    <p className="mt-4 text-sm text-mute">This helps shape the proposal. It isn&apos;t a commitment.</p>
                  </fieldset>
                )}

                {step === 4 && (
                  <fieldset>
                    <legend className="field-label">When do you want to start?</legend>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {TIMELINES.map((t) => (
                        <Choice key={t} name="timeline" label={t} checked={f.timeline === t} onChange={() => set('timeline')(t)} />
                      ))}
                    </div>
                  </fieldset>
                )}

                {step === 5 && (
                  <div>
                    <p className="field-label">Reference images, existing floor plans, PDF drawings, inspiration images or project documents</p>
                    <label
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        addFiles(e.dataTransfer.files);
                      }}
                      className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-line px-6 py-14 text-center transition-colors hover:border-brand-light"
                    >
                      <Upload className="text-brand-light" />
                      <span className="mt-4 text-white">Drop files here or choose files</span>
                      <span className="mt-1 text-sm text-mute">
                        JPG, PNG, WEBP or PDF, up to {MAX_MB} MB each, {MAX_FILES} files max
                      </span>
                      <input type="file" multiple accept={ACCEPT.join(',')} className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
                    </label>
                    {files.length > 0 && (
                      <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
                        {files.map((file, i) => (
                          <li key={file.name + i} className="flex items-center gap-3 px-4 py-3 text-sm">
                            {file.type === 'application/pdf' ? <FileText size={16} className="text-brand-light" /> : <ImageIcon size={16} className="text-brand-light" />}
                            <span className="flex-1 truncate">{file.name}</span>
                            <span className="text-mute tabular-nums">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
                            <button type="button" onClick={() => setFiles((x) => x.filter((_, j) => j !== i))} className="text-mute hover:text-white" aria-label={`Remove ${file.name}`}>
                              <X size={16} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="mt-4 text-sm text-mute">Optional — you can also share files later on WhatsApp or email.</p>
                  </div>
                )}

                {step === 6 && (
                  <div>
                    <Field label="Tell us about your ideas">
                      <textarea
                        rows={9}
                        className="field"
                        value={f.details}
                        onChange={set('details')}
                        maxLength={5000}
                        placeholder="How you use the space, the feeling you want, materials or colours you love, furniture to keep, anything else that matters."
                      />
                    </Field>
                    <p className="mt-2 text-right text-xs text-mute tabular-nums">{f.details.length} / 5000</p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <div className="mt-10 flex items-center justify-between gap-4 border-t border-line pt-8">
              <button type="button" onClick={back} className={cx('btn-ghost', step === 0 && 'invisible')}>
                Back
              </button>
              {step < STEPS.length - 1 ? (
                <button type="button" onClick={next} className="btn-primary">
                  Continue
                </button>
              ) : (
                <button type="submit" disabled={sending} className="btn-primary min-w-[240px]">
                  {sending ? (
                    <>
                      <Spinner /> {files.length ? `Uploading ${progress}%` : 'Submitting…'}
                    </>
                  ) : (
                    'Submit Project Inquiry'
                  )}
                </button>
              )}
            </div>
          </form>
        </div>
      </section>
    </>
  );
}

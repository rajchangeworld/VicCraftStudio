import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Mail, MessageCircle, Plus, Trash2 } from 'lucide-react';
import { api, errMsg } from '../api/client';
import { useSite } from '../context/AppContext';
import { PageLoader, Spinner, Empty } from '../components/ui';
import { AdminHeader, Confirm, ImageField } from './AdminShell';
import { fmtDate, waLink, cx } from '../lib/utils';

/* ================= Messages ================= */
export function MessagesAdmin() {
  const [list, setList] = useState(null);
  useEffect(() => {
    api.get('/contact').then(({ data }) => setList(data.messages)).catch((e) => toast.error(errMsg(e)));
  }, []);
  const mark = async (m, read) => {
    await api.patch(`/contact/${m._id}`, { read });
    setList((l) => l.map((x) => (x._id === m._id ? { ...x, read } : x)));
  };
  const remove = async (m) => {
    await api.delete(`/contact/${m._id}`);
    setList((l) => l.filter((x) => x._id !== m._id));
  };
  if (!list) return <PageLoader />;
  return (
    <>
      <AdminHeader title="Messages" intro="Messages sent through the contact page." />
      {!list.length ? (
        <Empty title="No messages yet" text="Messages from the contact form will appear here." />
      ) : (
        <ul className="space-y-3">
          {list.map((m) => (
            <li key={m._id} className={cx('panel p-5', !m.read && 'border-brand/60')} onClick={() => !m.read && mark(m, true)}>
              <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-white">{m.name} {!m.read && <span className="ml-2 rounded-full bg-brand px-2 py-0.5 text-xs text-white">New</span>}</p>
                  <p className="text-sm text-mute">{m.email}{m.phone ? ` — ${m.phone}` : ''}</p>
                </div>
                <p className="text-sm text-mute">{fmtDate(m.createdAt)}</p>
              </div>
              {m.subject && <p className="mt-3 text-[15px]">{m.subject}</p>}
              <p className="mt-2 whitespace-pre-line text-sm text-white/80">{m.message}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || 'Your message'}`)}`} className="btn-ghost btn-sm"><Mail size={15} /> Reply</a>
                {m.phone && waLink(m.phone) && <a href={waLink(m.phone, `Hello ${m.name}, thanks for your message.`)} target="_blank" rel="noreferrer" className="btn-ghost btn-sm"><MessageCircle size={15} /> WhatsApp</a>}
                <button className="btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); mark(m, !m.read); }}>Mark as {m.read ? 'unread' : 'read'}</button>
                <Confirm text="Delete this message?" onConfirm={() => remove(m)} className="btn-ghost btn-sm"><Trash2 size={15} /></Confirm>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/* ================= Settings ================= */
const TABS = ['Studio', 'Contact', 'Homepage', 'About', 'Team', 'Pricing', 'Testimonials', 'Services', 'Categories', 'Account'];
const FILTERS = [['living-room', 'Living Room'], ['bedroom', 'Bedroom'], ['kitchen', 'Kitchen'], ['residential', 'Residential'], ['commercial', 'Commercial'], ['office', 'Office'], ['exterior', 'Exterior'], ['3d-visualization', '3D Visualization']];

function Input({ label, value, onChange, type = 'text', placeholder, hint, className }) {
  return (
    <label className={cx('block', className)}>
      <span className="field-label">{label}</span>
      <input type={type} className="field" value={value ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
      {hint && <span className="mt-1 block text-xs text-mute">{hint}</span>}
    </label>
  );
}
function Area({ label, value, onChange, rows = 4, hint, className }) {
  return (
    <label className={cx('block', className)}>
      <span className="field-label">{label}</span>
      <textarea rows={rows} className="field" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
      {hint && <span className="mt-1 block text-xs text-mute">{hint}</span>}
    </label>
  );
}
/** Edit an array of strings, one per line */
function Lines({ label, value, onChange, hint }) {
  return <Area label={label} hint={hint || 'One per line'} value={(value || []).join('\n')} onChange={(v) => onChange(v.split('\n').map((x) => x.trim()).filter(Boolean))} rows={5} />;
}
/** Edit an array of objects with given keys */
function ListEditor({ items, onChange, fields, addLabel, empty }) {
  const update = (i, k, v) => onChange(items.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <div key={i} className="grid gap-3 border border-line p-4 md:grid-cols-[1fr_2fr_auto]">
          {fields.map(([k, label, kind]) =>
            kind === 'area' ? (
              <textarea key={k} rows={2} className="field text-sm" placeholder={label} value={it[k] || ''} onChange={(e) => update(i, k, e.target.value)} />
            ) : kind === 'image' ? (
              <div key={k} className="md:col-span-2"><ImageField label={label} value={it[k]} onChange={(v) => update(i, k, v)} aspect="aspect-square" /></div>
            ) : kind === 'check' ? (
              <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={it[k] !== false} onChange={(e) => update(i, k, e.target.checked)} /> {label}</label>
            ) : (
              <input key={k} className="field h-10 text-sm" placeholder={label} value={it[k] ?? ''} onChange={(e) => update(i, k, e.target.value)} />
            )
          )}
          <button type="button" className="self-start text-mute hover:text-white" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 size={16} /></button>
        </div>
      ))}
      {!items.length && empty && <p className="text-sm text-mute">{empty}</p>}
      <button type="button" className="btn-ghost btn-sm" onClick={() => onChange([...items, {}])}><Plus size={15} /> {addLabel}</button>
    </div>
  );
}

function ServicesTab() {
  const { reload } = useSite();
  const [list, setList] = useState(null);
  const load = () => api.get('/services/admin/all').then(({ data }) => setList(data.services));
  useEffect(() => { load(); }, []);
  if (!list) return <PageLoader />;
  const update = (i, patch) => setList((l) => l.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  async function save(s) {
    try {
      if (s._id) await api.put(`/services/${s._id}`, s);
      else await api.post('/services', s);
      toast.success('Service saved');
      load(); reload();
    } catch (e) { toast.error(errMsg(e)); }
  }
  async function remove(s) {
    if (s._id) await api.delete(`/services/${s._id}`);
    setList((l) => l.filter((x) => x !== s)); reload();
  }
  return (
    <div className="space-y-4">
      {list.map((s, i) => (
        <div key={s._id || i} className="panel grid gap-4 p-5 lg:grid-cols-[1fr_1fr]">
          <div className="space-y-3">
            <Input label="Title" value={s.title} onChange={(v) => update(i, { title: v })} />
            <label className="block">
              <span className="field-label">Group</span>
              <select className="field" value={s.group || 'interior'} onChange={(e) => update(i, { group: e.target.value })}>
                <option value="interior">Interior (shown first)</option>
                <option value="architecture">Exterior, plans & drawings</option>
              </select>
            </label>
            <Area label="Description" rows={3} value={s.description} onChange={(v) => update(i, { description: v })} />
            <Lines label="Deliverables" value={s.deliverables} onChange={(v) => update(i, { deliverables: v })} />
          </div>
          <div className="space-y-3">
            <ImageField label="Image" value={s.image} onChange={(v) => update(i, { image: v })} folder="services" />
            <div className="flex items-center gap-6">
              <Input label="Order" type="number" value={s.order} onChange={(v) => update(i, { order: v })} className="w-24" />
              <label className="mt-6 flex items-center gap-2"><input type="checkbox" checked={s.active !== false} onChange={(e) => update(i, { active: e.target.checked })} /> Visible</label>
            </div>
            <div className="flex gap-2 pt-2">
              <button type="button" className="btn-primary btn-sm" onClick={() => save(s)}>Save service</button>
              <Confirm text={`Delete "${s.title || 'this service'}"?`} onConfirm={() => remove(s)} className="btn-ghost btn-sm"><Trash2 size={15} /></Confirm>
            </div>
          </div>
        </div>
      ))}
      <button type="button" className="btn-ghost btn-sm" onClick={() => setList((l) => [...l, { title: '', group: 'interior', description: '', deliverables: [], order: l.length, active: true }])}><Plus size={15} /> Add service</button>
    </div>
  );
}

function CategoriesTab() {
  const { categories, reload } = useSite();
  const [name, setName] = useState('');
  const [edit, setEdit] = useState({});
  const val = (c) => edit[c._id] || { name: c.name, filters: c.filters || [] };
  async function add(e) {
    e.preventDefault();
    try { await api.post('/categories', { name, filters: [], order: categories.length }); setName(''); reload(); toast.success('Category added'); } catch (err) { toast.error(errMsg(err)); }
  }
  async function save(c) {
    try { await api.put(`/categories/${c._id}`, { ...val(c), order: c.order }); reload(); toast.success('Category saved'); } catch (err) { toast.error(errMsg(err)); }
  }
  async function remove(c) {
    try { await api.delete(`/categories/${c._id}`); reload(); } catch (err) { toast.error(errMsg(err)); }
  }
  return (
    <div className="panel max-w-3xl p-6">
      <p className="mb-5 text-sm text-mute">Tick the Projects-page filters each category should appear under.</p>
      <ul className="space-y-4">
        {categories.map((c) => {
          const v = val(c);
          return (
            <li key={c._id} className="rounded-xl border border-line p-4">
              <div className="flex gap-2">
                <input className="field h-10" value={v.name} onChange={(e) => setEdit((x) => ({ ...x, [c._id]: { ...v, name: e.target.value } }))} />
                <button type="button" className="btn-ghost btn-sm h-10" onClick={() => save(c)}>Save</button>
                <Confirm text={`Delete category "${c.name}"?`} onConfirm={() => remove(c)} className="btn-ghost btn-sm h-10"><Trash2 size={15} /></Confirm>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {FILTERS.map(([k, l]) => (
                  <label key={k} className="flex items-center gap-2 text-white/80">
                    <input
                      type="checkbox"
                      checked={v.filters.includes(k)}
                      onChange={(e) => setEdit((x) => ({ ...x, [c._id]: { ...v, filters: e.target.checked ? [...v.filters, k] : v.filters.filter((f) => f !== k) } }))}
                    />
                    {l}
                  </label>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <form onSubmit={add} className="mt-6 flex gap-2 border-t border-line pt-6">
        <input className="field h-10" placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn-primary btn-sm h-10" disabled={!name.trim()}>Add</button>
      </form>
    </div>
  );
}

function AccountTab() {
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (f.newPassword.length < 8) return toast.error('New password must be at least 8 characters.');
    if (f.newPassword !== f.confirm) return toast.error('New passwords do not match.');
    setBusy(true);
    try { await api.put('/auth/password', f); toast.success('Password changed'); setF({ currentPassword: '', newPassword: '', confirm: '' }); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="panel max-w-md space-y-5 p-6">
      <h2 className="text-[15px]">Change password</h2>
      {[['currentPassword', 'Current password', 'current-password'], ['newPassword', 'New password', 'new-password'], ['confirm', 'Confirm new password', 'new-password']].map(([k, l, ac]) => (
        <label key={k} className="block"><span className="field-label">{l}</span><input type="password" autoComplete={ac} className="field" value={f[k]} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))} /></label>
      ))}
      <button className="btn-primary btn-sm" disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : 'Change password'}</button>
    </form>
  );
}

export function SettingsAdmin() {
  const { reload } = useSite();
  const [tab, setTab] = useState('Studio');
  const [s, setS] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/settings/admin').then(({ data }) => setS(data.settings)).catch((e) => toast.error(errMsg(e)));
  }, []);
  if (!s) return <PageLoader />;

  const up = (path, v) =>
    setS((x) => {
      const copy = structuredClone(x);
      const keys = path.split('.');
      let o = copy;
      keys.slice(0, -1).forEach((k) => { o[k] = o[k] ?? {}; o = o[k]; });
      o[keys.at(-1)] = v;
      return copy;
    });

  async function save() {
    setSaving(true);
    try {
      const { data } = await api.put('/settings', s);
      setS(data.settings);
      reload();
      toast.success('Settings saved');
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  }

  const selfSaving = ['Services', 'Categories', 'Account'].includes(tab);

  return (
    <>
      <AdminHeader
        title="Settings"
        intro="Everything shown on the public website."
        action={!selfSaving && <button className="btn-primary btn-sm min-w-[120px]" onClick={save} disabled={saving}>{saving ? <Spinner className="h-4 w-4" /> : 'Save settings'}</button>}
      />
      <div className="no-scrollbar mb-6 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cx('shrink-0 border-b-2 px-4 py-3 text-[15px] font-medium', tab === t ? 'border-brand text-white' : 'border-transparent text-mute hover:text-white')}>{t}</button>
        ))}
      </div>

      {tab === 'Studio' && (
        <div className="panel grid gap-5 p-6 md:grid-cols-2">
          <Input label="Studio name" value={s.studioName} onChange={(v) => up('studioName', v)} />
          <Input label="Brand positioning / tagline" value={s.tagline} onChange={(v) => up('tagline', v)} />
          <Input label="Footer tagline" value={s.footerTagline} onChange={(v) => up('footerTagline', v)} className="md:col-span-2" />
          <Input label="Experience — number" value={s.experience?.years} onChange={(v) => up('experience.years', v)} placeholder="20" />
          <Input label="Experience — label" value={s.experience?.label} onChange={(v) => up('experience.label', v)} placeholder="Years of Design Excellence" />
          <ImageField label="Logo image (optional — the text logo is used when empty)" value={s.logo} onChange={(v) => up('logo', v)} aspect="aspect-[3/1]" folder="brand" />
          <div className="space-y-5">
            <Input label="SEO title" value={s.seo?.title} onChange={(v) => up('seo.title', v)} />
            <Area label="SEO description" rows={3} value={s.seo?.description} onChange={(v) => up('seo.description', v)} />
            <ImageField label="Social share image" value={s.seo?.ogImage} onChange={(v) => up('seo.ogImage', v)} />
          </div>
        </div>
      )}

      {tab === 'Contact' && (
        <div className="space-y-6">
          <div className="panel grid gap-5 p-6 md:grid-cols-2">
            <Input label="Phone number" value={s.contact?.phone} onChange={(v) => up('contact.phone', v)} placeholder="+91 98765 43210" />
            <Input label="WhatsApp number" value={s.contact?.whatsapp} onChange={(v) => up('contact.whatsapp', v)} placeholder="919876543210" hint="Country code + number, digits only. Leave empty to hide WhatsApp buttons." />
            <Input label="Email" type="email" value={s.contact?.email} onChange={(v) => up('contact.email', v)} hint="Inquiry notifications go here unless NOTIFY_EMAIL is set on the server" />
            <Input label="Business location" value={s.contact?.location} onChange={(v) => up('contact.location', v)} />
            <Input label="Google Maps link (optional)" value={s.contact?.mapUrl} onChange={(v) => up('contact.mapUrl', v)} placeholder="https://maps.google.com/…" />
            <Input label="Working hours" value={s.contact?.hours} onChange={(v) => up('contact.hours', v)} />
            <Area label="WhatsApp predefined message" rows={3} value={s.whatsappMessage} onChange={(v) => up('whatsappMessage', v)} className="md:col-span-2" />
          </div>
          <div className="panel grid gap-5 p-6 md:grid-cols-2">
            {['instagram', 'facebook', 'pinterest', 'youtube', 'linkedin'].map((k) => (
              <Input key={k} label={k[0].toUpperCase() + k.slice(1)} value={s.social?.[k]} onChange={(v) => up(`social.${k}`, v)} placeholder="https://" />
            ))}
          </div>
        </div>
      )}

      {tab === 'Homepage' && (
        <div className="panel grid gap-5 p-6 md:grid-cols-2">
          <Input label="Hero heading" value={s.hero?.headline} onChange={(v) => up('hero.headline', v)} className="md:col-span-2" />
          <Area label="Hero supporting text" rows={3} value={s.hero?.subtext} onChange={(v) => up('hero.subtext', v)} className="md:col-span-2" />
          <ImageField label="Hero image (landscape luxury interior, at least 2000px wide)" value={s.hero?.image} onChange={(v) => up('hero.image', v)} />
        </div>
      )}

      {tab === 'About' && (
        <div className="panel grid gap-5 p-6 md:grid-cols-2">
          <Input label="Headline" value={s.about?.headline} onChange={(v) => up('about.headline', v)} className="md:col-span-2" />
          <Area label="Studio introduction" rows={4} value={s.about?.intro} onChange={(v) => up('about.intro', v)} className="md:col-span-2" />
          <Area label="Design philosophy" rows={5} value={s.about?.philosophy} onChange={(v) => up('about.philosophy', v)} />
          <Area label="Creative approach" rows={5} value={s.about?.approach} onChange={(v) => up('about.approach', v)} />
          <Area label="Experience and expertise" rows={5} value={s.about?.expertise} onChange={(v) => up('about.expertise', v)} />
          <Area label="Work methodology" rows={5} value={s.about?.methodology} onChange={(v) => up('about.methodology', v)} />
          <Lines label="Design capabilities" value={s.about?.capabilities} onChange={(v) => up('about.capabilities', v)} />
          <div className="space-y-5">
            <ImageField label="Main image" value={s.about?.image} onChange={(v) => up('about.image', v)} />
            <ImageField label="Second image" value={s.about?.image2} onChange={(v) => up('about.image2', v)} />
          </div>
        </div>
      )}

      {tab === 'Team' && (
        <div className="panel p-6">
          <p className="mb-4 text-sm text-mute">Optional. The team section appears on the About page only when at least one member is added.</p>
          <ListEditor items={s.team || []} onChange={(v) => up('team', v)} fields={[['name', 'Name'], ['role', 'Role'], ['bio', 'Short bio', 'area'], ['photo', 'Photo', 'image']]} addLabel="Add team member" />
        </div>
      )}

      {tab === 'Pricing' && (
        <div className="space-y-6">
          <div className="panel grid gap-5 p-6 md:grid-cols-2">
            <Input label="Headline" value={s.pricing?.headline} onChange={(v) => up('pricing.headline', v)} className="md:col-span-2" />
            <Area label="Introduction" rows={2} value={s.pricing?.intro} onChange={(v) => up('pricing.intro', v)} className="md:col-span-2" />
            <Area label="Final-pricing note" rows={2} value={s.pricing?.note} onChange={(v) => up('pricing.note', v)} className="md:col-span-2" />
            <Input label="Currency (ISO code)" value={s.pricing?.currency} onChange={(v) => up('pricing.currency', v.toUpperCase())} />
            <label className="mt-7 flex items-center gap-2"><input type="checkbox" checked={!!s.pricing?.showPrices} onChange={(e) => up('pricing.showPrices', e.target.checked)} /> Show starting prices / ranges publicly</label>
            <Lines label="Budget ranges (shown in the inquiry form)" value={s.pricing?.budgetRanges} onChange={(v) => up('pricing.budgetRanges', v)} hint="One per line. Keep “Not Decided Yet” as an option." />
          </div>
          <div className="panel p-6">
            <h2 className="text-[15px] font-semibold">Service pricing</h2>
            <p className="mb-4 mt-1 text-sm text-mute">Leave prices empty to show “On discussion”. Prices only appear publicly when the option above is ticked.</p>
            <div className="space-y-3">
              {(s.pricing?.items || []).map((r, i) => {
                const upd = (patch) => up('pricing.items', s.pricing.items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                return (
                  <div key={i} className="grid gap-2 rounded-xl border border-line p-3 md:grid-cols-[2fr_1fr_1fr_1fr_1.3fr_auto]">
                    <input className="field h-10 text-sm" placeholder="Service" value={r.service || ''} onChange={(e) => upd({ service: e.target.value })} />
                    <input className="field h-10 text-sm" placeholder="Unit (per sq.ft…)" value={r.unit || ''} onChange={(e) => upd({ unit: e.target.value })} />
                    <input type="number" min="0" className="field h-10 text-sm" placeholder="Starting" value={r.startingPrice ?? ''} onChange={(e) => upd({ startingPrice: e.target.value })} />
                    <input type="number" min="0" className="field h-10 text-sm" placeholder="Up to (optional)" value={r.maxPrice ?? ''} onChange={(e) => upd({ maxPrice: e.target.value })} />
                    <select className="field h-10 text-sm" value={r.status || 'Request a Quote'} onChange={(e) => upd({ status: e.target.value })}>
                      {['Custom Pricing', 'Negotiable', 'Request a Quote'].map((x) => <option key={x}>{x}</option>)}
                    </select>
                    <button type="button" className="px-2 text-mute hover:text-white" onClick={() => up('pricing.items', s.pricing.items.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 size={16} /></button>
                    <input className="field h-10 text-sm md:col-span-6" placeholder="Note (optional)" value={r.note || ''} onChange={(e) => upd({ note: e.target.value })} />
                  </div>
                );
              })}
              <button type="button" className="btn-ghost btn-sm" onClick={() => up('pricing.items', [...(s.pricing?.items || []), { service: '', unit: 'per project', status: 'Request a Quote' }])}><Plus size={15} /> Add service price</button>
            </div>
          </div>
          <div className="panel p-6">
            <h2 className="mb-4 text-[15px] font-semibold">Pricing factors</h2>
            <ListEditor items={s.pricing?.factors || []} onChange={(v) => up('pricing.factors', v)} fields={[['title', 'Factor'], ['text', 'Explanation', 'area']]} addLabel="Add factor" />
          </div>
        </div>
      )}

      {tab === 'Testimonials' && (
        <div className="panel p-6">
          <p className="mb-4 text-sm text-mute">Publish only genuine feedback you have permission to share.</p>
          <ListEditor
            items={s.testimonials || []}
            onChange={(v) => up('testimonials', v)}
            fields={[['name', 'Client name'], ['text', 'Client feedback', 'area'], ['projectType', 'Project type'], ['published', 'Published', 'check'], ['photo', 'Client photo (optional)', 'image']]}
            addLabel="Add testimonial"
            empty="No testimonials yet. The homepage invites feedback until you add one."
          />
        </div>
      )}

      {tab === 'Services' && <ServicesTab />}
      {tab === 'Categories' && <CategoriesTab />}
      {tab === 'Account' && <AccountTab />}
    </>
  );
}

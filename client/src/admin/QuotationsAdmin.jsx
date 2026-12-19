import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Copy, Plus, Send, Trash2 } from 'lucide-react';
import { api, errMsg } from '../api/client';
import { PageLoader, StatusPill, Spinner, Empty } from '../components/ui';
import { AdminHeader, Confirm } from './AdminShell';
import { STATUSES, fmtDate, money, cx } from '../lib/utils';

/* ================= List ================= */
export function QuotationsList() {
  const [list, setList] = useState(null);
  const [status, setStatus] = useState('');
  useEffect(() => {
    api.get('/quotations', { params: { status: status || undefined } }).then(({ data }) => setList(data.quotations)).catch((e) => toast.error(errMsg(e)));
  }, [status]);

  return (
    <>
      <AdminHeader
        title="Quotations"
        intro="Create, send and track quotations."
        action={<Link to="/admin/quotations/new" className="btn-primary btn-sm"><Plus size={16} /> New quotation</Link>}
      />
      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto">
        {['', ...STATUSES].map((s) => (
          <button key={s || 'all'} onClick={() => setStatus(s)} className={cx('shrink-0 border px-3 py-1.5 text-sm', status === s ? 'border-brand bg-brand text-white' : 'border-line text-mute hover:text-white')}>
            {s || 'All'}
          </button>
        ))}
      </div>
      {!list ? (
        <PageLoader />
      ) : !list.length ? (
        <Empty title="No quotations" text="Open an inquiry and choose “Create quotation”, or start a new one here." />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr>
                <th className="table-head">Quotation</th>
                <th className="table-head">Client</th>
                <th className="table-head text-right">Total</th>
                <th className="table-head">Status</th>
                <th className="table-head text-right">Created</th>
              </tr>
            </thead>
            <tbody>
              {list.map((q) => (
                <tr key={q._id} className="hover:bg-card">
                  <td className="table-cell">
                    <Link to={`/admin/quotations/${q._id}`} className="hover:underline">{q.title}</Link>
                    <span className="block text-xs text-mute">{q.quoteNumber}{q.inquiry?.inquiryId ? ` — ${q.inquiry.inquiryId}` : ''}</span>
                  </td>
                  <td className="table-cell text-mute">{q.clientName}<span className="block text-xs">{q.clientEmail}</span></td>
                  <td className="table-cell text-right tabular-nums">{money(q.total, q.currency)}</td>
                  <td className="table-cell"><StatusPill status={q.status} /></td>
                  <td className="table-cell text-right text-mute">{fmtDate(q.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

/* ================= Form ================= */
const blankItem = { service: '', description: '', quantity: 1, unitPrice: 0 };

export function QuotationForm() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const [params] = useSearchParams();
  const inquiryId = params.get('inquiry');
  const nav = useNavigate();

  const [q, setQ] = useState(null);
  const [inquiry, setInquiry] = useState(null);
  const [pricing, setPricing] = useState(null);
  // pricing.currency is used as the default currency for new quotations
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.get('/settings/admin').then(({ data }) => setPricing(data.settings.pricing)).catch(() => {});
    if (!isNew) {
      api.get(`/quotations/${id}`).then(({ data }) => {
        setQ({ ...data.quotation, inquiry: data.quotation.inquiry?._id || data.quotation.inquiry, validUntil: data.quotation.validUntil?.slice(0, 10) || '' });
        if (data.quotation.inquiry?._id) setInquiry(data.quotation.inquiry);
      }).catch((e) => toast.error(errMsg(e)));
      return;
    }
    const base = {
      clientName: '', clientEmail: '', clientPhone: '', title: '', description: '',
      items: [{ ...blankItem }], currency: 'INR', discount: 0, taxPercent: 0,
      deliveryTimeline: '', validUntil: new Date(Date.now() + 15 * 864e5).toISOString().slice(0, 10),
      terms: '', status: 'Pending', negotiable: true, inquiry: inquiryId || undefined,
    };
    if (inquiryId) {
      api.get(`/inquiries/${inquiryId}`).then(({ data }) => {
        const i = data.inquiry;
        setInquiry(i);
        setQ({
          ...base,
          clientName: i.client.fullName,
          clientEmail: i.client.email,
          clientPhone: i.client.phone,
          title: `${i.project?.propertyType || i.project?.type || 'Interior project'}${i.project?.location ? ` — ${i.project.location}` : ''}`,
          items: i.services.filter((s) => s !== 'Other').map((s) => ({ ...blankItem, service: s })),
        });
      }).catch(() => setQ(base));
    } else setQ(base);
  }, [id, isNew, inquiryId]);

  useEffect(() => {
    if (pricing?.currency && isNew) setQ((x) => (x ? { ...x, currency: pricing.currency } : x));
  }, [pricing, isNew]);

  if (!q) return <PageLoader />;

  const set = (k) => (e) => setQ((x) => ({ ...x, [k]: e.target.value }));
  const setItem = (i, patch) => setQ((x) => ({ ...x, items: x.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) }));
  const subtotal = q.items.reduce((s, it) => s + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0);
  const afterDiscount = Math.max(0, subtotal - (Number(q.discount) || 0));
  const tax = (afterDiscount * (Number(q.taxPercent) || 0)) / 100;
  const total = afterDiscount + tax;
  const locked = ['Accepted', 'Rejected', 'Completed'].includes(q.status);

  async function save(e) {
    e?.preventDefault();
    setSaving(true);
    try {
      const body = { ...q, discount: Number(q.discount) || 0, taxPercent: Number(q.taxPercent) || 0 };
      if (isNew) {
        const { data } = await api.post('/quotations', body);
        toast.success('Quotation saved');
        nav(`/admin/quotations/${data.quotation._id}`, { replace: true });
        return data.quotation;
      }
      const { data } = await api.put(`/quotations/${id}`, body);
      setQ((x) => ({ ...x, ...data.quotation, inquiry: x.inquiry, validUntil: data.quotation.validUntil?.slice(0, 10) || '' }));
      toast.success('Quotation saved');
      return data.quotation;
    } catch (err) {
      toast.error(errMsg(err));
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function send() {
    if (!window.confirm(`Email this quotation to ${q.clientEmail}?`)) return;
    const saved = await save();
    if (!saved || isNew) return;
    setSending(true);
    try {
      const { data } = await api.post(`/quotations/${id}/send`);
      setQ((x) => ({ ...x, status: data.quotation.status, sentAt: data.quotation.sentAt, token: data.quotation.token }));
      toast.success('Quotation sent to client');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSending(false);
    }
  }

  async function changeStatus(status) {
    try {
      await api.patch(`/quotations/${id}/status`, { status });
      setQ((x) => ({ ...x, status }));
      toast.success(`Status changed to ${status}`);
    } catch (err) {
      toast.error(errMsg(err));
    }
  }

  async function remove() {
    await api.delete(`/quotations/${id}`);
    toast.success('Quotation deleted');
    nav('/admin/quotations');
  }

  const clientLink = q.token ? `${window.location.origin}/quote/${q.token}` : null;

  return (
    <form onSubmit={save}>
      <AdminHeader
        title={isNew ? 'New quotation' : q.quoteNumber}
        intro={inquiry ? `For inquiry ${inquiry.inquiryId}` : 'Standalone quotation'}
        action={
          <div className="flex flex-wrap gap-2">
            {!isNew && (
              <Confirm text="Delete this quotation?" onConfirm={remove} className="btn-ghost btn-sm"><Trash2 size={15} /></Confirm>
            )}
            <button className="btn-ghost btn-sm" disabled={saving}>{saving ? <Spinner className="h-4 w-4" /> : 'Save'}</button>
            {!isNew && (
              <button type="button" onClick={send} className="btn-primary btn-sm" disabled={sending || saving}>
                {sending ? <Spinner className="h-4 w-4" /> : <Send size={15} />} {q.sentAt ? 'Send again' : 'Send to client'}
              </button>
            )}
          </div>
        }
      />
      {isNew && <p className="mb-6 text-sm text-mute">Save the quotation first, then send it to the client by email.</p>}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="panel grid gap-5 p-6 sm:grid-cols-3">
            <label className="block"><span className="field-label">Client name *</span><input className="field" value={q.clientName} onChange={set('clientName')} required /></label>
            <label className="block"><span className="field-label">Client email *</span><input type="email" className="field" value={q.clientEmail} onChange={set('clientEmail')} required /></label>
            <label className="block"><span className="field-label">Client phone</span><input className="field" value={q.clientPhone || ''} onChange={set('clientPhone')} /></label>
            <label className="block sm:col-span-3"><span className="field-label">Quotation title *</span><input className="field" value={q.title} onChange={set('title')} required /></label>
            <label className="block sm:col-span-3"><span className="field-label">Description / scope</span><textarea rows={4} className="field" value={q.description || ''} onChange={set('description')} /></label>
          </section>

          <section className="panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[15px]">Service breakdown</h2>
              <div className="flex gap-2">
                <button type="button" className="btn-ghost btn-sm" onClick={() => setQ((x) => ({ ...x, items: [...x.items, { ...blankItem }] }))} disabled={locked}><Plus size={15} /> Add line</button>
              </div>
            </div>
            <div className="mt-5 space-y-3">
              <div className="hidden grid-cols-[2fr_2fr_80px_120px_100px_24px] gap-2 text-xs text-mute md:grid">
                <span>Service</span><span>Description</span><span>Qty</span><span>Rate</span><span className="text-right">Amount</span><span />
              </div>
              {q.items.map((it, i) => (
                <div key={i} className="grid gap-2 border-b border-line pb-3 md:grid-cols-[2fr_2fr_80px_120px_100px_24px] md:items-center md:border-0 md:pb-0">
                  <input className="field h-10 text-sm" placeholder="Service" value={it.service} onChange={(e) => setItem(i, { service: e.target.value })} disabled={locked} />
                  <input className="field h-10 text-sm" placeholder="Description" value={it.description || ''} onChange={(e) => setItem(i, { description: e.target.value })} disabled={locked} />
                  <input type="number" min="0" step="any" className="field h-10 px-2 text-sm" value={it.quantity} onChange={(e) => setItem(i, { quantity: e.target.value })} aria-label="Quantity" disabled={locked} />
                  <input type="number" min="0" step="any" className="field h-10 px-2 text-sm" value={it.unitPrice} onChange={(e) => setItem(i, { unitPrice: e.target.value })} aria-label="Rate" disabled={locked} />
                  <span className="text-right text-sm tabular-nums">{money((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), q.currency)}</span>
                  <button type="button" className="text-mute hover:text-white" onClick={() => setQ((x) => ({ ...x, items: x.items.filter((_, j) => j !== i) }))} aria-label="Remove line" disabled={locked}><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
            <div className="mt-6 grid gap-4 border-t border-line pt-6 sm:grid-cols-3">
              <label className="block"><span className="field-label">Currency</span><input className="field h-10" value={q.currency} onChange={set('currency')} maxLength={3} disabled={locked} /></label>
              <label className="block"><span className="field-label">Discount (amount)</span><input type="number" min="0" className="field h-10" value={q.discount} onChange={set('discount')} disabled={locked} /></label>
              <label className="block"><span className="field-label">Tax %</span><input type="number" min="0" max="100" step="any" className="field h-10" value={q.taxPercent} onChange={set('taxPercent')} disabled={locked} /></label>
            </div>
            <dl className="ml-auto mt-6 max-w-xs space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-mute">Subtotal</dt><dd className="tabular-nums">{money(subtotal, q.currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-mute">Tax</dt><dd className="tabular-nums">{money(tax, q.currency)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 text-lg"><dt>Total</dt><dd className="tabular-nums">{money(total, q.currency)}</dd></div>
            </dl>
          </section>

          <section className="panel grid gap-5 p-6 sm:grid-cols-2">
            <label className="block"><span className="field-label">Estimated delivery timeline</span><input className="field" value={q.deliveryTimeline || ''} onChange={set('deliveryTimeline')} placeholder="e.g. Design in 4 weeks, execution 10–12 weeks" /></label>
            <label className="flex items-center gap-3 sm:col-span-2"><input type="checkbox" checked={q.negotiable !== false} onChange={(e) => setQ((x) => ({ ...x, negotiable: e.target.checked }))} /> <span>Mark as negotiable <span className="text-mute">— the client sees that scope and budget can be discussed</span></span></label>
            <label className="block"><span className="field-label">Valid until</span><input type="date" className="field" value={q.validUntil || ''} onChange={set('validUntil')} /></label>
            <label className="block sm:col-span-2"><span className="field-label">Terms (payment schedule, revisions included, etc.)</span><textarea rows={4} className="field" value={q.terms || ''} onChange={set('terms')} /></label>
          </section>
        </div>

        <div className="space-y-6">
          {!isNew && (
            <section className="panel p-6">
              <h2 className="mb-3 text-[15px]">Status</h2>
              <StatusPill status={q.status} />
              <select className="field mt-4 h-10 text-sm" value={q.status} onChange={(e) => changeStatus(e.target.value)} aria-label="Change status">
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
              {q.sentAt && <p className="mt-3 text-xs text-mute">Sent {fmtDate(q.sentAt)}</p>}
              {q.respondedAt && <p className="mt-1 text-xs text-mute">Client responded {fmtDate(q.respondedAt)}</p>}
              {q.clientResponseNote && <p className="mt-3 border-l border-brand pl-3 text-sm">{q.clientResponseNote}</p>}
            </section>
          )}
          {clientLink && (
            <section className="panel p-6">
              <h2 className="mb-2 text-[15px]">Client link</h2>
              <p className="text-xs text-mute">The client can view, accept or decline here. Share it on WhatsApp if email doesn&apos;t arrive.</p>
              <div className="mt-3 flex gap-2">
                <input readOnly className="field h-9 text-xs" value={clientLink} onFocus={(e) => e.target.select()} />
                <button type="button" className="btn-ghost btn-sm" onClick={() => navigator.clipboard.writeText(clientLink).then(() => toast.success('Link copied'))} aria-label="Copy link"><Copy size={15} /></button>
              </div>
            </section>
          )}
          {inquiry && (
            <section className="panel p-6 text-sm">
              <h2 className="mb-3 text-[15px]">Inquiry summary</h2>
              <p className="text-mute">{inquiry.project?.type} — {inquiry.project?.location || 'location not given'}</p>
              <p className="mt-2">Property: {[inquiry.project?.propertyType, inquiry.project?.propertySize].filter(Boolean).join(', ') || '—'}</p>
              <p>Rooms: {inquiry.project?.rooms || '—'}</p>
              <p>Style: {inquiry.project?.style || '—'}</p>
              <p>Services: {inquiry.services?.join(', ') || '—'}</p>
              <p>Budget: {inquiry.budget || '—'}</p>
              <Link to={`/admin/inquiries/${inquiry._id}`} className="mt-4 inline-block text-white underline underline-offset-4">Open inquiry</Link>
            </section>
          )}
        </div>
      </div>
    </form>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Download, FileText, Mail, MessageCircle, Phone, Search, Trash2 } from 'lucide-react';
import { api, errMsg, API_BASE } from '../api/client';
import { PageLoader, StatusPill, Spinner, Empty } from '../components/ui';
import { AdminHeader, Confirm } from './AdminShell';
import { STATUSES, fmtDate, waLink, money, cx } from '../lib/utils';

/* ================= List ================= */
export function InquiriesList() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const [q, setQ] = useState('');
  const [list, setList] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => {
      api
        .get('/inquiries', { params: { status: status || undefined, q: q || undefined } })
        .then(({ data }) => setList(data.inquiries))
        .catch((e) => toast.error(errMsg(e)));
    }, 250);
    return () => clearTimeout(t);
  }, [status, q]);

  return (
    <>
      <AdminHeader title="Inquiries" intro="Project inquiries and quote requests from the website." />
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {['', ...STATUSES].map((s) => (
            <button
              key={s || 'all'}
              onClick={() => setParams(s ? { status: s } : {})}
              className={cx('shrink-0 border px-3 py-1.5 text-sm', status === s ? 'border-brand bg-brand text-white' : 'border-line text-mute hover:text-white')}
            >
              {s || 'All'}
            </button>
          ))}
        </div>
        <label className="relative md:w-72">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input className="field h-10 pl-9 text-sm" placeholder="Search name, email, ID, city" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>

      {!list ? (
        <PageLoader />
      ) : list.length === 0 ? (
        <Empty title="No inquiries found" text={status || q ? 'Try another filter or search.' : 'New inquiries from the “Start your project” form will appear here.'} />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead>
              <tr>
                <th className="table-head">Client</th>
                <th className="table-head">Project</th>
                <th className="table-head">Services</th>
                <th className="table-head">Budget</th>
                <th className="table-head">Status</th>
                <th className="table-head text-right">Received</th>
              </tr>
            </thead>
            <tbody>
              {list.map((i) => (
                <tr key={i._id} className="cursor-pointer hover:bg-card">
                  <td className="table-cell">
                    <Link to={`/admin/inquiries/${i._id}`} className="hover:underline">{i.client.fullName}</Link>
                    <span className="block text-xs text-mute">{i.inquiryId}{i.kind === 'quote' ? ' — quote request' : ''}</span>
                  </td>
                  <td className="table-cell text-mute">
                    {i.project?.type}
                    {(i.project?.propertyType || i.client.city) && <span className="block text-xs">{[i.project?.propertyType, i.client.city].filter(Boolean).join(', ')}</span>}
                  </td>
                  <td className="table-cell max-w-[220px] text-mute">{i.services?.join(', ')}</td>
                  <td className="table-cell text-mute">{i.budget || '—'}</td>
                  <td className="table-cell"><StatusPill status={i.status} /></td>
                  <td className="table-cell text-right text-mute">{fmtDate(i.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

/* ================= Detail ================= */
function Row({ k, v }) {
  if (!v || (Array.isArray(v) && !v.length)) return null;
  return (
    <div className="grid grid-cols-[140px_1fr] gap-4 border-b border-line py-3 text-sm last:border-0">
      <dt className="text-mute">{k}</dt>
      <dd className="whitespace-pre-line break-words">{Array.isArray(v) ? v.join(', ') : v}</dd>
    </div>
  );
}

export function InquiryDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/inquiries/${id}`).then(({ data: d }) => setData(d)).catch((e) => toast.error(errMsg(e)));
  }, [id]);
  if (!data) return <PageLoader />;
  const { inquiry: i, quotations } = data;

  async function setStatus(status) {
    try {
      await api.patch(`/inquiries/${id}/status`, { status });
      setData((d) => ({ ...d, inquiry: { ...d.inquiry, status } }));
      toast.success(`Status changed to ${status}`);
    } catch (e) {
      toast.error(errMsg(e));
    }
  }
  async function addNote(e) {
    e.preventDefault();
    if (!note.trim()) return;
    setBusy(true);
    try {
      const { data: d } = await api.post(`/inquiries/${id}/notes`, { text: note });
      setData((x) => ({ ...x, inquiry: { ...x.inquiry, notes: d.notes } }));
      setNote('');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  }
  async function delNote(noteId) {
    const { data: d } = await api.delete(`/inquiries/${id}/notes/${noteId}`);
    setData((x) => ({ ...x, inquiry: { ...x.inquiry, notes: d.notes } }));
  }
  async function remove() {
    try {
      await api.delete(`/inquiries/${id}`);
      toast.success('Inquiry deleted');
      nav('/admin/inquiries');
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  const waNumber = i.client.whatsapp || i.client.phone;
  const wa = waLink(waNumber, `Hello ${i.client.fullName.split(' ')[0]}, thank you for contacting VicCraft Studio about your project (${i.inquiryId}).`);

  return (
    <>
      <AdminHeader
        title={i.client.fullName}
        intro={`${i.inquiryId} — received ${fmtDate(i.createdAt)}${i.kind === 'quote' ? ' — quote request' : ''}`}
        action={
          <div className="flex flex-wrap gap-2">
            <Link to={`/admin/quotations/new?inquiry=${i._id}`} className="btn-primary btn-sm">Create quotation</Link>
            <Confirm text="Delete this inquiry and its uploaded files? This cannot be undone." onConfirm={remove} className="btn-ghost btn-sm">
              <Trash2 size={15} /> Delete
            </Confirm>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="panel p-6">
            <h2 className="mb-3 text-[15px]">Client</h2>
            <dl>
              <Row k="Email" v={i.client.email} />
              <Row k="Phone" v={i.client.phone} />
              <Row k="WhatsApp" v={i.client.whatsapp} />
              <Row k="City / country" v={[i.client.city, i.client.country].filter(Boolean).join(', ')} />
            </dl>
            <div className="mt-5 flex flex-wrap gap-2">
              {wa && <a href={wa} target="_blank" rel="noreferrer" className="btn-ghost btn-sm"><MessageCircle size={15} /> WhatsApp</a>}
              <a href={`mailto:${i.client.email}?subject=${encodeURIComponent(`Your project inquiry ${i.inquiryId}`)}`} className="btn-ghost btn-sm"><Mail size={15} /> Email</a>
              {i.client.phone && <a href={`tel:${i.client.phone}`} className="btn-ghost btn-sm"><Phone size={15} /> Call</a>}
            </div>
          </section>

          <section className="panel p-6">
            <h2 className="mb-3 text-[15px]">Project</h2>
            <dl>
              <Row k="Project type" v={i.project?.type} />
              <Row k="Property type" v={i.project?.propertyType} />
              <Row k="Property size" v={i.project?.propertySize} />
              <Row k="Location" v={i.project?.location} />
              <Row k="Rooms" v={i.project?.rooms} />
              <Row k="Preferred style" v={i.project?.style} />
              <Row k="Services" v={i.services} />
              <Row k="Other services" v={i.servicesOther} />
              <Row k="Budget" v={i.budget} />
              <Row k="Timeline" v={i.timeline} />
              <Row k="Details" v={i.details} />
            </dl>
          </section>

          <section className="panel p-6">
            <h2 className="mb-3 text-[15px]">Uploaded files ({i.files?.length || 0})</h2>
            {i.files?.length ? (
              <ul className="divide-y divide-line border border-line">
                {i.files.map((f) => (
                  <li key={f._id} className="flex items-center gap-3 px-4 py-3 text-sm">
                    <FileText size={16} className="text-brand-light" />
                    <span className="flex-1 truncate">{f.name}</span>
                    <span className="text-mute">{((f.size || 0) / 1024 / 1024).toFixed(1)} MB</span>
                    <a href={`${API_BASE}/api/inquiries/${i._id}/files/${f._id}`} className="flex items-center gap-1 text-white hover:underline">
                      <Download size={15} /> Download
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-mute">No files were attached.</p>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="panel p-6">
            <h2 className="mb-3 text-[15px]">Status</h2>
            <StatusPill status={i.status} />
            <select className="field mt-4 h-10 text-sm" value={i.status} onChange={(e) => setStatus(e.target.value)} aria-label="Change status">
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </section>

          <section className="panel p-6">
            <h2 className="mb-3 text-[15px]">Quotations</h2>
            {quotations.length ? (
              <ul className="space-y-3">
                {quotations.map((q) => (
                  <li key={q._id}>
                    <Link to={`/admin/quotations/${q._id}`} className="block border border-line p-3 hover:border-white">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span>{q.quoteNumber}</span>
                        <StatusPill status={q.status} />
                      </div>
                      <p className="mt-1 text-sm text-mute">{money(q.total, q.currency)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-mute">No quotation yet.</p>
            )}
          </section>

          <section className="panel p-6">
            <h2 className="mb-3 text-[15px]">Internal notes</h2>
            <p className="mb-3 text-xs text-mute">Only visible to you.</p>
            <form onSubmit={addNote}>
              <textarea rows={3} className="field text-sm" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Call notes, site visit, follow-up date…" />
              <button className="btn-ghost btn-sm mt-2" disabled={busy || !note.trim()}>{busy ? <Spinner className="h-4 w-4" /> : 'Add note'}</button>
            </form>
            <ul className="mt-5 space-y-3">
              {[...(i.notes || [])].reverse().map((n) => (
                <li key={n._id} className="border-l border-brand pl-3 text-sm">
                  <p className="whitespace-pre-line">{n.text}</p>
                  <p className="mt-1 flex justify-between text-xs text-mute">
                    {fmtDate(n.createdAt)}
                    <button onClick={() => delNote(n._id)} className="hover:text-white">Delete</button>
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

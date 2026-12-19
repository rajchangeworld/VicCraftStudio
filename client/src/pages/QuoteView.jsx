import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api, errMsg } from '../api/client';
import { useSite } from '../context/AppContext';
import { Seo, PageLoader, StatusPill, Spinner, Empty } from '../components/ui';
import { money, fmtDate } from '../lib/utils';

/** Public page the client opens from the quotation email. */
export default function QuoteView() {
  const { token } = useParams();
  const { settings } = useSite();
  const [q, setQ] = useState(null);
  const [error, setError] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    api
      .get(`/quotations/view/${token}`)
      .then(({ data }) => setQ(data.quotation))
      .catch((e) => setError(errMsg(e)));
  }, [token]);

  async function respond(decision) {
    setBusy(decision);
    try {
      const { data } = await api.post(`/quotations/view/${token}/respond`, { decision, note });
      setQ((x) => ({ ...x, status: data.status }));
      toast.success(decision === 'Accepted' ? 'Quotation accepted' : 'Quotation declined');
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(null);
    }
  }

  if (error)
    return (
      <div className="wrap pb-28 pt-40">
        <Empty title="Quotation unavailable" text={error} action={<Link to="/contact" className="btn-ghost btn-sm">Contact the studio</Link>} />
      </div>
    );
  if (!q) return <PageLoader />;

  const discountAmt = Number(q.discount) || 0;
  const taxAmt = ((q.subtotal - discountAmt) * (q.taxPercent || 0)) / 100;
  const canRespond = !['Accepted', 'Rejected', 'Completed'].includes(q.status);
  const expired = q.validUntil && new Date(q.validUntil) < new Date();

  return (
    <>
      <Seo title={`Quotation ${q.quoteNumber}`} />
      <section className="wrap max-w-4xl pb-28 pt-36">
        <div className="overflow-hidden rounded-2xl border border-line bg-slab">
          <header className="flex flex-col gap-6 border-b border-line p-8 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="text-[15px] text-mute">{settings?.studioName || 'VicCraft Studio'}</p>
              <h1 className="font-display font-bold mt-2 text-h3">{q.title}</h1>
              <p className="mt-2 text-sm text-mute">
                For {q.clientName} — issued {fmtDate(q.sentAt || q.createdAt)}
              </p>
            </div>
            <div className="text-left md:text-right">
              <p className="text-sm text-mute">Quotation</p>
              <p className="tabular-nums">{q.quoteNumber}</p>
              <div className="mt-2">
                <StatusPill status={q.status} />
              </div>
            </div>
          </header>

          {q.description && <p className="whitespace-pre-line border-b border-line p-8 text-white/85">{q.description}</p>}

          <div className="overflow-x-auto p-8">
            <table className="w-full min-w-[480px]">
              <thead>
                <tr className="border-b border-line text-left text-sm text-mute">
                  <th className="pb-3 font-normal">Service</th>
                  <th className="pb-3 text-right font-normal">Qty</th>
                  <th className="pb-3 text-right font-normal">Rate</th>
                  <th className="pb-3 text-right font-normal">Amount</th>
                </tr>
              </thead>
              <tbody>
                {q.items.map((it, i) => (
                  <tr key={i} className="border-b border-line align-top">
                    <td className="py-4">
                      {it.service}
                      {it.description && <span className="block text-sm text-mute">{it.description}</span>}
                    </td>
                    <td className="py-4 text-right tabular-nums">{it.quantity}</td>
                    <td className="py-4 text-right tabular-nums">{money(it.unitPrice, q.currency)}</td>
                    <td className="py-4 text-right tabular-nums">{money(it.quantity * it.unitPrice, q.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="ml-auto mt-6 max-w-xs space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-mute">Subtotal</dt><dd className="tabular-nums">{money(q.subtotal, q.currency)}</dd></div>
              {discountAmt > 0 && <div className="flex justify-between"><dt className="text-mute">Discount</dt><dd className="tabular-nums">− {money(discountAmt, q.currency)}</dd></div>}
              {q.taxPercent > 0 && <div className="flex justify-between"><dt className="text-mute">Tax ({q.taxPercent}%)</dt><dd className="tabular-nums">{money(taxAmt, q.currency)}</dd></div>}
              <div className="flex justify-between border-t border-line pt-3 text-lg"><dt>Total</dt><dd className="tabular-nums">{money(q.total, q.currency)}</dd></div>
            </dl>
          </div>

          <div className="grid gap-6 border-t border-line p-8 sm:grid-cols-2">
            <div>
              <p className="text-sm text-mute">Estimated timeline</p>
              <p className="mt-1">{q.deliveryTimeline || '—'}</p>
            </div>
            <div>
              <p className="text-sm text-mute">Valid until</p>
              <p className="mt-1">{q.validUntil ? fmtDate(q.validUntil) : '—'}</p>
            </div>
            {q.negotiable && (
              <div className="rounded-xl bg-brand/15 p-5 sm:col-span-2">
                <p className="font-semibold text-white">This quotation is negotiable</p>
                <p className="mt-1 text-white/80">If you'd like to adjust the scope or budget, add a note below or message us on WhatsApp — final pricing is confirmed after discussion.</p>
              </div>
            )}
            {q.terms && (
              <div className="sm:col-span-2">
                <p className="text-sm text-mute">Terms</p>
                <p className="mt-1 whitespace-pre-line text-white/80">{q.terms}</p>
              </div>
            )}
          </div>

          {canRespond && !expired && (
            <div className="border-t border-line p-8">
              <label className="block">
                <span className="field-label">Add a note (optional)</span>
                <textarea rows={3} className="field" value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} />
              </label>
              <div className="mt-6 flex flex-wrap gap-3">
                <button className="btn-primary" disabled={!!busy} onClick={() => respond('Accepted')}>
                  {busy === 'Accepted' ? <Spinner /> : 'Accept quotation'}
                </button>
                <button className="btn-ghost" disabled={!!busy} onClick={() => respond('Rejected')}>
                  {busy === 'Rejected' ? <Spinner /> : 'Decline'}
                </button>
              </div>
            </div>
          )}
          {expired && canRespond && (
            <p className="border-t border-line p-8 text-mute">
              This quotation has expired. <Link to="/contact" className="text-white underline underline-offset-4">Ask for an updated one</Link>.
            </p>
          )}
        </div>
      </section>
    </>
  );
}

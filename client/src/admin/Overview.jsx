import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { PageLoader, StatusPill } from '../components/ui';
import { AdminHeader } from './AdminShell';
import { fmtDate } from '../lib/utils';

export default function Overview() {
  const [s, setS] = useState(null);
  useEffect(() => {
    api.get('/stats').then(({ data }) => setS(data)).catch(() => setS({}));
  }, []);
  if (!s) return <PageLoader />;

  const cards = [
    { label: 'Total projects', value: s.projects, sub: `${s.published ?? 0} published`, to: '/admin/projects' },
    { label: 'Featured projects', value: s.featured, to: '/admin/projects' },
    { label: 'Total videos', value: s.videos, to: '/admin/videos' },
    { label: 'Total inquiries', value: s.inquiries, to: '/admin/inquiries' },
    { label: 'Pending inquiries', value: s.pending, to: '/admin/inquiries?status=Pending' },
    { label: 'Quotations sent', value: s.quotesSent, to: '/admin/quotations' },
    { label: 'Accepted projects', value: s.accepted, to: '/admin/inquiries?status=Accepted' },
    { label: 'Unread messages', value: s.unreadMessages, to: '/admin/messages' },
  ];

  return (
    <>
      <AdminHeader
        title="Overview"
        action={
          <div className="flex gap-2">
            <Link to="/admin/projects/new" className="btn-primary btn-sm">Add project</Link>
            <Link to="/admin/quotations/new" className="btn-ghost btn-sm">New quotation</Link>
          </div>
        }
      />
      <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className="bg-slab p-6 transition-colors hover:bg-card">
            <p className="text-sm text-mute">{c.label}</p>
            <p className="font-display font-bold mt-3 text-4xl tabular-nums">{c.value ?? 0}</p>
            {c.sub && <p className="mt-1 text-xs text-mute">{c.sub}</p>}
          </Link>
        ))}
      </div>

      <div className="panel mt-10">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="text-[15px]">Latest inquiries</h2>
          <Link to="/admin/inquiries" className="text-sm text-mute hover:text-white">View all</Link>
        </div>
        {s.recent?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <tbody>
                {s.recent.map((i) => (
                  <tr key={i._id} className="hover:bg-card">
                    <td className="table-cell">
                      <Link to={`/admin/inquiries/${i._id}`} className="hover:underline">{i.client?.fullName}</Link>
                      <span className="block text-xs text-mute">{i.inquiryId}</span>
                    </td>
                    <td className="table-cell text-mute">{i.project?.type}</td>
                    <td className="table-cell"><StatusPill status={i.status} /></td>
                    <td className="table-cell text-right text-mute">{fmtDate(i.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-6 text-mute">No inquiries yet. They&apos;ll appear here as soon as a client submits the project form.</p>
        )}
      </div>
    </>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FileText, FolderKanban, Inbox, LayoutDashboard, LogOut, Mail, Menu, Settings, Upload, X, ExternalLink, Clapperboard } from 'lucide-react';
import { api, errMsg } from '../api/client';
import { useAuth } from '../context/AppContext';
import { Brand } from '../components/Layout';
import { Seo, Spinner, PageLoader } from '../components/ui';
import { img, cx } from '../lib/utils';

/* ================= Login ================= */
export function AdminLogin() {
  const { admin, login, check, checking } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const loc = useLocation();

  useEffect(() => {
    check();
  }, [check]);

  if (checking) return <PageLoader />;
  if (admin) return <Navigate to={loc.state?.from || '/admin'} replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center px-5">
      <Seo title="Sign in" />
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-line bg-slab p-8">
        <Brand />
        <h1 className="mt-8 font-display text-3xl font-bold">Studio dashboard</h1>
        <p className="mt-2 text-sm text-mute">Sign in to manage projects, inquiries and quotations.</p>
        <label className="mt-8 block">
          <span className="field-label">Email</span>
          <input type="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
        </label>
        <label className="mt-5 block">
          <span className="field-label">Password</span>
          <input type="password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        {error && <p className="field-error mt-4">{error}</p>}
        <button className="btn-primary mt-8 w-full" disabled={busy}>
          {busy ? <Spinner /> : 'Sign in'}
        </button>
        <Link to="/" className="mt-6 block text-center text-sm text-mute hover:text-white">
          Back to website
        </Link>
      </form>
    </div>
  );
}

/* ================= Layout ================= */
const LINKS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/projects', label: 'Projects', icon: FolderKanban },
  { to: '/admin/videos', label: 'Videos', icon: Clapperboard },
  { to: '/admin/inquiries', label: 'Inquiries', icon: Inbox },
  { to: '/admin/quotations', label: 'Quotations', icon: FileText },
  { to: '/admin/messages', label: 'Messages', icon: Mail },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout() {
  const { admin, checking, check, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();

  useEffect(() => {
    check();
  }, [check]);
  useEffect(() => setOpen(false), [loc.pathname]);

  if (checking) return <PageLoader />;
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />;

  const side = (
    <nav className="flex h-full flex-col">
      <div className="flex h-16 items-center border-b border-line px-5">
        <Brand />
      </div>
      <ul className="flex-1 space-y-1 p-3">
        {LINKS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cx('flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors', isActive ? 'bg-brand/15 text-white [&>svg]:text-brand-light' : 'text-mute hover:text-white')
              }
            >
              <Icon size={17} /> {label}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="space-y-1 border-t border-line p-3">
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 px-3 py-2.5 text-[15px] text-mute hover:text-white">
          <ExternalLink size={17} /> View website
        </a>
        <button
          onClick={async () => {
            await logout();
            nav('/admin/login');
          }}
          className="flex w-full items-center gap-3 px-3 py-2.5 text-[15px] text-mute hover:text-white"
        >
          <LogOut size={17} /> Sign out
        </button>
        <p className="truncate px-3 pt-2 text-xs text-[#5c5c5c]">{admin.email}</p>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-ink">
      <Seo title="Dashboard" />
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-line bg-slab lg:block">{side}</aside>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-slab px-4 lg:hidden">
        <Brand />
        <button onClick={() => setOpen(true)} className="grid h-9 w-9 place-items-center border border-line" aria-label="Open menu">
          <Menu size={18} />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 border-r border-line bg-slab">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-4 text-mute" aria-label="Close menu">
              <X size={18} />
            </button>
            {side}
          </aside>
        </div>
      )}
      <main className="px-4 py-8 md:px-8 lg:ml-60 lg:px-10">
        <Outlet />
      </main>
    </div>
  );
}

/* ================= Shared admin bits ================= */
export function AdminHeader({ title, intro, action }) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="font-display text-3xl font-bold md:text-4xl">{title}</h1>
        {intro && <p className="mt-2 text-mute">{intro}</p>}
      </div>
      {action}
    </div>
  );
}

/** Uploads images to /api/uploads/images and returns [{url, publicId, storage}] */
export function useImageUpload(folder = 'projects') {
  const [uploading, setUploading] = useState(false);
  const upload = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return [];
    const fd = new FormData();
    files.forEach((f) => fd.append('images', f));
    setUploading(true);
    try {
      const { data } = await api.post(`/uploads/images?folder=${folder}`, fd);
      toast.success(`${data.files.length} image${data.files.length > 1 ? 's' : ''} uploaded`);
      return data.files;
    } catch (e) {
      toast.error(errMsg(e));
      return [];
    } finally {
      setUploading(false);
    }
  };
  return { upload, uploading };
}

/** Single image field: paste a URL or upload a file. */
export function ImageField({ label, value, onChange, folder = 'site', aspect = 'aspect-video' }) {
  const { upload, uploading } = useImageUpload(folder);
  const input = useRef(null);
  return (
    <div>
      {label && <span className="field-label">{label}</span>}
      <div className="flex gap-4">
        <div className={cx('w-40 shrink-0 overflow-hidden rounded-lg border border-line bg-card', aspect)}>
          {value ? <img src={img(value, 400)} alt="" className="h-full w-full object-cover" /> : null}
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <input className="field h-10 text-sm" value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="Image URL or upload" />
          <div className="flex gap-2">
            <button type="button" className="btn-ghost btn-sm" onClick={() => input.current?.click()} disabled={uploading}>
              {uploading ? <Spinner className="h-4 w-4" /> : <Upload size={15} />} Upload
            </button>
            {value && (
              <button type="button" className="btn-ghost btn-sm" onClick={() => onChange('')}>
                Remove
              </button>
            )}
          </div>
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={async (e) => {
              const [f] = await upload(e.target.files);
              if (f) onChange(f.url);
              e.target.value = '';
            }}
          />
        </div>
      </div>
    </div>
  );
}

/** Uploads one video to /api/uploads/video with progress. */
export function useVideoUpload() {
  const [progress, setProgress] = useState(null);
  const upload = async (file) => {
    if (!file) return null;
    const fd = new FormData();
    fd.append('video', file);
    setProgress(0);
    try {
      const { data } = await api.post('/uploads/video', fd, {
        timeout: 0,
        onUploadProgress: (p) => p.total && setProgress(Math.round((p.loaded / p.total) * 100)),
      });
      toast.success('Video uploaded');
      return data.file;
    } catch (e) {
      toast.error(errMsg(e));
      return null;
    } finally {
      setProgress(null);
    }
  };
  return { upload, progress, uploading: progress !== null };
}

export function Confirm({ text, onConfirm, children, className }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        if (window.confirm(text)) onConfirm();
      }}
    >
      {children}
    </button>
  );
}

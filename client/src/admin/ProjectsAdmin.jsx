import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Star, Trash2, Upload, Film } from 'lucide-react';
import { api, errMsg } from '../api/client';
import { useSite } from '../context/AppContext';
import { PageLoader, Spinner, SampleBadge, Empty } from '../components/ui';
import { AdminHeader, Confirm, useImageUpload, useVideoUpload } from './AdminShell';
import { img, cx } from '../lib/utils';

const IMAGE_TYPES = [
  ['gallery', 'Gallery photo'],
  ['before', 'Before'],
  ['after', 'After'],
  ['render', '3D render'],
  ['floorplan', 'Floor plan'],
];
const VIDEO_LABELS = ['Walkthrough', '3D walkthrough', 'Before / after', 'Project film'];

/* ================= List ================= */
export function ProjectsList() {
  const [list, setList] = useState(null);
  const load = () => api.get('/projects/admin/all').then(({ data }) => setList(data.projects)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => {
    load();
  }, []);

  async function patch(p, body) {
    try {
      await api.patch(`/projects/${p._id}`, body);
      setList((l) => l.map((x) => (x._id === p._id ? { ...x, ...body } : x)));
    } catch (e) {
      toast.error(errMsg(e));
    }
  }
  async function remove(p) {
    try {
      await api.delete(`/projects/${p._id}`);
      setList((l) => l.filter((x) => x._id !== p._id));
      toast.success('Project deleted');
    } catch (e) {
      toast.error(errMsg(e));
    }
  }

  if (!list) return <PageLoader />;
  const samples = list.filter((p) => p.isSample).length;

  return (
    <>
      <AdminHeader
        title="Projects"
        intro={`${list.length} project${list.length === 1 ? '' : 's'}${samples ? ` — ${samples} sample project${samples > 1 ? 's' : ''} to replace with your own work` : ''}`}
        action={
          <Link to="/admin/projects/new" className="btn-primary btn-sm">
            <Plus size={16} /> Add project
          </Link>
        }
      />
      {list.length === 0 ? (
        <Empty title="No projects yet" text="Add your first project with its renders, plans and drawings." action={<Link to="/admin/projects/new" className="btn-primary btn-sm">Add project</Link>} />
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr>
                <th className="table-head">Project</th>
                <th className="table-head">Category</th>
                <th className="table-head">Year</th>
                <th className="table-head">Order</th>
                <th className="table-head">Featured</th>
                <th className="table-head">Visible</th>
                <th className="table-head text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p._id} className="hover:bg-card">
                  <td className="table-cell">
                    <div className="flex items-center gap-3">
                      <img src={img(p.coverImage?.url, 200)} alt="" className="h-12 w-16 shrink-0 bg-card object-cover" />
                      <div>
                        <Link to={`/admin/projects/${p._id}`} className="hover:underline">{p.title}</Link>
                        {p.isSample && <SampleBadge className="ml-2" />}
                        <span className="block text-xs text-mute">/{p.slug}</span>
                      </div>
                    </div>
                  </td>
                  <td className="table-cell text-mute">{p.category?.name || '—'}</td>
                  <td className="table-cell text-mute">{p.year || '—'}</td>
                  <td className="table-cell">
                    <input type="number" defaultValue={p.order} onBlur={(e) => Number(e.target.value) !== p.order && patch(p, { order: Number(e.target.value) })} className="field h-8 w-16 px-2 text-sm" aria-label="Display order" />
                  </td>
                  <td className="table-cell">
                    <button onClick={() => patch(p, { featured: !p.featured })} aria-label="Toggle featured" title={p.featured ? 'Featured on homepage' : 'Not featured'}>
                      <Star size={18} className={p.featured ? 'fill-white text-white' : 'text-[#5c5c5c]'} />
                    </button>
                  </td>
                  <td className="table-cell">
                    <button onClick={() => patch(p, { published: !p.published })} aria-label="Toggle published" className={cx('flex items-center gap-1.5 text-sm', p.published ? 'text-white' : 'text-mute')}>
                      {p.published ? <Eye size={16} /> : <EyeOff size={16} />} {p.published ? 'Published' : 'Hidden'}
                    </button>
                  </td>
                  <td className="table-cell">
                    <div className="flex justify-end gap-3">
                      <Link to={`/admin/projects/${p._id}`} className="text-mute hover:text-white" aria-label="Edit"><Pencil size={17} /></Link>
                      <Confirm text={`Delete "${p.title}" and its uploaded images? This cannot be undone.`} onConfirm={() => remove(p)} className="text-mute hover:text-[#e5a3a3]">
                        <Trash2 size={17} />
                      </Confirm>
                    </div>
                  </td>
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
const EMPTY = {
  title: '',
  slug: '',
  category: '',
  location: '',
  year: new Date().getFullYear(),
  area: '',
  shortDescription: '',
  overview: '',
  concept: '',
  requirements: '',
  approach: '',
  materials: '',
  furniture: '',
  palette: [],
  videos: [],
  coverImage: null,
  images: [],
  featured: false,
  published: true,
  order: 0,
  isSample: false,
};

export function ProjectForm() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const nav = useNavigate();
  const { categories, reload } = useSite();
  const [p, setP] = useState(isNew ? EMPTY : null);
  const [saving, setSaving] = useState(false);
  const { upload, uploading } = useImageUpload('projects');
  const fileRef = useRef(null);
  const [uploadType, setUploadType] = useState('gallery');
  const video = useVideoUpload();
  const videoRef = useRef(null);
  const [ytUrl, setYtUrl] = useState('');

  useEffect(() => {
    if (isNew) return;
    api
      .get(`/projects/admin/${id}`)
      .then(({ data }) => setP({ ...EMPTY, ...data.project, category: data.project.category || '' }))
      .catch((e) => toast.error(errMsg(e)));
  }, [id, isNew]);

  if (!p) return <PageLoader />;
  const set = (k) => (e) => setP((x) => ({ ...x, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }));
  const setImg = (i, patch) => setP((x) => ({ ...x, images: x.images.map((im, j) => (j === i ? { ...im, ...patch } : im)) }));
  const moveImg = (i, d) =>
    setP((x) => {
      const arr = [...x.images];
      const j = i + d;
      if (j < 0 || j >= arr.length) return x;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      return { ...x, images: arr };
    });

  async function onFiles(files) {
    const up = await upload(files);
    if (!up.length) return;
    setP((x) => ({
      ...x,
      coverImage: x.coverImage?.url ? x.coverImage : { url: up[0].url, publicId: up[0].publicId, storage: up[0].storage },
      images: [...x.images, ...up.map((u) => ({ url: u.url, publicId: u.publicId, storage: u.storage, type: uploadType, caption: '' }))],
    }));
  }

  async function save(e) {
    e.preventDefault();
    if (!p.title.trim()) return toast.error('Add a project title.');
    setSaving(true);
    try {
      const body = { ...p, category: p.category?._id || p.category || null };
      if (isNew) {
        const { data } = await api.post('/projects', body);
        toast.success('Project created');
        nav(`/admin/projects/${data.project._id}`, { replace: true });
      } else {
        const { data } = await api.put(`/projects/${id}`, body);
        setP({ ...EMPTY, ...data.project });
        toast.success('Project saved');
      }
      reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  }

  const textAreas = [
    ['overview', 'Project overview', 3],
    ['concept', 'Design concept', 4],
    ['requirements', 'Client requirements', 4],
    ['approach', 'Design approach', 4],
    ['materials', 'Materials and finishes', 3],
    ['furniture', 'Furniture details', 3],
  ];
  const setVid = (i, patch) => setP((x) => ({ ...x, videos: x.videos.map((v, j) => (j === i ? { ...v, ...patch } : v)) }));

  return (
    <form onSubmit={save}>
      <AdminHeader
        title={isNew ? 'New project' : 'Edit project'}
        intro={!isNew && p.slug ? `Public page: /projects/${p.slug}` : 'Add details, then upload renders, plans and drawings.'}
        action={
          <div className="flex gap-2">
            {!isNew && p.published && (
              <a href={`/projects/${p.slug}`} target="_blank" rel="noreferrer" className="btn-ghost btn-sm">View</a>
            )}
            <button className="btn-primary btn-sm min-w-[110px]" disabled={saving || uploading}>
              {saving ? <Spinner className="h-4 w-4" /> : 'Save project'}
            </button>
          </div>
        }
      />

      {p.isSample && (
        <div className="mb-6 flex flex-col gap-3 border border-brand/50 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
          <span>This is sample content. Replace the text and images with your real project, then untick “Sample”.</span>
          <label className="flex items-center gap-2"><input type="checkbox" checked={p.isSample} onChange={set('isSample')} /> Sample</label>
        </div>
      )}

      <div className="grid gap-8 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <div className="panel grid gap-5 p-6 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="field-label">Project name *</span>
              <input className="field" value={p.title} onChange={set('title')} required />
            </label>
            <label className="block">
              <span className="field-label">Category</span>
              <select className="field" value={p.category?._id || p.category || ''} onChange={set('category')}>
                <option value="">No category</option>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="field-label">URL slug</span>
              <input className="field" value={p.slug} onChange={set('slug')} placeholder="auto from name" />
            </label>
            <label className="block">
              <span className="field-label">Location</span>
              <input className="field" value={p.location} onChange={set('location')} />
            </label>
            <label className="block">
              <span className="field-label">Year</span>
              <input type="number" className="field" value={p.year || ''} onChange={set('year')} />
            </label>
            <label className="block">
              <span className="field-label">Area</span>
              <input className="field" value={p.area || ''} onChange={set('area')} placeholder="e.g. 2,400 sq.ft" />
            </label>
            <label className="block sm:col-span-2">
              <span className="field-label">Short description (shown on cards)</span>
              <textarea rows={2} className="field" value={p.shortDescription} onChange={set('shortDescription')} maxLength={300} />
            </label>
          </div>

          <div className="panel space-y-5 p-6">
            {textAreas.map(([k, label, rows]) => (
              <label key={k} className="block">
                <span className="field-label">{label}</span>
                <textarea rows={rows} className="field" value={p[k] || ''} onChange={set(k)} />
              </label>
            ))}
          </div>

          <div className="panel p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">Colour palette</h2>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setP((x) => ({ ...x, palette: [...x.palette, { name: '', hex: '#cccccc' }] }))}>
                <Plus size={15} /> Add colour
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {p.palette.map((c, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input type="color" value={c.hex || '#cccccc'} onChange={(e) => setP((x) => ({ ...x, palette: x.palette.map((y, j) => (j === i ? { ...y, hex: e.target.value } : y)) }))} className="h-10 w-12 shrink-0 cursor-pointer rounded border border-line bg-transparent" aria-label="Colour" />
                  <input className="field h-10 text-sm" placeholder="Name (e.g. Walnut)" value={c.name} onChange={(e) => setP((x) => ({ ...x, palette: x.palette.map((y, j) => (j === i ? { ...y, name: e.target.value } : y)) }))} />
                  <button type="button" className="px-2 text-mute hover:text-white" onClick={() => setP((x) => ({ ...x, palette: x.palette.filter((_, j) => j !== i) }))} aria-label="Remove colour">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              {!p.palette.length && <p className="text-sm text-mute">Add the main colours and materials of the scheme.</p>}
            </div>
          </div>

          <div className="panel p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold">Project videos</h2>
                <p className="text-sm text-mute">Upload an MP4 walkthrough or paste a YouTube link.</p>
              </div>
              <button type="button" className="btn-ghost btn-sm" onClick={() => videoRef.current?.click()} disabled={video.uploading}>
                {video.uploading ? `Uploading ${video.progress}%` : <><Film size={15} /> Upload MP4</>}
              </button>
              <input
                ref={videoRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="hidden"
                onChange={async (e) => {
                  const f = await video.upload(e.target.files?.[0]);
                  e.target.value = '';
                  if (f) setP((x) => ({ ...x, videos: [...x.videos, { kind: 'file', url: f.url, publicId: f.publicId, storage: f.storage, title: '', label: 'Walkthrough', poster: x.coverImage?.url || '' }] }));
                }}
              />
            </div>
            <div className="mt-4 flex gap-2">
              <input className="field h-10 text-sm" placeholder="https://www.youtube.com/watch?v=…" value={ytUrl} onChange={(e) => setYtUrl(e.target.value)} />
              <button
                type="button"
                className="btn-ghost btn-sm h-10 shrink-0"
                disabled={!/youtu/.test(ytUrl)}
                onClick={() => {
                  setP((x) => ({ ...x, videos: [...x.videos, { kind: 'youtube', url: ytUrl.trim(), title: '', label: 'Walkthrough', poster: '' }] }));
                  setYtUrl('');
                }}
              >
                Add YouTube
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {p.videos.map((v, i) => (
                <div key={i} className="grid gap-2 rounded-xl border border-line p-3 md:grid-cols-[1fr_1fr_160px_auto]">
                  <input className="field h-10 text-sm" placeholder="Video title" value={v.title || ''} onChange={(e) => setVid(i, { title: e.target.value })} />
                  <input className="field h-10 text-sm" placeholder="Poster image URL (optional)" value={v.poster || ''} onChange={(e) => setVid(i, { poster: e.target.value })} />
                  <select className="field h-10 text-sm" value={v.label || 'Walkthrough'} onChange={(e) => setVid(i, { label: e.target.value })}>
                    {VIDEO_LABELS.map((l) => <option key={l}>{l}</option>)}
                  </select>
                  <button type="button" className="px-2 text-mute hover:text-white" onClick={() => setP((x) => ({ ...x, videos: x.videos.filter((_, j) => j !== i) }))} aria-label="Remove video">
                    <Trash2 size={16} />
                  </button>
                  <p className="truncate text-xs text-mute md:col-span-4">{v.kind === 'youtube' ? 'YouTube' : 'Uploaded file'}: {v.url}</p>
                </div>
              ))}
              {!p.videos.length && <p className="text-sm text-mute">No videos yet.</p>}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="panel space-y-4 p-6">
            <label className="flex items-center justify-between"><span>Published</span><input type="checkbox" checked={p.published} onChange={set('published')} /></label>
            <label className="flex items-center justify-between"><span>Featured on homepage</span><input type="checkbox" checked={p.featured} onChange={set('featured')} /></label>
            <label className="flex items-center justify-between"><span>Display order</span><input type="number" className="field h-9 w-20 px-2" value={p.order} onChange={set('order')} /></label>
            {!p.isSample && <label className="flex items-center justify-between text-mute"><span>Mark as sample</span><input type="checkbox" checked={p.isSample} onChange={set('isSample')} /></label>}
          </div>
          <div className="panel p-6">
            <h2 className="text-[15px]">Cover image</h2>
            <div className="mt-3 aspect-[4/3] overflow-hidden border border-line bg-card">
              {p.coverImage?.url ? <img src={img(p.coverImage.url, 800)} alt="" className="h-full w-full object-cover" /> : <p className="grid h-full place-items-center text-sm text-mute">Upload images below, then pick a cover</p>}
            </div>
          </div>
        </div>
      </div>

      {/* Images */}
      <div className="panel mt-8 p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-[15px]">Images</h2>
            <p className="text-sm text-mute">Upload many at once. Set each image&apos;s type: Gallery, Before / After (shown as a comparison slider, paired in order), 3D render or Floor plan.</p>
          </div>
          <div className="flex gap-2">
            <select className="field h-9 w-auto text-sm" value={uploadType} onChange={(e) => setUploadType(e.target.value)} aria-label="Type for new uploads">
              {IMAGE_TYPES.map(([v, l]) => <option key={v} value={v}>Upload as: {l}</option>)}
            </select>
            <button type="button" className="btn-primary btn-sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {uploading ? <Spinner className="h-4 w-4" /> : <Upload size={15} />} Upload images
            </button>
            <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
          </div>
        </div>

        <div
          className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); onFiles(e.dataTransfer.files); }}
        >
          {p.images.map((im, i) => {
            const isCover = p.coverImage?.url === im.url;
            return (
              <div key={im._id || im.url + i} className={cx('overflow-hidden rounded-xl border bg-card', isCover ? 'border-brand' : 'border-line')}>
                <div className="relative aspect-[4/3]">
                  <img src={img(im.url, 500)} alt="" className="h-full w-full object-cover" />
                  {isCover && <span className="absolute left-2 top-2 rounded-full bg-brand px-2.5 py-0.5 text-xs text-white">Cover</span>}
                </div>
                <div className="space-y-2 p-3">
                  <select className="field h-9 text-sm" value={im.type} onChange={(e) => setImg(i, { type: e.target.value })} aria-label="Image type">
                    {IMAGE_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                  <input className="field h-9 text-sm" placeholder="Caption" value={im.caption || ''} onChange={(e) => setImg(i, { caption: e.target.value })} />
                  <div className="flex items-center justify-between pt-1 text-mute">
                    <button type="button" className="text-xs hover:text-white disabled:opacity-40" disabled={isCover} onClick={() => setP((x) => ({ ...x, coverImage: { url: im.url, publicId: im.publicId, storage: im.storage } }))}>
                      Set as cover
                    </button>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => moveImg(i, -1)} aria-label="Move earlier" className="hover:text-white"><ArrowUp size={15} /></button>
                      <button type="button" onClick={() => moveImg(i, 1)} aria-label="Move later" className="hover:text-white"><ArrowDown size={15} /></button>
                      <button type="button" aria-label="Remove image" className="hover:text-[#e5a3a3]" onClick={() => setP((x) => ({ ...x, images: x.images.filter((_, j) => j !== i), coverImage: isCover ? (x.images.find((_, j) => j !== i) || null) : x.coverImage }))}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {!p.images.length && (
            <button type="button" onClick={() => fileRef.current?.click()} className="col-span-full border border-dashed border-line py-16 text-center text-mute hover:border-white hover:text-white">
              Drop images here or click to upload
            </button>
          )}
        </div>
        <p className="mt-4 text-xs text-mute">Images are saved to the project when you press “Save project”.</p>
      </div>

      <div className="mt-8 flex justify-end">
        <button className="btn-primary min-w-[140px]" disabled={saving || uploading}>
          {saving ? <Spinner /> : 'Save project'}
        </button>
      </div>
    </form>
  );
}

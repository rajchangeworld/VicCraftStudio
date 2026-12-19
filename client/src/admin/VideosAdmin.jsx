import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Film, Plus, Star, Trash2, X } from 'lucide-react';
import { api, errMsg } from '../api/client';
import { PageLoader, Spinner, SampleBadge, Empty } from '../components/ui';
import { AdminHeader, Confirm, ImageField, useVideoUpload } from './AdminShell';
import { VIDEO_CATEGORIES, img, ytThumb, cx } from '../lib/utils';

const EMPTY = { title: '', category: VIDEO_CATEGORIES[0], description: '', url: '', thumbnail: '', duration: '', project: '', featured: false, published: true, order: 0, isSample: false };

function VideoEditor({ initial, projects, onClose, onSaved }) {
  const [v, setV] = useState({ ...EMPTY, ...initial, project: initial?.project?._id || initial?.project || '' });
  const [saving, setSaving] = useState(false);
  const upload = useVideoUpload();
  const fileRef = useRef(null);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e }));

  async function save(e) {
    e.preventDefault();
    if (!v.title.trim()) return toast.error('Add a video title.');
    setSaving(true);
    try {
      const body = { ...v, project: v.project || null };
      const { data } = v._id ? await api.put(`/videos/${v._id}`, body) : await api.post('/videos', body);
      toast.success('Video saved');
      onSaved(data.video);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-4 py-10">
      <form onSubmit={save} className="panel w-full max-w-2xl p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold">{v._id ? 'Edit video' : 'Add video'}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-mute hover:text-white"><X /></button>
        </div>

        <div className="mt-6 space-y-5">
          <label className="block"><span className="field-label">Title *</span><input className="field" value={v.title} onChange={set('title')} /></label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="field-label">Category</span>
              <select className="field" value={v.category} onChange={set('category')}>{VIDEO_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            </label>
            <label className="block">
              <span className="field-label">Linked project</span>
              <select className="field" value={v.project} onChange={set('project')}>
                <option value="">None</option>
                {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
              </select>
            </label>
          </div>
          <label className="block"><span className="field-label">Short description</span><textarea rows={3} className="field" value={v.description} onChange={set('description')} /></label>

          <div className="rounded-xl border border-line p-4">
            <span className="field-label">Video source</span>
            <input className="field h-11 text-sm" value={v.url} onChange={set('url')} placeholder="Paste a YouTube link, or upload an MP4 below" />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" className="btn-ghost btn-sm" onClick={() => fileRef.current?.click()} disabled={upload.uploading}>
                {upload.uploading ? `Uploading ${upload.progress}%` : <><Film size={15} /> Upload MP4 / WEBM</>}
              </button>
              {v.url && <span className="truncate text-xs text-mute">{/youtu/.test(v.url) ? 'YouTube video' : 'Uploaded video file'}</span>}
              <input
                ref={fileRef}
                type="file"
                accept="video/mp4,video/webm,video/quicktime"
                className="hidden"
                onChange={async (e) => {
                  const f = await upload.upload(e.target.files?.[0]);
                  e.target.value = '';
                  if (f) setV((x) => ({ ...x, url: f.url, publicId: f.publicId, storage: f.storage }));
                }}
              />
            </div>
            <p className="mt-2 text-xs text-mute">Tip: MP4 (H.264) at 1080p plays smoothly everywhere. Large files are best hosted on YouTube.</p>
          </div>

          <ImageField label="Thumbnail (16:9)" value={v.thumbnail} onChange={set('thumbnail')} folder="videos" />
          {!v.thumbnail && ytThumb(v.url) && <p className="-mt-3 text-xs text-mute">The YouTube thumbnail is used when this is empty.</p>}

          <div className="grid gap-5 sm:grid-cols-3">
            <label className="block"><span className="field-label">Duration</span><input className="field" value={v.duration} onChange={set('duration')} placeholder="e.g. 2:45" /></label>
            <label className="block"><span className="field-label">Order</span><input type="number" className="field" value={v.order} onChange={set('order')} /></label>
            <div className="space-y-2 pt-8 text-[15px]">
              <label className="flex items-center gap-2"><input type="checkbox" checked={v.published} onChange={set('published')} /> Published</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={v.featured} onChange={set('featured')} /> Featured</label>
              {v.isSample && <label className="flex items-center gap-2"><input type="checkbox" checked={v.isSample} onChange={set('isSample')} /> Sample</label>}
            </div>
          </div>
        </div>

        <div className="mt-8 flex justify-end gap-2">
          <button type="button" className="btn-ghost btn-sm" onClick={onClose}>Cancel</button>
          <button className="btn-primary btn-sm min-w-[120px]" disabled={saving || upload.uploading}>{saving ? <Spinner className="h-4 w-4" /> : 'Save video'}</button>
        </div>
      </form>
    </div>
  );
}

export default function VideosAdmin() {
  const [list, setList] = useState(null);
  const [projects, setProjects] = useState([]);
  const [editing, setEditing] = useState(null);

  const load = () => api.get('/videos/admin/all').then(({ data }) => setList(data.videos)).catch((e) => toast.error(errMsg(e)));
  useEffect(() => {
    load();
    api.get('/projects/admin/all').then(({ data }) => setProjects(data.projects)).catch(() => {});
  }, []);

  async function patch(v, body) {
    try {
      await api.patch(`/videos/${v._id}`, body);
      setList((l) => l.map((x) => (x._id === v._id ? { ...x, ...body } : x)));
    } catch (e) {
      toast.error(errMsg(e));
    }
  }
  async function remove(v) {
    await api.delete(`/videos/${v._id}`);
    setList((l) => l.filter((x) => x._id !== v._id));
    toast.success('Video deleted');
  }

  if (!list) return <PageLoader />;
  return (
    <>
      <AdminHeader
        title="Videos"
        intro="Walkthroughs, 3D visualizations, home tours and transformations shown on the Videos page."
        action={<button className="btn-primary btn-sm" onClick={() => setEditing({})}><Plus size={16} /> Add video</button>}
      />
      {!list.length ? (
        <Empty title="No videos yet" text="Upload an MP4 or paste a YouTube link to add your first video." action={<button className="btn-primary btn-sm" onClick={() => setEditing({})}>Add video</button>} />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((v) => {
            const thumb = v.thumbnail || ytThumb(v.url);
            return (
              <div key={v._id} className="panel overflow-hidden">
                <button className="relative block aspect-video w-full bg-card" onClick={() => setEditing(v)} aria-label={`Edit ${v.title}`}>
                  {thumb && <img src={img(thumb, 600)} alt="" className="h-full w-full object-cover" />}
                  {v.isSample && <SampleBadge className="absolute left-3 top-3" />}
                  {!v.url && <span className="absolute bottom-3 left-3 rounded-full bg-black/70 px-3 py-1 text-xs">No video attached</span>}
                </button>
                <div className="p-5">
                  <p className="text-[13px] text-brand-light">{v.category}</p>
                  <p className="mt-1 font-semibold">{v.title}</p>
                  {v.project && <p className="text-[13px] text-mute">Project: {v.project.title}</p>}
                  <div className="mt-4 flex items-center justify-between text-mute">
                    <div className="flex gap-4">
                      <button onClick={() => patch(v, { featured: !v.featured })} aria-label="Toggle featured" title="Featured"><Star size={18} className={v.featured ? 'fill-brand-light text-brand-light' : ''} /></button>
                      <button onClick={() => patch(v, { published: !v.published })} aria-label="Toggle published" className={cx('flex items-center gap-1.5 text-sm', v.published && 'text-white')}>
                        {v.published ? <Eye size={17} /> : <EyeOff size={17} />} {v.published ? 'Published' : 'Hidden'}
                      </button>
                    </div>
                    <div className="flex gap-3">
                      <button onClick={() => setEditing(v)} className="text-sm hover:text-white">Edit</button>
                      <Confirm text={`Delete "${v.title}"?`} onConfirm={() => remove(v)} className="hover:text-[#f0a8a8]"><Trash2 size={17} /></Confirm>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {editing && (
        <VideoEditor
          initial={editing}
          projects={projects}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </>
  );
}

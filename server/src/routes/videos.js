import { Router } from 'express';
import { Video, VIDEO_CATEGORIES } from '../models/index.js';
import { ah, HttpError, cleanDeep, uniqueSlug, slugify } from '../utils/helpers.js';
import { requireAdmin } from '../middleware/index.js';
import { deleteFile } from '../utils/storage.js';

const r = Router();
const YT = /^(https?:\/\/)?(www\.|m\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\//i;

/* ---------- Public ---------- */
r.get(
  '/',
  ah(async (req, res) => {
    const filter = { published: true };
    if (VIDEO_CATEGORIES.includes(req.query.category)) filter.category = req.query.category;
    if (req.query.featured === 'true') filter.featured = true;
    const limit = Math.min(Number(req.query.limit) || 100, 100);
    const videos = await Video.find(filter)
      .populate('project', 'title slug')
      .sort({ featured: -1, order: 1, createdAt: -1 })
      .limit(limit)
      .lean();
    res.json({ videos, categories: VIDEO_CATEGORIES });
  })
);

/* ---------- Admin ---------- */
r.get(
  '/admin/all',
  requireAdmin,
  ah(async (req, res) => {
    const videos = await Video.find().populate('project', 'title slug').sort({ order: 1, createdAt: -1 }).lean();
    res.json({ videos, categories: VIDEO_CATEGORIES });
  })
);

function normalize(body) {
  const b = cleanDeep(body, 5000);
  const data = {
    title: b.title,
    category: VIDEO_CATEGORIES.includes(b.category) ? b.category : 'Project Showcases',
    description: b.description,
    url: b.url || '',
    kind: YT.test(b.url || '') ? 'youtube' : 'file',
    publicId: b.publicId,
    storage: b.storage,
    thumbnail: b.thumbnail || '',
    duration: b.duration || '',
    project: b.project || null,
    featured: Boolean(b.featured),
    published: b.published !== false,
    order: Number(b.order) || 0,
    isSample: Boolean(b.isSample),
  };
  if (!data.title) throw new HttpError(400, 'Video title is required.');
  return data;
}

r.post(
  '/',
  requireAdmin,
  ah(async (req, res) => {
    const data = normalize(req.body);
    const video = await Video.create({ ...data, slug: await uniqueSlug(Video, data.title) });
    res.status(201).json({ video });
  })
);

r.put(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    const video = await Video.findById(req.params.id);
    if (!video) throw new HttpError(404, 'Video not found.');
    const data = normalize(req.body);
    if (video.url && video.url !== data.url && video.storage) await deleteFile(video);
    if (data.title !== video.title) data.slug = await uniqueSlug(Video, slugify(data.title), video._id);
    video.set(data);
    await video.save();
    res.json({ video });
  })
);

r.patch(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    const update = {};
    for (const k of ['featured', 'published']) if (k in req.body) update[k] = Boolean(req.body[k]);
    if ('order' in req.body) update.order = Number(req.body.order) || 0;
    const video = await Video.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!video) throw new HttpError(404, 'Video not found.');
    res.json({ video });
  })
);

r.delete(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    const video = await Video.findByIdAndDelete(req.params.id);
    if (video?.storage) await deleteFile(video);
    res.json({ ok: true });
  })
);

/* ---------- Public detail (last) ---------- */
r.get(
  '/:slug',
  ah(async (req, res) => {
    const video = await Video.findOne({ slug: req.params.slug, published: true }).populate('project', 'title slug coverImage').lean();
    if (!video) throw new HttpError(404, 'Video not found.');
    const more = await Video.find({ published: true, _id: { $ne: video._id } })
      .sort({ category: video.category ? 1 : 0, order: 1 })
      .limit(12)
      .lean();
    // Same category first
    more.sort((a, b) => (b.category === video.category) - (a.category === video.category));
    res.json({ video, more: more.slice(0, 6) });
  })
);

export default r;

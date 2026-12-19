import { Router } from 'express';
import { Project, Category, Video, IMAGE_TYPES, PROJECT_FILTERS } from '../models/index.js';
import { ah, HttpError, cleanDeep, uniqueSlug, slugify } from '../utils/helpers.js';
import { requireAdmin } from '../middleware/index.js';
import { deleteFile } from '../utils/storage.js';

const r = Router();

const LIST_FIELDS =
  'title slug category location year area shortDescription coverImage featured published order isSample createdAt';

/* ---------- Public ---------- */
r.get(
  '/',
  ah(async (req, res) => {
    const filter = { published: true };
    if (req.query.featured === 'true') filter.featured = true;
    if (req.query.category) {
      const cat = await Category.findOne({ slug: String(req.query.category) });
      if (!cat) return res.json({ projects: [] });
      filter.category = cat._id;
    } else if (req.query.filter && PROJECT_FILTERS[req.query.filter]) {
      const cats = await Category.find({ filters: String(req.query.filter) }).select('_id');
      filter.category = { $in: cats.map((c) => c._id) };
    }
    const limit = Math.min(Number(req.query.limit) || 100, 100);
    const projects = await Project.find(filter)
      .select(LIST_FIELDS)
      .populate('category', 'name slug')
      .sort({ order: 1, year: -1, createdAt: -1 })
      .limit(limit)
      .lean();
    res.json({ projects });
  })
);

r.get('/filters', (req, res) => res.json({ filters: PROJECT_FILTERS }));

/* ---------- Admin ---------- */
r.get(
  '/admin/all',
  requireAdmin,
  ah(async (req, res) => {
    const projects = await Project.find()
      .select(LIST_FIELDS)
      .populate('category', 'name slug')
      .sort({ order: 1, createdAt: -1 })
      .lean();
    res.json({ projects });
  })
);

r.get(
  '/admin/:id',
  requireAdmin,
  ah(async (req, res) => {
    const project = await Project.findById(req.params.id).lean();
    if (!project) throw new HttpError(404, 'Project not found.');
    res.json({ project });
  })
);

const YT = /^(https?:\/\/)?(www\.|m\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\//i;

export function normalizeVideos(list) {
  return (Array.isArray(list) ? list : [])
    .filter((v) => v && v.url)
    .map((v) => ({
      title: v.title || '',
      kind: YT.test(v.url) ? 'youtube' : 'file',
      url: v.url,
      publicId: v.publicId,
      storage: v.storage,
      poster: v.poster || '',
      label: v.label || 'Walkthrough',
    }));
}

function normalize(body) {
  const b = cleanDeep(body, 20000);
  const data = {
    title: b.title,
    category: b.category || null,
    location: b.location,
    year: b.year ? Number(b.year) : undefined,
    area: b.area,
    shortDescription: b.shortDescription,
    overview: b.overview,
    concept: b.concept,
    requirements: b.requirements,
    approach: b.approach,
    materials: b.materials,
    furniture: b.furniture,
    palette: Array.isArray(b.palette)
      ? b.palette
          .filter((c) => c && (c.name || c.hex))
          .map((c) => ({ name: c.name || '', hex: /^#[0-9a-f]{3,8}$/i.test(c.hex || '') ? c.hex : '' }))
      : [],
    coverImage: b.coverImage?.url ? b.coverImage : undefined,
    images: Array.isArray(b.images)
      ? b.images
          .filter((i) => i && i.url)
          .map((i) => ({
            url: i.url,
            publicId: i.publicId,
            storage: i.storage || 'external',
            type: IMAGE_TYPES.includes(i.type) ? i.type : 'gallery',
            caption: i.caption || '',
          }))
      : [],
    videos: normalizeVideos(b.videos),
    featured: Boolean(b.featured),
    published: b.published !== false,
    order: Number(b.order) || 0,
    isSample: Boolean(b.isSample),
  };
  if (!data.title) throw new HttpError(400, 'Project title is required.');
  if (!data.coverImage && data.images.length) data.coverImage = { url: data.images[0].url };
  return data;
}

r.post(
  '/',
  requireAdmin,
  ah(async (req, res) => {
    const data = normalize(req.body);
    data.slug = await uniqueSlug(Project, req.body.slug || data.title);
    const project = await Project.create(data);
    res.status(201).json({ project });
  })
);

r.put(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    const project = await Project.findById(req.params.id);
    if (!project) throw new HttpError(404, 'Project not found.');
    const data = normalize(req.body);

    // Remove storage for images that were taken out of the project
    const keep = new Set([data.coverImage?.url, ...data.images.map((i) => i.url), ...data.videos.map((v) => v.url)]);
    const removed = [project.coverImage, ...project.images, ...project.videos].filter((i) => i?.url && !keep.has(i.url));
    await Promise.all(removed.map((i) => deleteFile(i)));

    const wantedSlug = slugify(req.body.slug || data.title);
    data.slug = wantedSlug === project.slug ? project.slug : await uniqueSlug(Project, wantedSlug, project._id);
    project.set(data);
    await project.save();
    res.json({ project });
  })
);

r.patch(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    const allowed = ['featured', 'published', 'order'];
    const update = {};
    for (const k of allowed) if (k in req.body) update[k] = k === 'order' ? Number(req.body[k]) : Boolean(req.body[k]);
    const project = await Project.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!project) throw new HttpError(404, 'Project not found.');
    res.json({ project });
  })
);

r.delete(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    const project = await Project.findByIdAndDelete(req.params.id);
    if (!project) throw new HttpError(404, 'Project not found.');
    await Promise.all([project.coverImage, ...project.images, ...project.videos].map((i) => deleteFile(i)));
    res.json({ ok: true });
  })
);

/* ---------- Public detail (keep last so it doesn't shadow /admin routes) ---------- */
r.get(
  '/:slug',
  ah(async (req, res) => {
    const project = await Project.findOne({ slug: req.params.slug, published: true })
      .populate('category', 'name slug')
      .lean();
    if (!project) throw new HttpError(404, 'Project not found.');

    const siblings = await Project.find({ published: true })
      .select('title slug coverImage')
      .sort({ order: 1, year: -1, createdAt: -1 })
      .lean();
    const idx = siblings.findIndex((p) => p.slug === project.slug);
    const prev = siblings.length > 1 ? siblings[(idx - 1 + siblings.length) % siblings.length] : null;
    const next = siblings.length > 1 ? siblings[(idx + 1) % siblings.length] : null;

    // Related: same category first, then the most recent others
    const same = await Project.find({ published: true, category: project.category?._id, _id: { $ne: project._id } })
      .select(LIST_FIELDS).populate('category', 'name slug').sort({ order: 1 }).limit(3).lean();
    const more = same.length < 3
      ? await Project.find({ published: true, _id: { $nin: [project._id, ...same.map((x) => x._id)] } })
          .select(LIST_FIELDS).populate('category', 'name slug').sort({ featured: -1, order: 1 }).limit(3 - same.length).lean()
      : [];
    const libraryVideos = await Video.find({ project: project._id, published: true }).sort({ order: 1 }).lean();

    res.json({ project, prev, next, related: [...same, ...more], libraryVideos });
  })
);

export default r;

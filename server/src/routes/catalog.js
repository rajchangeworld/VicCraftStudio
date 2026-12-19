// Categories + Services (simple CRUD resources)
import { Router } from 'express';
import { Category, Service, Project, PROJECT_FILTERS } from '../models/index.js';
import { ah, HttpError, clean, uniqueSlug } from '../utils/helpers.js';
import { requireAdmin } from '../middleware/index.js';

/* ================= Categories ================= */
export const categories = Router();
const cleanFilters = (f) => (Array.isArray(f) ? f.filter((x) => PROJECT_FILTERS[x]) : []);

categories.get(
  '/',
  ah(async (req, res) => {
    const list = await Category.find().sort({ order: 1, name: 1 }).lean();
    res.json({ categories: list });
  })
);

categories.post(
  '/',
  requireAdmin,
  ah(async (req, res) => {
    const name = clean(req.body.name, 80);
    if (!name) throw new HttpError(400, 'Category name is required.');
    const category = await Category.create({
      name,
      slug: await uniqueSlug(Category, name),
      filters: cleanFilters(req.body.filters),
      order: Number(req.body.order) || 0,
    });
    res.status(201).json({ category });
  })
);

categories.put(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    const name = clean(req.body.name, 80);
    if (!name) throw new HttpError(400, 'Category name is required.');
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { name, filters: cleanFilters(req.body.filters), order: Number(req.body.order) || 0 },
      { new: true, runValidators: true }
    );
    if (!category) throw new HttpError(404, 'Category not found.');
    res.json({ category });
  })
);

categories.delete(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    const inUse = await Project.countDocuments({ category: req.params.id });
    if (inUse) throw new HttpError(400, `Move the ${inUse} project(s) in this category to another category first.`);
    await Category.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  })
);

/* ================= Services ================= */
export const services = Router();

services.get(
  '/',
  ah(async (req, res) => {
    const list = await Service.find({ active: true }).sort({ group: -1, order: 1 }).lean();
    res.json({ services: list });
  })
);

services.get(
  '/admin/all',
  requireAdmin,
  ah(async (req, res) => {
    const list = await Service.find().sort({ group: -1, order: 1 }).lean();
    res.json({ services: list });
  })
);

function serviceData(body) {
  const title = clean(body.title, 120);
  if (!title) throw new HttpError(400, 'Service title is required.');
  return {
    title,
    group: body.group === 'architecture' ? 'architecture' : 'interior',
    description: clean(body.description, 1500),
    deliverables: Array.isArray(body.deliverables)
      ? body.deliverables.map((d) => clean(d, 200)).filter(Boolean)
      : String(body.deliverables || '')
          .split('\n')
          .map((d) => clean(d, 200))
          .filter(Boolean),
    image: clean(body.image, 600),
    order: Number(body.order) || 0,
    active: body.active !== false,
  };
}

services.post(
  '/',
  requireAdmin,
  ah(async (req, res) => {
    const data = serviceData(req.body);
    const service = await Service.create({ ...data, slug: await uniqueSlug(Service, data.title) });
    res.status(201).json({ service });
  })
);

services.put(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    const service = await Service.findByIdAndUpdate(req.params.id, serviceData(req.body), { new: true });
    if (!service) throw new HttpError(404, 'Service not found.');
    res.json({ service });
  })
);

services.delete(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    await Service.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  })
);

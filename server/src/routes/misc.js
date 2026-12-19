// Contact messages, site settings, image uploads and dashboard stats
import { Router } from 'express';
import {
  ContactMessage,
  Inquiry,
  Project,
  Quotation,
  Video,
  getSettings,
} from '../models/index.js';
import { ah, HttpError, clean, cleanDeep, isEmail, isPhone } from '../utils/helpers.js';
import {
  requireAdmin,
  publicFormLimiter,
  antiSpam,
  imageUpload,
  verifyFileSignatures,
  videoUpload,
  verifyVideoSignature,
} from '../middleware/index.js';
import { saveFile, saveVideo } from '../utils/storage.js';
import { sendMail, layout, rows } from '../utils/mailer.js';
import { env } from '../config/env.js';

/* ================= Contact ================= */
export const contact = Router();

contact.post(
  '/',
  publicFormLimiter,
  antiSpam,
  ah(async (req, res) => {
    const data = {
      name: clean(req.body.name, 120),
      email: clean(req.body.email, 160).toLowerCase(),
      phone: clean(req.body.phone, 30),
      subject: clean(req.body.subject, 200),
      message: clean(req.body.message, 5000),
    };
    const errors = {};
    if (data.name.length < 2) errors.name = 'Enter your name.';
    if (!isEmail(data.email)) errors.email = 'Enter a valid email address.';
    if (!isPhone(data.phone)) errors.phone = 'Enter a valid phone number.';
    if (data.message.length < 10) errors.message = 'Write at least a short message (10+ characters).';
    if (Object.keys(errors).length) throw new HttpError(400, 'Please fix the highlighted fields.', errors);

    await ContactMessage.create(data);
    const settings = await getSettings();
    sendMail({
      to: env.notifyEmail || settings.contact?.email,
      replyTo: data.email,
      subject: `New message from ${data.name}${data.subject ? ` — ${data.subject}` : ''}`,
      html: layout('New contact message', rows(Object.entries(data))),
    });
    res.status(201).json({ ok: true });
  })
);

contact.get(
  '/',
  requireAdmin,
  ah(async (req, res) => {
    const messages = await ContactMessage.find().sort({ createdAt: -1 }).limit(500).lean();
    res.json({ messages });
  })
);

contact.patch(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    const message = await ContactMessage.findByIdAndUpdate(
      req.params.id,
      { read: Boolean(req.body.read) },
      { new: true }
    );
    res.json({ message });
  })
);

contact.delete(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    await ContactMessage.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  })
);

/* ================= Settings ================= */
export const settings = Router();

settings.get(
  '/',
  ah(async (req, res) => {
    const s = (await getSettings()).toObject();
    // Prices are only public when the studio chooses to show them
    if (!s.pricing?.showPrices && s.pricing?.items) {
      s.pricing.items = s.pricing.items.map(({ service, unit, status, note }) => ({ service, unit, status, note }));
    }
    s.testimonials = (s.testimonials || []).filter((t) => t.published !== false && t.text);
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ settings: s });
  })
);

settings.get(
  '/admin',
  requireAdmin,
  ah(async (req, res) => {
    res.json({ settings: await getSettings() });
  })
);

const SETTINGS_FIELDS = [
  'studioName',
  'tagline',
  'footerTagline',
  'logo',
  'hero',
  'experience',
  'about',
  'team',
  'contact',
  'social',
  'whatsappMessage',
  'testimonials',
  'pricing',
  'seo',
];

settings.put(
  '/',
  requireAdmin,
  ah(async (req, res) => {
    const s = await getSettings();
    const body = cleanDeep(req.body, 10000);
    for (const key of SETTINGS_FIELDS) if (key in body) s.set(key, body[key]);
    if (s.contact?.whatsapp) s.contact.whatsapp = String(s.contact.whatsapp).replace(/[^\d]/g, '');
    const num = (v) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v));
    if (s.pricing?.items) {
      s.pricing.items = s.pricing.items
        .filter((r) => r.service)
        .map((r) => ({ ...(r.toObject ? r.toObject() : r), startingPrice: num(r.startingPrice), maxPrice: num(r.maxPrice) }));
    }
    await s.save();
    res.json({ settings: s });
  })
);

/* ================= Uploads (admin images) ================= */
export const uploads = Router();

uploads.post(
  '/images',
  requireAdmin,
  imageUpload.array('images', 30),
  verifyFileSignatures,
  ah(async (req, res) => {
    if (!req.files?.length) throw new HttpError(400, 'Choose at least one image.');
    const folder = clean(req.query.folder, 40) || 'projects';
    const files = [];
    for (const f of req.files) {
      // eslint-disable-next-line no-await-in-loop
      files.push(await saveFile(f, { folder }));
    }
    res.status(201).json({ files });
  })
);

uploads.post(
  '/video',
  requireAdmin,
  videoUpload.single('video'),
  verifyVideoSignature,
  ah(async (req, res) => {
    const file = await saveVideo(req.file);
    res.status(201).json({ file });
  })
);

/* ================= Dashboard stats ================= */
export const stats = Router();

stats.get(
  '/',
  requireAdmin,
  ah(async (req, res) => {
    const [projects, published, featured, videos, inquiries, pending, quotesSent, accepted, unreadMessages, recent] =
      await Promise.all([
        Project.countDocuments(),
        Project.countDocuments({ published: true }),
        Project.countDocuments({ featured: true }),
        Video.countDocuments(),
        Inquiry.countDocuments(),
        Inquiry.countDocuments({ status: 'Pending' }),
        Quotation.countDocuments({ status: { $in: ['Quotation Sent', 'Accepted', 'Rejected', 'Completed'] } }),
        Inquiry.countDocuments({ status: { $in: ['Accepted', 'Completed'] } }),
        ContactMessage.countDocuments({ read: false }),
        Inquiry.find().select('inquiryId client.fullName project.type status createdAt').sort({ createdAt: -1 }).limit(6).lean(),
      ]);
    res.json({ projects, published, featured, videos, inquiries, pending, quotesSent, accepted, unreadMessages, recent });
  })
);

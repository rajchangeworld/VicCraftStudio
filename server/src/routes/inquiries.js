import { Router } from 'express';
import { Inquiry, Quotation, STATUSES, getSettings } from '../models/index.js';
import { ah, HttpError, clean, isEmail, isPhone, makeRef } from '../utils/helpers.js';
import {
  requireAdmin,
  inquiryUpload,
  verifyFileSignatures,
  publicFormLimiter,
  antiSpam,
} from '../middleware/index.js';
import { saveFile, deleteFile, privateFileLocation } from '../utils/storage.js';
import { sendMail, layout, rows } from '../utils/mailer.js';
import { env } from '../config/env.js';

const r = Router();

export const PROJECT_TYPES = ['New Interior', 'Renovation / Makeover', 'Single Room', 'Turnkey Project', 'Commercial Fit-out', 'Design Consultation', 'Other'];
export const PROPERTY_TYPES = ['Apartment', 'Villa', 'Independent House', 'Penthouse', 'Office', 'Retail / Showroom', 'Restaurant / Café', 'Hotel / Hospitality', 'Other'];
export const SERVICE_OPTIONS = [
  'Complete Interior Design',
  'Living Room Design',
  'Bedroom Design',
  'Kitchen Design',
  'Office Interior',
  'Commercial Interior',
  '3D Visualization',
  'Floor Plans',
  'Other',
];
const TIMELINES = ['Immediately', 'Within 1 Month', 'Within 3 Months', 'Flexible'];

function parseList(v) {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string') {
    try {
      const parsed = JSON.parse(v);
      return Array.isArray(parsed) ? parsed : [v];
    } catch {
      return v ? v.split(',') : [];
    }
  }
  return [];
}

/* ---------- Public: submit inquiry (multipart/form-data) ---------- */
r.post(
  '/',
  publicFormLimiter,
  inquiryUpload.array('files', 10),
  verifyFileSignatures,
  antiSpam,
  ah(async (req, res) => {
    const b = req.body;
    const errors = {};

    const client = {
      fullName: clean(b.fullName, 120),
      email: clean(b.email, 160).toLowerCase(),
      phone: clean(b.phone, 30),
      whatsapp: clean(b.whatsapp, 30),
      city: clean(b.city, 80),
      country: clean(b.country, 80),
    };
    if (client.fullName.length < 2) errors.fullName = 'Enter your full name.';
    if (!isEmail(client.email)) errors.email = 'Enter a valid email address.';
    if (!client.phone || !isPhone(client.phone)) errors.phone = 'Enter a valid phone number.';
    if (!isPhone(client.whatsapp)) errors.whatsapp = 'Enter a valid WhatsApp number.';

    const kind = b.kind === 'quote' ? 'quote' : 'project';
    const project = {
      type: clean(b.projectType, 60),
      propertyType: clean(b.propertyType, 60),
      propertySize: clean(b.propertySize, 60),
      location: clean(b.projectLocation, 160),
      rooms: clean(b.rooms, 40),
      style: clean(b.style, 80),
    };
    if (!PROJECT_TYPES.includes(project.type)) errors.projectType = 'Choose a project type.';
    if (project.propertyType && !PROPERTY_TYPES.includes(project.propertyType)) errors.propertyType = 'Choose a property type.';

    const services = parseList(b.services).map((s) => clean(s, 80)).filter((s) => SERVICE_OPTIONS.includes(s));
    if (!services.length) errors.services = 'Select at least one service.';

    const timeline = clean(b.timeline, 40);
    if (timeline && !TIMELINES.includes(timeline)) errors.timeline = 'Choose a timeline.';

    if (Object.keys(errors).length) throw new HttpError(400, 'Please fix the highlighted fields.', errors);

    const settings = await getSettings();
    const budget = clean(b.budget, 80);
    const allowedBudgets = settings.pricing?.budgetRanges || [];
    const safeBudget = !budget || allowedBudgets.includes(budget) || budget === 'Not Decided Yet' ? budget : '';

    const files = [];
    for (const f of req.files || []) {
      // eslint-disable-next-line no-await-in-loop
      files.push(await saveFile(f, { folder: 'inquiries', isPrivate: true }));
    }

    const inquiry = await Inquiry.create({
      inquiryId: makeRef(kind === 'quote' ? 'QRQ' : 'INQ'),
      kind,
      client,
      project,
      services,
      servicesOther: clean(b.servicesOther, 300),
      budget: safeBudget,
      timeline,
      details: clean(b.details, 5000),
      files,
    });

    // Notify architect + confirm to client (fire and forget)
    const notifyTo = env.notifyEmail || settings.contact?.email;
    sendMail({
      to: notifyTo,
      replyTo: client.email,
      subject: `New ${kind === 'quote' ? 'quote request' : 'project inquiry'} ${inquiry.inquiryId} — ${client.fullName}`,
      html: layout(
        `New ${kind === 'quote' ? 'quote request' : 'project inquiry'}`,
        rows([
          ['Inquiry ID', inquiry.inquiryId],
          ['Name', client.fullName],
          ['Email', client.email],
          ['Phone', client.phone],
          ['WhatsApp', client.whatsapp],
          ['City / Country', [client.city, client.country].filter(Boolean).join(', ')],
          ['Project type', project.type],
          ['Property type', project.propertyType],
          ['Property size', project.propertySize],
          ['Location', project.location],
          ['Rooms', project.rooms],
          ['Preferred style', project.style],
          ['Services', services],
          ['Budget', safeBudget],
          ['Timeline', timeline],
          ['Files', `${files.length} attached`],
          ['Details', inquiry.details],
        ]) + `<p style="margin-top:24px"><a style="color:#fff" href="${env.clientUrl}/admin/inquiries/${inquiry._id}">Open in dashboard</a></p>`
      ),
    });
    sendMail({
      to: client.email,
      subject: `We received your inquiry — ${inquiry.inquiryId} | ${settings.studioName}`,
      html: layout(
        'Thank you for your inquiry',
        `<p>Hi ${clean(client.fullName)},</p><p>Thank you for reaching out. Your project details have been received and your reference number is <strong style="color:#fff">${inquiry.inquiryId}</strong>. Our design team will review your requirements and get in touch.</p><p>— ${clean(settings.studioName)}</p>`
      ),
    });

    res.status(201).json({ inquiryId: inquiry.inquiryId, createdAt: inquiry.createdAt });
  })
);

/* ---------- Admin ---------- */
r.get(
  '/',
  requireAdmin,
  ah(async (req, res) => {
    const filter = {};
    if (req.query.status && STATUSES.includes(req.query.status)) filter.status = req.query.status;
    if (req.query.kind) filter.kind = req.query.kind;
    if (req.query.q) {
      const q = String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 80);
      filter.$or = [
        { inquiryId: new RegExp(q, 'i') },
        { 'client.fullName': new RegExp(q, 'i') },
        { 'client.email': new RegExp(q, 'i') },
        { 'client.city': new RegExp(q, 'i') },
      ];
    }
    const inquiries = await Inquiry.find(filter)
      .select('inquiryId kind client project.type project.propertyType services budget timeline status createdAt files')
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();
    res.json({ inquiries });
  })
);

r.get(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    const inquiry = await Inquiry.findById(req.params.id).lean();
    if (!inquiry) throw new HttpError(404, 'Inquiry not found.');
    const quotations = await Quotation.find({ inquiry: inquiry._id })
      .select('quoteNumber title total currency status sentAt createdAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ inquiry, quotations });
  })
);

r.patch(
  '/:id/status',
  requireAdmin,
  ah(async (req, res) => {
    if (!STATUSES.includes(req.body.status)) throw new HttpError(400, 'Unknown status.');
    const inquiry = await Inquiry.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (!inquiry) throw new HttpError(404, 'Inquiry not found.');
    res.json({ inquiry });
  })
);

r.post(
  '/:id/notes',
  requireAdmin,
  ah(async (req, res) => {
    const text = clean(req.body.text, 3000);
    if (!text) throw new HttpError(400, 'Write a note first.');
    const inquiry = await Inquiry.findByIdAndUpdate(
      req.params.id,
      { $push: { notes: { text } } },
      { new: true }
    );
    if (!inquiry) throw new HttpError(404, 'Inquiry not found.');
    res.json({ notes: inquiry.notes });
  })
);

r.delete(
  '/:id/notes/:noteId',
  requireAdmin,
  ah(async (req, res) => {
    const inquiry = await Inquiry.findByIdAndUpdate(
      req.params.id,
      { $pull: { notes: { _id: req.params.noteId } } },
      { new: true }
    );
    res.json({ notes: inquiry?.notes || [] });
  })
);

r.get(
  '/:id/files/:fileId',
  requireAdmin,
  ah(async (req, res) => {
    const inquiry = await Inquiry.findById(req.params.id);
    const file = inquiry?.files.id(req.params.fileId);
    if (!file) throw new HttpError(404, 'File not found.');
    const loc = privateFileLocation(file);
    if (loc.redirect) return res.redirect(loc.redirect);
    res.download(loc.localPath, file.name || 'attachment');
  })
);

r.delete(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    const inquiry = await Inquiry.findByIdAndDelete(req.params.id);
    if (!inquiry) throw new HttpError(404, 'Inquiry not found.');
    await Promise.all(inquiry.files.map((f) => deleteFile(f)));
    res.json({ ok: true });
  })
);

export default r;

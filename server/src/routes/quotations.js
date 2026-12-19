import { Router } from 'express';
import { Quotation, Inquiry, STATUSES, getSettings } from '../models/index.js';
import { ah, HttpError, clean, isEmail, makeRef, randomToken, escapeHtml } from '../utils/helpers.js';
import { requireAdmin, publicFormLimiter } from '../middleware/index.js';
import { sendMail, layout } from '../utils/mailer.js';
import { env } from '../config/env.js';

const r = Router();

function money(n, currency) {
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(n || 0);
  } catch {
    return `${currency} ${Number(n || 0).toFixed(2)}`;
  }
}

function quoteData(b) {
  const data = {
    inquiry: b.inquiry || undefined,
    clientName: clean(b.clientName, 120),
    clientEmail: clean(b.clientEmail, 160).toLowerCase(),
    clientPhone: clean(b.clientPhone, 30),
    title: clean(b.title, 200),
    description: clean(b.description, 5000),
    items: (Array.isArray(b.items) ? b.items : [])
      .map((it) => ({
        service: clean(it.service, 160),
        description: clean(it.description, 1000),
        quantity: Math.max(0, Number(it.quantity) || 0),
        unitPrice: Math.max(0, Number(it.unitPrice) || 0),
      }))
      .filter((it) => it.service),
    currency: clean(b.currency, 5).toUpperCase() || 'INR',
    discount: Math.max(0, Number(b.discount) || 0),
    taxPercent: Math.min(100, Math.max(0, Number(b.taxPercent) || 0)),
    negotiable: b.negotiable !== false,
    deliveryTimeline: clean(b.deliveryTimeline, 200),
    validUntil: b.validUntil ? new Date(b.validUntil) : undefined,
    terms: clean(b.terms, 5000),
  };
  if (!data.clientName) throw new HttpError(400, 'Client name is required.');
  if (!isEmail(data.clientEmail)) throw new HttpError(400, 'A valid client email is required.');
  if (!data.title) throw new HttpError(400, 'Quotation title is required.');
  if (!data.items.length) throw new HttpError(400, 'Add at least one service line.');
  return data;
}

/* ---------- Admin ---------- */
r.get(
  '/',
  requireAdmin,
  ah(async (req, res) => {
    const filter = {};
    if (STATUSES.includes(req.query.status)) filter.status = req.query.status;
    const quotations = await Quotation.find(filter)
      .populate('inquiry', 'inquiryId')
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();
    res.json({ quotations });
  })
);

r.get(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    const quotation = await Quotation.findById(req.params.id).populate('inquiry').lean();
    if (!quotation) throw new HttpError(404, 'Quotation not found.');
    res.json({ quotation });
  })
);

r.post(
  '/',
  requireAdmin,
  ah(async (req, res) => {
    const data = quoteData(req.body);
    const quotation = await Quotation.create({
      ...data,
      quoteNumber: makeRef('QT'),
      token: randomToken(),
      status: 'Pending',
    });
    if (data.inquiry) await Inquiry.findByIdAndUpdate(data.inquiry, { status: 'Under Review' });
    res.status(201).json({ quotation });
  })
);

r.put(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) throw new HttpError(404, 'Quotation not found.');
    quotation.set(quoteData(req.body));
    await quotation.save(); // recompute totals
    res.json({ quotation });
  })
);

r.patch(
  '/:id/status',
  requireAdmin,
  ah(async (req, res) => {
    if (!STATUSES.includes(req.body.status)) throw new HttpError(400, 'Unknown status.');
    const quotation = await Quotation.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (!quotation) throw new HttpError(404, 'Quotation not found.');
    if (quotation.inquiry) await Inquiry.findByIdAndUpdate(quotation.inquiry, { status: req.body.status });
    res.json({ quotation });
  })
);

r.post(
  '/:id/send',
  requireAdmin,
  ah(async (req, res) => {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) throw new HttpError(404, 'Quotation not found.');
    const settings = await getSettings();
    const link = `${env.clientUrl}/quote/${quotation.token}`;

    const lines = quotation.items
      .map(
        (it) =>
          `<tr><td style="padding:8px 0;border-bottom:1px solid #303030">${escapeHtml(it.service)}<br><span style="color:#A3A3A3;font-size:12px">${escapeHtml(
            it.description || ''
          )}</span></td><td align="right" style="padding:8px 0;border-bottom:1px solid #303030">${money(
            it.quantity * it.unitPrice,
            quotation.currency
          )}</td></tr>`
      )
      .join('');

    await sendMail({
      to: quotation.clientEmail,
      replyTo: settings.contact?.email,
      subject: `Quotation ${quotation.quoteNumber} — ${quotation.title}`,
      html: layout(
        `Quotation ${quotation.quoteNumber}`,
        `<p>Hi ${escapeHtml(quotation.clientName)},</p>
         <p>Here is the quotation for <strong style="color:#fff">${escapeHtml(quotation.title)}</strong>.</p>
         <table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;margin:16px 0">${lines}
         <tr><td style="padding-top:12px;color:#fff"><strong>Total</strong></td><td align="right" style="padding-top:12px;color:#fff"><strong>${money(
           quotation.total,
           quotation.currency
         )}</strong></td></tr></table>
         ${quotation.negotiable ? '<p>This quotation is open for discussion — reply or message us on WhatsApp if you would like to adjust the scope or budget.</p>' : ''}
         ${quotation.deliveryTimeline ? `<p>Estimated timeline: ${escapeHtml(quotation.deliveryTimeline)}</p>` : ''}
         <p style="margin:28px 0"><a href="${link}" style="background:#fff;color:#0A0A0A;padding:12px 22px;text-decoration:none;display:inline-block">View and respond to quotation</a></p>
         <p>— ${escapeHtml(settings.studioName)}</p>`
      ),
    });

    quotation.status = 'Quotation Sent';
    quotation.sentAt = new Date();
    await quotation.save();
    if (quotation.inquiry) await Inquiry.findByIdAndUpdate(quotation.inquiry, { status: 'Quotation Sent' });
    res.json({ quotation, link });
  })
);

r.delete(
  '/:id',
  requireAdmin,
  ah(async (req, res) => {
    await Quotation.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  })
);

/* ---------- Public: client views & responds with secret link ---------- */
r.get(
  '/view/:token',
  ah(async (req, res) => {
    const q = await Quotation.findOne({ token: req.params.token })
      .select('-token -inquiry -clientResponseNote')
      .lean();
    if (!q) throw new HttpError(404, 'This quotation link is invalid or has been withdrawn.');
    res.json({ quotation: q });
  })
);

r.post(
  '/view/:token/respond',
  publicFormLimiter,
  ah(async (req, res) => {
    const decision = req.body.decision === 'Accepted' ? 'Accepted' : req.body.decision === 'Rejected' ? 'Rejected' : null;
    if (!decision) throw new HttpError(400, 'Choose accept or decline.');
    const q = await Quotation.findOne({ token: req.params.token });
    if (!q) throw new HttpError(404, 'This quotation link is invalid.');
    if (['Accepted', 'Rejected', 'Completed'].includes(q.status))
      throw new HttpError(400, `This quotation is already marked as ${q.status}.`);
    if (q.validUntil && q.validUntil < new Date()) throw new HttpError(400, 'This quotation has expired. Please ask for an updated one.');

    q.status = decision;
    q.respondedAt = new Date();
    q.clientResponseNote = clean(req.body.note, 2000);
    await q.save();
    if (q.inquiry) await Inquiry.findByIdAndUpdate(q.inquiry, { status: decision });

    const settings = await getSettings();
    sendMail({
      to: env.notifyEmail || settings.contact?.email,
      subject: `Quotation ${q.quoteNumber} ${decision.toLowerCase()} by ${q.clientName}`,
      html: layout(
        `Quotation ${decision}`,
        `<p>${escapeHtml(q.clientName)} ${decision.toLowerCase()} quotation ${q.quoteNumber} (${money(q.total, q.currency)}).</p>${
          q.clientResponseNote ? `<p>Note: ${escapeHtml(q.clientResponseNote)}</p>` : ''
        }`
      ),
    });
    res.json({ status: q.status });
  })
);

export default r;

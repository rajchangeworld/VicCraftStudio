import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Admin } from '../models/index.js';
import { ah, HttpError, isEmail } from '../utils/helpers.js';
import { AUTH_COOKIE, loginLimiter, requireAdmin } from '../middleware/index.js';

const r = Router();

const cookieOpts = {
  httpOnly: true,
  sameSite: 'strict',
  secure: env.isProd,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

r.post(
  '/login',
  loginLimiter,
  ah(async (req, res) => {
    const email = String(req.body.email || '').toLowerCase().trim();
    const password = String(req.body.password || '');
    if (!isEmail(email) || !password) throw new HttpError(400, 'Enter your email and password.');

    const admin = await Admin.findOne({ email }).select('+passwordHash');
    const ok = admin && (await bcrypt.compare(password, admin.passwordHash));
    if (!ok) throw new HttpError(401, 'Email or password is incorrect.');

    admin.lastLoginAt = new Date();
    await admin.save();

    const token = jwt.sign({ sub: admin._id.toString() }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
    res.cookie(AUTH_COOKIE, token, cookieOpts);
    res.json({ admin: { id: admin._id, name: admin.name, email: admin.email } });
  })
);

r.post('/logout', (req, res) => {
  res.clearCookie(AUTH_COOKIE, { ...cookieOpts, maxAge: undefined });
  res.json({ ok: true });
});

r.get(
  '/me',
  requireAdmin,
  ah(async (req, res) => {
    res.json({ admin: { id: req.admin._id, name: req.admin.name, email: req.admin.email } });
  })
);

r.put(
  '/password',
  requireAdmin,
  ah(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 8)
      throw new HttpError(400, 'New password must be at least 8 characters.');
    const admin = await Admin.findById(req.admin._id).select('+passwordHash');
    if (!(await bcrypt.compare(String(currentPassword || ''), admin.passwordHash)))
      throw new HttpError(400, 'Current password is incorrect.');
    admin.passwordHash = await bcrypt.hash(String(newPassword), 12);
    await admin.save();
    res.json({ ok: true });
  })
);

export default r;

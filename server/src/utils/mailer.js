import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { escapeHtml } from './helpers.js';

let transporter = null;
if (env.smtp.host) {
  transporter = nodemailer.createTransport({
    host: env.smtp.host,
    port: env.smtp.port,
    secure: env.smtp.secure,
    auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
  });
}

export async function sendMail({ to, subject, html, replyTo }) {
  if (!to) return;
  if (!transporter) {
    console.log(`\n[mail:console] To: ${to}\nSubject: ${subject}\n(Configure SMTP_* in .env to send real emails)\n`);
    return;
  }
  try {
    await transporter.sendMail({ from: env.smtp.from, to, subject, html, replyTo });
  } catch (err) {
    // Email failure must never break the request that triggered it.
    console.error('Email send failed:', err.message);
  }
}

export function layout(title, bodyHtml) {
  return `<!doctype html><html><body style="margin:0;background:#0A0A0A;font-family:Arial,Helvetica,sans-serif;color:#fff">
  <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
  <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#151515;border:1px solid #303030">
  <tr><td style="padding:28px 32px;border-bottom:1px solid #303030;font-size:18px;letter-spacing:.5px">${escapeHtml(title)}</td></tr>
  <tr><td style="padding:28px 32px;font-size:14px;line-height:1.7;color:#d4d4d4">${bodyHtml}</td></tr>
  </table></td></tr></table></body></html>`;
}

export function rows(pairs) {
  return `<table cellpadding="6" cellspacing="0" style="width:100%;font-size:14px">${pairs
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(
      ([k, v]) =>
        `<tr><td style="color:#A3A3A3;width:40%;vertical-align:top">${escapeHtml(k)}</td><td style="color:#fff">${escapeHtml(
          Array.isArray(v) ? v.join(', ') : v
        )}</td></tr>`
    )
    .join('')}</table>`;
}

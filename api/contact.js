/* ================================================================
   POST /api/contact  —  Vercel serverless function
   Validates the contact form payload and sends it via Nodemailer.
   ================================================================ */

import { validate, sendContactMail } from '../lib/mailer.js';

/* ── Rate limit ───────────────────────────────────────────────────
   Per-instance and in-memory: a warm Vercel instance remembers,
   a cold one does not. Enough to stop a casual flood, not a
   determined one. For hard limits put Vercel Firewall or Upstash
   Redis in front.
   ----------------------------------------------------------------- */
const WINDOW_MS = 10 * 60 * 1000;   // 10 minutes
const MAX_PER_WINDOW = 4;
const hits = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const log = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);

  if (log.length >= MAX_PER_WINDOW) {
    hits.set(ip, log);
    return true;
  }

  log.push(now);
  hits.set(ip, log);

  // Keep the map from growing without bound on a long-lived instance.
  if (hits.size > 500) {
    for (const [key, stamps] of hits) {
      if (!stamps.length || now - stamps[stamps.length - 1] > WINDOW_MS) hits.delete(key);
    }
  }

  return false;
}

function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  return req.headers['x-real-ip'] || 'unknown';
}

/* ── CORS ─────────────────────────────────────────────────────────
   ALLOWED_ORIGIN accepts a comma-separated list. Unset means the
   function only answers same-origin requests, which is what you
   want once the site and the function share a Vercel domain.
   ----------------------------------------------------------------- */
function applyCors(req, res) {
  const allowed = (process.env.ALLOWED_ORIGIN || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  const origin = req.headers.origin;

  if (origin && allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }

  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
}

/* ── Handler ──────────────────────────────────────────────────── */
export default async function handler(req, res) {
  applyCors(req, res);

  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(405).json({ ok: false, error: 'Method not allowed.' });
  }

  const body = typeof req.body === 'string'
    ? safeParse(req.body)
    : (req.body || {});

  if (!body) return res.status(400).json({ ok: false, error: 'Malformed JSON body.' });

  /* Honeypot — real users never fill a hidden field. Answer 200 so
     the bot believes it succeeded and does not retry. */
  if (body.company) {
    return res.status(200).json({ ok: true });
  }

  /* Time trap — a form submitted in under 3 seconds is automated. */
  const elapsed = Number(body.elapsed);
  if (Number.isFinite(elapsed) && elapsed > 0 && elapsed < 3000) {
    return res.status(200).json({ ok: true });
  }

  const ip = clientIp(req);
  if (rateLimited(ip)) {
    return res.status(429).json({
      ok: false,
      error: 'Too many messages from this address. Try again in a few minutes.',
    });
  }

  const result = validate(body);
  if (!result.ok) {
    return res.status(422).json({ ok: false, errors: result.errors });
  }

  try {
    await sendContactMail(result.data, { ip });
    return res.status(200).json({ ok: true });
  } catch (err) {
    // Log the real reason server-side; never leak SMTP detail to the client.
    console.error('[contact] send failed:', err);
    return res.status(502).json({
      ok: false,
      error: 'Could not send the message right now. Please email me directly.',
    });
  }
}

function safeParse(str) {
  try { return JSON.parse(str); } catch { return null; }
}

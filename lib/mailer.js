/* ================================================================
   MAILER — validation, templates, send logic
   Used by api/contact.js (Vercel serverless function).

   One submission sends two emails:
     1. Notification  -> the site owner   (must succeed)
     2. Confirmation  -> the visitor      (best effort)
   ================================================================ */

import nodemailer from 'nodemailer';

/* ── Limits ──────────────────────────────────────────────────── */
export const LIMITS = {
  name: 80,
  email: 160,
  subject: 120,
  message: 4000,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

/* ── HTML escape — never interpolate raw user input into markup ── */
function esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* Escaped, with newlines turned into <br> for the quoted message block */
function escMultiline(str = '') {
  return esc(str).replace(/\r?\n/g, '<br>');
}

/* ── Strip CR/LF — blocks header injection via name/subject ───── */
function oneLine(str = '') {
  return String(str).replace(/[\r\n]+/g, ' ').trim();
}

/**
 * Validate an incoming contact payload.
 * @returns {{ ok: true, data: object } | { ok: false, errors: object }}
 */
export function validate(body = {}) {
  const errors = {};

  const name = oneLine(body.name).slice(0, LIMITS.name + 1);
  const email = oneLine(body.email).slice(0, LIMITS.email + 1);
  const subject = oneLine(body.subject).slice(0, LIMITS.subject + 1);
  const message = String(body.message ?? '').trim();

  if (!name) errors.name = 'Name is required.';
  else if (name.length > LIMITS.name) errors.name = `Name must be under ${LIMITS.name} characters.`;

  if (!email) errors.email = 'Email is required.';
  else if (email.length > LIMITS.email) errors.email = 'Email is too long.';
  else if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';

  if (subject.length > LIMITS.subject) errors.subject = 'Subject is too long.';

  if (!message) errors.message = 'Message is required.';
  else if (message.length < 10) errors.message = 'Message must be at least 10 characters.';
  else if (message.length > LIMITS.message) errors.message = `Message must be under ${LIMITS.message} characters.`;

  if (Object.keys(errors).length) return { ok: false, errors };

  return {
    ok: true,
    data: { name, email, subject: subject || 'New portfolio enquiry', message },
  };
}

/* ── Transport — created once per warm serverless instance ────── */
let cachedTransport = null;

export function getTransport() {
  if (cachedTransport) return cachedTransport;

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error('SMTP is not configured. Set SMTP_HOST, SMTP_USER and SMTP_PASS.');
  }

  const port = Number(SMTP_PORT) || 587;

  cachedTransport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  return cachedTransport;
}

/* ================================================================
   TEMPLATES
   Table-based and fully inline-styled: Outlook and Gmail strip
   <style> blocks and ignore flex/grid. No images, so nothing breaks
   when a client blocks remote content.
   ================================================================ */

const BRAND = {
  bg: '#0f0f0f',
  panel: '#161616',
  line: 'rgba(255,255,255,0.10)',
  text: '#ffffff',
  dim: 'rgba(255,255,255,0.62)',
  faint: 'rgba(255,255,255,0.38)',
  pink: '#ff1e82',
  pink2: '#ff5ec3',
  font: "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif",
};

/* Hidden one-liner that becomes the inbox preview text */
function preheader(text) {
  return `<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${esc(text)}</div>`;
}

/* Outer scaffold shared by both emails */
function shell({ title, preview, body }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<title>${esc(title)}</title>
</head>
<body style="margin:0;padding:0;background:#0a0a0a;">
${preheader(preview)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0a0a0a;padding:28px 12px;">
  <tr>
    <td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"
             style="width:100%;max-width:600px;background:${BRAND.bg};border-radius:16px;overflow:hidden;font-family:${BRAND.font};">
        ${body}
      </table>
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
        <tr><td align="center" style="padding:18px 8px 4px;font-family:${BRAND.font};font-size:11px;color:rgba(255,255,255,0.22);">
          Sent from the contact form at rahul.dev
        </td></tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

/* Gradient header bar used at the top of both emails */
function header(kicker, heading) {
  return `
<tr>
  <td style="padding:0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
           style="background:${BRAND.pink};background-image:linear-gradient(135deg,${BRAND.pink} 0%,${BRAND.pink2} 100%);">
      <tr>
        <td style="padding:26px 32px;">
          <div style="font-family:${BRAND.font};font-size:11px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:rgba(255,255,255,.82);">${esc(kicker)}</div>
          <div style="font-family:${BRAND.font};font-size:23px;font-weight:700;letter-spacing:-.02em;color:#ffffff;padding-top:7px;">${esc(heading)}</div>
        </td>
      </tr>
    </table>
  </td>
</tr>`;
}

/* The visitor's own words, quoted back to them */
function quoteBlock(subject, message) {
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
       style="background:${BRAND.panel};border:1px solid ${BRAND.line};border-radius:12px;">
  <tr>
    <td style="padding:18px 20px;">
      <div style="font-family:${BRAND.font};font-size:10px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${BRAND.faint};">Subject</div>
      <div style="font-family:${BRAND.font};font-size:14px;font-weight:600;color:${BRAND.text};padding:5px 0 14px;">${esc(subject)}</div>
      <div style="font-family:${BRAND.font};font-size:10px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${BRAND.faint};">Message</div>
      <div style="font-family:${BRAND.font};font-size:14px;line-height:1.65;color:${BRAND.dim};padding-top:5px;">${escMultiline(message)}</div>
    </td>
  </tr>
</table>`;
}

/* ── 1. Notification to the owner ─────────────────────────────── */
function ownerEmail({ name, email, subject, message, site, receivedAt, ip }) {
  const row = (label, value) => `
    <tr>
      <td style="padding:7px 0;font-family:${BRAND.font};font-size:13px;color:${BRAND.faint};width:84px;vertical-align:top;">${esc(label)}</td>
      <td style="padding:7px 0;font-family:${BRAND.font};font-size:14px;color:${BRAND.text};">${value}</td>
    </tr>`;

  const html = shell({
    title: `New enquiry from ${name}`,
    preview: `${name} — ${subject}`,
    body: `
${header(site, 'New contact enquiry')}
<tr>
  <td style="padding:26px 32px 8px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      ${row('From', esc(name))}
      ${row('Email', `<a href="mailto:${esc(email)}" style="color:${BRAND.pink2};text-decoration:none;">${esc(email)}</a>`)}
      ${row('Received', esc(receivedAt))}
      ${ip ? row('IP', esc(ip)) : ''}
    </table>
  </td>
</tr>
<tr><td style="padding:14px 32px 0;">${quoteBlock(subject, message)}</td></tr>
<tr>
  <td style="padding:22px 32px 30px;">
    <a href="mailto:${esc(email)}?subject=${encodeURIComponent('Re: ' + subject)}"
       style="display:inline-block;background:${BRAND.pink};color:#ffffff;font-family:${BRAND.font};font-size:14px;font-weight:600;text-decoration:none;padding:13px 26px;border-radius:100px;">
      Reply to ${esc(name.split(' ')[0])} &rarr;
    </a>
  </td>
</tr>`,
  });

  const text = [
    `New message from the ${site} contact form`,
    '',
    `Name:     ${name}`,
    `Email:    ${email}`,
    `Subject:  ${subject}`,
    `Received: ${receivedAt}`,
    ip ? `IP:       ${ip}` : null,
    '',
    '---',
    '',
    message,
  ].filter(Boolean).join('\n');

  return { html, text };
}

/* ── 2. Confirmation to the visitor ───────────────────────────── */
function visitorEmail({ name, subject, message, site, ownerEmailAddress, siteUrl, githubUrl }) {
  const firstName = name.split(/\s+/)[0];

  const html = shell({
    title: 'Thanks for getting in touch',
    preview: `Got your message, ${firstName} — I'll reply within a day.`,
    body: `
${header(site, `Thanks, ${firstName}.`)}
<tr>
  <td style="padding:28px 32px 0;">
    <div style="font-family:${BRAND.font};font-size:16px;line-height:1.65;color:${BRAND.text};">
      Your message reached me — this is just a quick note so you know it didn't vanish.
    </div>
    <div style="font-family:${BRAND.font};font-size:15px;line-height:1.7;color:${BRAND.dim};padding-top:14px;">
      I read every message myself and normally reply within one working day.
      If it's urgent, just reply straight to this email and it lands in the same inbox.
    </div>
  </td>
</tr>
<tr>
  <td style="padding:24px 32px 0;">
    <div style="font-family:${BRAND.font};font-size:10px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${BRAND.faint};padding-bottom:10px;">A copy of what you sent</div>
    ${quoteBlock(subject, message)}
  </td>
</tr>
<tr>
  <td style="padding:26px 32px 0;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
      <tr>
        <td style="padding-right:10px;">
          <a href="${esc(siteUrl)}" style="display:inline-block;background:${BRAND.pink};color:#ffffff;font-family:${BRAND.font};font-size:14px;font-weight:600;text-decoration:none;padding:13px 26px;border-radius:100px;">View my work &rarr;</a>
        </td>
        <td>
          <a href="${esc(githubUrl)}" style="display:inline-block;border:1px solid ${BRAND.line};color:${BRAND.text};font-family:${BRAND.font};font-size:14px;font-weight:600;text-decoration:none;padding:12px 24px;border-radius:100px;">GitHub</a>
        </td>
      </tr>
    </table>
  </td>
</tr>
<tr>
  <td style="padding:28px 32px 0;">
    <div style="height:1px;background:${BRAND.line};font-size:0;line-height:0;">&nbsp;</div>
  </td>
</tr>
<tr>
  <td style="padding:20px 32px 30px;">
    <div style="font-family:${BRAND.font};font-size:15px;font-weight:700;color:${BRAND.text};">Rahul M</div>
    <div style="font-family:${BRAND.font};font-size:13px;color:${BRAND.dim};padding-top:3px;">Software Engineer &middot; Full-stack, DevOps &amp; AI</div>
    <div style="font-family:${BRAND.font};font-size:13px;padding-top:7px;">
      <a href="mailto:${esc(ownerEmailAddress)}" style="color:${BRAND.pink2};text-decoration:none;">${esc(ownerEmailAddress)}</a>
    </div>
    <div style="font-family:${BRAND.font};font-size:11px;line-height:1.6;color:rgba(255,255,255,0.26);padding-top:16px;">
      Automated confirmation — you're getting this because this address was used
      on the contact form at ${esc(siteUrl)}. Replies come straight to me.
    </div>
  </td>
</tr>`,
  });

  const text = [
    `Thanks, ${firstName}.`,
    '',
    "Your message reached me — this is just a quick note so you know it didn't vanish.",
    'I read every message myself and normally reply within one working day.',
    'If it is urgent, reply straight to this email and it lands in the same inbox.',
    '',
    '--- A copy of what you sent ---',
    '',
    `Subject: ${subject}`,
    '',
    message,
    '',
    '---',
    '',
    'Rahul M',
    'Software Engineer · Full-stack, DevOps & AI',
    ownerEmailAddress,
    siteUrl,
    '',
    `Automated confirmation sent because this address was used on the contact form at ${siteUrl}.`,
  ].join('\n');

  return { html, text };
}

/* ================================================================
   SEND
   ================================================================ */
export async function sendContactMail({ name, email, subject, message }, meta = {}) {
  const transport = getTransport();

  const to = process.env.TO_EMAIL || process.env.SMTP_USER;
  const from = process.env.FROM_EMAIL || process.env.SMTP_USER;
  const site = process.env.SITE_NAME || 'Portfolio';
  const siteUrl = process.env.SITE_URL || 'https://github.com/rahulm0598';
  const githubUrl = process.env.GITHUB_URL || 'https://github.com/rahulm0598?tab=repositories';

  const receivedAt = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const safeName = name.replace(/"/g, '');

  /* 1. Notification to the owner — this one has to land. */
  const owner = ownerEmail({ name, email, subject, message, site, receivedAt, ip: meta.ip });

  const result = await transport.sendMail({
    from: `"${safeName} via ${site}" <${from}>`,
    to,
    replyTo: `"${safeName}" <${email}>`,
    subject: `[Portfolio] ${subject}`,
    text: owner.text,
    html: owner.html,
  });

  /* 2. Confirmation to the visitor — best effort.
     Skipped when the sender is the owner's own address, which would
     otherwise bounce a message back and forth with itself. */
  if (email.toLowerCase() !== String(to).toLowerCase()) {
    const visitor = visitorEmail({
      name, subject, message, site,
      ownerEmailAddress: to,
      siteUrl,
      githubUrl,
    });

    try {
      await transport.sendMail({
        from: `"Rahul M" <${from}>`,
        to: `"${safeName}" <${email}>`,
        replyTo: to,
        subject: 'Thanks for getting in touch — Rahul M',
        text: visitor.text,
        html: visitor.html,
        headers: {
          /* Tells other autoresponders not to answer this, which is what
             stops two robots emailing each other forever. */
          'Auto-Submitted': 'auto-replied',
          'X-Auto-Response-Suppress': 'All',
        },
      });
    } catch (err) {
      // A failed courtesy email must not fail the submission.
      console.error('[contact] confirmation to visitor failed:', err);
    }
  }

  return result;
}

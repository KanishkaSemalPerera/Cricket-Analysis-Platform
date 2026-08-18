const nodemailer = require('nodemailer');

let transporter = null;

const PLACEHOLDER_VALUES = ['', 'your_smtp_user@example.com', 'your_smtp_app_password'];

function isSmtpConfigured() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return false;
  if (PLACEHOLDER_VALUES.includes(SMTP_USER) || PLACEHOLDER_VALUES.includes(SMTP_PASS)) return false;
  return true;
}

function getTransporter() {
  if (transporter) return transporter;
  if (!isSmtpConfigured()) {
    console.warn('[email] SMTP not configured — invite emails will be logged, not sent');
    return null;
  }
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

async function sendInviteEmail({ to, inviteLink, teamName, purpose = 'admin-invite', playerName }) {
  const isPlayer = purpose === 'player-invite';
  const heading = isPlayer ? 'Claim your player profile' : "You've been invited as Team Analyst";
  const body = isPlayer
    ? `A profile has been set up for <strong style="color:#F1F5F9;">${playerName}</strong> on <strong style="color:#F1F5F9;">${teamName}</strong>. Set a password to view your own match history and career stats any time.`
    : `You've been invited to manage live analysis for <strong style="color:#F1F5F9;">${teamName}</strong>.`;
  const subject = isPlayer ? `Claim your player profile — ${teamName}` : `Team Analyst Invitation — ${teamName}`;

  const html = `
    <div style="background:#0A0E17;padding:32px;font-family:Arial,sans-serif;color:#F1F5F9;">
      <div style="max-width:480px;margin:0 auto;background:#111827;border-radius:12px;padding:32px;border:1px solid #1f2937;">
        <p style="color:#22D3EE;letter-spacing:2px;font-size:12px;text-transform:uppercase;margin:0 0 8px;">Cricket Analysis Platform</p>
        <h1 style="font-size:22px;margin:0 0 16px;">${heading}</h1>
        <p style="color:#94a3b8;font-size:14px;line-height:1.6;">
          ${body}
          This link expires in ${process.env.INVITE_TOKEN_EXPIRY_HOURS || 48} hours.
        </p>
        <a href="${inviteLink}" style="display:inline-block;margin-top:20px;background:#22D3EE;color:#0A0E17;font-weight:bold;padding:12px 24px;border-radius:8px;text-decoration:none;">
          Accept Invitation
        </a>
        <p style="color:#64748B;font-size:12px;margin-top:24px;word-break:break-all;">${inviteLink}</p>
      </div>
    </div>`;

  const t = getTransporter();
  if (!t) {
    console.log(`[email:dev] invite for ${to} -> ${inviteLink}`);
    return { delivered: false, devLink: inviteLink };
  }

  try {
    await t.sendMail({
      from: process.env.SMTP_FROM || 'Cricket Analysis Platform <no-reply@cricketanalysis.local>',
      to,
      subject,
      html,
    });
    return { delivered: true };
  } catch (err) {
    // Never let a broken SMTP config take down invite creation — the link is
    // still valid and shown in the UI even if the email itself fails to send.
    console.error('[email] send failed, falling back to link-only:', err.message);
    return { delivered: false, devLink: inviteLink, error: err.message };
  }
}

module.exports = { sendInviteEmail };

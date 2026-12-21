// apps/web/lib/email.ts
// Transactional email via Resend's HTTP API (https://resend.com). No SDK needed.
// In development without RESEND_API_KEY, emails are logged to the server console instead.
import { BRAND } from "@/lib/brand";

type Email = { to: string; subject: string; html: string; text: string };

export async function sendEmail(email: Email) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || `${BRAND.name} <onboarding@resend.dev>`;

  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email is not configured (RESEND_API_KEY)");
    }
    console.log(`\n[DEV EMAIL] to=${email.to}\nsubject=${email.subject}\n${email.text}\n`);
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [email.to],
      subject: email.subject,
      html: email.html,
      text: email.text,
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Email send failed (${res.status}) ${body.slice(0, 200)}`);
  }
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function signInEmail(link: string, minutes: number) {
  const safe = escapeHtml(link);
  return {
    subject: `Your ${BRAND.name} sign-in link`,
    text: `Click the link below to sign in to ${BRAND.name} and finish your order.\n\n${link}\n\nThis link expires in ${minutes} minutes and can only be used once. If you didn't request it, you can ignore this email.`,
    html: `<!doctype html><html><body style="margin:0;background:#f3f4f6;font-family:Arial,Helvetica,sans-serif;color:#1D1B16">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:16px;padding:32px">
<tr><td style="font-size:22px;font-weight:bold;color:${BRAND.colors.emerald}">${escapeHtml(BRAND.name)}</td></tr>
<tr><td style="padding-top:16px;font-size:16px;line-height:24px">Tap the button below to sign in and finish your order. No password needed.</td></tr>
<tr><td style="padding:24px 0"><a href="${safe}" style="display:inline-block;background:${BRAND.colors.emerald};color:#ffffff;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:10px">Sign in to ${escapeHtml(BRAND.name)}</a></td></tr>
<tr><td style="font-size:13px;line-height:20px;color:#6b7280">This link expires in ${minutes} minutes and can only be used once. If you didn't request it, you can ignore this email.</td></tr>
</table></td></tr></table></body></html>`,
  };
}

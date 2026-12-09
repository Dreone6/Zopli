/**
 * POST /api/welcome  (Authorization: Bearer <the subscriber's Supabase access token>)
 *
 * Sends welcome email #1 the moment a subscriber confirms. The site calls this
 * when it lands on /?confirmed=1 with a fresh session. The token proves who is
 * asking, and the welcome_sends claim makes it send at most once per subscriber.
 */

import { SUPPORT_EMAIL, welcomeEmail } from "./_lib/welcome.js";

function json(res, status, body) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  return res.status(status).send(JSON.stringify(body));
}

function keyHeaders(key) {
  return String(key).startsWith("eyJ") ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
}

export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { ok: false, error: "method_not_allowed" });

  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return json(res, 401, { ok: false, error: "unauthorized" });

  const base = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
  const anon = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const missing = [
    !base && "SUPABASE_URL",
    !anon && "VITE_SUPABASE_PUBLISHABLE_KEY",
    !service && "SUPABASE_SERVICE_ROLE_KEY",
    !process.env.RESEND_API_KEY && "RESEND_API_KEY",
    !process.env.MAILING_ADDRESS && "MAILING_ADDRESS",
  ].filter(Boolean);
  if (missing.length) return json(res, 200, { ok: false, skipped: "not_configured", missing });

  // Who is asking? Supabase checks the token.
  const who = await fetch(`${base}/auth/v1/user`, { headers: { apikey: anon, Authorization: `Bearer ${token}` } });
  if (!who.ok) return json(res, 401, { ok: false, error: "unauthorized" });
  const user = await who.json();
  const email = String(user?.email || "").toLowerCase();
  if (!email || !user?.email_confirmed_at) return json(res, 200, { ok: true, skipped: "not_confirmed" });

  const svc = { ...keyHeaders(service), "Content-Type": "application/json" };
  const subResp = await fetch(
    `${base}/rest/v1/subscribers?email=eq.${encodeURIComponent(email)}&status=eq.active&confirmed_at=not.is.null` +
      "&select=id,email,unsubscribe_token&limit=1",
    { headers: svc }
  );
  if (!subResp.ok) return json(res, 500, { ok: false, error: "lookup_failed" });
  const sub = (await subResp.json())?.[0];
  if (!sub) return json(res, 200, { ok: true, skipped: "no_subscriber" });

  // Claim step 1. An existing row means it already went out (or is going out).
  const claim = await fetch(`${base}/rest/v1/welcome_sends?on_conflict=subscriber_id,step`, {
    method: "POST",
    headers: { ...svc, Prefer: "return=representation,resolution=ignore-duplicates" },
    body: JSON.stringify({ subscriber_id: sub.id, step: 1, channel: "email" }),
  });
  if (!claim.ok) return json(res, 500, { ok: false, error: "claim_failed" });
  if (!(await claim.json())?.length) return json(res, 200, { ok: true, skipped: "already_sent" });

  const siteUrl = (process.env.SITE_URL || "https://zopli.io").replace(/\/$/, "");
  const from = process.env.EMAIL_FROM || "Zopli <drops@zopli.io>";
  const unsubscribeUrl = `${siteUrl}/api/unsubscribe?t=${sub.unsubscribe_token}`;
  const mail = welcomeEmail({ siteUrl, unsubscribeUrl, mailingAddress: process.env.MAILING_ADDRESS, from });

  const sent = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [sub.email],
      reply_to: SUPPORT_EMAIL,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      headers: { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    }),
  });
  if (!sent.ok) {
    // Release the claim so the next morning email carries the welcome instead.
    await fetch(`${base}/rest/v1/welcome_sends?subscriber_id=eq.${sub.id}&step=eq.1`, {
      method: "DELETE",
      headers: svc,
    }).catch(() => {});
    return json(res, 502, { ok: false, error: "send_failed" });
  }
  return json(res, 200, { ok: true, sent: true });
}

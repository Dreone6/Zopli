/**
 * POST /api/support/contact
 *
 * The site's contact form. Every message is saved as a support ticket. The
 * sender gets an instant answer by email for common topics (orders, prices,
 * the daily email), and the founder gets a copy, flagged when a person needs
 * to reply. Stores handle orders and returns, so most answers point there.
 */
import { escapeHtml, SUPPORT_EMAIL } from "../_lib/welcome.js";

const EMAIL_RE = /^[^@\s]{1,64}@[^@\s]+\.[a-z]{2,}$/i;
const TOPICS = ["order", "price", "email", "partnership", "other"];
const MAX_PER_HOUR = 3;

function keyHeaders(key) {
  return String(key).startsWith("eyJ") ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
}

function answerFor(topic, drop, siteUrl) {
  const store = drop?.merchant_name || "the store";
  const returns = drop?.merchant_returns_url ? ` Their returns page: ${drop.merchant_returns_url}` : "";
  switch (topic) {
    case "order":
      return {
        auto: true,
        text:
          `Zopli doesn't sell or ship anything itself. You bought from ${store} (or whichever store the drop linked to), so they handle payment, shipping, returns and warranty.\n\n` +
          `For tracking, look for the order confirmation email from the store. For a return, use the store's returns page.${returns}\n\n` +
          `If the store isn't helping, reply to this email with your order number and the store's name, and we'll step in.`,
      };
    case "price":
      return {
        auto: true,
        text:
          `We check every price at the store the morning it drops, but stores can change prices or sell out during the day. The final price is always the one at the store's checkout.\n\n` +
          `If the price jumped soon after the drop went live, reply with a screenshot and we'll look into it, and we'll pull or correct the drop if it's no longer a real deal.`,
      };
    case "email":
      return {
        auto: true,
        text:
          `Not getting the daily drop? Check your spam or Promotions folder and add drops@zopli.io to your contacts. The email goes out around 7 a.m. Eastern.\n\n` +
          `Want to stop the emails? Every email has a one-click unsubscribe link at the bottom. If that doesn't work, reply "unsubscribe" and we'll remove you by hand.`,
      };
    case "partnership":
      return {
        auto: false,
        text: `Thanks for reaching out about working with Zopli. Andre, the founder, reads every partnership message and will reply within 2 business days.`,
      };
    default:
      return {
        auto: false,
        text: `Thanks for writing. A real person reads every message, and we'll reply within 1 to 2 business days. Meanwhile, quick answers to common questions are at ${siteUrl}/faq.`,
      };
  }
}

function emailHtml(text) {
  return `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#101828;max-width:560px">${escapeHtml(text)
    .split("\n\n")
    .map((p) => `<p style="margin:0 0 14px">${p.replace(/\n/g, "<br>")}</p>`)
    .join("")}<p style="margin:18px 0 0;color:#667085;font-size:13px">Zopli · one luxury deal a day · zopli.io</p></div>`;
}

async function sendEmail(apiKey, payload) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return r.ok;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Use POST" });
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

  // Honeypot: bots fill the hidden field. Pretend it worked.
  if (body.website) return res.status(200).json({ ok: true });

  const email = String(body.email || "").trim().toLowerCase();
  const name = String(body.name || "").trim().slice(0, 80);
  const topic = TOPICS.includes(body.topic) ? body.topic : "other";
  const message = String(body.message || "").trim().slice(0, 4000);
  if (!EMAIL_RE.test(email) || email.length > 254) return res.status(400).json({ ok: false, error: "Please enter a valid email." });
  if (message.length < 5) return res.status(400).json({ ok: false, error: "Please add a short message." });

  const base = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const resendKey = process.env.RESEND_API_KEY;
  const siteUrl = (process.env.SITE_URL || "https://www.zopli.io").replace(/\/$/, "");
  if (!base || !service) return res.status(503).json({ ok: false, error: "Support is unavailable right now. Please email support@zopli.io." });
  const h = keyHeaders(service);

  // Simple flood control: at most 3 messages per address per hour.
  const since = new Date(Date.now() - 3600 * 1000).toISOString();
  const recent = await fetch(
    `${base}/rest/v1/support_tickets?sender_email=eq.${encodeURIComponent(email)}&created_at=gte.${encodeURIComponent(since)}&select=id`,
    { headers: { ...h, Prefer: "count=exact", Range: "0-0" } }
  );
  const count = Number((recent.headers.get("content-range") || "").split("/")[1] || 0);
  if (count >= MAX_PER_HOUR) return res.status(429).json({ ok: false, error: "We already have your messages. We'll be in touch soon." });

  let drop = null;
  try {
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
    const r = await fetch(
      `${base}/rest/v1/daily_drops?drop_date=lte.${today}&status=in.(live,sold_out_failover)&order=drop_date.desc&limit=1&select=slug,merchant_name,merchant_returns_url`,
      { headers: h }
    );
    if (r.ok) drop = (await r.json())[0] || null;
  } catch {
    drop = null;
  }

  const answer = answerFor(topic, drop, siteUrl);
  const subject = `${TOPICS.includes(topic) ? topic[0].toUpperCase() + topic.slice(1) : "Other"}: ${message.slice(0, 60)}`;
  const saved = await fetch(`${base}/rest/v1/support_tickets`, {
    method: "POST",
    headers: { ...h, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({
      sender_email: email,
      subject,
      message_body: name ? `From ${name}:\n\n${message}` : message,
      category: topic,
      ai_auto_reply: answer.text,
      status: answer.auto ? "auto_resolved" : "needs_founder",
      related_drop_slug: drop?.slug || null,
    }),
  });
  if (!saved.ok) return res.status(500).json({ ok: false, error: "Could not send that. Please email support@zopli.io." });

  if (resendKey) {
    const from = `Zopli Support <${SUPPORT_EMAIL}>`;
    await sendEmail(resendKey, {
      from,
      to: [email],
      reply_to: SUPPORT_EMAIL,
      subject: "We got your message",
      html: emailHtml(`${name ? `Hi ${name},\n\n` : "Hi,\n\n"}${answer.text}\n\nYour message:\n"${message.slice(0, 1500)}"`),
    }).catch(() => false);
    const notify = process.env.SUPPORT_NOTIFY_EMAIL;
    if (notify) {
      await sendEmail(resendKey, {
        from,
        to: [notify],
        reply_to: email,
        subject: `${answer.auto ? "[Answered]" : "[Needs you]"} Zopli support: ${subject}`,
        html: emailHtml(`From: ${name || "(no name)"} <${email}>\nTopic: ${topic}\n\n${message}\n\nAuto-reply sent:\n${answer.text}\n\nReply to this email to answer them directly.`),
      }).catch(() => false);
    }
  }

  return res.status(200).json({ ok: true, answer: answer.text });
}

/**
 * Daily drop email. Vercel Cron calls GET /api/cron/daily-email once a day
 * (see vercel.json); Vercel sends "Authorization: Bearer <CRON_SECRET>".
 *
 * Sends today's published drop to confirmed, active subscribers through Resend.
 * The email links to zopli.io, never straight to a retailer or to Amazon
 * (Amazon's program does not allow its links in email).
 *
 * Needs (Vercel environment variables):
 *   CRON_SECRET                 shared secret, set as Sensitive
 *   SUPABASE_URL                project URL
 *   SUPABASE_SERVICE_ROLE_KEY   server-only key, set as Sensitive
 *   RESEND_API_KEY              from resend.com, set as Sensitive
 *   EMAIL_FROM                  e.g. "Zopli <drops@zopli.io>" on a domain verified in Resend
 *   MAILING_ADDRESS             postal address printed in every email (US CAN-SPAM rule)
 *   SITE_URL                    optional, defaults to https://zopli.io
 * Missing settings stop the send and are reported; nothing is half-sent.
 */

import { SUPPORT_EMAIL, welcomeBlock, welcomeStepFor } from "../_lib/welcome.js";

const BATCH_SIZE = 100; // Resend batch limit

function json(res, status, body) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  return res.status(status).send(JSON.stringify(body));
}

function newYorkDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(date);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function money(value) {
  const n = Number(value);
  return Number.isFinite(n) ? `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "";
}

export function buildEmail(drop, { siteUrl, unsubscribeUrl, mailingAddress, extra = null }) {
  const link = `${siteUrl}/?utm_source=email&utm_medium=daily&utm_campaign=drop_${drop.drop_number}`;
  const pct = Math.round(Number(drop.discount_vs_90d_pct) || 0);
  const saved = Math.max(0, Number(drop.typical_90d_price) - Number(drop.current_price)) || 0;
  const reference =
    drop.price_basis === "new_retail"
      ? (drop.item_condition || "new") === "new"
        ? "its original retail price"
        : "retail when new"
      : "its typical 90-day price";
  const condition = drop.item_condition === "pre_owned_authenticated"
    ? "Pre-owned, authenticated by the seller. "
    : drop.item_condition === "certified_refurbished" ? "Certified refurbished. " : "";
  const showpiece = drop.drop_type === "showpiece";
  const below = `${pct}% below ${drop.price_basis === "new_retail" ? "retail" : "its usual price"}`;
  const subject = showpiece
    ? `This week's Showpiece: ${drop.brand}, ${below}`
    : `Today on Zopli: ${drop.brand}, ${below}`;
  const headerLabel = showpiece ? "THE WEEKLY SHOWPIECE" : `DROP #${String(drop.drop_number).padStart(3, "0")}`;
  // Official Zopli wordmark, served from the site (public/images/zopli-email-logo.png, 320x189).
  const logoUrl = `${siteUrl}/images/zopli-email-logo.png`;
  const firstParagraph = String(drop.vendor_description || "").split(/\n\s*\n/)[0]?.trim() || "";

  const text = [
    `${showpiece ? "This week's Showpiece" : `Drop #${String(drop.drop_number).padStart(3, "0")}`}: ${drop.title}`,
    `${money(drop.current_price)} at ${drop.merchant_name}, ${pct}% below ${reference} (${money(drop.typical_90d_price)}).${saved >= 1 ? ` You save ${money(saved)}.` : ""}`,
    condition + (drop.quality_note || ""),
    firstParagraph,
    `See today's drop: ${link}`,
    extra ? `\n${extra.text}\n` : "",
    "Prices can change at the retailer. Zopli may earn a commission when you buy through its links; your price stays the same.",
    `Unsubscribe: ${unsubscribeUrl}`,
    mailingAddress,
  ].filter((line) => line !== null && line !== undefined).join("\n");

  const html = `<!doctype html><html><body style="margin:0;background:#f6f5f2;font-family:Helvetica,Arial,sans-serif;color:#1d1d1f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden" cellpadding="0" cellspacing="0">
<tr><td align="center" style="padding:22px 24px 16px;background:#ffffff"><a href="${escapeHtml(siteUrl)}" style="text-decoration:none"><img src="${escapeHtml(logoUrl)}" alt="Zopli" width="120" height="71" style="display:block;width:120px;height:auto;border:0"></a></td></tr>
<tr><td align="center" style="padding:10px 24px;background:${showpiece ? "#1d1d1f" : "#ff6b00"};color:${showpiece ? "#ffffff" : "#101828"};font-size:13px;font-weight:700;letter-spacing:.08em">${escapeHtml(headerLabel)}</td></tr>
${drop.image_url ? `<tr><td><a href="${escapeHtml(link)}"><img src="${escapeHtml(drop.image_url)}" alt="${escapeHtml(drop.title)}" width="560" style="display:block;width:100%;height:auto;border:0"></a></td></tr>` : ""}
<tr><td style="padding:24px">
<p style="margin:0 0 6px;font-size:13px;color:#6e6e73;text-transform:uppercase;letter-spacing:.06em">${escapeHtml(drop.brand)} · ${escapeHtml(drop.category)}</p>
<h1 style="margin:0 0 12px;font-size:22px;line-height:1.25">${escapeHtml(drop.title)}</h1>
<p style="margin:0 0 4px;font-size:26px;font-weight:700">${escapeHtml(money(drop.current_price))}</p>
<p style="margin:0 0 14px;font-size:14px;color:#3a3a3c">${saved >= 1 ? `<strong style="color:#15803d">You save ${escapeHtml(money(saved))}.</strong> ` : ""}${pct}% below ${escapeHtml(reference)} (${escapeHtml(money(drop.typical_90d_price))}) at ${escapeHtml(drop.merchant_name)}.</p>
${condition || drop.quality_note ? `<p style="margin:0 0 14px;font-size:13.5px;color:#3a3a3c">${escapeHtml(condition)}${escapeHtml(drop.quality_note || "")}</p>` : ""}
${firstParagraph ? `<p style="margin:0 0 18px;font-size:15px;line-height:1.5">${escapeHtml(firstParagraph)}</p>` : ""}
<a href="${escapeHtml(link)}" style="display:inline-block;background:#1d1d1f;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:600">See today's drop</a>
</td></tr>
${extra ? extra.html : ""}
<tr><td style="padding:16px 24px;border-top:1px solid #eee;font-size:12px;color:#6e6e73;line-height:1.5">
Prices can change at the retailer. Zopli may earn a commission when you buy through its links; your price stays the same.<br>
<a href="${escapeHtml(unsubscribeUrl)}" style="color:#6e6e73">Unsubscribe</a> · ${escapeHtml(mailingAddress)}
</td></tr></table></td></tr></table></body></html>`;

  return { subject, html, text };
}

// Supabase's sb_publishable_/sb_secret_ keys are not JWTs: send them only as
// `apikey`. Legacy JWT keys (eyJ...) also go in Authorization, as before.
function keyHeaders(key) {
  return String(key).startsWith("eyJ") ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
}

async function supa(path, init = {}) {
  const base = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const resp = await fetch(`${base}${path}`, {
    ...init,
    headers: {
      ...keyHeaders(key),
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  if (!resp.ok) throw new Error(`Supabase ${init.method || "GET"} ${path.split("?")[0]} failed (${resp.status})`);
  const raw = await resp.text();
  return raw ? JSON.parse(raw) : null;
}

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return json(res, 401, { ok: false, error: "unauthorized" });
  }

  const missing = ["SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY", "MAILING_ADDRESS"].filter((k) => !process.env[k]);
  if (!process.env.SUPABASE_URL && !process.env.VITE_SUPABASE_URL) missing.push("SUPABASE_URL");
  if (missing.length) return json(res, 200, { ok: false, skipped: "not_configured", missing });

  const siteUrl = (process.env.SITE_URL || "https://zopli.io").replace(/\/$/, "");
  const from = process.env.EMAIL_FROM || "Zopli <drops@zopli.io>";
  const today = newYorkDate();

  let drop;
  try {
    const rows = await supa(
      `/rest/v1/daily_drops?drop_date=eq.${today}&status=in.(live,sold_out_failover)&select=*&limit=1`
    );
    drop = rows?.[0];
  } catch (err) {
    return json(res, 500, { ok: false, error: err.message });
  }
  if (!drop) return json(res, 200, { ok: true, skipped: "no_drop_today", date: today });

  // Claim the date. If a row already exists, this date was sent (or is sending).
  let claimed;
  try {
    claimed = await supa("/rest/v1/email_sends?on_conflict=drop_date", {
      method: "POST",
      headers: { Prefer: "return=representation,resolution=ignore-duplicates" },
      body: JSON.stringify({ drop_date: today, drop_id: drop.id }),
    });
  } catch (err) {
    return json(res, 500, { ok: false, error: err.message });
  }
  if (!claimed || claimed.length === 0) return json(res, 200, { ok: true, skipped: "already_sent", date: today });

  // Welcome series: who already got which step (only recent rows matter).
  const sentSteps = new Map();
  try {
    const since = new Date(Date.now() - 20 * 86_400_000).toISOString();
    const rows = await supa(`/rest/v1/welcome_sends?select=subscriber_id,step&sent_at=gte.${since}&limit=10000`);
    for (const r of rows || []) {
      if (!sentSteps.has(r.subscriber_id)) sentSteps.set(r.subscriber_id, new Set());
      sentSteps.get(r.subscriber_id).add(r.step);
    }
  } catch {
    // Welcome blocks are a bonus; never block the drop email over them.
  }

  let sent = 0;
  try {
    for (let offset = 0; ; offset += 1000) {
      const subs = await supa(
        "/rest/v1/subscribers?status=eq.active&confirmed_at=not.is.null" +
          `&select=id,email,unsubscribe_token,confirmed_at&order=created_at.asc&limit=1000&offset=${offset}`
      );
      if (!subs || subs.length === 0) break;
      for (let i = 0; i < subs.length; i += BATCH_SIZE) {
        const slice = subs.slice(i, i + BATCH_SIZE);
        // Claim welcome steps first so a parallel /api/welcome call can't double up.
        const wanted = slice
          .map((s) => ({ subscriber_id: s.id, step: welcomeStepFor(s.confirmed_at, sentSteps.get(s.id) || new Set()), channel: "daily_block" }))
          .filter((w) => w.step > 0);
        const claimedStep = new Map();
        if (wanted.length) {
          try {
            const got = await supa("/rest/v1/welcome_sends?on_conflict=subscriber_id,step", {
              method: "POST",
              headers: { Prefer: "return=representation,resolution=ignore-duplicates" },
              body: JSON.stringify(wanted),
            });
            for (const g of got || []) claimedStep.set(g.subscriber_id, g.step);
          } catch {
            // Skip welcome blocks for this batch.
          }
        }
        const batch = slice.map((s) => {
          const unsubscribeUrl = `${siteUrl}/api/unsubscribe?t=${s.unsubscribe_token}`;
          const extra = claimedStep.has(s.id) ? welcomeBlock(claimedStep.get(s.id)) : null;
          const email = buildEmail(drop, { siteUrl, unsubscribeUrl, mailingAddress: process.env.MAILING_ADDRESS, extra });
          return {
            from,
            reply_to: SUPPORT_EMAIL,
            to: [s.email],
            subject: email.subject,
            html: email.html,
            text: email.text,
            headers: {
              "List-Unsubscribe": `<${unsubscribeUrl}>`,
              "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
            },
          };
        });
        const resp = await fetch("https://api.resend.com/emails/batch", {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify(batch),
        });
        if (!resp.ok) throw new Error(`Resend batch failed (${resp.status}): ${(await resp.text()).slice(0, 300)}`);
        sent += batch.length;
      }
      if (subs.length < 1000) break;
    }
    await supa(`/rest/v1/email_sends?drop_date=eq.${today}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ status: "sent", recipients: sent, finished_at: new Date().toISOString() }),
    });
    return json(res, 200, { ok: true, date: today, recipients: sent });
  } catch (err) {
    await supa(`/rest/v1/email_sends?drop_date=eq.${today}`, {
      method: "PATCH",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ status: "failed", recipients: sent, finished_at: new Date().toISOString(), error: err.message.slice(0, 500) }),
    }).catch(() => {});
    return json(res, 500, { ok: false, date: today, recipients: sent, error: err.message });
  }
}

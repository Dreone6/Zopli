/**
 * Tracked outbound redirect: GET /go/:slug?sub=zpl_xxx (rewritten to /api/go/[slug]).
 *
 * Looks up the published drop in Supabase (the public read policy only exposes
 * drops dated today or earlier), adds the network's sub-ID parameter, logs the
 * click, and returns a 302 to the merchant. Amazon links are never routed
 * through here; the site links to Amazon directly.
 */

import { awinDeepLink, isTrackedLink, normalizeDomain } from "../_lib/awin.js";

const SUB_ID_PARAM = [
  ["impact", "subId1"],
  ["avantlink", "ctc"],
  ["awin", "clickref"],
  ["cj", "sid"],
  ["rakuten", "u1"],
];

function appendSubId(baseUrl, network, subId) {
  const target = new URL(baseUrl);
  if (!subId) return target.toString();
  const net = (network || "").toLowerCase();
  const match = SUB_ID_PARAM.find(([name]) => net.includes(name));
  target.searchParams.set(match ? match[1] : "subid", subId);
  return target.toString();
}

/**
 * Sovrn Commerce backstop: for drops whose network is "sovrn", send the click
 * through Sovrn's redirect so it earns at merchants Zopli is not approved with
 * directly. Needs SOVRN_API_KEY (the site's public Commerce key). Without the
 * key the shopper still lands on the product, unmonetized.
 */
function wrapSovrn(merchantUrl, subId) {
  // A link already made in Sovrn (sovrn.co short link or a viglink redirect)
  // carries its own tracking: send it as-is, never wrap it twice.
  if (/(^|\.)(sovrn\.co|viglink\.com)$/i.test(new URL(merchantUrl).hostname)) return merchantUrl;
  const key = process.env.SOVRN_API_KEY;
  if (!key) return merchantUrl;
  const wrapped = new URL("https://redirect.viglink.com");
  wrapped.searchParams.set("key", key);
  wrapped.searchParams.set("u", merchantUrl);
  if (subId) wrapped.searchParams.set("cuid", subId.replace(/[^a-z0-9]/gi, "").slice(0, 32));
  return wrapped.toString();
}

/** Advertiser id of a joined Awin programme for this host, or null. */
async function findAwinProgramme(supabaseUrl, hostname) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const host = normalizeDomain(hostname);
  if (!serviceKey || !process.env.AWIN_PUBLISHER_ID || !host) return null;
  const parts = host.split(".");
  const candidates = [];
  for (let i = 0; i < parts.length - 1; i++) candidates.push(parts.slice(i).join("."));
  try {
    const r = await fetch(
      `${supabaseUrl}/rest/v1/awin_programmes?relationship=eq.joined&domains=ov.{${candidates.map((c) => `"${c}"`).join(",")}}` +
        "&select=advertiser_id,domains&limit=5",
      { headers: keyHeaders(serviceKey) }
    );
    if (!r.ok) return null;
    const rows = await r.json();
    // Most specific domain wins (shop.brand.com over brand.com).
    let best = null;
    for (const row of rows) {
      for (const d of row.domains || []) {
        if (candidates.includes(d) && (!best || d.length > best.len)) best = { id: row.advertiser_id, len: d.length };
      }
    }
    return best ? best.id : null;
  } catch {
    return null;
  }
}

function goHome(res) {
  res.setHeader("Location", "/");
  return res.status(302).end();
}

// Supabase's sb_publishable_/sb_secret_ keys are not JWTs: send them only as
// `apikey`. Legacy JWT keys (eyJ...) also go in Authorization, as before.
function keyHeaders(key) {
  return String(key).startsWith("eyJ") ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");

  const slugRaw = Array.isArray(req.query.slug) ? req.query.slug[0] : req.query.slug;
  const subRaw = Array.isArray(req.query.sub) ? req.query.sub[0] : req.query.sub;
  const slug = typeof slugRaw === "string" && /^[a-z0-9-]{1,120}$/.test(slugRaw) ? slugRaw : null;
  const subId = typeof subRaw === "string" && /^zpl_[a-z0-9]{4,32}$/i.test(subRaw) ? subRaw : null;

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!slug || !supabaseUrl || !anonKey) return goHome(res);

  const headers = keyHeaders(anonKey);

  let drop = null;
  try {
    const lookup = await fetch(
      `${supabaseUrl}/rest/v1/daily_drops?slug=eq.${encodeURIComponent(slug)}` +
        "&select=id,affiliate_url,affiliate_network,merchant_name&limit=1",
      { headers }
    );
    if (lookup.ok) {
      const rows = await lookup.json();
      drop = rows[0] || null;
    }
  } catch {
    drop = null;
  }

  if (!drop || !drop.affiliate_url) return goHome(res);

  let finalUrl;
  let network = drop.affiliate_network;
  try {
    const parsed = new URL(drop.affiliate_url);
    if (parsed.protocol !== "https:" || /(^|\.)amazon\./i.test(parsed.hostname)) return goHome(res);
    // A store that approved Zopli on Awin earns through Awin first.
    const awin = isTrackedLink(parsed.hostname) ? null : await findAwinProgramme(supabaseUrl, parsed.hostname);
    if (awin) {
      finalUrl = awinDeepLink({ advertiserId: awin, publisherId: process.env.AWIN_PUBLISHER_ID, url: drop.affiliate_url, clickref: subId });
      network = "awin";
    } else {
      finalUrl = /sovrn/i.test(drop.affiliate_network || "")
        ? wrapSovrn(drop.affiliate_url, subId)
        : appendSubId(drop.affiliate_url, drop.affiliate_network, subId);
    }
  } catch {
    return goHome(res);
  }

  try {
    await fetch(`${supabaseUrl}/rest/v1/outbound_clicks`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({
        drop_id: drop.id,
        drop_slug: slug,
        merchant_name: drop.merchant_name,
        affiliate_network: network,
        member_sub_id: subId,
        cta_slot: "buy_it_now",
      }),
    });
  } catch {
    // Never block the shopper if logging fails.
  }

  res.setHeader("Location", finalUrl);
  return res.status(302).end();
}

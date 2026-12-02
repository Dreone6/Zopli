/**
 * Vercel Serverless Function: Clean Outbound Redirect & Member SubID Attribution
 * Route: GET /go/:slug?sub=zpl_xxx  (rewritten to /api/go/[slug])
 *
 * Keeps raw affiliate URLs off the public UI ("Buy It Now"), injects network-specific
 * SubID tokens (Impact subId1, AvantLink ctc, Awin clickref, CJ sid, Rakuten u1),
 * logs click telemetry to Supabase, and returns a clean 302 redirect.
 * Never cloaks Amazon links.
 */

const FALLBACK_CATALOG = {
  "ugreen-nexode-25k-200w-smart-power-bank": {
    url: "https://www.ugreen.com/pages/affiliate",
    network: "Impact",
    merchant: "UGREEN Official Store",
  },
  "staub-55qt-cast-iron-cocotte-visual-imperfections": {
    url: "https://www.zwilling.com/us/magazine/affiliate-program.html",
    network: "CJ",
    merchant: "ZWILLING Official Specials",
  },
};

function appendSubId(baseUrl, network, subId) {
  if (!subId) return baseUrl;
  const net = (network || "").toLowerCase();
  if (net.includes("amazon")) return baseUrl;

  const param = net.includes("impact")
    ? "subId1"
    : net.includes("avantlink")
    ? "ctc"
    : net.includes("awin")
    ? "clickref"
    : net.includes("cj")
    ? "sid"
    : net.includes("rakuten")
    ? "u1"
    : "subid";

  const target = new URL(baseUrl);
  target.searchParams.set(param, subId);
  return target.toString();
}

export default async function handler(req, res) {
  const slug = Array.isArray(req.query.slug) ? req.query.slug[0] : req.query.slug;
  const subId = Array.isArray(req.query.sub) ? req.query.sub[0] : req.query.sub || null;

  let destination = FALLBACK_CATALOG[slug] || null;
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceKey && slug) {
    try {
      const lookup = await fetch(
        `${supabaseUrl}/rest/v1/daily_drops?slug=eq.${encodeURIComponent(slug)}&select=id,affiliate_url,affiliate_network,merchant_name&limit=1`,
        {
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
          },
        }
      );
      if (lookup.ok) {
        const rows = await lookup.json();
        if (rows.length > 0 && rows[0].affiliate_url) {
          destination = {
            id: rows[0].id,
            url: rows[0].affiliate_url,
            network: rows[0].affiliate_network,
            merchant: rows[0].merchant_name,
          };
        }
      }
    } catch {
      // Fall back cleanly
    }
  }

  if (!destination) {
    res.setHeader("Location", "/");
    return res.status(302).end();
  }

  const finalUrl = appendSubId(destination.url, destination.network, subId);

  if (supabaseUrl && serviceKey) {
    try {
      await fetch(`${supabaseUrl}/rest/v1/outbound_clicks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          drop_id: destination.id || null,
          drop_slug: slug,
          merchant_name: destination.merchant,
          affiliate_network: destination.network,
          member_sub_id: subId,
          cta_slot: "buy_it_now",
        }),
      });
    } catch {
      // Never block redirect if telemetry fails
    }
  }

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("Location", finalUrl);
  return res.status(302).end();
}

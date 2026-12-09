/**
 * Cloudflare Pages Function: Clean Outbound Redirect & Member SubID Attribution
 * Route: GET /go/:slug?sub=zpl_xxx
 *
 * Keeps raw affiliate URLs and network parameters off the public UI ("Buy It Now"),
 * appends network-compliant SubID parameters (Impact subId1, AvantLink ctc, Awin clickref,
 * CJ sid) for Member Portal Verified Purchase tracking, logs click telemetry to Supabase,
 * and issues a clean 302 redirect. Never cloaks Amazon links.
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
  if (net.includes("amazon")) return baseUrl; // Respect Amazon no-cloaking policy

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

export async function onRequestGet(context) {
  const { params, request, env, waitUntil } = context;
  const slug = params.slug;
  const reqUrl = new URL(request.url);
  const subId = reqUrl.searchParams.get("sub") || null;

  let destination = FALLBACK_CATALOG[slug] || null;

  // Query live Supabase daily_drops when configured
  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const lookup = await fetch(
        `${env.SUPABASE_URL}/rest/v1/daily_drops?slug=eq.${encodeURIComponent(slug)}&select=id,affiliate_url,affiliate_network,merchant_name&limit=1`,
        {
          headers: {
            apikey: env.SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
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
      // Fall back to static map cleanly
    }
  }

  if (!destination) {
    return Response.redirect(new URL("/", request.url).toString(), 302);
  }

  const finalUrl = appendSubId(destination.url, destination.network, subId);

  // Fire-and-forget click telemetry to Supabase
  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    waitUntil(
      fetch(`${env.SUPABASE_URL}/rest/v1/outbound_clicks`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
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
      }).catch(() => {})
    );
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: finalUrl,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

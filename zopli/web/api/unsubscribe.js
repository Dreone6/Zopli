/**
 * Unsubscribe from the daily email.
 *   GET  /api/unsubscribe?t=<token>  shows a confirm button (mail scanners that
 *                                    prefetch links cannot unsubscribe anyone)
 *   POST /api/unsubscribe?t=<token>  unsubscribes; also used by one-click
 *                                    List-Unsubscribe in mail apps
 * Uses only the public key: the database function checks the token.
 */

const TOKEN_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function page(res, status, title, body) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  return res.status(status).send(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} · Zopli</title></head>
<body style="font-family:Helvetica,Arial,sans-serif;max-width:480px;margin:64px auto;padding:0 20px;color:#1d1d1f;line-height:1.5">
<p style="font-weight:700;color:#ff6b00;letter-spacing:.06em">ZOPLI</p><h1 style="font-size:24px">${title}</h1>${body}
<p><a href="/" style="color:#1d1d1f">Back to zopli.io</a></p></body></html>`);
}

// Supabase's sb_publishable_/sb_secret_ keys are not JWTs: send them only as
// `apikey`. Legacy JWT keys (eyJ...) also go in Authorization, as before.
function keyHeaders(key) {
  return String(key).startsWith("eyJ") ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
}

export default async function handler(req, res) {
  const raw = Array.isArray(req.query.t) ? req.query.t[0] : req.query.t;
  const token = typeof raw === "string" && TOKEN_RE.test(raw) ? raw.toLowerCase() : null;
  if (!token) return page(res, 400, "Link not recognized", "<p>This unsubscribe link is incomplete. Use the link at the bottom of any Zopli email.</p>");

  if (req.method === "GET") {
    return page(res, 200, "Unsubscribe from the daily drop?", `<form method="post" action="/api/unsubscribe?t=${token}">
<button type="submit" style="background:#1d1d1f;color:#fff;border:0;border-radius:999px;padding:12px 20px;font-size:15px;cursor:pointer">Unsubscribe</button></form>`);
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).end();
  }

  const base = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
  const anon = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!base || !anon) return page(res, 503, "Try again shortly", "<p>We could not reach the subscriber list. Please try the link again in a few minutes.</p>");

  try {
    const resp = await fetch(`${base}/rest/v1/rpc/unsubscribe_by_token`, {
      method: "POST",
      headers: { ...keyHeaders(anon), "Content-Type": "application/json" },
      body: JSON.stringify({ p_token: token }),
    });
    if (!resp.ok) throw new Error(String(resp.status));
  } catch {
    return page(res, 503, "Try again shortly", "<p>We could not reach the subscriber list. Please try the link again in a few minutes.</p>");
  }
  return page(res, 200, "You're unsubscribed", "<p>You won't get the daily drop email anymore. You can still visit zopli.io anytime.</p>");
}

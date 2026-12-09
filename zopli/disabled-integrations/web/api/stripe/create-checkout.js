/**
 * Vercel Serverless Function: Create Stripe Checkout Session for Founding Legacy Membership
 * Route: POST /api/stripe/create-checkout
 * Body: { email: string, interval: "annual" | "monthly" }
 *
 * Membership stays locked until Supabase reports enough confirmed subscribers
 * (public.membership_gate(), default 500). Fails closed: if the gate cannot be
 * read, checkout is refused.
 */

async function readMembershipGate() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return null;
  try {
    const resp = await fetch(`${supabaseUrl}/rest/v1/rpc/membership_gate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      body: "{}",
    });
    return resp.ok ? await resp.json() : null;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const gate = await readMembershipGate();
  if (!gate || gate.unlocked !== true) {
    return res.status(403).json({
      locked: true,
      confirmed_subscribers: gate?.confirmed_subscribers ?? null,
      unlock_at: gate?.unlock_at ?? 500,
      message: `Membership opens once Zopli reaches ${gate?.unlock_at ?? 500} confirmed subscribers.`,
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const email = (body.email || "").trim().toLowerCase();
    const interval = body.interval === "monthly" ? "monthly" : "annual";

    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      return res.status(200).json({
        demoMode: true,
        message:
          "Stripe keys are not configured yet. Set STRIPE_SECRET_KEY and STRIPE_PRICE_LEGACY_* in Vercel Environment Variables to enable live billing.",
      });
    }

    const priceId =
      interval === "monthly"
        ? process.env.STRIPE_PRICE_LEGACY_MONTHLY_499
        : process.env.STRIPE_PRICE_LEGACY_ANNUAL_39;

    if (!priceId) {
      return res.status(400).json({ error: `Missing Stripe Price ID for ${interval} plan` });
    }

    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const proto = req.headers["x-forwarded-proto"] || "https";
    const siteUrl = process.env.VITE_SITE_URL || `${proto}://${host}`;

    const form = new URLSearchParams();
    form.set("mode", "subscription");
    form.set("line_items[0][price]", priceId);
    form.set("line_items[0][quantity]", "1");
    form.set("success_url", `${siteUrl}/portal?checkout=success&tier=founding_legacy`);
    form.set("cancel_url", `${siteUrl}/portal?checkout=canceled`);
    form.set("allow_promotion_codes", "true");
    form.set("metadata[zopli_tier]", "founding_legacy");
    form.set("metadata[locked_forever]", "true");
    form.set("metadata[billing_interval]", interval === "monthly" ? "monthly_499" : "annual_39");
    if (email) {
      form.set("customer_email", email);
    }

    const stripeResp = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });

    const session = await stripeResp.json();
    if (!stripeResp.ok) {
      return res.status(400).json({ error: session.error?.message || "Stripe checkout error" });
    }

    return res.status(200).json({ url: session.url, sessionId: session.id });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Unexpected checkout error" });
  }
}

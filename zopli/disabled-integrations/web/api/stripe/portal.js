/**
 * Vercel Serverless Function: Create Stripe Self-Serve Customer Billing Portal Session
 * Route: POST /api/stripe/portal
 * Body: { customerId: string }
 */

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const { customerId } = body;
    const secretKey = process.env.STRIPE_SECRET_KEY;

    if (!secretKey) {
      return res.status(200).json({
        demoMode: true,
        message: "Stripe keys not configured yet. Configure STRIPE_SECRET_KEY in Vercel to launch self-serve billing.",
      });
    }

    if (!customerId) {
      return res.status(400).json({ error: "Missing Stripe customerId" });
    }

    const host = req.headers["x-forwarded-host"] || req.headers.host;
    const proto = req.headers["x-forwarded-proto"] || "https";
    const siteUrl = process.env.VITE_SITE_URL || `${proto}://${host}`;

    const form = new URLSearchParams();
    form.set("customer", customerId);
    form.set("return_url", `${siteUrl}/portal`);

    const resp = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });

    const data = await resp.json();
    if (!resp.ok) {
      return res.status(400).json({ error: data.error?.message || "Stripe portal error" });
    }

    return res.status(200).json({ url: data.url });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Unexpected portal error" });
  }
}

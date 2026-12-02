/**
 * Vercel Serverless Function: Verified Stripe Webhook Handler (Node crypto HMAC-SHA256)
 * Route: POST /api/stripe/webhook
 */
import crypto from "node:crypto";

export const config = {
  api: {
    bodyParser: false,
  },
};

async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function verifyStripeSignature(payload, sigHeader, secret) {
  if (!sigHeader || !secret) return false;
  const parts = Object.fromEntries(sigHeader.split(",").map((kv) => kv.split("=")));
  const timestamp = parts.t;
  const expectedSig = parts.v1;
  if (!timestamp || !expectedSig) return false;

  const computedHex = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`, "utf8")
    .digest("hex");

  const a = Buffer.from(computedHex, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const rawBody = await readRawBody(req);
  const sigHeader = req.headers["stripe-signature"];

  const valid = verifyStripeSignature(rawBody, sigHeader, process.env.STRIPE_WEBHOOK_SECRET);
  if (!valid) {
    return res.status(400).json({ error: "Invalid Stripe signature" });
  }

  const event = JSON.parse(rawBody);
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceKey) {
    const headers = {
      "Content-Type": "application/json",
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      Prefer: "resolution=merge-duplicates",
    };

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const email = session.customer_details?.email || session.customer_email;
      const interval = session.metadata?.billing_interval || "annual_39";

      if (email) {
        await fetch(`${supabaseUrl}/rest/v1/subscribers?on_conflict=email`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            email: email.toLowerCase(),
            tier: "founding_legacy",
            source: "stripe_checkout",
          }),
        });
      }

      await fetch(`${supabaseUrl}/rest/v1/legacy_memberships?on_conflict=stripe_customer_id`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          tier: "founding_legacy",
          billing_interval: interval,
          locked_rate_cents: interval === "monthly_499" ? 499 : 3900,
          stripe_customer_id: session.customer,
          stripe_subscription_id: session.subscription,
          locked_forever: true,
        }),
      });
    } else if (event.type === "customer.subscription.deleted") {
      const sub = event.data.object;
      await fetch(
        `${supabaseUrl}/rest/v1/legacy_memberships?stripe_subscription_id=eq.${encodeURIComponent(sub.id)}`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({ tier: "canceled", locked_forever: false }),
        }
      );
    }
  }

  return res.status(200).json({ received: true, type: event.type });
}

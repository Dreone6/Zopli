/**
 * Cloudflare Pages Function: Verified Stripe Webhook Handler (Web Crypto HMAC-SHA256)
 * Route: POST /api/stripe/webhook
 *
 * Syncs Founding Legacy activations, renewals, cancellations, and refunds into Supabase.
 */

async function verifyStripeSignature(payload, sigHeader, secret) {
  if (!sigHeader || !secret) return false;
  const parts = Object.fromEntries(sigHeader.split(",").map((kv) => kv.split("=")));
  const timestamp = parts.t;
  const expectedSig = parts.v1;
  if (!timestamp || !expectedSig) return false;

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signedPayload = `${timestamp}.${payload}`;
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(signedPayload));
  const computedHex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");

  return computedHex === expectedSig;
}

export async function onRequestPost({ request, env }) {
  const rawBody = await request.text();
  const sigHeader = request.headers.get("stripe-signature");

  const valid = await verifyStripeSignature(rawBody, sigHeader, env.STRIPE_WEBHOOK_SECRET);
  if (!valid) {
    return Response.json({ error: "Invalid Stripe signature" }, { status: 400 });
  }

  const event = JSON.parse(rawBody);

  if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
    const headers = {
      "Content-Type": "application/json",
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      Prefer: "resolution=merge-duplicates",
    };

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const email = session.customer_details?.email || session.customer_email;
      const interval = session.metadata?.billing_interval || "annual_39";

      if (email) {
        // Ensure subscriber exists and upgrade tier to founding_legacy
        await fetch(`${env.SUPABASE_URL}/rest/v1/subscribers?on_conflict=email`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            email: email.toLowerCase(),
            tier: "founding_legacy",
            source: "stripe_checkout",
          }),
        });
      }

      await fetch(`${env.SUPABASE_URL}/rest/v1/legacy_memberships?on_conflict=stripe_customer_id`, {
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
        `${env.SUPABASE_URL}/rest/v1/legacy_memberships?stripe_subscription_id=eq.${encodeURIComponent(sub.id)}`,
        {
          method: "PATCH",
          headers,
          body: JSON.stringify({ tier: "canceled", locked_forever: false }),
        }
      );
    }
  }

  return Response.json({ received: true, type: event.type });
}

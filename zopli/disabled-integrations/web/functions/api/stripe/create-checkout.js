/**
 * Cloudflare Pages Function: Create Stripe Checkout Session for Founding Legacy Membership
 * Route: POST /api/stripe/create-checkout
 * Body: { email: string, interval: "annual" | "monthly" }
 *
 * Uses native Cloudflare Workers fetch against Stripe REST API (zero Node SDK bloat).
 * Membership stays locked until public.membership_gate() reports it open. Fails closed.
 */

async function readMembershipGate(env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return null;
  try {
    const resp = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/membership_gate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
      body: "{}",
    });
    return resp.ok ? await resp.json() : null;
  } catch {
    return null;
  }
}

export async function onRequestPost({ request, env }) {
  const gate = await readMembershipGate(env);
  if (!gate || gate.unlocked !== true) {
    return Response.json(
      {
        locked: true,
        confirmed_subscribers: gate?.confirmed_subscribers ?? null,
        unlock_at: gate?.unlock_at ?? 500,
        message: `Membership opens once Zopli reaches ${gate?.unlock_at ?? 500} confirmed subscribers.`,
      },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const email = (body.email || "").trim().toLowerCase();
    const interval = body.interval === "monthly" ? "monthly" : "annual";

    if (!env.STRIPE_SECRET_KEY) {
      return Response.json(
        {
          demoMode: true,
          message:
            "Stripe keys are not configured yet. Set STRIPE_SECRET_KEY and STRIPE_PRICE_LEGACY_* in Cloudflare Pages secrets to enable live billing.",
        },
        { status: 200 }
      );
    }

    const priceId =
      interval === "monthly"
        ? env.STRIPE_PRICE_LEGACY_MONTHLY_499
        : env.STRIPE_PRICE_LEGACY_ANNUAL_39;

    if (!priceId) {
      return Response.json({ error: `Missing Stripe Price ID for ${interval} plan` }, { status: 400 });
    }

    const siteUrl = env.VITE_SITE_URL || new URL(request.url).origin;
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
        Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });

    const session = await stripeResp.json();
    if (!stripeResp.ok) {
      return Response.json({ error: session.error?.message || "Stripe error" }, { status: 400 });
    }

    return Response.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    return Response.json({ error: err.message || "Unexpected checkout error" }, { status: 500 });
  }
}

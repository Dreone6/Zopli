/**
 * Cloudflare Pages Function: Create Stripe Self-Serve Customer Billing Portal Session
 * Route: POST /api/stripe/portal
 * Body: { customerId: string }
 */

export async function onRequestPost({ request, env }) {
  try {
    const { customerId } = await request.json();

    if (!env.STRIPE_SECRET_KEY) {
      return Response.json(
        {
          demoMode: true,
          message: "Stripe keys not configured yet. Configure STRIPE_SECRET_KEY to launch live self-serve billing.",
        },
        { status: 200 }
      );
    }

    if (!customerId) {
      return Response.json({ error: "Missing stripe customerId" }, { status: 400 });
    }

    const siteUrl = env.VITE_SITE_URL || new URL(request.url).origin;
    const form = new URLSearchParams();
    form.set("customer", customerId);
    form.set("return_url", `${siteUrl}/portal`);

    const resp = await fetch("https://api.stripe.com/v1/billing_portal/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });

    const data = await resp.json();
    if (!resp.ok) {
      return Response.json({ error: data.error?.message || "Stripe portal error" }, { status: 400 });
    }

    return Response.json({ url: data.url });
  } catch (err) {
    return Response.json({ error: err.message || "Unexpected portal error" }, { status: 500 });
  }
}

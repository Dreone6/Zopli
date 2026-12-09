/**
 * Cloudflare Pages Function: Autonomous AI Ops & Customer Support Inbound Handler
 * Route: POST /api/support/inbound
 * Body: { sender_email: string, subject: string, body: string }
 *
 * Classifies merchant returns/refunds, Stripe billing questions, broken-deal flags,
 * and brand partnership leads, logs to Supabase `support_tickets`, and optionally
 * sends an automatic reply via Resend API when RESEND_API_KEY is configured.
 */

const MERCHANT_RETURNS = {
  ugreen: "https://www.ugreen.com/pages/return-policy",
  anker: "https://www.anker.com/refund-exchange",
  zwilling: "https://www.zwilling.com/us/returns-exchanges.html",
  staub: "https://www.zwilling.com/us/returns-exchanges.html",
  bh: "https://www.bhphotovideo.com/find/HelpCenter/ReturnExchange.jsp",
  rei: "https://www.rei.com/help/returns",
  alpaka: "https://alpakagear.com/pages/returns-warranty",
  ecoflow: "https://us.ecoflow.com/pages/return-policy",
};

function classifyTicket(subject, body) {
  const text = `${subject} ${body}`.toLowerCase();
  const matchedKey = Object.keys(MERCHANT_RETURNS).find((k) => text.includes(k)) || null;
  const returnUrl = matchedKey ? MERCHANT_RETURNS[matchedKey] : null;

  if (/(brand partner|feature our product|exclusive code|sponsor|wholesale|shopify collective)/.test(text)) {
    return {
      category: "brand_partnership_pitch",
      status: "needs_founder_review",
      reply:
        "Thanks for reaching out to ZOPLI! Every featured item must pass our >=4.0 star / 100+ verified review floor and offer >=20% off 90-day typical pricing. Your note has been routed to our partnerships desk.",
    };
  }
  if (/(legacy|subscription|cancel my membership|billing|stripe|invoice)/.test(text)) {
    return {
      category: "legacy_billing_cancel",
      status: "auto_resolved",
      reply:
        "You can manage payment methods, invoices, or cancel your ZOPLI Legacy Membership in one click at https://zopli.io/portal. Reply REFUND if you need a courtesy adjustment within 7 days of renewal.",
    };
  }
  if (/(sold out|out of stock|price changed|wrong price|link broken|expired|404)/.test(text)) {
    return {
      category: "broken_deal_price_report",
      status: "auto_resolved",
      reply:
        "Thank you for flagging that! Our automated Watchdog is re-checking live stock and checkout pricing now and will auto-swap to today's Backup Drop #2 if stock or price shifted.",
    };
  }
  if (/(return|refund|shipping|tracking|damaged|warranty|exchange|defective)/.test(text)) {
    return {
      category: "merchant_return_refund",
      status: "auto_resolved",
      reply: returnUrl
        ? `Because your order was fulfilled directly by ${matchedKey.toUpperCase()}, you can initiate a return or warranty claim directly on their official portal: ${returnUrl}`
        : "Because ZOPLI sends you directly to the authorized merchant's checkout, your merchant confirmation email contains your fastest return/tracking portal link. Reply if they give you any trouble!",
    };
  }
  return {
    category: "general_question",
    status: "needs_founder_review",
    reply:
      "Thanks for writing to ZOPLI! We logged your message for our editorial team and will respond shortly.",
  };
}

export async function onRequestPost({ request, env }) {
  try {
    const { sender_email, subject, body } = await request.json();
    if (!sender_email || !subject) {
      return Response.json({ error: "sender_email and subject are required" }, { status: 400 });
    }

    const triaged = classifyTicket(subject, body || "");

    if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY) {
      await fetch(`${env.SUPABASE_URL}/rest/v1/support_tickets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          sender_email,
          subject,
          message_body: body || "",
          category: triaged.category,
          ai_auto_reply: triaged.reply,
          status: triaged.status,
        }),
      });
    }

    if (env.RESEND_API_KEY && env.SUPPORT_FROM_EMAIL) {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: env.SUPPORT_FROM_EMAIL,
          to: [sender_email],
          subject: `Re: ${subject}`,
          text: triaged.reply,
        }),
      });
    }

    return Response.json({ ok: true, ...triaged });
  } catch (err) {
    return Response.json({ error: err.message || "Support triage error" }, { status: 500 });
  }
}

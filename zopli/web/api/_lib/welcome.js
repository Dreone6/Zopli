/**
 * Welcome series content.
 *   Step 1: "You're in" email, sent the moment a subscriber confirms (/api/welcome).
 *   Steps 2 and 3: short blocks inside the day-3 and day-7 morning drop emails,
 *   so a new subscriber never gets two emails in one morning.
 * If step 1 never went out (the confirm link was opened somewhere the site
 * couldn't see), the next morning email carries a short welcome block instead.
 */

export const SUPPORT_EMAIL = "support@zopli.io";

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fromAddress(from) {
  const m = String(from || "").match(/<([^>]+)>/);
  return (m ? m[1] : String(from || "")).trim() || "drops@zopli.io";
}

const HOW_IT_WORKS = [
  ["One drop a day.", "A new deal goes live at midnight Eastern and lands in your inbox at 7 a.m."],
  ["Always new, from a store we vet.", "Sold by the brand or a retailer we vet. We check the price at the store and show what you save, in dollars."],
  ["Showpiece Friday.", "Every Friday: one piece worth $1,000 or more at full price, at half off or better."],
  ["You buy from the store.", "Tap through and pay on the store's own checkout. Zopli never sees your card, and returns go through the store."],
];

const CHECKS = [
  ["New only.", "Never used, never refurbished."],
  ["Sold by the brand or a retailer we vet.", "We name the store on every drop."],
  ["Price checked at the store.", "We open the store's own listing before a drop goes live."],
  ["Real savings, in dollars.", "If the saving isn't real, it doesn't drop."],
];

function rowsHtml(rows) {
  return rows
    .map(
      ([lead, body]) =>
        `<tr><td valign="top" style="padding:0 12px 14px 0;width:22px"><div style="width:22px;height:22px;border-radius:11px;background:#ff6b00;color:#101828;font-size:13px;font-weight:700;line-height:22px;text-align:center">&#10003;</div></td>` +
        `<td style="padding:0 0 14px;font-size:15px;line-height:1.5;color:#1d1d1f"><strong>${escapeHtml(lead)}</strong> ${escapeHtml(body)}</td></tr>`
    )
    .join("");
}

function rowsText(rows) {
  return rows.map(([lead, body]) => `- ${lead} ${body}`).join("\n");
}

/** Step 1: the instant "You're in" email. */
export function welcomeEmail({ siteUrl, unsubscribeUrl, mailingAddress, from }) {
  const link = `${siteUrl}/?utm_source=email&utm_medium=welcome&utm_campaign=welcome_1`;
  const logoUrl = `${siteUrl}/images/zopli-email-logo.png`;
  const sender = fromAddress(from);
  const subject = "You're in. Here's how Zopli works.";
  const preheader = "One luxury deal a day, sold new, with the real savings in dollars.";

  const text = [
    "Welcome to Zopli.",
    "",
    "Thanks for confirming. Here's how it works:",
    rowsText(HOW_IT_WORKS),
    "",
    `So the 7 a.m. email lands in your inbox, add ${sender} to your contacts.`,
    "Got a brand or gadget you want us to hunt? Reply to this email and tell us.",
    "",
    `See today's drop: ${link}`,
    "",
    "Zopli may earn a commission when you buy through its links; your price stays the same.",
    `Unsubscribe: ${unsubscribeUrl}`,
    mailingAddress,
  ].join("\n");

  const html = `<!doctype html><html><body style="margin:0;background:#f6f5f2;font-family:Helvetica,Arial,sans-serif;color:#1d1d1f">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden" cellpadding="0" cellspacing="0">
<tr><td align="center" style="padding:22px 24px 16px;background:#ffffff"><a href="${escapeHtml(siteUrl)}" style="text-decoration:none"><img src="${escapeHtml(logoUrl)}" alt="Zopli" width="120" height="71" style="display:block;width:120px;height:auto;border:0"></a></td></tr>
<tr><td align="center" style="padding:10px 24px;background:#ff6b00;color:#101828;font-size:13px;font-weight:700;letter-spacing:.08em">WELCOME</td></tr>
<tr><td style="padding:26px 24px 8px">
<h1 style="margin:0 0 10px;font-size:24px;line-height:1.25">Welcome to Zopli.</h1>
<p style="margin:0 0 18px;font-size:15px;line-height:1.5">Thanks for confirming. Here's how it works:</p>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%">${rowsHtml(HOW_IT_WORKS)}</table>
</td></tr>
<tr><td style="padding:0 24px 8px">
<div style="background:#d7f1fd;border-radius:12px;padding:14px 16px;font-size:14px;line-height:1.5;color:#0b4a6f">So the 7 a.m. email lands in your inbox, add <strong>${escapeHtml(sender)}</strong> to your contacts.</div>
</td></tr>
<tr><td style="padding:16px 24px 24px">
<p style="margin:0 0 18px;font-size:15px;line-height:1.5">Got a brand or gadget you want us to hunt? Reply to this email and tell us.</p>
<a href="${escapeHtml(link)}" style="display:inline-block;background:#1d1d1f;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:600">See today's drop</a>
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid #eee;font-size:12px;color:#6e6e73;line-height:1.5">
Zopli may earn a commission when you buy through its links; your price stays the same.<br>
<a href="${escapeHtml(unsubscribeUrl)}" style="color:#6e6e73">Unsubscribe</a> · ${escapeHtml(mailingAddress)}
</td></tr></table></td></tr></table></body></html>`;

  return { subject, html, text };
}

/** Blocks that ride inside the morning drop email. step 1 is the catch-up welcome. */
export function welcomeBlock(step) {
  const blocks = {
    1: {
      label: "NEW HERE? WELCOME",
      title: "Welcome to Zopli. Here's how it works.",
      rows: HOW_IT_WORKS,
      outro: "Got a brand or gadget you want us to hunt? Reply and tell us.",
    },
    2: {
      label: "NEW HERE? 2 OF 3",
      title: "How a drop makes the cut",
      rows: CHECKS,
      outro: "",
    },
    3: {
      label: "NEW HERE? 3 OF 3",
      title: "Know someone who'd love this?",
      rows: [],
      outro: "Forward this email or send them to zopli.io. Signup is free. And if there's a brand you want us to hunt, just reply.",
    },
  };
  const b = blocks[step];
  if (!b) return null;
  const html = `<tr><td style="padding:0 24px 24px">
<div style="background:#d7f1fd;border-radius:14px;padding:18px 18px 6px">
<p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:.08em;color:#0b4a6f">${escapeHtml(b.label)}</p>
<p style="margin:0 0 12px;font-size:18px;font-weight:700;line-height:1.3;color:#101828">${escapeHtml(b.title)}</p>
${b.rows.length ? `<table role="presentation" cellpadding="0" cellspacing="0" width="100%">${rowsHtml(b.rows)}</table>` : ""}
${b.outro ? `<p style="margin:0 0 14px;font-size:15px;line-height:1.5;color:#1d1d1f">${escapeHtml(b.outro)}</p>` : ""}
</div></td></tr>`;
  const text = [`${b.label}: ${b.title}`, b.rows.length ? rowsText(b.rows) : null, b.outro || null]
    .filter(Boolean)
    .join("\n");
  return { html, text };
}

/** Which welcome block (if any) a subscriber gets in the morning email. */
export function welcomeStepFor(confirmedAt, sentSteps, now = Date.now()) {
  if (!confirmedAt) return 0;
  const days = (now - new Date(confirmedAt).getTime()) / 86_400_000;
  if (!(days >= 0) || days > 14) return 0;
  if (!sentSteps.has(1)) return 1;
  if (days >= 3 && !sentSteps.has(2)) return 2;
  if (days >= 7 && !sentSteps.has(3)) return 3;
  return 0;
}

import { useState } from "react";

const SUPPORT_EMAIL = "support@zopli.io";

function PageShell({ eyebrow, title, sub, children }) {
  return (
    <div className="z-container z-anim-enter" style={{ maxWidth: 820, paddingBottom: 56 }}>
      <div className="z-page-hero">
        <span className="z-eyebrow">{eyebrow}</span>
        <h1 className="z-page-title">{title}</h1>
        {sub && <p className="z-page-sub">{sub}</p>}
      </div>
      <div className="z-info-body" style={{ display: "grid", gap: 28, fontSize: 16.5, lineHeight: 1.65 }}>
        {children}
      </div>
    </div>
  );
}

function Block({ heading, children }) {
  return (
    <section>
      <h2 style={{ fontSize: 22, margin: "0 0 8px" }}>{heading}</h2>
      {children}
    </section>
  );
}

export function AboutPage({ navigate }) {
  return (
    <PageShell
      eyebrow="About Zopli"
      title="One luxury deal a day, checked by a person."
      sub="Zopli finds one designer piece or premium gadget each day, sold new, at a real discount. No endless feed. No fake sales."
    >
      <Block heading="How it works">
        <p style={{ margin: 0 }}>
          A new drop goes live at midnight Eastern and lands in your inbox around 7 a.m. Each one is sold new by the
          brand or a retailer we vet. We check the price at the store the morning it drops and show what you save in
          dollars. Every Friday is Showpiece Friday: one piece worth $1,000 or more at full price, at half off or better.
        </p>
      </Block>
      <Block heading="How we pick">
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li>New items only. No pre-owned, no gray market.</li>
          <li>A real discount against what the item actually sold for recently, not an inflated “was” price.</li>
          <li>Stores that stand behind what they sell, with clear returns.</li>
          <li>Things we would buy ourselves. If a deal is weak, there is no drop that day rather than a bad one.</li>
        </ul>
      </Block>
      <Block heading="How Zopli makes money">
        <p style={{ margin: 0 }}>
          When you buy through a Zopli link, the store may pay us a commission. It never changes your price, and you
          pay the store directly, so we never see your card. No store pays to be the daily drop. If that ever changes,
          we will label it clearly.
        </p>
      </Block>
      <Block heading="Who’s behind it">
        <p style={{ margin: 0 }}>
          Zopli is founded and run by Andre, out of Miami, Florida. Every drop gets a final look from him before it goes
          live, and he reads the messages that come in.
        </p>
      </Block>
      <Block heading="Get in touch">
        <p style={{ margin: 0 }}>
          Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> or use the{" "}
          <button type="button" className="z-inline-link" onClick={() => navigate("/contact")}>
            contact form
          </button>
          . Mail: Zopli, 7950 NW 53rd Street, Miami, FL 33166.
        </p>
      </Block>
    </PageShell>
  );
}

const FAQS = [
  ["Is Zopli a store?", "No. Zopli picks the deal and links you to the store. You buy from the brand or retailer, and they handle payment, shipping, returns and warranty."],
  ["Are the items new and authentic?", "Yes. Zopli features new items only, sold by the brand or a retailer we vet. If a seller is not an authorized dealer for a brand, the drop says so and names the warranty that applies."],
  ["Where is my order? How do I return something?", "The store you bought from handles both. Look for their order confirmation email for tracking, and use their returns page. If you get stuck, write to us and we will point you to the right place."],
  ["Why is the price different now?", "We check every price at the store the morning it drops, but stores can change prices or sell out during the day. The final price is the one shown at the store’s checkout."],
  ["How does Zopli make money?", "Stores may pay us a commission when you buy through our links. It never changes your price, and it never decides which item we feature."],
  ["When do drops go live?", "At midnight Eastern, with the email around 7 a.m. Eastern. Each drop runs until the next one replaces it. Fridays are Showpiece Friday."],
  ["I’m not getting the emails. Or I want to stop them.", "Check your spam or Promotions folder and add drops@zopli.io to your contacts. Every email has a one-click unsubscribe link at the bottom."],
  ["Is my information safe?", "We keep only your email address, in an access-controlled database, over an encrypted connection. We never sell or rent it, and we never see your card because you pay the store directly. Ask us anytime to delete your data."],
  ["What is Zopli Plus?", "A paid membership that opens when Zopli reaches 1,000 subscribers: the drop at midnight, a second members-only pick, and price alerts. Shopping always stays free and never needs an account."],
  ["How do I reach a person?", `Use the contact form or email ${SUPPORT_EMAIL}. Common questions get an instant answer, and a real person replies to everything else within 1 to 2 business days.`],
];

export function FaqPage({ navigate }) {
  return (
    <PageShell eyebrow="Help" title="Questions, answered." sub="The short version of how Zopli works and where to get help.">
      {FAQS.map(([q, a]) => (
        <Block key={q} heading={q}>
          <p style={{ margin: 0 }}>{a}</p>
        </Block>
      ))}
      <p style={{ margin: 0 }}>
        Still need help?{" "}
        <button type="button" className="z-btn-orange" style={{ marginLeft: 6 }} onClick={() => navigate("/contact")}>
          Contact us
        </button>
      </p>
    </PageShell>
  );
}

const TOPICS = [
  ["order", "An order, shipping or a return"],
  ["price", "A price or something sold out"],
  ["email", "The daily email or unsubscribing"],
  ["partnership", "Brand or partnership"],
  ["other", "Something else"],
];

export function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", topic: "order", message: "", website: "" });
  const [state, setState] = useState({ busy: false, done: null, error: "" });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    if (state.busy) return;
    setState({ busy: true, done: null, error: "" });
    try {
      const r = await fetch("/api/support/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const body = await r.json().catch(() => ({}));
      if (!r.ok || !body.ok) {
        setState({ busy: false, done: null, error: body.error || "Could not send that. Please email support@zopli.io." });
        return;
      }
      setState({ busy: false, done: body.answer || "Thanks. We got your message.", error: "" });
    } catch {
      setState({ busy: false, done: null, error: "Could not send that. Please email support@zopli.io." });
    }
  }

  return (
    <PageShell
      eyebrow="Contact"
      title="Talk to Zopli."
      sub="Common questions get an instant answer by email. A real person replies to everything else within 1 to 2 business days."
    >
      {state.done ? (
        <section className="z-section" role="status">
          <h2 style={{ fontSize: 22, margin: "0 0 8px" }}>Message received.</h2>
          <p style={{ margin: 0, whiteSpace: "pre-line" }}>{state.done}</p>
          <p style={{ margin: "12px 0 0", fontSize: 14.5, color: "var(--z-ink-muted)" }}>A copy is on its way to your inbox.</p>
        </section>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14, maxWidth: 560 }}>
          <label style={{ display: "grid", gap: 6, fontWeight: 600 }}>
            Your name
            <input className="z-input" value={form.name} onChange={set("name")} maxLength={80} autoComplete="name" />
          </label>
          <label style={{ display: "grid", gap: 6, fontWeight: 600 }}>
            Email
            <input className="z-input" type="email" required value={form.email} onChange={set("email")} maxLength={254} autoComplete="email" />
          </label>
          <label style={{ display: "grid", gap: 6, fontWeight: 600 }}>
            What is it about?
            <select className="z-input" value={form.topic} onChange={set("topic")}>
              {TOPICS.map(([v, label]) => (
                <option key={v} value={v}>{label}</option>
              ))}
            </select>
          </label>
          <label style={{ display: "grid", gap: 6, fontWeight: 600 }}>
            Message
            <textarea className="z-input" required rows={6} value={form.message} onChange={set("message")} maxLength={4000} style={{ resize: "vertical" }} />
          </label>
          <label aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
            Website
            <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
          </label>
          <button type="submit" className="z-btn-orange" disabled={state.busy} style={{ justifySelf: "start" }}>
            {state.busy ? "Sending…" : "Send message"}
          </button>
          {state.error && <p role="alert" style={{ margin: 0, color: "#B42318" }}>{state.error}</p>}
          <p style={{ margin: 0, fontSize: 14, color: "var(--z-ink-muted)" }}>
            Or email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. We use your email only to answer you.
          </p>
        </form>
      )}
    </PageShell>
  );
}

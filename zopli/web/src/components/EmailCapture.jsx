import { useState } from "react";
import { submitSubscriberEmail } from "../lib/storage";
import { ZopliArrowRightIcon, ZopliCheckBadgeIcon } from "./ZopliIcons";

export default function EmailCapture({ subscribedEmail, onSubscribed, navigate }) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes("@") || submitting) return;
    setSubmitting(true);
    const updated = await submitSubscriberEmail(cleaned, "today_page");
    onSubscribed(updated);
    setEmail("");
    setSubmitting(false);
  }

  if (!import.meta.env.DEV) return <section className="z-email-panel" id="email-capture-box"><div className="z-email-inner"><h2 className="z-email-title">Daily deal alerts</h2><p>Daily email alerts are coming soon. Until then, check zopli.io each morning for the day’s pick.</p></div></section>;

  return (
    <section className="z-email-panel" id="email-capture-box" aria-labelledby="email-capture-heading">
      <div className="z-email-inner">
        <div className="z-email-copy">
          <span className="z-eyebrow-sky">Daily 7:00 AM EST Reveal</span>
          <h2 id="email-capture-heading" className="z-email-title">
            Don’t miss tomorrow’s surprise.
          </h2>
          <p className="z-email-sub">
            One thoughtfully vetted product at an exceptional price every morning. Clean, quick, and easy to unsubscribe
            anytime.
          </p>
        </div>

        <div className="z-email-action">
          {subscribedEmail ? (
            <div className="z-email-confirmed">
              <ZopliCheckBadgeIcon size={20} />
              <div>
                <strong>You’re on the list ({subscribedEmail})</strong>
                <p style={{ margin: "3px 0 0", fontSize: 13.5, color: "var(--z-ink-secondary)" }}>
                  Watch for tomorrow’s drop at 7:00 AM EST — or open your{" "}
                  <button
                    type="button"
                    className="z-inline-link"
                    onClick={() => navigate && navigate("/portal")}
                  >
                    Member Portal
                  </button>{" "}
                  to track saved items.
                </p>
              </div>
            </div>
          ) : (
            <form className="z-email-form" onSubmit={handleSubmit}>
              <input
                type="email"
                id="zopli-email-input"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address..."
                className="z-input"
                aria-label="Email address for daily ZOPLI drop"
              />
              <button type="submit" id="zopli-email-submit" className="z-btn-orange" disabled={submitting}>
                <span>{submitting ? "Joining..." : "Send Tomorrow’s Drop"}</span>
                <ZopliArrowRightIcon size={16} />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

import { useState } from "react";
import { submitSubscriberEmail } from "../lib/storage";
import { supabase } from "../lib/supabase";
import { signupSource } from "../lib/attribution";
import { ZopliArrowRightIcon, ZopliCheckBadgeIcon } from "./ZopliIcons";

function cameBackConfirmed() {
  try {
    return new URLSearchParams(window.location.search).get("confirmed") === "1";
  } catch {
    return false;
  }
}

/**
 * Daily email signup. The address is saved, then Supabase Auth sends a
 * confirmation link. Only confirmed addresses get the daily email and count
 * toward the subscriber milestones (waitlist at 500, membership at 1,000) (see the guest checkout migration).
 */
export default function EmailCapture({ subscribedEmail, onSubscribed, navigate }) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmed] = useState(cameBackConfirmed);

  async function handleSubmit(e) {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes("@") || submitting) return;
    setSubmitting(true);
    setError("");
    const updated = await submitSubscriberEmail(cleaned, signupSource("today_page"));
    if (supabase) {
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: cleaned,
        options: { emailRedirectTo: `${window.location.origin}/?confirmed=1`, shouldCreateUser: true },
      });
      if (authError) {
        setError(
          authError.status === 429
            ? "Lots of people are signing up right now. We saved your address; try again in a few minutes to get your confirmation email."
            : "We saved your address but could not send the confirmation email. Please try again in a few minutes."
        );
        setSubmitting(false);
        return;
      }
    }
    onSubscribed(updated);
    setEmail("");
    setSubmitting(false);
  }

  if (!supabase && !import.meta.env.DEV) {
    return (
      <section className="z-email-panel" id="email-capture-box">
        <div className="z-email-inner">
          <h2 className="z-email-title">Daily drop email</h2>
          <p>Email signup is temporarily unavailable. Check zopli.io each morning for the day’s pick.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="z-email-panel" id="email-capture-box" aria-labelledby="email-capture-heading">
      <div className="z-email-inner">
        <div className="z-email-copy">
          <span className="z-eyebrow-sky">Every morning, around 7 AM Eastern</span>
          <h2 id="email-capture-heading" className="z-email-title">
            Get tomorrow’s luxury drop by email.
          </h2>
          <p className="z-email-sub">
            One designer piece or premium gadget at a checked price, once a day. Confirm your address from the email
            we send, and unsubscribe with one click anytime.
          </p>
        </div>

        <div className="z-email-action">
          {confirmed ? (
            <div className="z-email-confirmed">
              <ZopliCheckBadgeIcon size={20} />
              <div>
                <strong>You’re confirmed.</strong>
                <p style={{ margin: "3px 0 0", fontSize: 13.5, color: "var(--z-ink-secondary)" }}>
                  The daily drop arrives around 7 AM Eastern.
                </p>
              </div>
            </div>
          ) : subscribedEmail ? (
            <div className="z-email-confirmed">
              <ZopliCheckBadgeIcon size={20} />
              <div>
                <strong>Check your inbox ({subscribedEmail})</strong>
                <p style={{ margin: "3px 0 0", fontSize: 13.5, color: "var(--z-ink-secondary)" }}>
                  Tap the link in the email from Zopli to confirm. Daily drops start after you confirm.
                  {import.meta.env.DEV && navigate && (
                    <>
                      {" "}
                      <button type="button" className="z-inline-link" onClick={() => navigate("/portal")}>
                        Member Portal
                      </button>
                    </>
                  )}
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
                <span>{submitting ? "Sending…" : "Email Me Each Drop"}</span>
                <ZopliArrowRightIcon size={16} />
              </button>
            </form>
          )}
          {error && <p style={{ marginTop: 8, fontSize: 13.5, color: "var(--z-red, #b42318)" }}>{error}</p>}
        </div>
      </div>
    </section>
  );
}

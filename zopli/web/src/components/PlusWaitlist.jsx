import { useState } from "react";
import { supabase } from "../lib/supabase";
import { signupSource } from "../lib/attribution";
import { ZopliCheckBadgeIcon } from "./ZopliIcons";

/**
 * Zopli Plus waitlist. Shown only after the free list reaches the waitlist
 * milestone (500 confirmed subscribers) and before paid membership opens
 * (1,000). Joining is free and only records interest.
 */
export default function PlusWaitlist({ membershipGate, defaultEmail }) {
  const [email, setEmail] = useState(defaultEmail || "");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  if (!supabase || !membershipGate?.waitlistOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || busy) return;
    setBusy(true);
    setError("");
    const { data, error: rpcError } = await supabase.rpc("join_plus_waitlist", {
      p_email: cleaned,
      p_source: signupSource("plus_waitlist"),
    });
    setBusy(false);
    if (rpcError || !data?.ok) {
      setError(data?.reason === "invalid_email" ? "That email doesn't look right." : "Could not save that just now. Please try again.");
      return;
    }
    setDone(true);
  }

  return (
    <section className="z-email-panel" id="plus-waitlist" aria-labelledby="plus-waitlist-heading" style={{ marginTop: 20 }}>
      <div className="z-email-inner">
        <div className="z-email-copy">
          <span className="z-eyebrow-sky">Coming soon · Zopli Plus</span>
          <h2 id="plus-waitlist-heading" className="z-email-title">
            See every drop first.
          </h2>
          <p className="z-email-sub">
            Plus members get the drop at midnight instead of 7 AM, a second members-only pick each day, and price alerts
            on the pieces they want. Join the waitlist for first access to founding-member pricing. It’s free.
          </p>
        </div>
        <div className="z-email-action">
          {done ? (
            <div className="z-email-confirmed">
              <ZopliCheckBadgeIcon size={20} />
              <div>
                <strong>You’re on the list.</strong>
                <p style={{ margin: "3px 0 0", fontSize: 13.5, color: "var(--z-ink-secondary)" }}>
                  We’ll email you before Zopli Plus opens.
                </p>
              </div>
            </div>
          ) : (
            <form className="z-email-form" onSubmit={handleSubmit}>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                className="z-input"
                aria-label="Email address for the Zopli Plus waitlist"
              />
              <button type="submit" className="z-btn-orange" disabled={busy}>
                <span>{busy ? "Saving…" : "Join the waitlist"}</span>
              </button>
              {error && <p role="alert" style={{ margin: "6px 0 0", fontSize: 13.5, color: "#B42318" }}>{error}</p>}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

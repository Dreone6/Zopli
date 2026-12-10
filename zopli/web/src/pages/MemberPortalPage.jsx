import { useState } from "react";
import { FOUNDER_PREVIEW_DATA } from "../data/founderPreviewData";
import { isSupabaseConfigured, sendMagicLinkEmail, signInWithGoogleOAuth, signOutOAuth } from "../lib/supabase";
import { startStripeLegacyCheckout, submitSubscriberEmail } from "../lib/storage";
import {
  ZopliArrowRightIcon,
  ZopliArrowUpRightIcon,
  ZopliBagIcon,
  ZopliBookmarkIcon,
  ZopliCardIcon,
  ZopliCheckBadgeIcon,
  ZopliCrownIcon,
  ZopliGoogleIcon,
  ZopliThumbDownIcon,
} from "../components/ZopliIcons";

export default function MemberPortalPage({
  state,
  onSignedIn,
  onSignOut,
  onRemoveSaved,
  onMarkBought,
  onSimulateLegacyUpgrade,
  membershipGate,
  navigate,
}) {
  const [tab, setTab] = useState("saved");
  const [emailInput, setEmailInput] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [billingInterval, setBillingInterval] = useState("annual");
  const [stripeNotice, setStripeNotice] = useState("");
  const [busyStripe, setBusyStripe] = useState(false);

  const plan = FOUNDER_PREVIEW_DATA.foundingLegacyPlan;
  const gate = membershipGate || { unlocked: false, confirmed: null, unlockAt: 1000, remaining: null, progressPct: 0 };
  const isPaidMember = state.memberTier === "founding_legacy";
  const totalSavedUsd = state.shoppingActivity
    .filter((a) => a.status === "verified_purchase" || a.status === "manual_bought")
    .reduce((sum, a) => sum + (a.savings || 0), 0);

  async function handleGoogleOAuth() {
    setAuthBusy(true);
    setAuthNotice("");
    const res = await signInWithGoogleOAuth();
    if (res.previewMode) {
      const updated = await submitSubscriberEmail("member@zopli.io", "google_oauth_preview", {
        name: "ZOPLI Member",
        provider: "google",
      });
      onSignedIn(updated);
      setAuthNotice(res.message);
    } else if (!res.ok) {
      setAuthNotice(res.message || "Unable to start Google sign-in.");
    }
    setAuthBusy(false);
  }

  async function handlePortalSignIn(e) {
    e.preventDefault();
    const cleaned = emailInput.trim();
    if (!cleaned.includes("@")) return;
    setAuthBusy(true);
    setAuthNotice("");

    const magic = await sendMagicLinkEmail(cleaned);
    const updated = await submitSubscriberEmail(cleaned, "member_portal", {
      provider: isSupabaseConfigured ? "magic_link" : "email",
    });
    onSignedIn(updated);
    setEmailInput("");
    setAuthNotice(magic.message || "");
    setAuthBusy(false);
  }

  async function handleSignOutClick() {
    await signOutOAuth();
    onSignOut();
    setAuthNotice("Signed out cleanly.");
  }

  async function handleStripeUpgrade() {
    setBusyStripe(true);
    setStripeNotice("");
    const result = await startStripeLegacyCheckout({
      email: state.memberEmail || "",
      interval: billingInterval,
    });
    setBusyStripe(false);
    if (result.redirected) return;
    if (!result.locked && import.meta.env.DEV) {
      onSimulateLegacyUpgrade(billingInterval === "monthly" ? "monthly_499" : "annual_39");
    }
    setStripeNotice(result.message || "Checkout is not available right now.");
  }

  async function handleStripeBillingPortal() {
    try {
      const resp = await fetch("/api/stripe/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId: state.stripeCustomerId || "cus_demo" }),
      });
      const data = await resp.json();
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setStripeNotice(data.message || "Stripe Billing Portal opens here once STRIPE_SECRET_KEY is configured.");
    } catch {
      setStripeNotice("Stripe Billing Portal ready at /api/stripe/portal once deployed to Vercel.");
    }
  }

  return (
    <div className="z-container z-anim-enter">
      <div className="z-section" style={{ marginTop: 0 }}>
        <div className="z-section-head">
          <div>
            <span className="z-eyebrow">ZOPLI Member Portal · Free &amp; Founding Legacy</span>
            <h1 className="z-page-title" style={{ marginTop: 4 }}>
              {state.memberName
                ? `Welcome back, ${state.memberName}`
                : state.memberEmail
                ? `Welcome back, ${state.memberEmail.split("@")[0]}`
                : "Your ZOPLI Shopping Portal"}
            </h1>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span
              className="z-pill-cat"
              style={
                state.memberTier === "founding_legacy"
                  ? { background: "var(--z-orange)", color: "var(--z-ink)" }
                  : { background: "#e0f2fe", color: "var(--z-sky-ink)" }
              }
            >
              {state.memberTier === "founding_legacy" ? "Founding Legacy Member" : "Free Member"}
            </span>
            {state.memberEmail && (
              <button type="button" className="z-btn-ghost" style={{ padding: "6px 12px", fontSize: 12.5 }} onClick={handleSignOutClick}>
                Sign out
              </button>
            )}
          </div>
        </div>

        {!state.memberEmail ? (
          <div className="z-auth-grid">
            <button
              type="button"
              id="google-oauth-btn"
              className="z-oauth-btn"
              onClick={handleGoogleOAuth}
              disabled={authBusy}
            >
              <ZopliGoogleIcon size={18} />
              <span>{isSupabaseConfigured ? "Continue with Google" : "Continue with Google (Preview)"}</span>
            </button>

            <span className="z-auth-or">or sign in with email</span>

            <form className="z-email-form" onSubmit={handlePortalSignIn} style={{ marginTop: 0, flex: 1 }}>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@example.com — passwordless magic link..."
                className="z-input"
              />
              <button type="submit" className="z-btn-orange" disabled={authBusy}>
                <span>Unlock Portal</span>
                <ZopliArrowRightIcon size={15} />
              </button>
            </form>
          </div>
        ) : (
          <div className="z-member-status-bar">
            <span>
              Signed in as <strong>{state.memberEmail}</strong>
              {state.authProvider ? ` (${state.authProvider})` : ""} · Member Sync ID:{" "}
              <code className="z-code-chip">{state.memberSubId}</code>
            </span>
          </div>
        )}

        {authNotice && <p className="z-notice-inline">{authNotice}</p>}
      </div>

      {/* Member Overview KPIs */}
      <div className="z-kpi-grid" style={{ marginTop: 18 }}>
        <div className="z-kpi-card">
          <span className="z-kpi-label">Lifetime Dollars Saved</span>
          <span className="z-kpi-value" style={{ color: "var(--z-green)" }}>
            ${totalSavedUsd.toFixed(2)}
          </span>
          <span className="z-kpi-sub">Compared to typical street prices</span>
        </div>
        <div className="z-kpi-card">
          <span className="z-kpi-label">Tracked Shopping</span>
          <span className="z-kpi-value">{state.shoppingActivity.length}</span>
          <span className="z-kpi-sub">Clicks &amp; confirmed buys</span>
        </div>
        <div className="z-kpi-card">
          <span className="z-kpi-label">Saved / Interested Queue</span>
          <span className="z-kpi-value">{state.savedQueue.length}</span>
          <span className="z-kpi-sub">Bookmarked drops &amp; alerts</span>
        </div>
        <div className="z-kpi-card">
          <span className="z-kpi-label">Passed Deals</span>
          <span className="z-kpi-value">{state.passedItems.length}</span>
          <span className="z-kpi-sub">Personalizes your preferences</span>
        </div>
      </div>

      {/* Portal Activity Tabs */}
      <div className="z-tabs-bar">
        <button type="button" className={`z-tab-pill ${tab === "saved" ? "is-active" : ""}`} onClick={() => setTab("saved")}>
          <ZopliBookmarkIcon size={14} saved={tab === "saved"} />
          <span>Interested Queue ({state.savedQueue.length})</span>
        </button>
        <button
          type="button"
          className={`z-tab-pill ${tab === "purchases" ? "is-active" : ""}`}
          onClick={() => setTab("purchases")}
        >
          <ZopliBagIcon size={14} />
          <span>Bought &amp; Clicked ({state.shoppingActivity.length})</span>
        </button>
        <button type="button" className={`z-tab-pill ${tab === "passed" ? "is-active" : ""}`} onClick={() => setTab("passed")}>
          <ZopliThumbDownIcon size={14} />
          <span>Passed On ({state.passedItems.length})</span>
        </button>
        <button type="button" className={`z-tab-pill ${tab === "legacy" ? "is-active" : ""}`} onClick={() => setTab("legacy")}>
          <ZopliCrownIcon size={14} />
          <span>Membership</span>
        </button>
      </div>

      {tab === "saved" && (
        <section className="z-section" style={{ marginTop: 0 }}>
          <h2 className="z-section-title" style={{ marginBottom: 12 }}>
            Saved &amp; Interested Queue
          </h2>
          {state.savedQueue.length === 0 ? (
            <p style={{ color: "var(--z-ink-muted)", fontSize: 14.5 }}>
              No saved items yet. Tap <strong>Save</strong> on Today’s Drop or any review in the{" "}
              <button type="button" className="z-inline-link" onClick={() => navigate("/archive")}>
                Archive
              </button>{" "}
              to build your personal queue.
            </p>
          ) : (
            <div className="z-data-table-wrap">
              <table className="z-data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Drop Price</th>
                    <th>Saved On</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {state.savedQueue.map((item) => (
                    <tr key={item.slug}>
                      <td>
                        <strong>{item.title}</strong>
                      </td>
                      <td>{item.category}</td>
                      <td>${Number(item.price || 0).toFixed(2)}</td>
                      <td>{item.savedAt}</td>
                      <td style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          className="z-btn-ghost"
                          style={{ padding: "5px 11px", fontSize: 12 }}
                          onClick={() => navigate(`/archive/${item.slug}`)}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          className="z-btn-ghost"
                          style={{ padding: "5px 11px", fontSize: 12 }}
                          onClick={() => onRemoveSaved(item)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "purchases" && (
        <section className="z-section" style={{ marginTop: 0 }}>
          <h2 className="z-section-title" style={{ marginBottom: 6 }}>
            Tracked Shopping &amp; Purchases
          </h2>
          <p style={{ fontSize: 13.5, color: "var(--z-ink-muted)", margin: "0 0 14px" }}>
            Clicking <strong>Buy It Now</strong> attaches your anonymous member sync token ({state.memberSubId}) so
            completed orders automatically reconcile and total up your lifetime savings.
          </p>
          {state.shoppingActivity.length === 0 ? (
            <p style={{ color: "var(--z-ink-muted)", fontSize: 14.5 }}>
              No shopping clicks logged yet. Visit{" "}
              <button type="button" className="z-inline-link" onClick={() => navigate("/")}>
                Today’s Drop
              </button>{" "}
              to start tracking your savings.
            </p>
          ) : (
            <div className="z-data-table-wrap">
              <table className="z-data-table">
                <thead>
                  <tr>
                    <th>Item &amp; Merchant</th>
                    <th>Price</th>
                    <th>Savings</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {state.shoppingActivity.map((act) => {
                    const bought = act.status === "verified_purchase" || act.status === "manual_bought";
                    return (
                      <tr key={act.slug}>
                        <td>
                          <strong>{act.title}</strong>
                          <div style={{ fontSize: 12, color: "var(--z-ink-muted)" }}>
                            {act.merchantName} · {act.clickedAt}
                          </div>
                        </td>
                        <td>${act.price.toFixed(2)}</td>
                        <td style={{ color: "var(--z-green)", fontWeight: 700 }}>+${act.savings.toFixed(2)}</td>
                        <td>
                          <span className={bought ? "z-ship-pill" : "z-comp-tag"}>
                            {act.status === "verified_purchase"
                              ? "Verified Purchase"
                              : act.status === "manual_bought"
                              ? "Marked Bought"
                              : "Clicked / Pending Sync"}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="z-btn-ghost"
                            style={{ padding: "5px 11px", fontSize: 12 }}
                            onClick={() => onMarkBought(act.slug)}
                          >
                            {bought ? "Undo Bought" : "Mark Bought"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "passed" && (
        <section className="z-section" style={{ marginTop: 0 }}>
          <h2 className="z-section-title" style={{ marginBottom: 12 }}>
            Deals You Passed On
          </h2>
          {state.passedItems.length === 0 ? (
            <p style={{ color: "var(--z-ink-muted)", fontSize: 14.5 }}>
              No passed deals logged yet. Clicking <strong>Pass</strong> on a daily drop records it here to help tailor
              future category alerts.
            </p>
          ) : (
            <div className="z-data-table-wrap">
              <table className="z-data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Drop Price</th>
                    <th>Passed Date</th>
                  </tr>
                </thead>
                <tbody>
                  {state.passedItems.map((item) => (
                    <tr key={item.slug}>
                      <td>
                        <strong>{item.title}</strong>
                      </td>
                      <td>{item.category}</td>
                      <td>${item.price.toFixed(2)}</td>
                      <td>{item.passedAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "legacy" && !gate.unlocked && !isPaidMember && (
        <section className="z-section" style={{ marginTop: 0 }} aria-labelledby="membership-locked-title">
          <span className="z-eyebrow">Membership · Opening Soon</span>
          <h2 id="membership-locked-title" className="z-section-title">
            Membership opens at {gate.unlockAt.toLocaleString()} subscribers
          </h2>
          <p className="z-hero-sub" style={{ marginTop: 6 }}>
            Shopping is free and needs no account. Paid membership unlocks once {gate.unlockAt.toLocaleString()} readers
            have confirmed their email.
          </p>
          <div
            className="z-gate-meter"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={gate.unlockAt}
            aria-valuenow={gate.confirmed ?? 0}
            aria-label="Confirmed subscribers toward membership launch"
          >
            <div className="z-gate-meter-fill" style={{ width: `${gate.progressPct}%` }} />
          </div>
          <p className="z-gate-meter-label">
            {gate.confirmed === null
              ? "Subscriber count unavailable right now."
              : `${gate.confirmed.toLocaleString()} of ${gate.unlockAt.toLocaleString()} confirmed · ${gate.remaining.toLocaleString()} to go`}
          </p>
          {!state.memberEmail && (
            <p className="z-gate-meter-label">Sign in above with your email to confirm it and count toward the launch.</p>
          )}
        </section>
      )}

      {tab === "legacy" && (gate.unlocked || isPaidMember) && (
        <section className="z-section" style={{ marginTop: 0 }}>
          <div className="z-section-head">
            <div>
              <span className="z-eyebrow">Stripe Web Billing · Annual-First Lock-In</span>
              <h2 className="z-section-title">Founding Legacy Membership (First {plan.cohortCap} Seats)</h2>
            </div>
            {state.memberTier === "founding_legacy" && (
              <span className="z-ship-pill" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <ZopliCheckBadgeIcon size={15} /> Active Founding Legacy
              </span>
            )}
          </div>

          <div className="z-tabs-bar" style={{ marginBottom: 16 }}>
            <button
              type="button"
              className={`z-tab-pill ${billingInterval === "annual" ? "is-active" : ""}`}
              onClick={() => setBillingInterval("annual")}
            >
              Annual · $3.25/mo ($39/yr — Save 35%)
            </button>
            <button
              type="button"
              className={`z-tab-pill ${billingInterval === "monthly" ? "is-active" : ""}`}
              onClick={() => setBillingInterval("monthly")}
            >
              Monthly · $4.99/mo
            </button>
          </div>

          <ul style={{ margin: "0 0 20px", paddingLeft: 18, fontSize: 14.5, color: "var(--z-ink-secondary)", lineHeight: 1.7 }}>
            {plan.perks.map((p) => (
              <li key={p.title} style={{ marginBottom: 6 }}>
                <strong>{p.title}:</strong> {p.detail}
              </li>
            ))}
          </ul>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {state.memberTier !== "founding_legacy" ? (
              <button type="button" className="z-btn-orange" onClick={handleStripeUpgrade} disabled={busyStripe}>
                <ZopliCardIcon size={16} />
                <span>
                  {busyStripe
                    ? "Opening Stripe Checkout..."
                    : billingInterval === "annual"
                    ? "Upgrade via Stripe — $39/yr ($3.25/mo)"
                    : "Upgrade via Stripe — $4.99/mo"}
                </span>
              </button>
            ) : (
              <button type="button" className="z-btn-ghost" onClick={handleStripeBillingPortal}>
                <span>Manage / Cancel in Stripe Billing Portal</span>
                <ZopliArrowUpRightIcon size={15} />
              </button>
            )}
          </div>

          {stripeNotice && <p className="z-notice-inline">{stripeNotice}</p>}
        </section>
      )}
    </div>
  );
}

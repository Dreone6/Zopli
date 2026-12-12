import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import ManualDropForm from "./ManualDropForm";
import AdminMetricsPanel from "./AdminMetricsPanel";
import SavedPicksPanel from "./SavedPicksPanel";

const BASIS_LABEL = {
  authorized_retailer: "Authorized retailer",
  authenticated_resale: "Authenticated resale",
  certified_refurbished: "Certified refurbished",
  independent_retailer: "Independent retailer",
};

function money(value) {
  const n = Number(value);
  return Number.isFinite(n) ? `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "n/a";
}

/**
 * Founder approval queue for the daily drop.
 * Before 1,000 confirmed subscribers, the engine stages its top 3 and the founder
 * approves one here. After the milestone the pick is automatic and this panel
 * becomes a read-only record.
 * All permission checks happen in the database (is_zopli_admin), never here.
 */
const QUEUE_DAYS = 15;

function nyDate(offsetDays) {
  const ny = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
  ny.setDate(ny.getDate() + offsetDays);
  return `${ny.getFullYear()}-${String(ny.getMonth() + 1).padStart(2, "0")}-${String(ny.getDate()).padStart(2, "0")}`;
}

function dayLabel(isoDate) {
  return new Date(`${isoDate}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export default function DailyApprovalPanel({ membershipGate }) {
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [candidates, setCandidates] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => setSession(data?.session || null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => sub?.subscription?.unsubscribe();
  }, []);

  // Every day from today through two weeks out, so nothing pending is hidden
  // behind a day that is already decided.
  const loadQueue = useCallback(async () => {
    setLoading(true);
    const dates = Array.from({ length: QUEUE_DAYS }, (_, i) => nyDate(i));
    const results = await Promise.all(dates.map((d) => supabase.rpc("list_drop_candidates", { p_date: d })));
    setLoading(false);
    const failed = results.find((r) => r.error);
    if (failed) {
      setNotice(`Could not load candidates: ${failed.error.message}`);
      return;
    }
    setCandidates(results.flatMap((r) => r.data || []));
  }, []);

  useEffect(() => {
    if (!supabase || !session) {
      setIsAdmin(null);
      return;
    }
    supabase.rpc("is_zopli_admin").then(({ data }) => {
      const ok = data === true;
      setIsAdmin(ok);
      if (ok) loadQueue();
    });
  }, [session, loadQueue]);

  // Email + password is the everyday sign-in; the session is saved in this
  // browser and refreshes itself, so it stays signed in until "Sign out".
  async function handlePasswordSignIn(e) {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!clean || !password) return;
    setAuthBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: clean, password });
    setAuthBusy(false);
    if (error) setNotice("That email and password don't match. Use the email link below if you haven't set a password yet.");
    else {
      setPassword("");
      setNotice("");
    }
  }

  // One-time path: first sign-in (to set a password) or a forgotten password.
  async function handleSendLink() {
    const clean = email.trim().toLowerCase();
    if (!clean) {
      setNotice("Type your email first.");
      return;
    }
    const { error } = await supabase.auth.signInWithOtp({
      email: clean,
      options: { emailRedirectTo: `${window.location.origin}/admin`, shouldCreateUser: false },
    });
    setNotice(error ? error.message : `Sign-in link sent to ${clean}. Open it in this same browser, then set a password.`);
  }

  const [showPasswordForm, setShowPasswordForm] = useState(false);

  async function handleSetPassword(e) {
    e.preventDefault();
    if (newPassword.length < 10) {
      setNotice("Use at least 10 characters.");
      return;
    }
    setAuthBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword, data: { password_set: true } });
    setAuthBusy(false);
    if (error) setNotice(`Password not saved: ${error.message}`);
    else {
      setNewPassword("");
      setShowPasswordForm(false);
      setNotice("Password saved. From now on, sign in with your email and this password.");
    }
  }

  async function handleApprove(candidate) {
    const title = candidate.payload?.title || "this candidate";
    if (!window.confirm(`Publish "${title}" as the drop for ${candidate.target_date}? The others for that day move to Saved picks.`)) {
      return;
    }
    setBusyId(candidate.id);
    const { error } = await supabase.rpc("approve_drop_candidate", { p_id: candidate.id });
    setBusyId(null);
    setNotice(error ? `Not published: ${error.message}` : `Published "${title}" for ${candidate.target_date}.`);
    loadQueue();
  }

  async function handleDiscard(candidate) {
    const title = candidate.payload?.title || "this candidate";
    if (!window.confirm(`Remove "${title}" from the queue?`)) return;
    setBusyId(candidate.id);
    const { error } = await supabase.rpc("admin_discard_candidate", { p_id: candidate.id });
    setBusyId(null);
    setNotice(error ? `Not removed: ${error.message}` : `Removed "${title}".`);
    loadQueue();
  }

  const autoMode = membershipGate?.unlocked === true;

  const [waitlistCount, setWaitlistCount] = useState(null);
  useEffect(() => {
    if (!supabase || !isAdmin) return;
    supabase.rpc("plus_waitlist_count").then(({ data, error }) => setWaitlistCount(error ? null : data));
  }, [isAdmin]);
  const gateLine =
    membershipGate && membershipGate.confirmed !== null
      ? `${membershipGate.confirmed.toLocaleString()} confirmed subscribers · Plus waitlist opens at ${membershipGate.waitlistAt.toLocaleString()}` +
        (waitlistCount !== null ? ` (${waitlistCount.toLocaleString()} joined)` : "") +
        ` · membership and automatic picks at ${membershipGate.unlockAt.toLocaleString()}`
      : null;

  let body;
  if (!supabase) {
    body = <p>Supabase is not configured for this deployment.</p>;
  } else if (!session) {
    body = (
      <div style={{ maxWidth: 420 }}>
        <form onSubmit={handlePasswordSignIn} style={{ display: "grid", gap: 10 }}>
          <input
            type="email"
            name="username"
            autoComplete="username"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="z-input"
            style={{ padding: "10px 12px" }}
          />
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="z-input"
            style={{ padding: "10px 12px" }}
          />
          <button type="submit" className="z-btn-orange" disabled={authBusy}>
            {authBusy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p style={{ marginTop: 14, fontSize: 13.5, color: "var(--z-ink-secondary)" }}>
          First time, or forgot your password?{" "}
          <button type="button" className="z-legal-link" onClick={handleSendLink}>Email me a one-time link</button>
        </p>
      </div>
    );
  } else if (isAdmin === null) {
    body = <p>Checking access…</p>;
  } else if (!isAdmin) {
    body = (
      <div>
        <p>{session.user.email} is not on the founder list.</p>
        <button type="button" className="z-btn-ghost" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
    );
  } else if (loading) {
    body = <p>Loading candidates…</p>;
  } else {
    const byDate = candidates.reduce((acc, c) => {
      (acc[c.target_date] = acc[c.target_date] || []).push(c);
      return acc;
    }, {});
    const days = Object.keys(byDate).sort();
    body = (
      <div>
        {days.length === 0 ? (
          <p>No candidates for the next two weeks. The engine stages the next top 3 after its daily run, or add one by hand below.</p>
        ) : (
          days.map((day) => {
            const list = byDate[day].sort((a, b) => a.slot - b.slot);
            const published = list.find((c) => c.status === "approved");
            const pending = list.filter((c) => c.status === "pending");
            const showpiece = list.some((c) => c.payload?.drop_type === "showpiece");
            return (
              <div key={day} style={{ marginBottom: 28 }}>
                <h2 style={{ fontSize: 18, margin: "0 0 4px" }}>
                  {dayLabel(day)}
                  {showpiece && (
                    <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: "var(--z-ink)", color: "#fff", verticalAlign: "middle" }}>
                      SHOWPIECE
                    </span>
                  )}
                </h2>
                <p style={{ margin: "0 0 10px", fontSize: 13.5, color: "var(--z-ink-muted)" }}>
                  {published
                    ? `Published: ${published.payload?.title || "a drop"}.`
                    : pending.length
                      ? autoMode
                        ? "Automatic mode: member votes and the score pick the winner."
                        : `Pick one of ${pending.length}. The others are declined automatically.`
                      : "Nothing pending."}
                </p>
                <div style={{ display: "grid", gap: 12 }}>
                  {list.map((c) => {
                    const p = c.payload || {};
                    const off = Math.round(Number(p.discount_vs_90d_pct) || 0);
                    return (
                      <div
                        key={c.id}
                        style={{
                          display: "flex",
                          gap: 12,
                          padding: 12,
                          border: "1px solid var(--z-border, #e5e5e5)",
                          borderRadius: 12,
                          background: c.status === "approved" ? "rgba(22,163,74,0.06)" : "var(--z-surface, #fff)",
                          opacity: c.status === "rejected" ? 0.55 : 1,
                        }}
                      >
                        {p.image_url ? (
                          <img src={p.image_url} alt="" style={{ width: 84, height: 84, objectFit: "contain", borderRadius: 8, background: "#f6f6f6", flexShrink: 0 }} />
                        ) : null}
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <strong style={{ display: "block", lineHeight: 1.3 }}>{p.title}</strong>
                          <div style={{ fontSize: 12.5, color: "var(--z-ink-muted)", margin: "2px 0 4px" }}>
                            {p.merchant_name} · {BASIS_LABEL[p.quality_basis] || p.quality_basis}
                            {p.rating != null ? ` · ${p.rating}★ (${Number(p.review_count || 0).toLocaleString()})` : ""}
                          </div>
                          <div style={{ fontSize: 15 }}>
                            <strong>{money(p.current_price)}</strong>{" "}
                            <span style={{ textDecoration: "line-through", color: "var(--z-ink-muted)" }}>{money(p.typical_90d_price)}</span>{" "}
                            <span style={{ color: "var(--z-green)", fontWeight: 700 }}>-{off}%</span>
                          </div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 8 }}>
                            {p.affiliate_url && (
                              <a href={p.affiliate_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13 }}>
                                Check listing
                              </a>
                            )}
                            {c.status === "pending" ? (
                              <>
                                {!autoMode && (
                                  <button
                                    type="button"
                                    className="z-btn-orange"
                                    style={{ padding: "6px 14px", fontSize: 13 }}
                                    disabled={busyId !== null}
                                    onClick={() => handleApprove(c)}
                                  >
                                    {busyId === c.id ? "Working…" : "Approve"}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="z-btn-ghost"
                                  style={{ padding: "6px 14px", fontSize: 13 }}
                                  disabled={busyId !== null}
                                  onClick={() => handleDiscard(c)}
                                >
                                  Remove
                                </button>
                              </>
                            ) : (
                              <>
                                <span className={c.status === "approved" ? "z-ship-pill" : "z-comp-tag"}>
                                  {c.status === "approved" ? "Published" : "Declined"}
                                </span>
                                {c.status === "approved" ? (
                                  <a
                                    href={`/pack/${c.id}.csv`}
                                    className="z-btn"
                                    style={{ padding: "6px 14px", fontSize: 13, textDecoration: "none" }}
                                    title="Metricool file with this day's reel, story, last call and tomorrow's teaser"
                                  >
                                    Social posts (CSV)
                                  </a>
                                ) : null}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
        <SavedPicksPanel refreshKey={candidates} onRequeued={loadQueue} />
        <details style={{ marginTop: 20 }}>
          <summary style={{ cursor: "pointer", fontWeight: 700 }}>Add a product by hand</summary>
          <div style={{ marginTop: 12 }}>
            <ManualDropForm onStaged={loadQueue} />
          </div>
        </details>
      </div>
    );
  }

  return (
    <section className="z-container z-anim-enter" style={{ paddingTop: 32, paddingBottom: 48 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div>
          <span className="z-eyebrow">Founder</span>
          <h1 className="z-section-title">{isAdmin ? "Dashboard" : "Founder sign-in"}</h1>
          {isAdmin && gateLine && <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--z-ink-muted)" }}>{gateLine}</p>}
        </div>
        {session && (
          <div style={{ display: "flex", gap: 8 }}>
            {isAdmin && session?.user?.user_metadata?.password_set && (
              <button type="button" className="z-btn-ghost" style={{ padding: "6px 12px", fontSize: 13 }} onClick={() => setShowPasswordForm((v) => !v)}>
                Change password
              </button>
            )}
            <button type="button" className="z-btn-ghost" style={{ padding: "6px 12px", fontSize: 13 }} onClick={() => supabase.auth.signOut()}>
              Sign out
            </button>
          </div>
        )}
      </div>
      {isAdmin && (!session?.user?.user_metadata?.password_set || showPasswordForm) && (
        <form onSubmit={handleSetPassword} className="z-section" style={{ marginTop: 0, marginBottom: 20, display: "grid", gap: 10, maxWidth: 520 }}>
          <strong>{session?.user?.user_metadata?.password_set ? "Choose a new password" : "Set a password so you never need the email link again"}</strong>
          <input type="email" name="username" autoComplete="username" value={session.user.email} readOnly hidden />
          <input
            type="password"
            name="new-password"
            autoComplete="new-password"
            placeholder="New password, 10 characters or more"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="z-input"
            style={{ padding: "10px 12px" }}
          />
          <button type="submit" className="z-btn-orange" disabled={authBusy}>Save password</button>
        </form>
      )}
      {isAdmin && <AdminMetricsPanel />}
      {isAdmin && <h2 style={{ fontSize: 20, margin: "8px 0 12px" }}>Daily drop approval</h2>}
      {body}
      {notice && <p style={{ marginTop: 12 }}>{notice}</p>}
    </section>
  );
}

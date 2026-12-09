import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import ManualDropForm from "./ManualDropForm";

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
 * Before 500 confirmed subscribers, the engine stages its top 3 and the founder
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

  async function handleSendLink(e) {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!clean) return;
    const { error } = await supabase.auth.signInWithOtp({
      email: clean,
      options: { emailRedirectTo: `${window.location.origin}/admin` },
    });
    setNotice(error ? error.message : `Sign-in link sent to ${clean}.`);
  }

  async function handleApprove(candidate) {
    const title = candidate.payload?.title || "this candidate";
    if (!window.confirm(`Publish "${title}" as the drop for ${candidate.target_date}? The other two will be declined.`)) {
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

  let body;
  if (!supabase) {
    body = <p>Supabase is not configured for this deployment.</p>;
  } else if (!session) {
    body = (
      <form onSubmit={handleSendLink} style={{ display: "flex", gap: 8, flexWrap: "wrap", maxWidth: 520 }}>
        <input
          type="email"
          required
          placeholder="Founder email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="z-input"
          style={{ flex: 1, minWidth: 220, padding: "10px 12px" }}
        />
        <button type="submit" className="z-btn-orange">Email me a sign-in link</button>
      </form>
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
                              <span className={c.status === "approved" ? "z-ship-pill" : "z-comp-tag"}>
                                {c.status === "approved" ? "Published" : "Declined"}
                              </span>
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
        <details style={{ marginTop: 8 }}>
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
      <span className="z-eyebrow">Founder</span>
      <h1 className="z-section-title">Daily drop approval</h1>
      {body}
      {notice && <p style={{ marginTop: 12 }}>{notice}</p>}
    </section>
  );
}

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

function money(value) {
  const n = Number(value);
  return Number.isFinite(n) ? `$${n.toFixed(2)}` : "n/a";
}

/**
 * Founder approval queue for the daily drop.
 * Before 500 confirmed subscribers, the engine stages its top 3 and the founder
 * approves one here. After the milestone the pick is automatic and this panel
 * becomes a read-only record.
 * All permission checks happen in the database (is_zopli_admin), never here.
 */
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

  const loadQueue = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase.rpc("list_drop_candidates", { p_date: null });
    setLoading(false);
    if (error) {
      setNotice(`Could not load candidates: ${error.message}`);
      return;
    }
    setCandidates(data || []);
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
  } else if (candidates.length === 0) {
    body = <p>No candidates waiting. The engine stages the next top 3 after its daily run.</p>;
  } else {
    const target = candidates[0].target_date;
    body = (
      <div>
        <p style={{ marginBottom: 12 }}>
          Candidates for <strong>{target}</strong>.{" "}
          {autoMode
            ? "Automatic mode is on: member votes and the score pick the winner."
            : "Pick one. The other two are declined automatically."}
        </p>
        <div className="z-data-table-wrap">
          <table className="z-data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Product</th>
                <th>Price / 90-day</th>
                <th>Rating</th>
                <th>Score</th>
                <th>Decision</th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((c) => {
                const p = c.payload || {};
                return (
                  <tr key={c.id}>
                    <td>{c.slot}</td>
                    <td>
                      <strong>{p.title}</strong>
                      <div style={{ fontSize: 12, color: "var(--z-ink-muted)" }}>
                        {p.category} · {p.merchant_name} · {p.affiliate_network}
                      </div>
                      {p.affiliate_url && (
                        <a href={p.affiliate_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12 }}>
                          Check listing
                        </a>
                      )}
                    </td>
                    <td>
                      {money(p.current_price)} / {money(p.typical_90d_price)}{" "}
                      <span style={{ color: "var(--z-green)" }}>(-{Math.round(Number(p.discount_vs_90d_pct) || 0)}%)</span>
                    </td>
                    <td>
                      {p.rating} ({Number(p.review_count || 0).toLocaleString()})
                    </td>
                    <td>
                      <strong>{Number(c.final_z_score || 0).toFixed(1)}</strong>
                    </td>
                    <td>
                      {c.status === "pending" ? (
                        autoMode ? (
                          <span>Waiting for auto pick</span>
                        ) : (
                          <button
                            type="button"
                            className="z-btn-orange"
                            style={{ padding: "6px 12px", fontSize: 12.5 }}
                            disabled={busyId !== null}
                            onClick={() => handleApprove(c)}
                          >
                            {busyId === c.id ? "Publishing…" : "Approve"}
                          </button>
                        )
                      ) : (
                        <span className={c.status === "approved" ? "z-ship-pill" : "z-comp-tag"}>
                          {c.status === "approved" ? "Published" : "Declined"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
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

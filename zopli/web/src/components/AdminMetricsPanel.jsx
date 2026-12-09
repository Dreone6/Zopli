import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

/**
 * Founder dashboard: live numbers from admin_dashboard_metrics() in Supabase.
 * The database checks the founder login (is_zopli_admin); this component only
 * displays what it returns. "Download data" saves the same snapshot as JSON so
 * it can be handed to whatever runs the business decisions.
 */

const WINDOWS = [7, 30, 90];

const money = (n) =>
  `$${Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const count = (n) => Number(n || 0).toLocaleString("en-US");
const pct = (num, den) => (Number(den) > 0 ? `${((Number(num) / Number(den)) * 100).toFixed(1)}%` : "n/a");
const dayLabel = (iso) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

const tableStyle = { width: "100%", borderCollapse: "collapse", fontSize: 13.5 };
const th = { textAlign: "left", padding: "8px 10px", borderBottom: "1px solid var(--z-border-strong)", color: "var(--z-ink-muted)", fontWeight: 600, whiteSpace: "nowrap" };
const td = { padding: "8px 10px", borderBottom: "1px solid var(--z-border)", verticalAlign: "top" };
const num = { ...td, textAlign: "right", whiteSpace: "nowrap" };

function Kpi({ label, value, sub }) {
  return (
    <div className="z-kpi-card">
      <div className="z-kpi-label">{label}</div>
      <div className="z-kpi-value">{value}</div>
      {sub && <div className="z-kpi-sub">{sub}</div>}
    </div>
  );
}

function Block({ title, children, note }) {
  return (
    <div style={{ marginTop: 24 }}>
      <h3 style={{ fontSize: 16, margin: "0 0 8px" }}>{title}</h3>
      {note && <p style={{ margin: "0 0 8px", fontSize: 13, color: "var(--z-ink-muted)" }}>{note}</p>}
      <div style={{ overflowX: "auto" }}>{children}</div>
    </div>
  );
}

export default function AdminMetricsPanel() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError("");
    const { data: result, error: err } = await supabase.rpc("admin_dashboard_metrics", { p_days: days });
    if (err) setError(err.message || "Could not load the numbers.");
    else setData(result);
    setLoading(false);
  }, [days]);

  useEffect(() => {
    load();
  }, [load]);

  function download() {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zopli-metrics-${new Date().toISOString().slice(0, 10)}-${days}d.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const s = data?.subscribers || {};
  const c = data?.clicks || {};
  const sales = data?.sales || {};

  return (
    <section className="z-section" style={{ marginTop: 0, marginBottom: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <span className="z-eyebrow">Live numbers</span>
          <h2 style={{ margin: "4px 0 0", fontSize: 22 }}>How Zopli is doing</h2>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {WINDOWS.map((w) => (
            <button
              key={w}
              type="button"
              className={w === days ? "z-btn-orange" : "z-btn-ghost"}
              style={{ padding: "6px 12px", fontSize: 13 }}
              onClick={() => setDays(w)}
            >
              {w} days
            </button>
          ))}
          <button type="button" className="z-btn-ghost" style={{ padding: "6px 12px", fontSize: 13 }} onClick={load} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh"}
          </button>
          <button type="button" className="z-btn-ghost" style={{ padding: "6px 12px", fontSize: 13 }} onClick={download} disabled={!data}>
            Download data
          </button>
        </div>
      </div>

      {error && <p style={{ color: "var(--z-red)", marginTop: 12 }}>{error}</p>}
      {!data && !error && <p style={{ marginTop: 12 }}>Loading the numbers…</p>}

      {data && (
        <>
          <div className="z-kpi-grid" style={{ marginTop: 16 }}>
            <Kpi label="Active subscribers" value={count(s.active)} sub={`${count(s.new_7d)} new this week`} />
            <Kpi label={`New subscribers, ${days} days`} value={count(s.new_window)} sub={`${count(s.unsubscribed_window)} unsubscribed`} />
            <Kpi label={`Clicks to stores, ${days} days`} value={count(c.window)} sub={`${count(c.last_7d)} this week`} />
            <Kpi label={`Orders, ${days} days`} value={count(sales.orders)} sub={`${pct(sales.orders, c.window)} of clicks`} />
            <Kpi label={`Sales value, ${days} days`} value={money(sales.order_value)} sub="What shoppers spent at the stores" />
            <Kpi label={`Commission, ${days} days`} value={money(sales.commission)} sub={`${money(sales.reversed_commission)} reversed`} />
          </div>

          {Number(sales.orders) === 0 && (
            <p style={{ marginTop: 14, fontSize: 13.5, color: "var(--z-ink-secondary)" }}>
              Orders and commission fill in once the Sovrn and Awin keys are added and their reports sync. Shoppers pay the
              stores directly, so Zopli sees each sale as the network reports it: amount, commission and which subscriber's
              link it came through, never card details.
            </p>
          )}

          <Block title="Drops" note="Clicks, sales and Ponder or Pass votes for each drop, newest first.">
            <table style={tableStyle}>
              <thead>
                <tr>
                  <th style={th}>Date</th>
                  <th style={th}>Drop</th>
                  <th style={{ ...th, textAlign: "right" }}>Price</th>
                  <th style={{ ...th, textAlign: "right" }}>Clicks</th>
                  <th style={{ ...th, textAlign: "right" }}>Orders</th>
                  <th style={{ ...th, textAlign: "right" }}>Commission</th>
                  <th style={{ ...th, textAlign: "right" }}>Ponder / Pass</th>
                </tr>
              </thead>
              <tbody>
                {(data.by_drop || []).map((d) => (
                  <tr key={d.drop_date}>
                    <td style={td}>{dayLabel(d.drop_date)}{d.drop_type === "showpiece" ? " · Showpiece" : ""}</td>
                    <td style={td}>{d.title}<div style={{ color: "var(--z-ink-muted)", fontSize: 12.5 }}>{d.merchant_name}</div></td>
                    <td style={num}>{money(d.current_price)}</td>
                    <td style={num}>{count(d.clicks)}</td>
                    <td style={num}>{count(d.orders)}</td>
                    <td style={num}>{money(d.commission)}</td>
                    <td style={num}>{count(d.verdicts?.ponder)} / {count(d.verdicts?.pass)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Block>

          <Block title="Top buyers" note="Subscribers whose links led to the most commission. Names and emails only, from Zopli's own list.">
            {(data.top_buyers || []).length === 0 ? (
              <p style={{ margin: 0, fontSize: 13.5 }}>No reported sales yet.</p>
            ) : (
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={th}>Subscriber</th>
                    <th style={{ ...th, textAlign: "right" }}>Orders</th>
                    <th style={{ ...th, textAlign: "right" }}>Spent</th>
                    <th style={{ ...th, textAlign: "right" }}>Commission</th>
                    <th style={{ ...th, textAlign: "right" }}>Referrals</th>
                  </tr>
                </thead>
                <tbody>
                  {data.top_buyers.map((b) => (
                    <tr key={b.email}>
                      <td style={td}>{b.display_name || b.email}<div style={{ color: "var(--z-ink-muted)", fontSize: 12.5 }}>{b.email}</div></td>
                      <td style={num}>{count(b.orders)}</td>
                      <td style={num}>{money(b.order_value)}</td>
                      <td style={num}>{money(b.commission)}</td>
                      <td style={num}>{count(b.referral_count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Block>

          <Block title="Stores">
            {(data.by_merchant || []).length === 0 ? (
              <p style={{ margin: 0, fontSize: 13.5 }}>No clicks yet in this window.</p>
            ) : (
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={th}>Store</th>
                    <th style={{ ...th, textAlign: "right" }}>Clicks</th>
                    <th style={{ ...th, textAlign: "right" }}>Orders</th>
                    <th style={{ ...th, textAlign: "right" }}>Commission</th>
                  </tr>
                </thead>
                <tbody>
                  {data.by_merchant.map((m) => (
                    <tr key={m.merchant || "unknown"}>
                      <td style={td}>{m.merchant || "Unknown"}</td>
                      <td style={num}>{count(m.clicks)}</td>
                      <td style={num}>{count(m.orders)}</td>
                      <td style={num}>{money(m.commission)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Block>

          <Block title="Where subscribers come from">
            <table style={tableStyle}>
              <tbody>
                {(data.signups_by_source || []).map((r) => (
                  <tr key={r.source}>
                    <td style={td}>{r.source}</td>
                    <td style={num}>{count(r.count)}</td>
                  </tr>
                ))}
                <tr>
                  <td style={td}>Joined through a referral (all time)</td>
                  <td style={num}>{count(s.referred_total)}</td>
                </tr>
              </tbody>
            </table>
          </Block>

          <Block title="Daily email">
            {(data.email_sends || []).length === 0 ? (
              <p style={{ margin: 0, fontSize: 13.5 }}>No sends logged yet. The first goes out with the first live drop.</p>
            ) : (
              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={th}>Date</th>
                    <th style={th}>Status</th>
                    <th style={{ ...th, textAlign: "right" }}>Sent to</th>
                  </tr>
                </thead>
                <tbody>
                  {data.email_sends.map((e) => (
                    <tr key={e.drop_date}>
                      <td style={td}>{dayLabel(e.drop_date)}</td>
                      <td style={{ ...td, color: e.error ? "var(--z-red)" : undefined }}>{e.error ? `${e.status}: ${e.error}` : e.status}</td>
                      <td style={num}>{count(e.recipients)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Block>

          <p style={{ marginTop: 16, fontSize: 12.5, color: "var(--z-ink-muted)" }}>
            Updated {new Date(data.generated_at).toLocaleString("en-US", { timeZone: "America/New_York" })} Eastern.
            Restock waitlist: {count(data.restock_waitlist)}.
          </p>
        </>
      )}
    </section>
  );
}

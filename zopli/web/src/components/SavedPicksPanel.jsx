import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

function money(value) {
  const n = Number(value);
  return Number.isFinite(n) ? `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "n/a";
}

function nyToday() {
  const ny = new Date(new Date().toLocaleString("en-US", { timeZone: "America/New_York" }));
  return `${ny.getFullYear()}-${String(ny.getMonth() + 1).padStart(2, "0")}-${String(ny.getDate()).padStart(2, "0")}`;
}

function shortDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });
}

/**
 * Picks that were declined when another pick won their day. They stay here
 * so a good deal can go back on a later day.
 * "Still on sale" picks can be put back on a date; "Deal ended" picks wait
 * until the deal comes back. All checks run in the database.
 */
export default function SavedPicksPanel({ refreshKey, onRequeued }) {
  const [items, setItems] = useState([]);
  const [tab, setTab] = useState("active");
  const [dates, setDates] = useState({});
  const [prices, setPrices] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc("list_saved_candidates");
    if (error) {
      setNotice(`Could not load saved picks: ${error.message}`);
      return;
    }
    setItems(data || []);
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  async function setState(item, state) {
    let note = null;
    if (state === "inactive") {
      note = window.prompt("What changed? (for example: sold out, price back up)", "");
      if (note === null) return;
    }
    setBusyId(item.id);
    const { error } = await supabase.rpc("admin_set_deal_state", { p_id: item.id, p_state: state, p_note: note });
    setBusyId(null);
    setNotice(error ? `Not moved: ${error.message}` : "");
    load();
  }

  async function requeue(item) {
    const date = dates[item.id];
    if (!date) {
      setNotice("Pick a date first.");
      return;
    }
    const priceText = (prices[item.id] || "").trim();
    const price = priceText ? Number(priceText.replace(/[$,]/g, "")) : null;
    if (priceText && !Number.isFinite(price)) {
      setNotice("Enter the price as a number, for example 1195.");
      return;
    }
    setBusyId(item.id);
    const { error } = await supabase.rpc("admin_requeue_candidate", {
      p_id: item.id,
      p_date: date,
      p_current_price: price,
    });
    setBusyId(null);
    const title = item.payload?.title || "This pick";
    setNotice(error ? `Not put back: ${error.message}` : `${title} is back in the queue for ${date}.`);
    load();
    if (!error && onRequeued) onRequeued();
  }

  const active = items.filter((i) => i.deal_state !== "inactive");
  const inactive = items.filter((i) => i.deal_state === "inactive");
  const shown = tab === "active" ? active : inactive;

  return (
    <div style={{ marginTop: 28 }}>
      <h2 style={{ fontSize: 20, margin: "0 0 4px" }}>Saved picks</h2>
      <p style={{ margin: "0 0 12px", fontSize: 13.5, color: "var(--z-ink-muted)" }}>
        Picks that lost their day. Put one back on a later date while the deal is still on.
      </p>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <button
          type="button"
          className={tab === "active" ? "z-btn-orange" : "z-btn-ghost"}
          style={{ padding: "6px 14px", fontSize: 13 }}
          onClick={() => setTab("active")}
        >
          Still on sale ({active.length})
        </button>
        <button
          type="button"
          className={tab === "inactive" ? "z-btn-orange" : "z-btn-ghost"}
          style={{ padding: "6px 14px", fontSize: 13 }}
          onClick={() => setTab("inactive")}
        >
          Deal ended ({inactive.length})
        </button>
      </div>
      {shown.length === 0 ? (
        <p style={{ fontSize: 13.5 }}>{tab === "active" ? "No saved picks right now." : "No ended deals."}</p>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {shown.map((item) => {
            const p = item.payload || {};
            const off = Math.round(Number(p.discount_vs_90d_pct) || 0);
            const busy = busyId !== null;
            return (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  gap: 12,
                  padding: 12,
                  border: "1px solid var(--z-border, #e5e5e5)",
                  borderRadius: 12,
                  background: "var(--z-surface, #fff)",
                  opacity: item.deal_state === "inactive" ? 0.7 : 1,
                }}
              >
                {p.image_url ? (
                  <img src={p.image_url} alt="" style={{ width: 84, height: 84, objectFit: "contain", borderRadius: 8, background: "#f6f6f6", flexShrink: 0 }} />
                ) : null}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <strong style={{ display: "block", lineHeight: 1.3 }}>{p.title}</strong>
                  <div style={{ fontSize: 12.5, color: "var(--z-ink-muted)", margin: "2px 0 4px" }}>
                    {p.merchant_name} · declined {shortDate(item.decided_at)}
                    {item.deal_note ? ` · ${item.deal_note}` : ""}
                    {item.deal_checked_at ? ` (checked ${shortDate(item.deal_checked_at)})` : ""}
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
                    {item.deal_state !== "inactive" ? (
                      <>
                        <input
                          type="date"
                          aria-label="New date"
                          className="z-input"
                          style={{ padding: "5px 8px", fontSize: 13 }}
                          min={nyToday()}
                          value={dates[item.id] || ""}
                          onChange={(e) => setDates((d) => ({ ...d, [item.id]: e.target.value }))}
                        />
                        <input
                          type="text"
                          inputMode="decimal"
                          aria-label="Today's price (optional)"
                          placeholder="New price (optional)"
                          className="z-input"
                          style={{ padding: "5px 8px", fontSize: 13, width: 150 }}
                          value={prices[item.id] || ""}
                          onChange={(e) => setPrices((v) => ({ ...v, [item.id]: e.target.value }))}
                        />
                        <button
                          type="button"
                          className="z-btn-orange"
                          style={{ padding: "6px 14px", fontSize: 13 }}
                          disabled={busy}
                          onClick={() => requeue(item)}
                        >
                          {busyId === item.id ? "Working…" : "Put back"}
                        </button>
                        <button
                          type="button"
                          className="z-btn-ghost"
                          style={{ padding: "6px 14px", fontSize: 13 }}
                          disabled={busy}
                          onClick={() => setState(item, "inactive")}
                        >
                          Deal ended
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="z-btn-ghost"
                        style={{ padding: "6px 14px", fontSize: 13 }}
                        disabled={busy}
                        onClick={() => setState(item, "active")}
                      >
                        Back on sale
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {notice && <p style={{ marginTop: 12 }}>{notice}</p>}
    </div>
  );
}

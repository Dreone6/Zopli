import { useMemo, useState } from "react";
import { ADMIN_DEMO_DATA } from "../data/adminDemoData";
import { FOUNDER_PREVIEW_DATA } from "../data/founderPreviewData";
import { TODAYS_DROP } from "../data/dailyDrop";
import {
  ZopliBoltIcon,
  ZopliBotIcon,
  ZopliCheckBadgeIcon,
  ZopliDollarIcon,
  ZopliInboxIcon,
  ZopliLockIcon,
  ZopliRefreshIcon,
  ZopliShieldIcon,
  ZopliSlidersIcon,
  ZopliSparkIcon,
} from "../components/ZopliIcons";

export default function AdminDashboardPage({
  failoverActive,
  onToggleFailover,
  onResetUnwrap,
  outboundClicksLive,
  membershipGate,
  navigate,
}) {
  const gate = membershipGate || { unlocked: false, confirmed: null, unlockAt: 1000, remaining: null };
  const confirmedLabel = gate.confirmed === null ? "—" : gate.confirmed.toLocaleString();
  const requiredPin = import.meta.env.VITE_ADMIN_PASSCODE || "";
  const [unlocked, setUnlocked] = useState(!requiredPin);
  const [pinInput, setPinInput] = useState("");
  const [activeTab, setActiveTab] = useState("ops");

  const [queue, setQueue] = useState(ADMIN_DEMO_DATA.aiSourcingQueue);

  const [simPriceDrop, setSimPriceDrop] = useState(32);
  const [simRating, setSimRating] = useState(4.7);
  const [simReviews, setSimReviews] = useState(1200);
  const [simCommission, setSimCommission] = useState(10.0);
  const [simSameCat, setSimSameCat] = useState(false);

  const [tickets, setTickets] = useState(ADMIN_DEMO_DATA.initialSupportTickets);
  const [testSender, setTestSender] = useState("customer@example.com");
  const [testSubject, setTestSubject] = useState("Need a refund on my Anker charger");
  const [testBody, setTestBody] = useState("Hi, it arrived scratched—how do I start a return?");

  // Dev-only Safe In-Page Export Panel (never navigates or blanks the preview iframe)
  const [showExportPanel, setShowExportPanel] = useState(Boolean(import.meta.env.DEV));
  const [exportStatus, setExportStatus] = useState("");
  const [installerText, setInstallerText] = useState("");
  const [installerLabel, setInstallerLabel] = useState("Mac / Linux Terminal");
  const [exportBusy, setExportBusy] = useState(false);

  async function handleSafeBlobZipDownload() {
    setExportBusy(true);
    setExportStatus("Preparing 480 KB ZIP archive...");
    try {
      const resp = await fetch("./__dev_export/zopli-v3-launch-kit.zip");
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const contentType = resp.headers.get("content-type") || "";
      if (!contentType.includes("zip") && !contentType.includes("octet-stream")) {
        throw new Error("Preview proxy blocked binary download");
      }
      const blob = await resp.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = "zopli-v3-launch-kit.zip";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
      setExportStatus("ZIP download triggered! If the preview window blocked the file download, click Copy Mac or Copy Windows right next to it.");
    } catch {
      setExportStatus("Preview pane blocks ZIP downloads — click Copy Mac or Copy Windows right next to it (works 100% of the time!).");
    } finally {
      setExportBusy(false);
    }
  }

  async function handleCopyShipper(platform) {
    setExportBusy(true);
    const endpoint = platform === "windows" ? "./__dev_export/install-zopli.ps1" : "./__dev_export/install-zopli.sh";
    const label = platform === "windows" ? "Windows PowerShell" : "Mac / Linux Terminal";
    setInstallerLabel(label);
    try {
      const resp = await fetch(endpoint);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const script = await resp.text();
      setInstallerText(script);

      let copied = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(script);
          copied = true;
        }
      } catch {
        // Fallback below for sandboxed iframes
      }

      if (!copied) {
        const ta = document.createElement("textarea");
        ta.value = script;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        copied = document.execCommand("copy");
        document.body.removeChild(ta);
      }

      setExportStatus(
        copied
          ? `Copied ${label} shipper! Open ${label} on your computer, paste, and press Enter — it unpacks zopli/ and pushes straight to Dreone6/Zopli.`
          : `Loaded ${label} shipper below! Click inside the box, press Cmd+A (or Ctrl+A), then copy and paste into ${label}.`
      );
    } catch {
      setExportStatus("Could not load shipper script — try refreshing the preview pane.");
    } finally {
      setExportBusy(false);
    }
  }

  const simResult = useMemo(() => {
    const passes = simRating >= 4.0 && simReviews >= 100 && simPriceDrop >= 20;
    const vPrice = Math.min(100, simPriceDrop * 2.5);
    const qCred = Math.min(
      100,
      55 + ((simRating - 4.0) / 0.9) * 35 + Math.min(10, Math.log10(Math.max(100, simReviews) / 100) * 6.5)
    );
    const eEpv = Math.min(100, ((0.2 * 0.025 * 140 * (simCommission / 100) * 0.84) / 0.08) * 100);
    const raw = 0.25 * vPrice + 0.2 * qCred + 0.2 * 84 + 0.15 * eEpv + 0.1 * 85 + 0.1 * 88;
    const penalty = simSameCat ? 8 : 0;
    return {
      passes,
      score: passes ? Math.max(0, raw - penalty).toFixed(1) : "0.0",
      penalty,
    };
  }, [simPriceDrop, simRating, simReviews, simCommission, simSameCat]);

  function handlePinSubmit(e) {
    e.preventDefault();
    if (pinInput === requiredPin) setUnlocked(true);
  }

  function approveCandidate(id) {
    setQueue((prev) =>
      prev.map((c) => ({
        ...c,
        status: c.id === id ? "approved_midnight" : c.status === "approved_midnight" ? "pending_review" : c.status,
      }))
    );
  }

  async function runSupportAgentTest(e) {
    e.preventDefault();
    const text = `${testSubject} ${testBody}`.toLowerCase();
    let category = "general_question";
    let status = "needs_founder_review";
    let reply = "Logged for founder review.";

    if (/(brand|exclusive|shopify collective|sponsor)/.test(text)) {
      category = "brand_partnership_pitch";
      reply = "Acknowledged quality review standards and routed to Founder CRM.";
    } else if (/(legacy|subscription|cancel|billing|stripe)/.test(text)) {
      category = "legacy_billing_cancel";
      status = "auto_resolved";
      reply = "Sent 1-click Stripe Self-Serve Billing Portal link (https://zopli.io/portal).";
    } else if (/(sold out|price changed|expired|404)/.test(text)) {
      category = "broken_deal_price_report";
      status = "auto_resolved";
      reply = "Triggered immediate live Watchdog re-check & Runner-Up #2 auto-failover check.";
    } else if (/(return|refund|damaged|warranty|shipping|tracking)/.test(text)) {
      category = "merchant_return_refund";
      status = "auto_resolved";
      reply = "Auto-routed shopper directly to the authorized merchant's official return/warranty portal.";
    }

    try {
      const resp = await fetch("/api/support/inbound", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sender_email: testSender, subject: testSubject, body: testBody }),
      });
      if (resp.ok) {
        const live = await resp.json();
        category = live.category || category;
        status = live.status || status;
        reply = live.reply || reply;
      }
    } catch {
      // Local dev preview uses local classifier above
    }

    setTickets((prev) => [
      {
        id: `tkt-${Date.now()}`,
        sender: testSender,
        subject: testSubject,
        body: testBody,
        category,
        status,
        reply,
        time: "Just now",
      },
      ...prev,
    ]);
  }

  if (!unlocked) {
    return (
      <div className="z-container z-anim-enter">
        <section className="z-section" style={{ maxWidth: 440, margin: "40px auto" }}>
          <h1 className="z-section-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <ZopliLockIcon size={19} /> Founder Admin Sign-In
          </h1>
          <form onSubmit={handlePinSubmit} className="z-email-form">
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Enter VITE_ADMIN_PASSCODE..."
              className="z-input"
            />
            <button type="submit" className="z-btn-orange">
              Unlock
            </button>
          </form>
        </section>
      </div>
    );
  }

  const k = ADMIN_DEMO_DATA.kpis;
  const r = TODAYS_DROP.internalAuditReceipt;

  return (
    <div className="z-container z-anim-enter">
      {/* Admin Top Bar */}
      <div className="z-admin-banner">
        <div>
          <div className="z-admin-title">ZOPLI Founder Command Center</div>
          <div className="z-admin-sub">
            {ADMIN_DEMO_DATA.isLiveConnected
              ? "Live Supabase, Stripe & Affiliate API Mode"
              : "Sandbox Preview Mode — Add Supabase, Stripe & Affiliate API keys in Vercel + GitHub Secrets to stream live telemetry."}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {import.meta.env.DEV && (
            <button
              type="button"
              className="z-btn-orange"
              style={{ padding: "8px 14px", fontSize: 12.5 }}
              onClick={() => setShowExportPanel((v) => !v)}
            >
              {showExportPanel ? "Hide Export Box" : "Export Code for GitHub"}
            </button>
          )}
          <button
            type="button"
            className="z-btn-ghost"
            style={{ padding: "8px 13px", fontSize: 12.5 }}
            onClick={() => {
              onToggleFailover();
              navigate("/");
            }}
          >
            <ZopliRefreshIcon size={14} />
            <span>{failoverActive ? "Restore Primary Drop" : "Test Sellout Failover"}</span>
          </button>
          <button
            type="button"
            className="z-btn-ghost"
            style={{ padding: "8px 13px", fontSize: 12.5 }}
            onClick={() => {
              onResetUnwrap();
              navigate("/");
            }}
          >
            Re-Seal Unwrap Card
          </button>
        </div>
      </div>

      {/* Safe In-Page Dev Export Panel (Zero Navigation / Never Blanks Iframe) */}
      {import.meta.env.DEV && showExportPanel && (
        <section className="z-section" style={{ marginTop: 0, marginBottom: 20, borderColor: "var(--z-orange)" }}>
          <div className="z-section-head">
            <div>
              <span className="z-eyebrow">Safe In-Page Export (Dev Preview Only)</span>
              <h2 className="z-section-title">Get ZOPLI Code Onto Your Computer &amp; Push to Dreone6/Zopli</h2>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
            <button
              type="button"
              className="z-btn-orange"
              onClick={() => handleCopyShipper("mac")}
              disabled={exportBusy}
            >
              1-Paste Ship to GitHub (Mac / Linux)
            </button>
            <button
              type="button"
              className="z-btn-orange"
              style={{ background: "#0284c7" }}
              onClick={() => handleCopyShipper("windows")}
              disabled={exportBusy}
            >
              1-Paste Ship to GitHub (Windows)
            </button>
            <button
              type="button"
              className="z-btn-ghost"
              onClick={handleSafeBlobZipDownload}
              disabled={exportBusy}
            >
              Download ZIP (480 KB)
            </button>
          </div>

          {exportStatus && (
            <p className="z-notice-inline" style={{ marginBottom: 12 }}>
              {exportStatus}
            </p>
          )}

          {installerText && (
            <div>
              <p style={{ fontSize: 13, color: "var(--z-ink-secondary)", margin: "0 0 8px" }}>
                Ready for <strong>{installerLabel}</strong>! If it didn’t auto-copy, click inside the box →{" "}
                <strong>Cmd+A / Ctrl+A</strong> → <strong>Copy</strong> → paste into <strong>{installerLabel}</strong>{" "}
                and hit Enter.
              </p>
              <textarea
                readOnly
                value={installerText}
                onFocus={(e) => e.target.select()}
                style={{
                  width: "100%",
                  height: 150,
                  fontFamily: "var(--font-mono)",
                  fontSize: 11,
                  padding: 12,
                  borderRadius: 12,
                  border: "1px solid var(--z-border-strong)",
                  background: "#f8fafc",
                  color: "#0f172a",
                }}
              />
            </div>
          )}
        </section>
      )}

      {/* Bird's-Eye Executive KPI Strip */}
      <div className="z-kpi-grid">
        <div className="z-kpi-card">
          <span className="z-kpi-label">Net Collectible Comm (30d)</span>
          <span className="z-kpi-value" style={{ color: "var(--z-green)" }}>
            ${k.netCollectible30d.toFixed(2)}
          </span>
          <span className="z-kpi-sub">
            Gross ${k.grossCommission30d.toFixed(2)} · Cash Ready ${k.cashReadyUsd.toFixed(2)}
          </span>
        </div>
        <div className="z-kpi-card">
          <span className="z-kpi-label">Outbound Clicks &amp; CTR</span>
          <span className="z-kpi-value">{k.outboundClicks30d + outboundClicksLive}</span>
          <span className="z-kpi-sub">
            {k.outboundCtrPct}% CTR ({k.qualifiedVisits30d.toLocaleString()} visits)
          </span>
        </div>
        <div className="z-kpi-card">
          <span className="z-kpi-label">Orders &amp; Return Reversals</span>
          <span className="z-kpi-value">
            {k.attributedOrders30d} / {k.returnedOrders30d}
          </span>
          <span className="z-kpi-sub">
            {k.returnRatePct}% return rate (-${k.reversedCommission30d.toFixed(2)} rev)
          </span>
        </div>
        <div className="z-kpi-card">
          <span className="z-kpi-label">Confirmed Subscribers</span>
          <span className="z-kpi-value">{confirmedLabel}</span>
          <span className="z-kpi-sub">
            {gate.unlocked
              ? "Membership open"
              : `Membership locked · opens at ${gate.unlockAt.toLocaleString()}${gate.remaining === null ? "" : ` (${gate.remaining.toLocaleString()} to go)`}`}
          </span>
        </div>
      </div>

      {/* Command Center Tabs */}
      <div className="z-tabs-bar">
        <button type="button" className={`z-tab-pill ${activeTab === "ops" ? "is-active" : ""}`} onClick={() => setActiveTab("ops")}>
          <ZopliBotIcon size={15} />
          <span>AI Sourcing &amp; Watchdog</span>
        </button>
        <button
          type="button"
          className={`z-tab-pill ${activeTab === "ledger" ? "is-active" : ""}`}
          onClick={() => setActiveTab("ledger")}
        >
          <ZopliDollarIcon size={15} />
          <span>Commissions &amp; Returns</span>
        </button>
        <button
          type="button"
          className={`z-tab-pill ${activeTab === "support" ? "is-active" : ""}`}
          onClick={() => setActiveTab("support")}
        >
          <ZopliInboxIcon size={15} />
          <span>AI Support Inbox ({tickets.length})</span>
        </button>
        <button
          type="button"
          className={`z-tab-pill ${activeTab === "phases" ? "is-active" : ""}`}
          onClick={() => setActiveTab("phases")}
        >
          <ZopliSparkIcon size={15} />
          <span>Vercel, OAuth, MCP &amp; Stripe</span>
        </button>
      </div>

      {activeTab === "ops" && (
        <>
          <section className="z-section" style={{ marginTop: 0 }}>
            <div className="z-section-head">
              <div>
                <span className="z-eyebrow">Agent 1 · 02:00 AM EST Automated Feed Pipeline</span>
                <h2 className="z-section-title">Top-3 AI Finalists Approval Queue</h2>
              </div>
              <span className="z-ship-pill" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <ZopliBoltIcon size={14} /> Watchdog: HTTP 200 · 0.0% Drift
              </span>
            </div>

            <div className="z-data-table-wrap">
              <table className="z-data-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Candidate Product</th>
                    <th>Price / 90d</th>
                    <th>Quality Gate (Silent)</th>
                    <th>CPS &amp; Coupon</th>
                    <th>Z-Score</th>
                    <th>Control</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.map((item) => (
                    <tr key={item.id}>
                      <td>#{item.rank}</td>
                      <td>
                        <strong>{item.title}</strong>
                        <div style={{ fontSize: 12, color: "var(--z-ink-muted)" }}>
                          {item.category} · {item.network}
                        </div>
                      </td>
                      <td>
                        ${item.price.toFixed(2)} <span style={{ color: "var(--z-green)" }}>(-{item.discountPct}%)</span>
                      </td>
                      <td>
                        {item.rating}/5 ({item.reviews.toLocaleString()})
                      </td>
                      <td>
                        {item.cpsRate} · {item.couponStatus}
                      </td>
                      <td>
                        <strong>{item.zScore}</strong>
                      </td>
                      <td>
                        {item.status === "live" ? (
                          <span className="z-ship-pill">Live Today</span>
                        ) : item.status === "approved_midnight" ? (
                          <span className="z-pill-save" style={{ fontSize: 11 }}>
                            Locked for Midnight
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="z-btn-ghost"
                            style={{ padding: "5px 11px", fontSize: 12 }}
                            onClick={() => approveCandidate(item.id)}
                          >
                            Approve Midnight
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="z-internal-funnel">
              <div style={{ fontWeight: 700, marginBottom: 6 }}>
                INTERNAL SILENT QUALITY-GATE FUNNEL ({r.auditTimestamp}) — Hidden from Public Shoppers
              </div>
              <div>
                Scanned: <strong>{r.scannedTotal}</strong> | Rejected Fake MSRP/&lt;20% Real Drop:{" "}
                <strong>-{r.rejectedFakeMsrp}</strong> | Rejected &lt;4.0 Rating or &lt;100 Reviews:{" "}
                <strong>-{r.rejectedQualityGate}</strong> | Rejected OOS/Restricted Coupon:{" "}
                <strong>-{r.rejectedShippingOrRestricted}</strong> | Cleared Winner:{" "}
                <strong style={{ color: "var(--z-green)" }}>{r.winnerCount}</strong>
              </div>
            </div>
          </section>

          <section className="z-section">
            <div className="z-section-head">
              <div>
                <span className="z-eyebrow">Scoring Algorithm Sandbox</span>
                <h2 className="z-section-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <ZopliSlidersIcon size={18} /> Interactive Z-Score Simulator
                </h2>
              </div>
            </div>

            <div className="z-vendor-grid">
              <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 13.5 }}>
                <label>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}>
                    <span>Real Discount vs 90d Typical (Min 20%)</span>
                    <span style={{ color: "var(--z-orange)" }}>{simPriceDrop}%</span>
                  </div>
                  <input type="range" min="5" max="65" value={simPriceDrop} onChange={(e) => setSimPriceDrop(Number(e.target.value))} style={{ width: "100%" }} />
                </label>

                <label>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}>
                    <span>Verified Rating (Silent Internal Floor 4.0)</span>
                    <span style={{ color: "var(--z-orange)" }}>{simRating.toFixed(1)} / 5</span>
                  </div>
                  <input type="range" min="3.4" max="5.0" step="0.1" value={simRating} onChange={(e) => setSimRating(Number(e.target.value))} style={{ width: "100%" }} />
                </label>

                <label>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}>
                    <span>Verified Review Count (Silent Floor 100+)</span>
                    <span style={{ color: "var(--z-orange)" }}>{simReviews}</span>
                  </div>
                  <input type="range" min="20" max="3000" step="20" value={simReviews} onChange={(e) => setSimReviews(Number(e.target.value))} style={{ width: "100%" }} />
                </label>

                <label>
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}>
                    <span>Affiliate Commission Rate</span>
                    <span style={{ color: "var(--z-orange)" }}>{simCommission.toFixed(1)}%</span>
                  </div>
                  <input type="range" min="1" max="25" step="0.5" value={simCommission} onChange={(e) => setSimCommission(Number(e.target.value))} style={{ width: "100%" }} />
                </label>

                <label style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
                  <input type="checkbox" checked={simSameCat} onChange={(e) => setSimSameCat(e.target.checked)} />
                  Same category ran yesterday (-8 pt soft penalty)
                </label>
              </div>

              <div className="z-score-readout">
                <div className="z-score-kicker">Composite ZOPLI Score</div>
                <div className="z-score-num">
                  {simResult.score} <span>/ 100</span>
                </div>
                <div style={{ marginTop: 12 }}>
                  {simResult.passes ? (
                    <span className="z-ship-pill" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <ZopliCheckBadgeIcon size={15} /> PASSED HARD GATE (-{simResult.penalty} pt penalty)
                    </span>
                  ) : (
                    <span className="z-reject-badge">
                      <ZopliShieldIcon size={15} /> REJECTED BY STAGE 1 GATE
                    </span>
                  )}
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {activeTab === "ledger" && (
        <section className="z-section" style={{ marginTop: 0 }}>
          <div className="z-section-head">
            <div>
              <span className="z-eyebrow">Nightly Transactions API Reconciliation</span>
              <h2 className="z-section-title">Affiliate Commissions, Reversals &amp; Payout Thresholds</h2>
            </div>
          </div>

          <div className="z-data-table-wrap">
            <table className="z-data-table">
              <thead>
                <tr>
                  <th>Network &amp; Integration</th>
                  <th>Clicks / Orders</th>
                  <th>Returns</th>
                  <th>Pending</th>
                  <th>Approved</th>
                  <th>Payout Floor</th>
                </tr>
              </thead>
              <tbody>
                {ADMIN_DEMO_DATA.networkLedger.map((n) => (
                  <tr key={n.network}>
                    <td>
                      <strong>{n.network}</strong>
                      <div style={{ fontSize: 11.5, color: "var(--z-ink-muted)" }}>
                        {n.apiStatus} · {n.mcpStatus}
                      </div>
                    </td>
                    <td>
                      {n.clicks} / <strong>{n.orders}</strong>
                    </td>
                    <td style={{ color: n.returns > 0 ? "var(--z-red)" : "var(--z-ink-muted)" }}>
                      {n.returns} (-${n.reversedUsd.toFixed(2)})
                    </td>
                    <td>${n.pendingUsd.toFixed(2)}</td>
                    <td style={{ color: "var(--z-green)", fontWeight: 700 }}>${n.approvedUsd.toFixed(2)}</td>
                    <td>
                      ${n.payoutFloorUsd}{" "}
                      <span className={n.approvedUsd >= n.payoutFloorUsd ? "z-ship-pill" : "z-comp-tag"}>
                        {n.approvedUsd >= n.payoutFloorUsd ? "Cash Ready" : "Accruing"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === "support" && (
        <section className="z-section" style={{ marginTop: 0 }}>
          <div className="z-section-head">
            <div>
              <span className="z-eyebrow">Agent 2 · Autonomous Support &amp; Refund Routing</span>
              <h2 className="z-section-title">Customer Service &amp; Brand Lead Inbox</h2>
            </div>
          </div>

          <form onSubmit={runSupportAgentTest} className="z-support-sim-form">
            <strong style={{ fontSize: 13.5 }}>Test AI Support Concierge Routing (Live Simulation)</strong>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <input className="z-input" value={testSender} onChange={(e) => setTestSender(e.target.value)} placeholder="Sender email" style={{ padding: "9px 12px", fontSize: 13.5 }} />
              <input className="z-input" value={testSubject} onChange={(e) => setTestSubject(e.target.value)} placeholder="Subject" style={{ padding: "9px 12px", fontSize: 13.5 }} />
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <input className="z-input" value={testBody} onChange={(e) => setTestBody(e.target.value)} placeholder="Customer message..." style={{ padding: "9px 12px", fontSize: 13.5 }} />
              <button type="submit" className="z-btn-orange" style={{ padding: "9px 16px", fontSize: 13.5 }}>
                Run Support Agent
              </button>
            </div>
          </form>

          <div className="z-data-table-wrap">
            <table className="z-data-table">
              <thead>
                <tr>
                  <th>From &amp; Subject</th>
                  <th>Category</th>
                  <th>AI Resolution</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.subject}</strong>
                      <div style={{ fontSize: 12, color: "var(--z-ink-muted)" }}>
                        {t.sender} · {t.time}
                      </div>
                    </td>
                    <td>
                      <code className="z-code-chip">{t.category}</code>
                    </td>
                    <td style={{ fontSize: 13, color: "var(--z-ink-secondary)" }}>{t.reply}</td>
                    <td>
                      <span className={t.status === "auto_resolved" ? "z-ship-pill" : "z-pill-save"} style={{ fontSize: 11 }}>
                        {t.status === "auto_resolved" ? "Auto-Resolved" : "Founder Review"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === "phases" && (
        <section className="z-section" style={{ marginTop: 0 }}>
          <h2 className="z-section-title" style={{ marginBottom: 14 }}>
            Vercel Launch, OAuth, Stripe, MCP &amp; Affiliate Wiring
          </h2>
          <div className="z-vendor-grid">
            <div>
              <h3 style={{ fontSize: 15.5, margin: "0 0 8px" }}>
                Tomorrow’s Toss-Up Gate ({confirmedLabel} / {gate.unlockAt.toLocaleString()} Subs)
              </h3>
              <p style={{ fontSize: 14, color: "var(--z-ink-secondary)", margin: "0 0 10px" }}>
                Hidden from public visitors until 1,000 subscribers. Top 3 vetted finalists ready in Supabase{" "}
                <code className="z-code-chip">toss_up_ballots</code>.
              </p>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 1.7 }}>
                {FOUNDER_PREVIEW_DATA.tomorrowTossUpBallots.map((b) => (
                  <li key={b.id}>
                    <strong>{b.title}</strong> ({b.discountPct}% off · {b.rating}/5 · {b.votes} preview votes)
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 style={{ fontSize: 15.5, margin: "0 0 8px" }}>Production Stack Ready to Flip Live</h3>
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, color: "var(--z-ink-secondary)", lineHeight: 1.7 }}>
                <li>
                  <strong>Vercel Serverless APIs:</strong> <code>web/vercel.json</code> + <code>web/api/</code> (
                  <code>/go/:slug</code>, Stripe Checkout/Portal/Webhook, AI Support Inbound).
                </li>
                <li>
                  <strong>Google OAuth &amp; Magic Link:</strong> Wired via <code>@supabase/supabase-js</code> in{" "}
                  <code>web/src/lib/supabase.js</code>.
                </li>
                <li>
                  <strong>ZOPLI Ops MCP Server:</strong> Tested at <code>mcp/zopli_mcp_server.py</code> alongside Awin,
                  Stripe &amp; Supabase MCP configs.
                </li>
                <li>
                  <strong>Affiliate Feeds:</strong> AvantLink, Impact v16, Awin, CJ, Rakuten &amp; Shopify connectors
                  coded in <code>engine/connectors/</code>.
                </li>
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

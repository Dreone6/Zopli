import { useEffect, useState } from "react";
import {
  ZopliBookIcon,
  ZopliClockIcon,
  ZopliFlameIcon,
  ZopliSparkIcon,
  ZopliUmbrellaIcon,
  ZopliUserIcon,
} from "./ZopliIcons";

function getTimeUntilMidnightEST() {
  const now = new Date();
  const estParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(now);

  const h = Number(estParts.find((p) => p.type === "hour")?.value || 0);
  const m = Number(estParts.find((p) => p.type === "minute")?.value || 0);
  const s = Number(estParts.find((p) => p.type === "second")?.value || 0);

  const remaining = Math.max(0, 86400 - (h * 3600 + m * 60 + s));
  const rh = String(Math.floor(remaining / 3600)).padStart(2, "0");
  const rm = String(Math.floor((remaining % 3600) / 60)).padStart(2, "0");
  const rs = String(remaining % 60).padStart(2, "0");
  return `${rh}:${rm}:${rs}`;
}

export default function Header({
  currentPath,
  navigate,
  streakDays,
  umbrellas,
  umbrellaUsedNotice,
  memberTier,
  savedCount,
}) {
  const [showStreakInfo, setShowStreakInfo] = useState(false);
  const [countdown, setCountdown] = useState(getTimeUntilMidnightEST);

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(getTimeUntilMidnightEST()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const isToday = currentPath === "/" || currentPath === "";
  const isArchive = currentPath.startsWith("/archive");
  const isPortal = currentPath.startsWith("/portal");
  const isAdmin = currentPath === "/admin";

  return (
    <header className="z-site-header">
      <div className="z-container">
        <div className="z-header-bar">
          <button
            type="button"
            id="nav-brand-home"
            className="z-brand-btn"
            onClick={() => navigate("/")}
            aria-label="ZOPLI Home"
          >
            <img src="/images/zopli-wordmark.png" alt="ZOPLI" className="z-brand-logo" />
            <span className="z-brand-divider" aria-hidden="true" />
            <span className="z-brand-tagline">One Day. One Deal. One Surprise.</span>
          </button>

          <nav className="z-nav-links" aria-label="Primary navigation">
            <button
              type="button"
              id="nav-today"
              className={`z-nav-btn ${isToday ? "is-active" : ""}`}
              onClick={() => navigate("/")}
            >
              <ZopliSparkIcon size={15} />
              <span>Today</span>
            </button>
            <button
              type="button"
              id="nav-archive"
              className={`z-nav-btn ${isArchive ? "is-active" : ""}`}
              onClick={() => navigate("/archive")}
            >
              <ZopliBookIcon size={15} />
              <span>Archive</span>
            </button>
            {import.meta.env.DEV && (
            <button
              type="button"
              id="nav-portal"
              className={`z-nav-btn ${isPortal ? "is-active" : ""}`}
              onClick={() => navigate("/portal")}
            >
              <ZopliUserIcon size={15} />
              <span>{memberTier === "founding_legacy" ? "Legacy" : "Portal"}</span>
              {savedCount > 0 && <span className="z-nav-count">{savedCount}</span>}
            </button>
            )}
            {(import.meta.env.DEV || isAdmin) && (
              <button
                type="button"
                id="nav-admin"
                className={`z-nav-btn ${isAdmin ? "is-active" : ""}`}
                onClick={() => navigate("/admin")}
              >
                <span>Admin</span>
              </button>
            )}
          </nav>

          <div className="z-header-utilities">
            <div className="z-clock-chip" title="Next daily surprise drops at Midnight EST">
              <ZopliClockIcon size={16} />
              <div className="z-clock-stack">
                <span className="z-clock-label">Next Drop</span>
                <span className="z-clock-digits">{countdown}</span>
              </div>
            </div>

            <button
              type="button"
              id="streak-chip-btn"
              className="z-streak-chip"
              onClick={() => setShowStreakInfo((v) => !v)}
              aria-expanded={showStreakInfo}
              title="Daily Check-In Streak"
            >
              <span className="z-streak-part">
                <ZopliFlameIcon size={15} />
                <span>{streakDays}d</span>
              </span>
              <span className="z-streak-dot" aria-hidden="true" />
              <span className="z-streak-part">
                <ZopliUmbrellaIcon size={15} />
                <span>{umbrellas}</span>
              </span>
            </button>
          </div>
        </div>

        {showStreakInfo && (
          <div className="z-streak-popover">
            <div>
              <strong>
                Daily Streak ({streakDays} day{streakDays === 1 ? "" : "s"})
              </strong>{" "}
              — Checking today’s drop or rating Steal/Pass keeps your streak alive with zero spending required. You hold{" "}
              <strong>
                {umbrellas} Sky-Blue Umbrella{umbrellas === 1 ? "" : "s"}
              </strong>{" "}
              to protect a missed day.
              {umbrellaUsedNotice && " An umbrella automatically saved your streak!"}
            </div>
            <button
              type="button"
              className="z-btn-ghost"
              onClick={() => setShowStreakInfo(false)}
              style={{ padding: "6px 12px", fontSize: 12.5 }}
            >
              Got it
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

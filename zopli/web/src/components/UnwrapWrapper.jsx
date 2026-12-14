import { useState } from "react";
import { ZopliArrowRightIcon } from "./ZopliIcons";

export default function UnwrapWrapper({ drop, onUnwrap, onEnableInstantOpen }) {
  const [peeling, setPeeling] = useState(false);

  function triggerUnwrap() {
    if (peeling) return;
    setPeeling(true);
    window.setTimeout(() => onUnwrap(), 260);
  }

  return (
    <section className="z-unwrap-stage" aria-label="Unwrap Today's Daily Drop">
      <div
        className={`z-parcel-card ${peeling ? "is-peeling" : ""}`}
      >
        <button
          type="button"
          id="peel-corner-btn"
          className="z-peel-corner"
          onClick={triggerUnwrap}
          aria-label="Peel corner to unwrap today's ZOPLI drop"
          title="Peel corner to unwrap"
        />

        <div className="z-parcel-content">
          <div className="z-parcel-copy">
            <span className="z-parcel-kicker">
              Drop {String(drop.dropNumber).padStart(3, "0")} · {drop.dateLabel}
            </span>
            <h1 className="z-parcel-title">Today’s deal is wrapped and ready</h1>
            <p className="z-parcel-subtitle">
              One luxury piece a day, at a price we checked at the retailer. Open it to see what it is and whether it’s
              worth it.
            </p>
          <button type="button" id="unwrap-primary-btn" className="z-unwrap-btn" onClick={triggerUnwrap}>
            <span>Unwrap today’s deal</span>
            <ZopliArrowRightIcon size={18} />
          </button>

          <div className="z-instant-skip-row">
            <span>Free daily check-in (+1d streak)</span>
            <button type="button" id="instant-open-toggle" className="z-link-btn" onClick={onEnableInstantOpen}>
              Always open instantly
            </button>
          </div>
          </div>

          <div className="z-hangtag" aria-label="Today's price tag">
            <span className="z-hangtag-hole" aria-hidden="true" />
            <span className="z-hangtag-label">Below retail</span>
            <span className="z-hangtag-big">{Math.round(drop.discountVs90dPct)}% off</span>
            <span className="z-hangtag-save">
              You save ${Math.round((drop.typical90dPrice ?? drop.listMsrp ?? drop.currentPrice) - drop.currentPrice).toLocaleString("en-US")}
            </span>
            <span className="z-hangtag-rule" aria-hidden="true" />
            <span className="z-hangtag-meta">{drop.lastVerifiedLabel || "Price checked today"}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

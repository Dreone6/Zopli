import { useState } from "react";
import { useParallaxTilt } from "../lib/useReveal";
import { ZopliArrowRightIcon, ZopliBoxIcon, ZopliStarIcon, ZopliTagIcon } from "./ZopliIcons";

export default function UnwrapWrapper({ drop, onUnwrap, onEnableInstantOpen }) {
  const [peeling, setPeeling] = useState(false);
  const tilt = useParallaxTilt(3.2);

  function triggerUnwrap() {
    if (peeling) return;
    setPeeling(true);
    window.setTimeout(() => onUnwrap(), 260);
  }

  return (
    <section className="z-unwrap-stage" aria-label="Unwrap Today's Daily Drop">
      <div
        className={`z-parcel-card ${peeling ? "is-peeling" : ""}`}
        style={tilt.style}
        onMouseMove={tilt.onMouseMove}
        onMouseLeave={tilt.onMouseLeave}
      >
        <div className="z-parcel-ribbon" aria-hidden="true" />
        <button
          type="button"
          id="peel-corner-btn"
          className="z-peel-corner"
          onClick={triggerUnwrap}
          aria-label="Peel corner to unwrap today's ZOPLI drop"
          title="Peel corner to unwrap"
        />

        <div className="z-parcel-content">
          <span className="z-parcel-kicker">
            Drop #{String(drop.dropNumber).padStart(3, "0")} · {drop.dateLabel}
          </span>
          <img src="/images/zopli-wordmark.svg" alt="Zopli" className="z-parcel-logo" />
          <h1 className="z-parcel-title">Today’s surprise deal is ready.</h1>
          <p className="z-parcel-subtitle">
            We curate the highest quality available at the best daily deals. Tap or peel the corner to reveal today’s
            offer.
          </p>

          <div className="z-parcel-clues">
            <div className="z-clue-cell">
              <div className="z-clue-icon">
                <ZopliTagIcon size={18} />
              </div>
              <span className="z-clue-value">-{Math.round(drop.discountVs90dPct)}%</span>
              <span className="z-clue-label">Below retailer list</span>
            </div>
            <div className="z-clue-cell">
              <div className="z-clue-icon">
                <ZopliStarIcon size={17} />
              </div>
              <span className="z-clue-value">{drop.rating != null ? drop.rating.toFixed(1) : `$${Math.round((drop.typical90dPrice ?? drop.listMsrp ?? drop.currentPrice) - drop.currentPrice).toLocaleString()}`}</span>
              <span className="z-clue-label">{drop.rating != null ? `${drop.reviewCount.toLocaleString()} Reviews` : "You save"}</span>
            </div>
            <div className="z-clue-cell">
              <div className="z-clue-icon">
                <ZopliBoxIcon size={18} />
              </div>
              <span className="z-clue-value">Brand</span>
              <span className="z-clue-label">Retailer checkout</span>
            </div>
          </div>

          <button type="button" id="unwrap-primary-btn" className="z-unwrap-btn" onClick={triggerUnwrap}>
            <span>Unwrap Today’s Deal</span>
            <ZopliArrowRightIcon size={18} />
          </button>

          <div className="z-instant-skip-row">
            <span>Free daily check-in (+1d streak)</span>
            <button type="button" id="instant-open-toggle" className="z-link-btn" onClick={onEnableInstantOpen}>
              Always open instantly
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

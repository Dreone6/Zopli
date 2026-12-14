import { useRef, useState } from "react";
import UnwrapWrapper from "../components/UnwrapWrapper";
import EmailCapture from "../components/EmailCapture";
import PlusWaitlist from "../components/PlusWaitlist";
import { buildCleanBuyUrl } from "../lib/storage";
import { buildSpoilerFreeShareCard, shareOrCopyText } from "../lib/shareCard";
import { useParallaxTilt, useReveal } from "../lib/useReveal";
import {
  ZopliArrowRightIcon,
  ZopliArrowUpRightIcon,
  ZopliBoltIcon,
  ZopliBookmarkIcon,
  ZopliBoxIcon,
  ZopliCheckBadgeIcon,
  ZopliCloseIcon,
  ZopliCopyIcon,
  ZopliFlameIcon,
  ZopliPlusMinusIcon,
  ZopliShareIcon,
  ZopliShieldIcon,
  ZopliSparkIcon,
  ZopliStarIcon,
  ZopliTagIcon,
  ZopliThumbDownIcon,
  ZopliTrendDownIcon,
} from "../components/ZopliIcons";

const MARQUEE_ITEMS = [
  "One Day",
  "One Deal",
  "One Surprise",
  "Luxury for Less",
  "Direct Retailer Links",
  "Price Checked at Source",
];

export default function TodayPage({
  drop,
  failoverActive,
  unwrapped,
  state,
  onUnwrap,
  onEnableInstantOpen,
  onVote,
  onSaveQueue,
  onBuyClick,
  onSubscribed,
  onJoinWaitlist,
  membershipGate,
  navigate,
}) {
  const [selectedBarIdx, setSelectedBarIdx] = useState(drop.priceHistory90d.length - 1);
  const [openAccordion, setOpenAccordion] = useState("overview");
  const [showShareDrawer, setShowShareDrawer] = useState(false);
  const [shareMsg, setShareMsg] = useState("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [showWaitlist, setShowWaitlist] = useState(false);
  const [waitlistEmail, setWaitlistEmail] = useState("");

  const photoTilt = useParallaxTilt(2.4);
  const galleryImages = Array.isArray(drop?.images) ? drop.images : [];
  const galleryTrackRef = useRef(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  function onGalleryScroll(e) {
    const el = e.currentTarget;
    if (!el.clientWidth) return;
    setGalleryIndex(Math.max(0, Math.min(galleryImages.length - 1, Math.round(el.scrollLeft / el.clientWidth))));
  }
  function goToPhoto(i) {
    const el = galleryTrackRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(galleryImages.length - 1, i));
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  }
  const priceReveal = useReveal(0.08);
  const emailReveal = useReveal(0.08);

  const userVerdict = state.verdicts[drop.id] || null;
  const isSaved = state.savedQueue.some((i) => i.slug === drop.slug);
  const buyUrl = buildCleanBuyUrl(drop, state.memberSubId);
  const hasPriceHistory = drop.priceHistory90d.length > 1 && drop.landedComparisons.length > 0;
  const isTrackedLink = Boolean(drop.affiliateNetwork && drop.outboundGoPath);
  const isTaggedAmazon = Boolean(drop.isAmazonMerchant && /[?&]tag=/.test(drop.directMerchantUrl || ""));
  const easternDateParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const easternDate = ["year", "month", "day"].map((part) => easternDateParts.find((p) => p.type === part)?.value).join("-");
  const priceIsFresh = easternDate === drop.priceCheckedOn;

  const maxHistPrice = Math.max(1, ...drop.priceHistory90d.map((p) => p.price));
  const activeHistPt = drop.priceHistory90d[selectedBarIdx] || drop.priceHistory90d[drop.priceHistory90d.length - 1];

  const shareText = buildSpoilerFreeShareCard({
    dropNumber: drop.dropNumber,
    discountPct: drop.discountVs90dPct,
    rating: drop.rating,
    verdict: userVerdict || "cop",
    streakDays: state.streakDays,
  });

  function scrollToPriceProof() {
    priceReveal.node?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleShare() {
    const res = await shareOrCopyText(shareText);
    setShareMsg(res === "shared" ? "Shared!" : "Copied spoiler-free card!");
    window.setTimeout(() => setShareMsg(""), 2500);
  }

  async function handleCopyCode(code) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard errors in restricted iframes
    }
  }

  function handleWaitlistSubmit(e) {
    e.preventDefault();
    if (!waitlistEmail.trim().includes("@")) return;
    onJoinWaitlist(waitlistEmail.trim());
    setWaitlistEmail("");
    setShowWaitlist(false);
  }

  function toggleAccordion(key) {
    setOpenAccordion((prev) => (prev === key ? "" : key));
  }

  return (
    <div className="z-today-flow">
      <div className="z-container">
        {failoverActive && (
          <div className="z-failover-banner" role="alert">
            <ZopliBoltIcon size={17} />
            <span>Today’s first deal sold out early — Bonus Second-Chance Drop #2 is live now.</span>
          </div>
        )}

        {!unwrapped ? (
          <UnwrapWrapper drop={drop} onUnwrap={onUnwrap} onEnableInstantOpen={onEnableInstantOpen} />
        ) : (
          <>
            {/* CRISP 2-COLUMN EDITORIAL STOREFRONT HERO (Clean, Bright & Unobstructed) */}
            <article className="z-hero-stage z-anim-enter">
              {/* LEFT COLUMN: Clean Full-Bleed Studio Gallery + Calm Value Promise Row */}
              <div className="z-hero-media-col">
                <div
                  className="z-photo-gallery"
                  style={photoTilt.style}
                  onMouseMove={photoTilt.onMouseMove}
                  onMouseLeave={photoTilt.onMouseLeave}
                >
                  <div className="z-photo-badges">
                    <span className={drop.dropType === "showpiece" ? "z-pill-cat z-pill-showpiece" : "z-pill-cat"}>
                      {drop.dropType === "showpiece" ? `Showpiece · ${drop.category}` : drop.category}
                    </span>
                    <span className="z-pill-save">
                      {priceIsFresh ? `${Math.round(drop.discountVs90dPct)}% BELOW RETAILER LIST` : "CHECK CURRENT PRICE"}
                    </span>
                  </div>
                  {galleryImages.length > 1 ? (
                    <>
                      <div
                        className="z-gallery-track"
                        ref={galleryTrackRef}
                        onScroll={onGalleryScroll}
                        role="region"
                        aria-roledescription="carousel"
                        aria-label={`${drop.imageAlt} photos`}
                        tabIndex={0}
                      >
                        {galleryImages.map((src, i) => (
                          <div
                            className="z-gallery-slide"
                            key={src}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`Photo ${i + 1} of ${galleryImages.length}`}
                          >
                            <img
                              src={src}
                              alt={i === 0 ? drop.imageAlt : `${drop.imageAlt}, photo ${i + 1}`}
                              className="z-photo-img"
                              loading={i === 0 ? "eager" : "lazy"}
                              draggable={false}
                              onError={(e) => {
                                e.currentTarget.closest(".z-gallery-slide")?.classList.add("is-broken");
                              }}
                            />
                          </div>
                        ))}
                      </div>
                      <button
                        type="button"
                        className="z-gallery-nav z-gallery-prev"
                        onClick={() => goToPhoto(galleryIndex - 1)}
                        disabled={galleryIndex === 0}
                        aria-label="Previous photo"
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        className="z-gallery-nav z-gallery-next"
                        onClick={() => goToPhoto(galleryIndex + 1)}
                        disabled={galleryIndex >= galleryImages.length - 1}
                        aria-label="Next photo"
                      >
                        ›
                      </button>
                      <div className="z-gallery-dots" aria-hidden="true">
                        {galleryImages.map((src, i) => (
                          <span key={src} className={i === galleryIndex ? "is-active" : ""} />
                        ))}
                      </div>
                    </>
                  ) : (
                    <img
                      src={drop.image}
                      alt={drop.imageAlt}
                      className="z-photo-img"
                      onError={(e) => {
                        if (!e.currentTarget.src.endsWith("/images/placeholder-drop.svg")) {
                          e.currentTarget.src = "/images/placeholder-drop.svg";
                        }
                      }}
                    />
                  )}
                  <span className="z-image-note">
                    {galleryImages.length > 1
                      ? `Photos: ${drop.merchantName || drop.brand}`
                      : "Illustrative image. Exact product photos at retailer."}
                  </span>
                </div>

                {/* Pet Finn-inspired clean 3-pillar promise strip (Custom ZOPLI Icons) */}
                <div className="z-promise-strip">
                  <div className="z-promise-item">
                    <ZopliCheckBadgeIcon size={20} />
                    <div>
                      <strong>Highest Quality</strong>
                      <span>Hand-curated daily</span>
                    </div>
                  </div>
                  <div className="z-promise-item">
                    <ZopliTagIcon size={19} />
                    <div>
                      <strong>Retailer Price</strong>
                      <span>Checked at source</span>
                    </div>
                  </div>
                  <div className="z-promise-item">
                    <ZopliShieldIcon size={20} />
                    <div>
                      <strong>Direct Fulfillment</strong>
                      <span>Checkout at retailer</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: Crisp Typography, Price Box, Clean "Buy It Now", Ritual & Accordions */}
              <div className="z-hero-detail-col">
                <div className="z-drop-meta">
                  <span>DROP #{String(drop.dropNumber).padStart(3, "0")}</span>
                  {drop.dropType === "showpiece" && (
                    <>
                      <span className="z-meta-sep" aria-hidden="true" />
                      <span className="z-meta-showpiece">The Weekly Showpiece</span>
                    </>
                  )}
                  <span className="z-meta-sep" aria-hidden="true" />
                  <span>{drop.dateLabel}</span>
                  <span className="z-meta-sep" aria-hidden="true" />
                  <span className="z-meta-live">{drop.lastVerifiedLabel}</span>
                </div>

                <h1 className="z-hero-title">{drop.title}</h1>

                {/* Clean Pura Vida / Pet Finn Rating Line */}
                {drop.rating != null && <div className="z-rating-row">
                  <div className="z-stars" aria-label={`Rated ${drop.rating} out of 5`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <ZopliStarIcon key={n} size={15} filled={n <= Math.round(drop.rating)} />
                    ))}
                  </div>
                  <span className="z-rating-score">{drop.rating.toFixed(1)}</span>
                  <span className="z-rating-count">
                    ({drop.reviewCount.toLocaleString()} reviews
                    {drop.ratingSource && (
                      <>
                        {" at "}
                        {drop.ratingSourceUrl
                          ? <a href={drop.ratingSourceUrl} target="_blank" rel="noopener noreferrer">{drop.ratingSource}</a>
                          : drop.ratingSource}
                      </>
                    )})
                  </span>
                </div>}

                {drop.conditionLabel && <p className="z-guest-note" style={{ marginTop: 0 }}><strong>{drop.conditionLabel}.</strong> Sold by {drop.merchantName}.</p>}
                {drop.qualityNote && <p className="z-guest-note" style={{ marginTop: 0 }}>{drop.qualityNote}</p>}

                <p className="z-hero-sub">{drop.subhead}</p>

                {/* Crisp Airy Pricing & Embedded "Buy It Now" Module */}
                <div className="z-buy-panel">
                  <div className="z-price-row">
                    <div className="z-price-stack">
                      <span className="z-price-big">{priceIsFresh ? `$${drop.currentPrice.toFixed(2)}` : "See retailer"}</span>
                      {priceIsFresh && drop.listMsrp != null && <span className="z-price-was">${drop.listMsrp.toFixed(2)} {drop.priceBasis === "new_retail" ? (drop.itemCondition === "new" ? "original retail" : "retail when new") : "retailer list"}</span>}
                      {priceIsFresh && drop.savingsAmount >= 1 && (
                        <span className="z-price-savings">You save ${Math.round(drop.savingsAmount).toLocaleString("en-US")}</span>
                      )}
                      <span className="z-price-badge-inline">{priceIsFresh ? drop.priceBadge : "Price may have changed"}</span>
                    </div>
                    {hasPriceHistory && <button type="button" className="z-price-jump" onClick={scrollToPriceProof}>
                      <ZopliTrendDownIcon size={15} />
                      <span>90-day price history</span>
                    </button>}
                  </div>

                  <div className="z-ship-code-row">
                    <span className="z-ship-pill">{drop.shippingLabel}</span>
                    {drop.promoCode && (
                      <button
                        type="button"
                        className="z-promo-pill"
                        onClick={() => handleCopyCode(drop.promoCode)}
                      >
                        <ZopliCopyIcon size={13} copied={copiedCode} />
                        <span>{copiedCode ? "Code Copied" : `Code: ${drop.promoCode}`}</span>
                      </button>
                    )}
                  </div>

                  <a
                    href={buyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    id="primary-buy-now-cta"
                    className="z-buy-btn"
                    onClick={() => onBuyClick(drop)}
                  >
                    <span>
                      {`See product at ${drop.merchantName || drop.brand}`}
                    </span>
                    <ZopliArrowUpRightIcon size={19} />
                  </a>

                  <p className="z-guest-note" id="guest-checkout-note">
                    Guest checkout. No Zopli account needed; you buy directly from {drop.merchantName || drop.brand}.
                  </p>

                  <p className="z-ftc-micro">
                    Price checked {drop.dateLabel}. Confirm at retailer. {isTaggedAmazon ? "As an Amazon Associate, Zopli earns from qualifying purchases." : isTrackedLink ? "Affiliate link: Zopli may earn a commission." : "Direct retailer link; no affiliate commission."}
                  </p>
                </div>

                {/* 5-Second Community Verdict + Save + Share (100% Custom Icons) */}
                <div className="z-inline-actions">
                  <div className="z-action-group">
                    <button
                      type="button"
                      id="verdict-btn-cop"
                      className={`z-action-btn ${userVerdict === "cop" ? "is-active-orange" : ""}`}
                      onClick={() => onVote("cop")}
                    >
                      <ZopliFlameIcon size={15} active={userVerdict === "cop"} />
                      <span>Steal</span>
                    </button>
                    <button
                      type="button"
                      id="verdict-btn-pass"
                      className={`z-action-btn ${userVerdict === "pass" ? "is-active-dark" : ""}`}
                      onClick={() => onVote("pass")}
                    >
                      <ZopliThumbDownIcon size={15} />
                      <span>Pass</span>
                    </button>
                    <button
                      type="button"
                      id="save-queue-btn"
                      className={`z-action-btn ${isSaved ? "is-active-sky" : ""}`}
                      onClick={() => onSaveQueue(drop)}
                    >
                      <ZopliBookmarkIcon size={15} saved={isSaved} />
                      <span>{isSaved ? "Saved" : "Save"}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    id="toggle-share-card-btn"
                    className="z-action-btn is-subtle"
                    onClick={() => setShowShareDrawer((v) => !v)}
                  >
                    <ZopliShareIcon size={15} />
                    <span>Share</span>
                  </button>
                </div>

                {showShareDrawer && (
                  <div className="z-share-drawer">
                    <div className="z-share-head">
                      <span>Spoiler-Free Share Card</span>
                      <button
                        type="button"
                        className="z-share-close"
                        onClick={() => setShowShareDrawer(false)}
                        aria-label="Close share card"
                      >
                        <ZopliCloseIcon size={15} />
                      </button>
                    </div>
                    <div className="z-share-mono">{shareText}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <button type="button" className="z-btn-orange" onClick={handleShare} style={{ padding: "9px 16px", fontSize: 13.5 }}>
                        Copy / Share Card
                      </button>
                      {shareMsg && <span style={{ fontSize: 13, color: "#6ee7b7", fontWeight: 600 }}>{shareMsg}</span>}
                    </div>
                  </div>
                )}

                {/* Crisp Pura Vida / Pure Cycles Expandable Vendor Details Accordions */}
                <div className="z-accordions">
                  <div className="z-accordion-item">
                    <button
                      type="button"
                      className="z-accordion-trigger"
                      aria-expanded={openAccordion === "overview"}
                      onClick={() => toggleAccordion("overview")}
                    >
                      <span>Product Details &amp; What’s Included</span>
                      <ZopliPlusMinusIcon open={openAccordion === "overview"} />
                    </button>
                    {openAccordion === "overview" && (
                      <div className="z-accordion-body">
                        {drop.vendorDescription.map((para, idx) => (
                          <p key={idx}>{para}</p>
                        ))}
                        <div className="z-box-list">
                          <div className="z-box-list-head">
                            <ZopliBoxIcon size={16} />
                            <span>Included in the Box</span>
                          </div>
                          <ul>
                            {drop.inTheBox.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="z-accordion-item">
                    <button
                      type="button"
                      className="z-accordion-trigger"
                      aria-expanded={openAccordion === "specs"}
                      onClick={() => toggleAccordion("specs")}
                    >
                      <span>Official Specifications ({drop.brand})</span>
                      <ZopliPlusMinusIcon open={openAccordion === "specs"} />
                    </button>
                    {openAccordion === "specs" && (
                      <div className="z-accordion-body">
                        <table className="z-spec-table">
                          <tbody>
                            {drop.vendorSpecs.map((spec) => (
                              <tr key={spec.label}>
                                <td>{spec.label}</td>
                                <td>{spec.value}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="z-accordion-item">
                    <button
                      type="button"
                      className="z-accordion-trigger"
                      aria-expanded={openAccordion === "shipping"}
                      onClick={() => toggleAccordion("shipping")}
                    >
                      <span>Shipping, Returns &amp; 24-Hour Rotation</span>
                      <ZopliPlusMinusIcon open={openAccordion === "shipping"} />
                    </button>
                    {openAccordion === "shipping" && (
                      <div className="z-accordion-body">
                        <p>
                          <strong>Direct Retailer Fulfillment:</strong> Your order is processed and shipped by{" "}
                          {drop.merchantName}, under its own return and warranty terms ({drop.merchantSaleNote}).
                          {drop.qualityNote ? ` ${drop.qualityNote}` : ""}
                        </p>
                        <p style={{ marginBottom: 0 }}>
                          <strong>24-Hour Spotlight:</strong> Today’s ZOPLI feature rotates at Midnight EST. Prices and
                          availability after midnight are controlled directly by the merchant.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </article>
            {(drop.editorialPros.length > 0 || drop.editorialCons.length > 0 || drop.ownerSummary) && <section className="z-editorial-section" aria-label="Our take on this product">
              <div className="z-editorial-heading">
                <span className="z-eyebrow">The useful part</span>
                <h2>Worth it for you?</h2>
                <p>Our quick read of the retailer listing, including the reasons to pass.</p>
              </div>
              <div className="z-editorial-grid">
                <div className="z-editorial-card z-editorial-pro">
                  <h3>Why you might want it</h3>
                  <ul>{drop.editorialPros.map((point) => <li key={point}>{point}</li>)}</ul>
                </div>
                <div className="z-editorial-card z-editorial-con">
                  <h3>Why you might skip it</h3>
                  <ul>{drop.editorialCons.map((point) => <li key={point}>{point}</li>)}</ul>
                </div>
              </div>
              {/* owner_summary also carries internal pick notes from the queue, so it stays off the public page until real review summaries get their own field. */}
              {false && drop.ownerSummary && (
                <div className="z-editorial-card" style={{ marginTop: 16 }}>
                  <h3>What owners say</h3>
                  <p style={{ margin: 0 }}>{drop.ownerSummary}</p>
                  <p style={{ margin: "8px 0 0", fontSize: 12.5, color: "var(--z-ink-muted)" }}>
                    Summarized by Zopli from reviews
                    {drop.ratingSource ? ` at ${drop.ratingSource}` : ""}
                    {drop.ratingSourceUrl && (
                      <>
                        {". "}
                        <a href={drop.ratingSourceUrl} target="_blank" rel="noopener noreferrer">Read them there</a>
                      </>
                    )}
                    .
                  </p>
                </div>
              )}
              <p className="z-editorial-source">Source: <a href={drop.priceSourceUrl} target="_blank" rel="noopener noreferrer">{drop.merchantName} listing</a>, checked {drop.dateLabel}. {drop.sourceNote || "We have not verified historical or competing prices."}</p>
            </section>}
          </>
        )}
      </div>

      {/* PARTAKE-INSPIRED BOLD FLOWING MARQUEE BAND */}
      <div className="z-marquee-band" aria-hidden="true">
        <div className="z-marquee-track">
          {[0, 1].map((dup) => (
            <div className="z-marquee-group" key={dup}>
              {MARQUEE_ITEMS.map((text) => (
                <span className="z-marquee-item" key={`${dup}-${text}`}>
                  <ZopliSparkIcon size={15} />
                  <span>{text}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {unwrapped && (
        <div className="z-container">
          {/* CLEAN BELOW-THE-FOLD PRICE PROOF & 90-DAY HISTORY SECTION (Light, Airy & Interactive) */}
          {hasPriceHistory && <section
            ref={priceReveal.ref}
            className={`z-price-proof-band z-reveal ${priceReveal.visible ? "is-visible" : ""}`}
            aria-labelledby="price-proof-heading"
          >
            <div className="z-section-head">
              <div>
                <span className="z-eyebrow">Transparent Price Check</span>
                <h2 id="price-proof-heading" className="z-section-title">
                  90-Day Price History &amp; Retailer Comparison
                </h2>
              </div>
              <span className="z-price-proof-pill">
                <ZopliTrendDownIcon size={15} />
                <span>{drop.priceBadge}</span>
              </span>
            </div>

            <div className="z-price-proof-grid">
              {/* Interactive Light-Surface 90-Day Chart */}
              <div className="z-chart-card">
                <div className="z-chart-meta">
                  <div>
                    <span className="z-chart-label">Selected Date ({activeHistPt.label})</span>
                    <strong className="z-chart-price">${activeHistPt.price.toFixed(2)}</strong>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span className="z-chart-label">90-Day Typical</span>
                    <strong className="z-chart-typical">${drop.typical90dPrice.toFixed(2)}</strong>
                  </div>
                </div>

                <div className="z-chart-bars" role="img" aria-label="90-day price history chart">
                  {drop.priceHistory90d.map((pt, idx) => {
                    const heightPct = Math.max(22, Math.round((pt.price / maxHistPrice) * 100));
                    const isToday = idx === drop.priceHistory90d.length - 1;
                    const isSelected = idx === selectedBarIdx;
                    return (
                      <button
                        type="button"
                        key={pt.label}
                        className="z-chart-col"
                        onMouseEnter={() => setSelectedBarIdx(idx)}
                        onClick={() => setSelectedBarIdx(idx)}
                        aria-label={`${pt.label}: $${pt.price.toFixed(2)}`}
                      >
                        <span
                          className={`z-chart-bar ${isToday ? "is-today" : ""} ${isSelected ? "is-selected" : ""}`}
                          style={{ height: `${heightPct}%` }}
                        />
                        <span className="z-chart-tick">{isToday ? "Today" : pt.label.split(" ")[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clean Live Cross-Store Price Comparison + Restock Alert */}
              <div className="z-retailer-card">
                <div className="z-retailer-head">Live Retailer Comparison</div>
                <div className="z-comp-list">
                  {drop.landedComparisons.map((row) => (
                    <div key={row.merchant} className={`z-comp-row ${row.isWinner ? "is-best" : ""}`}>
                      <span>{row.merchant}</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span className="z-mono-val">${row.landedTotal.toFixed(2)}</span>
                        <span className="z-comp-tag">{row.status}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="z-restock-wrap">
                  {state.waitlistJoined[drop.id] ? (
                    <span className="z-ship-pill">Restock &amp; Similar-Drop Alert Active</span>
                  ) : !showWaitlist ? (
                    <button
                      type="button"
                      className="z-btn-ghost"
                      onClick={() => setShowWaitlist(true)}
                      style={{ width: "100%", justifyContent: "space-between" }}
                    >
                      <span>Want alerts for similar {drop.category} deals?</span>
                      <ZopliArrowRightIcon size={15} />
                    </button>
                  ) : (
                    <form onSubmit={handleWaitlistSubmit} style={{ display: "flex", gap: 8 }}>
                      <input
                        type="email"
                        required
                        value={waitlistEmail}
                        onChange={(e) => setWaitlistEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="z-input"
                        style={{ padding: "9px 12px", fontSize: 13.5 }}
                      />
                      <button type="submit" className="z-btn-orange" style={{ padding: "9px 16px", fontSize: 13.5 }}>
                        Alert Me
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>
          </section>}

          <div
            ref={emailReveal.ref}
            className={`z-reveal ${emailReveal.visible ? "is-visible" : ""}`}
          >
            <EmailCapture subscribedEmail={state.memberEmail} onSubscribed={onSubscribed} navigate={navigate} />
            <PlusWaitlist membershipGate={membershipGate} defaultEmail={state.memberEmail} />
          </div>

          {/* Mobile Sticky Bottom Buy Bar */}
          <div className="z-mobile-bar">
            <div>
              <div className="z-mobile-price">{priceIsFresh ? `$${drop.currentPrice.toFixed(2)}` : "See retailer"}</div>
              <div className="z-mobile-save">
                {priceIsFresh
                  ? drop.savingsAmount >= 1
                    ? `You save $${Math.round(drop.savingsAmount).toLocaleString("en-US")}`
                    : "Retailer price, checked today"
                  : "Confirm current price"}
              </div>
            </div>
            <a
              href={buyUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onBuyClick(drop)}
              className="z-btn-orange"
              style={{ flex: 1, justifyContent: "center", textDecoration: "none", padding: "12px 16px" }}
            >
              <span>See at {drop.merchantName || drop.brand}</span>
              <ZopliArrowUpRightIcon size={16} />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

import { useState } from "react";
import { ARCHIVE_REVIEWS, CORE_CATEGORIES } from "../data/archiveReviews";
import { ZopliBookmarkIcon, ZopliStarIcon } from "../components/ZopliIcons";

export default function ArchiveListPage({ navigate, savedQueue, onSaveQueue }) {
  const [selectedCategory, setSelectedCategory] = useState("All");

  const filtered =
    selectedCategory === "All"
      ? ARCHIVE_REVIEWS
      : ARCHIVE_REVIEWS.filter((item) => item.category === selectedCategory);

  return (
    <div className="z-container z-anim-enter">
      <div className="z-page-hero">
        <span className="z-eyebrow">Editorial Product Archive</span>
        <h1 className="z-page-title">Past Drops &amp; Curated Reviews</h1>
        <p className="z-page-sub">
          Every daily feature is archived with full product notes and historical price context. We curate the highest
          quality available at the best daily deals — prices below reflect past drops.
        </p>
      </div>

      <div className="z-tabs-bar">
        {CORE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`z-tab-pill ${selectedCategory === cat ? "is-active" : ""}`}
            onClick={() => setSelectedCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="z-archive-grid">
        {filtered.map((item) => {
          const isSaved = savedQueue.some((s) => s.slug === item.slug);
          return (
            <article key={item.slug} className="z-archive-card">
              <button
                type="button"
                className="z-archive-thumb"
                onClick={() => navigate(`/archive/${item.slug}`)}
                aria-label={`Read review: ${item.title}`}
              >
                <img src={item.image} alt={item.title} loading="lazy" />
              </button>

              <div className="z-archive-card-body">
                <div className="z-archive-top">
                  <span className="z-pill-cat" style={{ fontSize: 11 }}>
                    {item.category}
                  </span>
                  <span className="z-archive-rating">
                    <ZopliStarIcon size={13} />
                    <span>
                      {item.rating.toFixed(1)} ({item.reviewCount.toLocaleString()})
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  className="z-archive-title-btn"
                  onClick={() => navigate(`/archive/${item.slug}`)}
                >
                  <h2>{item.title}</h2>
                </button>
                <p className="z-archive-excerpt">{item.excerpt}</p>

                <div className="z-archive-foot">
                  <span className="z-mono-muted">
                    Drop ${item.auditedDealPrice.toFixed(2)} (-{Math.round(item.discountVs90dPct)}%)
                  </span>
                  <button
                    type="button"
                    className={`z-action-btn ${isSaved ? "is-active-sky" : ""}`}
                    style={{ padding: "5px 11px", fontSize: 12 }}
                    onClick={() => onSaveQueue(item)}
                  >
                    <ZopliBookmarkIcon size={13} saved={isSaved} />
                    <span>{isSaved ? "Saved" : "Save"}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

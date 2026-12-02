import { findArchiveReviewBySlug } from "../data/archiveReviews";
import { ZopliArrowRightIcon, ZopliBookmarkIcon, ZopliStarIcon } from "../components/ZopliIcons";

export default function ArchiveDetailPage({ slug, navigate, savedQueue, onSaveQueue }) {
  const article = findArchiveReviewBySlug(slug);

  if (!article) {
    return (
      <div className="z-container z-anim-enter">
        <section className="z-section">
          <h1 className="z-hero-title">Review Not Found</h1>
          <button type="button" className="z-btn-ghost" onClick={() => navigate("/archive")}>
            Back to Archive
          </button>
        </section>
      </div>
    );
  }

  const isSaved = savedQueue.some((s) => s.slug === article.slug);

  return (
    <div className="z-container z-anim-enter">
      <div className="z-detail-bar">
        <button type="button" className="z-link-btn" style={{ fontSize: 14 }} onClick={() => navigate("/archive")}>
          &larr; Back to Archive
        </button>
        <button
          type="button"
          className={`z-action-btn ${isSaved ? "is-active-sky" : ""}`}
          onClick={() => onSaveQueue(article)}
        >
          <ZopliBookmarkIcon size={14} saved={isSaved} />
          <span>{isSaved ? "Saved in Portal" : "Save to Queue"}</span>
        </button>
      </div>

      <article className="z-article-card">
        <div className="z-article-hero-img">
          <img src={article.image} alt={article.title} />
        </div>

        <div className="z-article-inner">
          <div className="z-article-meta">
            <span className="z-pill-cat">{article.category}</span>
            <span className="z-comp-tag">Archived {article.auditDate}</span>
            <span className="z-ship-pill">
              Past Drop ${article.auditedDealPrice.toFixed(2)} vs ${article.typical90dPrice.toFixed(2)} Typical (-
              {Math.round(article.discountVs90dPct)}%)
            </span>
          </div>

          <h1 className="z-page-title" style={{ marginBottom: 10 }}>
            {article.title}
          </h1>

          <div className="z-rating-row" style={{ marginBottom: 16 }}>
            <div className="z-stars">
              {[1, 2, 3, 4, 5].map((n) => (
                <ZopliStarIcon key={n} size={15} filled={n <= Math.round(article.rating)} />
              ))}
            </div>
            <span className="z-rating-score">{article.rating.toFixed(1)}</span>
            <span className="z-rating-count">({article.reviewCount.toLocaleString()} customer reviews)</span>
          </div>

          <p className="z-hero-sub" style={{ marginBottom: 22 }}>
            {article.excerpt}
          </p>

          <div className="z-callout-note">
            <strong>Good to Know Before Buying:</strong> {article.skipThisIf}
          </div>

          <div className="z-article-body">
            {article.sections.map((sec) => (
              <section key={sec.heading}>
                <h2>{sec.heading}</h2>
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </section>
            ))}
          </div>

          <div className="z-article-footer">
            <span>Archived {article.auditDate} · Curated by ZOPLI</span>
            <button type="button" className="z-btn-orange" onClick={() => navigate("/")}>
              <span>See Today’s Live Drop</span>
              <ZopliArrowRightIcon size={16} />
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}

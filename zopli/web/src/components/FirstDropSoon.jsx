import EmailCapture from "./EmailCapture";

/**
 * Shown in production when no drop has been published yet, instead of sample
 * products. Keeps the site honest for shoppers and for affiliate network review.
 */
export default function FirstDropSoon({ loading, subscribedEmail, onSubscribed, navigate }) {
  return (
    <div className="z-container z-anim-enter">
      <section style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", paddingTop: 56, paddingBottom: 32 }}>
        <span className="z-eyebrow">One Day. One Deal. One Surprise.</span>
        <h1 className="z-page-title">{loading ? "Unwrapping today’s drop…" : "The first drop is on its way."}</h1>
        {!loading && (
          <p className="z-page-sub" style={{ maxWidth: 620, margin: "12px auto 0" }}>
            Every day, Zopli features one product worth owning at a price worth acting on. Each pick is checked
            against its recent price history, must be well reviewed, and comes from a retailer with a clear return
            policy. You buy directly from the retailer; no Zopli account is needed.
          </p>
        )}
      </section>

      {!loading && (
        <>
          <section className="z-container" style={{ maxWidth: 860, margin: "0 auto 40px" }}>
            <h2 className="z-section-title" style={{ textAlign: "center" }}>How a pick makes the cut</h2>
            <ul style={{ lineHeight: 1.7, maxWidth: 640, margin: "12px auto 0" }}>
              <li>At least 20% below its typical price over the last 90 days.</li>
              <li>Rated 4.0 stars or higher, with at least 100 reviews.</li>
              <li>From an established brand, sold by a retailer with a published return policy.</li>
              <li>Categories: everyday carry and multi-tools, charging and smart tech, kitchen and coffee, outdoor and travel, workspace and hobby.</li>
            </ul>
            <p style={{ textAlign: "center", marginTop: 16, fontSize: 13.5, color: "var(--z-ink-muted)" }}>
              Zopli earns a commission from some retailers when you buy through our links. It never changes your price.
            </p>
          </section>
          <EmailCapture subscribedEmail={subscribedEmail} onSubscribed={onSubscribed} navigate={navigate} />
        </>
      )}
    </div>
  );
}

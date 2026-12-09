import EmailCapture from "./EmailCapture";

/**
 * Shown in production when no drop has been published yet, instead of sample
 * products. Keeps the site honest for shoppers and for affiliate network review.
 */
export default function FirstDropSoon({ loading, subscribedEmail, onSubscribed, navigate }) {
  return (
    <div className="z-container z-anim-enter">
      <section style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", paddingTop: 56, paddingBottom: 32 }}>
        <span className="z-eyebrow">The one-item-a-day luxury bazaar.</span>
        <h1 className="z-page-title">{loading ? "Unwrapping today’s drop…" : "The first drop is on its way."}</h1>
        {!loading && (
          <p className="z-page-sub" style={{ maxWidth: 620, margin: "12px auto 0" }}>
            One item a day, picked like a find at a luxury bazaar. Zopli features a single designer piece,
            one-of-a-kind vintage find or premium gadget at a price we check against its real history: bags, watches, jewelry, fashion and top-tier tech from retailers that
            stand behind what they sell. Most days land between $150 and $1,000. Every Friday is the Showpiece:
            one grail-level piece, like a Rolex or a Hermès bag, at a real discount. You buy directly from the
            retailer; no Zopli account is needed.
          </p>
        )}
      </section>

      {!loading && (
        <>
          <section className="z-container" style={{ maxWidth: 860, margin: "0 auto 40px" }}>
            <h2 className="z-section-title" style={{ textAlign: "center" }}>How a pick makes the cut</h2>
            <ul style={{ lineHeight: 1.7, maxWidth: 640, margin: "12px auto 0" }}>
              <li>New items: at least 20% below their typical price over the last 90 days.</li>
              <li>Pre-owned and refurbished items: at least 30% below the retail price when new.</li>
              <li>Sold by an authorized retailer, an authenticated resale shop, or a certified refurbisher, or rated 4.0 stars or higher with at least 100 reviews.</li>
              <li>If a seller is not an authorized dealer for the brand, the drop says so and names the warranty that applies.</li>
              <li>Ratings always name the store they come from and link to the full reviews. Our summary of what owners say is written by us.</li>
              <li>Categories: designer bags and accessories, watches and jewelry, premium tech and audio, designer fashion and footwear, luxury home and kitchen, fragrance and grooming.</li>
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

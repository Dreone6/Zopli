import { useState } from "react";
import { ZopliCloseIcon } from "./ZopliIcons";

const COMPLIANCE_DOCS = {
  disclosure: {
    title: "Editorial & Partner Disclosure",
    body: "ZOPLI curates one daily product offer, always new, from authorized retailers and brand stores. When a seller is not an authorized dealer for the brand, the drop says so and names the warranty that applies. Purchases are completed and fulfilled directly by the featured merchant. Some outbound links are affiliate links: Zopli may earn a commission when you buy through them, at no additional cost to you, and it never affects which product we feature. As an Amazon Associate, Zopli earns from qualifying purchases.",
  },
  privacy: {
    title: "Privacy Policy",
    body: "We collect only the email address you choose to share for daily drop alerts or your Member Portal. Links in our emails carry a click token tied to your subscription, so when a store reports a sale through one of our links we can see which drop you bought and the order amount. You pay the store directly: Zopli never sees or stores your card, billing address or shipping address. Your email is kept in an access-controlled database, every page is served over an encrypted (HTTPS) connection, and only the founder account can view subscriber data. Daily emails are delivered through our email provider (Resend) and every email has a one-click unsubscribe link. We measure page visits with Vercel Web Analytics, which uses no cookies and reports only aggregate counts. If you arrive from one of our posts or ads, your browser remembers which one (no cookie), so we can see which posts bring subscribers. We never sell or rent your email address. Unsubscribe or request deletion anytime via support@zopli.io.",
  },
  terms: {
    title: "Terms of Use",
    body: "ZOPLI is an independent product discovery destination. Prices, availability, shipping terms, warranties, and returns are governed by the featured merchant at the time of checkout. Daily drops rotate every 24 hours at Midnight EST.",
  },
};

const CURRENT_YEAR = new Date().getFullYear();

export default function Footer({ navigate }) {
  const [activeDoc, setActiveDoc] = useState(null);

  return (
    <footer className="z-footer">
      <div className="z-container">
        <div className="z-footer-grid">
          <div className="z-footer-brand">
            <img src="/images/zopli-wordmark.svg" alt="Zopli" className="z-footer-logo" />
            <p className="z-footer-copy">
              Luxury for less, one drop a day. Designer pieces and premium tech from retailers that stand behind what
              they sell, at prices we check.
            </p>
          </div>

          <div className="z-footer-col">
            <span className="z-footer-heading">Explore</span>
            <button type="button" className="z-footer-link" onClick={() => navigate("/")}>
              Today’s Drop
            </button>
            <button type="button" className="z-footer-link" onClick={() => navigate("/archive")}>
              Past Drops Archive
            </button>
            {import.meta.env.DEV && (
              <button type="button" className="z-footer-link" onClick={() => navigate("/portal")}>
                Member Portal
              </button>
            )}
          </div>

          <div className="z-footer-col">
            <span className="z-footer-heading">Help</span>
            <button type="button" className="z-footer-link" onClick={() => navigate("/about")}>
              About Zopli
            </button>
            <button type="button" className="z-footer-link" onClick={() => navigate("/faq")}>
              Help &amp; FAQ
            </button>
            <button type="button" className="z-footer-link" onClick={() => navigate("/contact")}>
              Contact us
            </button>
            <a className="z-footer-link" href="mailto:support@zopli.io">
              support@zopli.io
            </a>
            {import.meta.env.DEV && (
              <button
                type="button"
                id="footer-admin-link"
                className="z-footer-link"
                onClick={() => navigate("/admin")}
              >
                Founder Ops
              </button>
            )}
          </div>
        </div>

        <ul className="z-trust-strip" aria-label="How Zopli keeps you safe">
          <li>Encrypted connection on every page</li>
          <li>We never see your card: you pay the store directly</li>
          <li>New items only, from retailers we vet</li>
          <li>Your email is never sold; unsubscribe in one click</li>
        </ul>

        <div className="z-footer-bottom">
          <span>© {CURRENT_YEAR} Zopli · Miami, FL · support@zopli.io</span>
          <div className="z-footer-legal">
            <button type="button" className="z-legal-link" onClick={() => setActiveDoc("privacy")}>
              Privacy
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" className="z-legal-link" onClick={() => setActiveDoc("terms")}>
              Terms
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" className="z-legal-link" onClick={() => setActiveDoc("disclosure")}>
              Disclosure
            </button>
          </div>
        </div>
      </div>

      {activeDoc && COMPLIANCE_DOCS[activeDoc] && (
        <div className="z-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setActiveDoc(null)}>
          <div className="z-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="z-modal-head">
              <h3>{COMPLIANCE_DOCS[activeDoc].title}</h3>
              <button
                type="button"
                className="z-icon-close"
                aria-label="Close dialog"
                onClick={() => setActiveDoc(null)}
              >
                <ZopliCloseIcon size={16} />
              </button>
            </div>
            <p className="z-modal-body">{COMPLIANCE_DOCS[activeDoc].body}</p>
          </div>
        </div>
      )}
    </footer>
  );
}

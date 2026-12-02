/**
 * Daily Drop #001 + Pre-Approved Runner-Up #2 Failover Payload.
 * Customer UI uses clean Vendor-Disclosed Product Description, Specs & In-the-Box
 * plus clean 90-day street-price proof—keeping internal audit receipts strictly in /admin.
 */

export const TODAYS_DROP = {
  id: "drop-001",
  dropNumber: 1,
  dateLabel: "December 1, 2026",
  slug: "ugreen-nexode-25k-200w-smart-power-bank",
  category: "Smart Tech & Charging",
  brand: "UGREEN",
  title: "UGREEN Nexode 25,000mAh 200W Smart-Display Power Bank",
  subhead:
    "200W multi-port USB-C PD 3.1 power bank with live TFT wattage display, 90Wh airline-compliant battery, and included 240W braided cable.",
  image: "/images/powerbank.jpg",
  imageAlt: "Matte graphite 25,000mAh 200W laptop power bank with smart wattage readout and braided orange USB-C cable",

  // Quality Proof (Hard Gate >= 4.0★ & 100+ verified reviews enforced by AI engine)
  rating: 4.7,
  reviewCount: 1840,

  // Verified Pricing & History
  currentPrice: 94.99,
  shippingLabel: "Free US Shipping",
  typical90dPrice: 139.99,
  listMsrp: 159.99,
  msrpDaysHeld180d: 14,
  discountVs90dPct: 32.1,
  savingsAmount: 45.0,
  priceBadge: "6-Month Low Verified",
  zScore: 88.4,

  // Merchant & Clean Buy-It-Now Routing
  merchantName: "UGREEN Official Store",
  merchantReturnsUrl: "https://www.ugreen.com/pages/return-policy",
  affiliateNetwork: "Impact",
  // Production CTA routes cleanly via /go/:slug (appends SubID + logs click); fallback direct URL included
  outboundGoPath: "/go/ugreen-nexode-25k-200w-smart-power-bank",
  directMerchantUrl: "https://www.ugreen.com/pages/affiliate",
  isAmazonMerchant: false,
  promoCode: "NEXODE20",
  merchantSaleType: "ongoing_clearance",
  merchantSaleNote: "Verified Live at $94.99 · Free Shipping + 2-Year Manufacturer Warranty",
  lastVerifiedLabel: "Verified live 12 min ago",

  // Vendor-Disclosed Product Description, Specs & In-the-Box (Customer-Facing)
  vendorDescription: [
    "Designed by UGREEN for mobile workstations and multi-device travel, the Nexode 25,000mAh Power Bank delivers up to 200W of combined fast-charging output across dual USB-C PD 3.1 ports and one USB-A port. Port C1 supports up to 140W single-port delivery—fast enough to power a 16-inch MacBook Pro while Port C2 simultaneously charges a second laptop, tablet, or smartphone.",
    "Its integrated smart TFT display shows real-time battery percentage, remaining runtime estimates, and live per-port wattage and voltage curves. Built with automotive-grade 21700 battery cells rated for 1,000+ cycles and Thermal Guard temperature monitoring, the 90Wh capacity clears FAA and TSA airline carry-on regulations without special approval."
  ],
  vendorSpecs: [
    { label: "Battery Capacity", value: "25,000mAh / 90Wh (TSA & FAA Carry-On Legal)" },
    { label: "Max Combined Output", value: "200W (USB-C1 140W PD 3.1 + USB-C2 60W / 100W)" },
    { label: "Ports", value: "2× USB-C (PD 3.1 / PPS) + 1× USB-A (22.5W)" },
    { label: "Self-Recharge Speed", value: "Up to 65W USB-C Input (~2 hrs full recharge)" },
    { label: "Dimensions & Weight", value: "6.1 × 2.1 × 1.9 in · 1.34 lbs (608g)" },
    { label: "Manufacturer Warranty", value: "24-Month UGREEN Official Warranty" },
  ],
  inTheBox: [
    "UGREEN Nexode 25,000mAh 200W Power Bank",
    "240W Braided USB-C to USB-C Cable (1.6 ft)",
    "Velvet Protective Travel Pouch",
    "Quick Start & Safety Documentation",
  ],

  // 90-Day Street Price History Points
  priceHistory90d: [
    { label: "Sep 02", price: 149.99 },
    { label: "Sep 14", price: 159.99 },
    { label: "Sep 26", price: 139.99 },
    { label: "Oct 08", price: 139.99 },
    { label: "Oct 20", price: 129.99 },
    { label: "Nov 01", price: 139.99 },
    { label: "Nov 12", price: 134.99 },
    { label: "Nov 22", price: 119.99 },
    { label: "Today", price: 94.99 },
  ],

  // Compact Cross-Retailer Price Comparison
  landedComparisons: [
    {
      merchant: "UGREEN Official",
      itemPrice: 94.99,
      shipping: 0,
      code: "NEXODE20",
      landedTotal: 94.99,
      status: "Lowest Verified",
      isWinner: true,
    },
    {
      merchant: "Amazon US",
      itemPrice: 129.99,
      shipping: 0,
      code: null,
      landedTotal: 129.99,
      status: "+$35.00 higher",
      isWinner: false,
    },
    {
      merchant: "B&H Photo Video",
      itemPrice: 139.99,
      shipping: 0,
      code: null,
      landedTotal: 139.99,
      status: "+$45.00 higher",
      isWinner: false,
    },
    {
      merchant: "Best Buy",
      itemPrice: 149.99,
      shipping: 0,
      code: null,
      landedTotal: 149.99,
      status: "+$55.00 higher",
      isWinner: false,
    },
  ],

  // Internal-Only Audit Metrics (Shown ONLY in /admin, NEVER on public customer card)
  internalAuditReceipt: {
    scannedTotal: 84,
    rejectedFakeMsrp: 49,
    rejectedQualityGate: 28,
    rejectedShippingOrRestricted: 6,
    winnerCount: 1,
    auditTimestamp: "03:15 AM EST",
    estimatedCpsRate: "12.0%",
  },

  initialVerdictCounts: {
    cop: 284,
    tempted: 62,
    pass: 31,
  },
};

export const BACKUP_FAILOVER_DROP = {
  ...TODAYS_DROP,
  id: "drop-001-backup",
  slug: "staub-55qt-cast-iron-cocotte-visual-imperfections",
  category: "Kitchen & Coffee",
  brand: "Staub / ZWILLING",
  title: "Staub 5.5-Qt Enameled Cast Iron Round Cocotte (Factory Specials)",
  subhead:
    "Made-in-France heavy enameled cast iron Dutch oven with matte black interior, self-basting lid spikes, and brushed brass knob.",
  image: "/images/cocotte.jpg",
  imageAlt: "Glossy ruby-red enameled cast iron round French Dutch oven cocotte with brass knob",
  rating: 4.9,
  reviewCount: 3240,
  currentPrice: 189.99,
  typical90dPrice: 329.99,
  listMsrp: 399.99,
  msrpDaysHeld180d: 22,
  discountVs90dPct: 42.4,
  savingsAmount: 140.0,
  priceBadge: "Rare Factory Clearance",
  zScore: 91.2,
  merchantName: "ZWILLING Official Specials",
  merchantReturnsUrl: "https://www.zwilling.com/us/returns-exchanges.html",
  affiliateNetwork: "CJ",
  outboundGoPath: "/go/staub-55qt-cast-iron-cocotte-visual-imperfections",
  directMerchantUrl: "https://www.zwilling.com/us/magazine/affiliate-program.html",
  promoCode: null,
  merchantSaleType: "ongoing_clearance",
  merchantSaleNote: "Bonus Second-Chance Drop · Verified Live Factory Clearance at ZWILLING Official",
  vendorDescription: [
    "Cast and enameled in France by Staub, the 5.5-quart Round Cocotte pairs thick heat-retaining cast iron with a flat, heavy lid lined with self-basting spikes that continuously return condensed moisture evenly across roasts, stews, and artisan breads.",
    "Its signature matte-black textured interior resists staining, requires no seasoning, and delivers deep browning across gas, electric, ceramic, halogen, and induction cooktops up to 500°F oven temperatures. Factory Visual Imperfections pieces carry tiny external cosmetic glaze variations with full structural cooking integrity."
  ],
  vendorSpecs: [
    { label: "Capacity", value: "5.5 Quarts (Serves 4–6)" },
    { label: "Origin & Material", value: "Made in France · Enameled Cast Iron" },
    { label: "Cooktop Compatibility", value: "Induction, Gas, Electric, Ceramic & Oven to 500°F" },
    { label: "Hardware", value: "Solid Brushed Brass Lid Knob" },
    { label: "Weight", value: "12.6 lbs (5.7 kg)" },
    { label: "Warranty", value: "ZWILLING Functional Lifetime Warranty" },
  ],
  inTheBox: [
    "Staub 5.5-Qt Round Cast Iron Cocotte (Grenadine)",
    "Matching Self-Basting Cast Iron Lid w/ Brass Knob",
    "Care & Use Guide",
  ],
  priceHistory90d: [
    { label: "Sep 02", price: 349.99 },
    { label: "Sep 18", price: 399.99 },
    { label: "Oct 04", price: 329.99 },
    { label: "Oct 20", price: 329.99 },
    { label: "Nov 05", price: 299.99 },
    { label: "Nov 19", price: 279.99 },
    { label: "Today", price: 189.99 },
  ],
  landedComparisons: [
    {
      merchant: "ZWILLING Official (Specials)",
      itemPrice: 189.99,
      shipping: 0,
      code: null,
      landedTotal: 189.99,
      status: "Lowest Verified",
      isWinner: true,
    },
    {
      merchant: "Amazon US (First Quality)",
      itemPrice: 329.95,
      shipping: 0,
      code: null,
      landedTotal: 329.95,
      status: "+$139.96 higher",
      isWinner: false,
    },
    {
      merchant: "Williams Sonoma",
      itemPrice: 399.95,
      shipping: 0,
      code: null,
      landedTotal: 399.95,
      status: "+$209.96 higher",
      isWinner: false,
    },
  ],
};

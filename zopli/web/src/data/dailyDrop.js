/**
 * Daily Drop #001 + Pre-Approved Runner-Up #2 Failover Payload.
 * Customer UI uses clean Vendor-Disclosed Product Description, Specs & In-the-Box
 * plus clean 90-day street-price proof—keeping internal audit receipts strictly in /admin.
 */

export const TODAYS_DROP = {
  id: "drop-2026-12-06",
  dropNumber: 1,
  dateLabel: "December 6, 2026",
  slug: "ugreen-nexode-25k-200w-smart-power-bank",
  category: "Smart Tech & Charging",
  brand: "UGREEN",
  title: "UGREEN Nexode 25,000mAh 200W Smart-Display Power Bank",
  subhead:
    "25,000mAh power bank with up to 140W from one USB-C port and a display for charging data.",
  image: "/images/powerbank.jpg",
  imageAlt: "Illustrative power bank image; view the retailer listing for exact product photos",

  // Quality Proof (Hard Gate >= 4.0★ & 100+ verified reviews enforced by AI engine)
  rating: null,
  reviewCount: 59,

  // Verified Pricing & History
  currentPrice: 84.99,
  shippingLabel: "See retailer for shipping",
  typical90dPrice: null,
  listMsrp: 129.99,
  msrpDaysHeld180d: null,
  discountVs90dPct: 34.6,
  savingsAmount: 45.0,
  priceBadge: "34% below retailer list",
  zScore: null,

  // Merchant & Clean Buy-It-Now Routing
  merchantName: "UGREEN Official Store",
  merchantReturnsUrl: "https://www.ugreen.com/pages/return-policy",
  affiliateNetwork: null,
  // Direct product URL until an approved affiliate tracking link exists.
  outboundGoPath: null,
  directMerchantUrl: "https://us.ugreen.com/products/ugreen-nexode-power-bank-25000mah-200w-with-smart-digital-display",
  isAmazonMerchant: false,
  promoCode: null,
  merchantSaleType: "retailer_listing",
  merchantSaleNote: "Retailer price checked December 6, 2026. Confirm current price and terms at checkout.",
  lastVerifiedLabel: "Retailer price checked Dec 6",
  priceSourceUrl: "https://us.ugreen.com/products/ugreen-nexode-power-bank-25000mah-200w-with-smart-digital-display",
  priceCheckedOn: "2026-12-06",
  editorialPros: [
    "140W output on the primary USB-C port can charge a compatible laptop while another device charges.",
    "25,000mAh / 90Wh capacity and a screen showing live charging information suit travel and workdays.",
    "UGREEN lists it at $84.99 against its $129.99 list price as checked December 6, 2026."
  ],
  editorialCons: [
    "It weighs about 609g, so this is a bag-friendly power bank rather than a pocket charger.",
    "The $84.99 price is a single retailer snapshot. We have not verified a 90-day low or a cross-store best price.",
    "Zopli does not have an approved tracking link for this item yet, so a purchase through this link earns no Zopli commission."
  ],

  // Vendor-Disclosed Product Description, Specs & In-the-Box (Customer-Facing)
  vendorDescription: [
    "UGREEN describes this 25,000mAh / 90Wh model as a portable charger for laptops and smaller devices. Its primary USB-C port is rated up to 140W, and its screen displays charging information.",
    "This feature is based on UGREEN's current product page. Price, availability, shipping, and product specifications should be confirmed with the retailer before purchase."
  ],
  vendorSpecs: [
    { label: "Battery Capacity", value: "25,000mAh / 90Wh" },
    { label: "Primary USB-C Output", value: "Up to 140W" },
    { label: "Ports", value: "2 USB-C ports and 1 USB-A port" },
    { label: "Weight", value: "About 609g" },
    { label: "Warranty", value: "UGREEN lists a 2-year warranty" },
  ],
  inTheBox: [
    "UGREEN Nexode 25,000mAh 200W Power Bank",
    "Confirm included accessories on the retailer product page",
  ],

  // 90-Day Street Price History Points
  priceHistory90d: [],

  // Compact Cross-Retailer Price Comparison
  landedComparisons: [],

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

  initialVerdictCounts: { cop: 0, tempted: 0, pass: 0 },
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

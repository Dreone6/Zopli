/**
 * Founder-Only Preview Data (Hidden Route: /founder-preview).
 * Kept strictly off the public MVP site until ZOPLI hits 500–1,000 subscribers.
 */

export const FOUNDER_PREVIEW_DATA = {
  currentSubscribers: 342,
  tossUpUnlockGoal: 500,
  legacyLaunchGoal: 1000,

  tomorrowTossUpBallots: [
    {
      id: "ballot-1",
      slot: 1,
      category: "EDC & Multi-Tools",
      brand: "ALPAKA",
      title: "ALPAKA Bravo Sling Max V2 (X-Pac Weatherproof)",
      rating: 4.7,
      reviewCount: 612,
      estimatedPrice: 89.0,
      typical90dPrice: 129.0,
      discountPct: 31,
      teaser: "Fits a 14-inch laptop + full daily kit in a sleek weatherproof sling. Verified 31% off 90-day average.",
      votes: 148,
    },
    {
      id: "ballot-2",
      slot: 2,
      category: "Outdoor & Travel",
      brand: "EcoFlow",
      title: "EcoFlow RIVER 2 Pro Portable Power Station (768Wh)",
      rating: 4.6,
      reviewCount: 1420,
      estimatedPrice: 369.0,
      typical90dPrice: 529.0,
      discountPct: 30,
      teaser: "LiFePO4 cells rated for 3,000 cycles + 70-minute wall recharge. Verified 30% below 90-day street price.",
      votes: 184,
    },
    {
      id: "ballot-3",
      slot: 3,
      category: "Workspace & Hobby",
      brand: "Keychron / B&H",
      title: "Keychron Q1 Pro CNC Aluminum Wireless Mechanical Keyboard",
      rating: 4.8,
      reviewCount: 930,
      estimatedPrice: 139.0,
      typical90dPrice: 199.0,
      discountPct: 30,
      teaser: "Full CNC aluminum gasket-mount wireless board with hot-swappable switches at a rare 30% flash dip.",
      votes: 121,
    },
  ],

  foundingLegacyPlan: {
    cohortCap: 250,
    spotsRemaining: 250,
    annualPrice: 39,
    annualMonthlyEquiv: 3.25,
    monthlyPrice: 4.99,
    futureStandardAnnual: 59,
    futureCeilingMonthly: 9.99,
    perks: [
      {
        title: "Instant Day-0 Daily Runner-Up Vault",
        detail: "See all 3–5 highest-quality finalists we curated today, not just the #1 daily spotlight.",
      },
      {
        title: "30-Minute Early Drop Access (11:30 PM EST)",
        detail: "Beat mid-day sellouts on limited factory clearance colorways and B&H flash allocations.",
      },
      {
        title: "2× Vote Weight in Tomorrow's Toss-Up",
        detail: "Double voting power + early evening silhouette access to steer tomorrow's midnight drop.",
      },
      {
        title: "Founding Rate Locked Forever (Meh VMP Style)",
        detail: "Keep $39/yr ($3.25/mo) for life as public pricing steps up to $59/yr and $9.99/mo.",
      },
      {
        title: "Zero-Sponsor Daily Digest",
        detail: "Guaranteed ad-free morning reveal even after Phase 3 email sponsorships launch.",
      },
    ],
  },
};

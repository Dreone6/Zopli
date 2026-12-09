# ZOPLI — Affiliate Onboarding Playbook & Content Publisher Templates

> **Golden Rule:** Never describe ZOPLI as a *"coupon site"* or *"deal aggregator"* on any affiliate application. Multiple AvantLink, Impact, and Awin programs pay **8%–25% to Content/Editorial Publishers** while slashing Coupon/Deal accounts to **2%–5%** or rejecting them outright.
>
> Always link directly to **`https://zopli.io/archive`** on every network application so reviewers immediately see 10+ permanent, 350+ word original editorial price-audit reviews.

---

## 1. Copy-Paste Publisher Bio (For Network Applications)

### Short Description (Under 250 Characters)
> ZOPLI (Zopli.io) is a mobile-first editorial product discovery and price-audit publication. We publish one deeply researched, independent daily review of a verified 4.0★+ / 100+ review hardgoods product when its real 90-day street price drops meaningfully.

### Full Editorial Positioning Description (For AvantLink, Impact, Awin, CJ)
> ZOPLI (https://zopli.io) is an independent editorial product review and consumer price-intelligence publication covering five durable hardgoods categories: Everyday Carry (EDC), Smart Tech & Charging, Chef-Grade Kitchen & Coffee, Outdoor & Travel Hardgoods, and Workspace Gear.
>
> Rather than publishing cluttered coupon lists or unverified MSRP markdowns, our editorial team investigates one vetted product per day—enforcing a strict minimum quality floor of 4.0+ stars across 100+ verified customer reviews—and publishes a permanent 350+ word editorial review at https://zopli.io/archive/[slug] containing 90-day street-price verification, cross-retailer landed-price comparisons, durability trade-offs, and a candid "Who Should Skip It" advisory.
>
> We drive qualified organic discovery through our daily editorial newsletter, short-form product teardown videos (TikTok, Instagram Reels, YouTube Shorts), and long-tail search reviews. We do not engage in trademark bidding, coupon-code poaching, or undisclosed promotional placement.

---

## 2. Three-Wave Network Onboarding Checklist (Verified 2026 Rules)

### Wave 1 — Days 1–3 (Deploy Site + 10 `/archive` Reviews FIRST!)
1. **Deploy `zopli.io`** to Cloudflare Pages with all 10 original `/archive` editorial reviews live and publicly crawlable.
2. **Impact.com** (`https://impact.com/partners/affiliate-partners/`)
   - *Category Selection:* **Content / Editorial / Review Site**
   - *Payout Floor:* **$20 USD** minimum balance threshold (Partner API v16 spec).
   - *Priority Programs to Apply Inside Impact:* **Anker / AnkerWork / Anker SOLIX** (8% CPS, 30d cookie), **SharkNinja** (Ninja Kitchen / Shark Home), **YETI** (~4–5% CPS, 30d cookie), **B&H Photo Video** (2–8% CPS, 60h cookie, daily Deal Zone).
   - *API Setup:* Generate `AccountSID` + `AuthToken` for Partner API v16 (`Catalogs` + `Deals`).
3. **AvantLink** (`https://www.avantlink.com/publishers/`) — **#1 AI Price-History Backbone**
   - *Category Selection:* **Content / Review / Gear Editorial** (manual review takes 1–2 business days; strict quality check—highlight `/archive`).
   - *Payout Floor:* Default **$50 USD** (adjustable in Tipalti Payment Settings).
   - *Priority Programs (Verified Live Dec 2026 Sitemap):* **REI Co-op** (`#10248`, includes `REI.com/OUTLET`), **Blade HQ** (`#35733`), **Huckberry** (`#11337`), **EcoFlow** (`#32645`), **Jackery** (`#22129`), **Stanley 1913** (`#18601`), **Black Diamond** (`#16109`), **ALPAKA** (`#19369`), **Backcountry**, **Gerber / CRKT / SOG** (`#15821`, `#28085`, `#20389`).
   - *API Setup:* Enable free `ProductSearch`, `ProductPriceCheck` (full historical pricing!), and `AffiliateMerchantDiscounts` (filters out `Restricted` zero-commission codes).
4. **Direct High-Margin DTC Programs:**
   - **UGREEN** (`https://www.ugreen.com/pages/affiliate` — up to 15% CPS verified).
   - **Leatherman** (`https://www.leatherman.com/pages/affiliate-program`).
   - **Nomad Goods** (`https://nomadgoods.com/pages/press-and-affiliates`).
5. **Amazon Associates US (Fallback / Safety Net Only)** (`https://affiliate-program.amazon.com/`)
   - *2026 Compliance Guardrails:*
     - **Zero raw Amazon affiliate links in email/SMS** (link emails to `zopli.io` first).
     - **Zero paid or boosted ads pointing directly to Amazon** (April 14, 2026 disqualification rule).
     - **Original Content Mandate:** Every Amazon-linked drop must include substantial original analysis (covered by ZOPLI's 350+ word editorial review + X-Ray).
     - **Creators API Note:** PA-API 5 is deprecated (`403`); the replacement **Creators API** requires **10 qualifying sales within the past 30 days**. Use manual deep-links during Wave 1.

### Wave 2 — Days 7–14 (Scale High-AOV Kitchen & DTC Catalogs)
6. **Awin** *(Now hosts all retired ShareASale merchants)* (`https://www.awin.com/us/getting-started-sas`)
   - *Verification Deposit:* Expect a **$5 refundable credit-card verification deposit** (credited back to your publisher balance upon approval).
   - *Priority Programs:* **HexClad Cookware** (confirm **Content Publisher** tier, NOT Coupon tier), **Monos Travel**, **The Ridge**, **Solo Stove**, **EcoFlow US**.
   - *AI Setup:* Enable Google-format Enhanced Feeds (`Create-a-Feed`) and request **Awin MCP** access.
7. **CJ Affiliate** (`https://www.cj.com/`)
   - *Priority Programs:* **ZWILLING Group (Staub, Miyabi, Demeyere)**, **Wayfair** (high-rated kitchen/home flash drops only).
   - *AI Setup:* Generate Personal Access Token at `iam.cj.com` for CJ GraphQL Product Feeds.

### Wave 3 — Day 35+ (After 30+ `/archive` Reviews & Organic Traffic)
8. **Rakuten Advertising** (`https://rakutenadvertising.com/publishers/`) — **Bellroy US** (has permanent official "The Outlet"), department-store hardgoods.
9. **Skimlinks** *(Last-resort backstop only)* — Wait until 30+ original `/archive` posts and active organic traffic exist to avoid an automatic 90-day rejection lockout. Note Skimlinks TOS Section 7 enforces a **$65 USD minimum** and **Net-92 day** payout cycle.

---

## 3. Compliance Pre-Flight Checklist (Run Before Every Drop)
- [ ] Product rating is **>= 4.0 / 5.0** across **>= 100 verified customer reviews**.
- [ ] Landed price (including shipping) is **>= 20% below trailing 90-day median street price**.
- [ ] Coupon code (if any) is verified **NOT `Restricted`** (does not zero out publisher commission).
- [ ] Dual-badge timer cleanly separates ZOPLI's 24-hour spotlight window from the merchant's verified flash/clearance status.
- [ ] FTC affiliate disclosure renders visibly directly above the primary CTA button.
- [ ] Affiliate deep-link returns `HTTP 200`, preserves tracking parameters, and lands on an in-stock SKU.

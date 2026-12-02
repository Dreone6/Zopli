# ZOPLI — One Day. One Deal. One Surprise.

Deploy-ready MVP Launch Kit for **ZOPLI (`Zopli.io`)**: a mobile-first daily product discovery and price-audit Progressive Web App (PWA) backed by a **$0/month** Python + GitHub Actions AI deal-discovery, `Z_score` ranking, and live price/stock watchdog engine.

## What's Included in This Launch Kit

1. **`web/` — Mobile-First React + Vite + Vanilla CSS PWA (Cloudflare Pages Ready)**
   - Playful tap-or-peel **"Unwrap Today's Deal"** daily reveal + instant-open toggle + **Wordle-style spoiler-free Share Card**.
   - **BS-Detector & Durability X-Ray** + **Fake-MSRP Anchor-Days Truth Strip** + **"Today's Rejection Receipt"** (enforcing `>= 4.0★` and `100+` verified reviews).
   - Interactive **"Hype Friend ↔ Balanced Auditor ↔ Ruthless Financial Advisor"** pitch slider (*Roast This Deal*).
   - **Forgiving non-purchase ZOPLI Streak** + free **Sky-Blue Umbrella** streak saver (localStorage + Supabase-ready).
   - **Cross-Retailer Landed-Price Receipt** + mid-day sellout auto-failover banner & 1-tap restock waitlist.
   - **10 complete, original 350+ word `/archive` editorial reviews** across all 5 launch categories (built to secure **Content Publisher** commission tiers on AvantLink, Impact, Awin, and CJ).
   - **100% pure public MVP:** Zero public mention of Phase 2/3 features until 500 subscribers. Visit **`/founder-preview`** (hidden route) to test **Tomorrow's Toss-Up**, **Founding Legacy (`$39/yr` = `$3.25/mo` locked forever)**, and live **Sellout Auto-Failover** simulation.

2. **`engine/` — $0/Month Python AI Deal-Sourcing, Scoring & 2-Hour Watchdog Engine**
   - Modular connectors for **AvantLink** (`ProductSearch`, `ProductPriceCheck` price history, `AffiliateMerchantDiscounts` `Restricted` code filter), **Impact Partner API v16**, **Awin Google-format Enhanced Feeds**, and public **Shopify `/products.json`**.
   - **Stage 1 Hard Eligibility Gate** (`rating >= 4.0`, `review_count >= 100`, `discount_vs_90d >= 20%`, `in_stock == True`, `coupon_type != 'Restricted'`).
   - **Stage 2 100-Point `Z_score` Ranker** with `-8` soft consecutive-category diversity penalty producing a daily **Top 3 Finalists** shortlist.
   - **2-Hour Live Watchdog** verifying HTTP 200 status, affiliate query params, live price drift (`<= 2%`), and stock availability—with automatic failover JSON generation to Runner-Up #2.

3. **`supabase/schema.sql`** — Unified PostgreSQL schema for Phase 1 launch + Phase 2/3 scaling.
4. **`.github/workflows/`** — Free-tier GitHub Actions crons (`daily-discovery.yml` & `live-watchdog.yml`).
5. **`docs/affiliate-onboarding-playbook.md`** — Copy-paste Content Publisher bios & Wave 1 → Wave 3 onboarding checklist.

---

## Quick Start

### 1. Run the Mobile-First PWA Locally
```bash
cd web
npm install
npm run dev
```
- Public Daily Drop: `http://localhost:5173/`
- Editorial Review Archive (10 original reviews): `http://localhost:5173/archive`
- Hidden Founder Preview (Phase 2 Toss-Up + Phase 3 Legacy + Failover Lab): `http://localhost:5173/founder-preview`

### 2. Run the Python AI Deal-Scoring Engine & Test Suite
```bash
cd engine
python3 -m pip install -r requirements.txt
python3 run_daily_pipeline.py --demo
pytest -v
```

### 3. Deploy to Cloudflare Pages ($0/month)
- Connect this repository in Cloudflare Pages.
- **Root directory:** `web`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- Copy variables from `.env.example` into Cloudflare Pages environment settings once Supabase/Beehiiv are ready.

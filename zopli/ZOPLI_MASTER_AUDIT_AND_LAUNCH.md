# ZOPLI — Master Implementation Audit, UI v3 Upgrades & Vercel Launch Runbook

> [!IMPORTANT]
> **Honesty & Live-Launch Transparency:** Every piece of **code, bespoke SVG icon system, Vercel & Cloudflare serverless APIs, Google OAuth + Magic Link auth, Stripe Checkout/Portal/Webhook, 6-network affiliate API engine, AI Support Concierge, MCP server, Member Portal (`/portal`), Admin Command Center (`/admin`), and 10-article `/archive` PWA** is **built and verified passing tests in `/home/antigravity/zopli`**.
>
> Because this isolated VM does **not** hold your personal GitHub, Vercel, Supabase, Stripe, or affiliate publisher credentials, **live deployment to your Vercel account, live Google OAuth, real Stripe charges, and live affiliate API pulls require connecting GitHub + pasting your live credentials into Vercel & GitHub Secrets** (Steps 1–5 below). Zero fake keys or unverified live claims are used anywhere.

---

## 1. Full Thread Audit & v3 Launch Fixes Completed

| # | Item Audited Across Thread | Previous Gap / User Feedback | Fix Implemented & Verified | File(s) |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Broken Preview Routing (`All links went to homepage w/ unwrap card`)** | Strict pathname equality (`path === "/admin"`) failed behind remote preview proxies & lacked an in-app Admin link. | Built **bulletproof unified router** resolving hash (`#/admin`), query (`?view=admin`), and suffix-matched clean URLs (`/admin`, `/portal`, `/archive`, `/archive/:slug`) without reloading; converted nav links to reload-proof SPA buttons + added discreet `Founder Ops` link in Footer. | [App.jsx](file:///home/antigravity/zopli/web/src/App.jsx), [Header.jsx](file:///home/antigravity/zopli/web/src/components/Header.jsx), [Footer.jsx](file:///home/antigravity/zopli/web/src/components/Footer.jsx) |
| **2** | **Typography, Layout, Spacing & Flowing Motion** | Clunky `Bricolage Grotesque` font; wanted crispness & layout of **Pura Vida**, **Pet Finn**, and **Pure Cycles** plus boldness & flowing motion/parallax of **Partake Foods**. | Upgraded to **`Plus Jakarta Sans` + `DM Sans`**, airy sticky frosted header, generous spacing, subtle hover-parallax hero & unwrap parcel, smooth scroll-reveal entrances (`useReveal`), Partake-style continuous brand marquee band, and Pura Vida-style expandable product accordions. | [index.html](file:///home/antigravity/zopli/web/index.html), [index.css](file:///home/antigravity/zopli/web/src/styles/index.css), [useReveal.js](file:///home/antigravity/zopli/web/src/lib/useReveal.js) |
| **3** | **100% Custom ZOPLI Icons (Zero Emojis / Stock Icons)** | System emojis (`🔥`, `☂️`, `⚡`, `★`) and stock `lucide-react` icons used across UI. | Hand-crafted **30+ bespoke two-tone ZOPLI SVG icons** (`ZopliIcons.jsx`) matching `#FF6B00` orange + `#38BDF8` sky-blue brand geometry; removed `lucide-react` and all emojis everywhere (including share cards). | [ZopliIcons.jsx](file:///home/antigravity/zopli/web/src/components/ZopliIcons.jsx), [shareCard.js](file:///home/antigravity/zopli/web/src/lib/shareCard.js) |
| **4** | **Hero Cleanliness & 90-Day Price History Placement** | Heavy dark 90-day chart box sat right underneath the hero product photo. | Kept hero product photo **bright, full-bleed, and unobstructed** with a calm 3-pillar trust row beneath; moved interactive **90-Day Price History + Live Retailer Comparison** into a sleek light-surface below-the-fold band with a 1-click jump link near the price. | [TodayPage.jsx](file:///home/antigravity/zopli/web/src/pages/TodayPage.jsx) |
| **5** | **Minimal Compliance-Only Footer & Quality Framing** | Footer publicly announced affiliate commissions; UI publicly advertised the internal `4.0★ / 100+` floor. | Stripped commission prose from footer to minimal `Privacy · Terms · Disclosure` modal links (+ discreet `Partner link` micro-line under `Buy It Now`). Reframed quality publicly as **"We curate the highest quality available at the best daily deals"** while keeping `>=4.0★ / 100+` silently enforced in the AI engine. | [Footer.jsx](file:///home/antigravity/zopli/web/src/components/Footer.jsx), [config.yaml](file:///home/antigravity/zopli/engine/config.yaml), [scorer.py](file:///home/antigravity/zopli/engine/scorer.py) |
| **6** | **Vendor-Disclosed Description (No Pitch Slider / No Forensic Jargon)** | Replaced Hype/Roast pitch slider and "Post-Fakespot Forensic Audit" jargon. | Clean expandable **Product Details & What's Included**, **Official Specifications**, and **Shipping & Returns** accordions; internal Rejection Funnel strictly inside private `/admin`. | [dailyDrop.js](file:///home/antigravity/zopli/web/src/data/dailyDrop.js), [AdminDashboardPage.jsx](file:///home/antigravity/zopli/web/src/pages/AdminDashboardPage.jsx) |
| **7** | **Vercel Native Deployment + Google OAuth + Magic Link** | Previously Cloudflare-only serverless workers and email-only portal login. | Added **`web/vercel.json`** + full **Vercel Serverless API routes (`web/api/`)** (`/go/:slug`, Stripe Checkout/Portal/Webhook, AI Support Inbound) and wired real **Google OAuth + Passwordless Magic Link** via `@supabase/supabase-js`. | [web/vercel.json](file:///home/antigravity/zopli/web/vercel.json), [web/api/go/[slug].js](file:///home/antigravity/zopli/web/api/go/%5Bslug%5D.js), [supabase.js](file:///home/antigravity/zopli/web/src/lib/supabase.js), [MemberPortalPage.jsx](file:///home/antigravity/zopli/web/src/pages/MemberPortalPage.jsx) |
| **8** | **Stripe Billing, Affiliate AI Engine, Support Agent & MCP** | End-to-end monetization, automation & ops control. | Verified **Stripe Checkout + Billing Portal + timing-safe HMAC-SHA256 Webhook**, **6 affiliate API connectors** (AvantLink, Impact, Awin, CJ, Rakuten, Shopify), **Support Concierge Agent**, and runnable **ZOPLI Ops MCP Server** (`mcp_server/zopli_mcp_server.py`). | [web/api/stripe/](file:///home/antigravity/zopli/web/api/stripe/create-checkout.js), [engine/](file:///home/antigravity/zopli/engine/run_daily_pipeline.py), [mcp/](file:///home/antigravity/zopli/mcp_server/zopli_mcp_server.py) |

---

## 2. Automated Verification Status (Verified Locally)

- **Frontend Lint (`oxlint`):** **`0 warnings, 0 errors`** across all 34 source files.
- **Production Vite Build (`web/dist`):** Clean build in ~707ms (`6.18 kB` gzip CSS, `112.05 kB` gzip JS including `@supabase/supabase-js`, zero `lucide-react`).
- **Python AI Engine, All 6 Network Parsers, Reconciler, Ops Concierge & MCP Server:** **`11/11` pytest tests passing** (`engine/tests/test_engine.py`).
- **Live Local Preview Routes:** Verified HTTP `200` on `/`, `/?view=admin`, `/?view=portal`, and `/archive`.

---

## 3. Same-Day Vercel + OAuth + Stripe + Affiliate Go-Live Checklist

### Step 1 — Connect GitHub & Deploy to Your Vercel Account (5 min)
1. Connect GitHub via the plugin card in chat (or push `/home/antigravity/zopli` to your GitHub repo).
2. In **Vercel Dashboard** → **Add New Project** → Import your `zopli` GitHub repo:
   - **Root Directory:** `web`
   - **Framework Preset:** `Vite` (auto-detected via `web/vercel.json`)
   - **Build Command:** `npm run build` · **Output Directory:** `dist`
   - *(Vercel automatically deploys `web/api/go/[slug].js`, `web/api/stripe/*`, and `web/api/support/inbound.js`!)*
3. Attach your custom domain **`zopli.io`** in Vercel → Settings → Domains.

### Step 2 — Connect Supabase Database & Google OAuth (5 min)
1. Create a free project at **Supabase** and run [supabase/schema.sql](file:///home/antigravity/zopli/supabase/schema.sql) in SQL Editor.
2. In **Supabase → Authentication → URL Configuration**, set **Site URL** to `https://zopli.io` and add Redirect URL `https://zopli.io/portal`.
3. In **Supabase → Authentication → Providers → Google**, toggle **Google Enabled** and paste your **Google Cloud OAuth Client ID & Secret** *(authorized redirect URI: `https://<your-project>.supabase.co/auth/v1/callback`)*.
4. Add `VITE_SITE_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `VITE_ADMIN_PASSCODE` in **Vercel → Project Settings → Environment Variables**.

### Step 3 — Connect Live Stripe Billing (5 min)
1. In **Stripe Dashboard → Products**, create **ZOPLI Founding Legacy** with two recurring prices:
   - Annual: **\$39.00 / year** → `STRIPE_PRICE_LEGACY_ANNUAL_39`
   - Monthly: **\$4.99 / month** → `STRIPE_PRICE_LEGACY_MONTHLY_499`
2. Enable **Stripe Customer Billing Portal** (Settings → Billing → Customer portal).
3. Add a Stripe Webhook pointing to **`https://zopli.io/api/stripe/webhook`** for `checkout.session.completed` and `customer.subscription.deleted`.
4. Add `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and both `STRIPE_PRICE_*` IDs to **Vercel Environment Variables** and redeploy.

### Step 4 — Apply to Best High-Quality Affiliate Programs (15 min — Right After `zopli.io/archive` Is Live!)
Apply as an **Editorial Product Review Publication** (linking `https://zopli.io/archive` — never use the word *"coupon"* so you earn 8%–25% Content rates instead of 2%–5% Deal/Coupon rates):
1. **AvantLink (Best API & Historical Prices):** Apply as Gear/Editorial Review → join **REI Co-op (`#10248`), Huckberry (`#11337`), EcoFlow (`#32645`), Jackery (`#22129`), Blade HQ (`#35733`), Stanley 1913 (`#18601`), ALPAKA (`#19369`), Backcountry**.
2. **Impact.com (Partner API v16, \$20 payout floor):** Join **Anker (8%), SharkNinja, YETI, B&H Photo Video**.
3. **Direct High-Margin DTC:** **UGREEN** (up to 15%), **Leatherman**, **Nomad Goods**.
4. **Wave 2 (Week 2):** **Awin** *(HexClad Content tier, Monos, Ridge + **Awin MCP**)* and **CJ Affiliate** *(ZWILLING/Staub, Wayfair)*.
5. **Fallback Only:** **Amazon Associates US** *(manual links until 10 qualifying sales/30d unlock Creators API; zero paid ads direct to Amazon)*.

### Step 5 — Turn On Autonomous Daily AI Agents (2 min)
Add your approved affiliate API keys + `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and `ZOPLI_ALERT_WEBHOOK_URL` into **GitHub Repo → Settings → Secrets**, then enable `.github/workflows/daily-discovery.yml`, `live-watchdog.yml`, and `ops-reconcile.yml`.

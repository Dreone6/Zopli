# ZOPLI (`zopli.io`) — Complete Project Rundown, Build Inventory, Friction Log & Go-Live Blockers

**Date:** December 1, 2026  
**Brand:** ZOPLI — *"One Day. One Deal. One Surprise."*  
**Local Repository:** `/home/antigravity/zopli` (`main`, verified lint + build + `11/11` pytest passing)  
**Target GitHub Repo:** `https://github.com/Dreone6/Zopli`  
**Target Production Host:** Vercel (Root Directory: `web`)

---

## 1. Executive Summary — What We Built & Accomplished

Over this session we went from a raw Business Summit concept to a **complete, tested, production-ready ZOPLI v3 codebase** across strategy, market research, visual design, frontend PWA, serverless APIs, database schema, autonomous AI agents, and MCP ops tooling:

### A. Strategy, Deep Research & Competitor Teardown (Completed)
- **Solidified Core Economics & Strategy** ([zopli_strategy_blueprint.md](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/97cc8c6b-e268-462d-8c65-fd125eb63e6b/zopli_strategy_blueprint.md)): Zero-inventory, 1-deal-per-day curated commerce with clean `/go/:slug` outbound routing (never cloaking Amazon links), 5 core launch categories (*Smart Tech & Charging*, *Kitchen & Coffee*, *Everyday Carry*, *Outdoor Gear*, *Workspace & Desk*), and annual-first Founding Legacy membership (**\$39/yr = \$3.25/mo** or **\$4.99/mo** for the first 250 members, scaling later to \$59/yr and \$9.99/mo).
- **Primary-Source 2026 Deep Research** ([zopli_deep_research_report.md](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/97cc8c6b-e268-462d-8c65-fd125eb63e6b/zopli_deep_research_report.md)): Verified 2026 affiliate API reality (Amazon PA-API 5 deprecated → Creators API requires 10 qualifying sales/30d; AvantLink free historical pricing + `Restricted` coupon filter; Impact v16 API; Awin absorbing ShareASale + Awin MCP; Content vs. Coupon publisher commission split of 8%–25% vs. 2%–5%).
- **Competitor Swarm Analysis** ([zopli_competitor_swarm_features.md](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/97cc8c6b-e268-462d-8c65-fd125eb63e6b/zopli_competitor_swarm_features.md)): Audited 20+ commerce and daily-drop platforms to design ZOPLI's differentiating features (non-purchase daily streak + free Sky-Blue Umbrella, tactile Unwrap parcel with instant-open toggle, spoiler-free share card, and Phase 2 Tomorrow's Toss-Up).

### B. Brand Assets & ZOPLI v3 Visual Overhaul (Completed)
- **Processed Real ZOPLI Logo:** Converted your uploaded logo into a crisp anti-aliased transparent wordmark (`zopli-wordmark.png`, optimized to 17 KB) plus full PWA icons (`icon-512.png`, `icon-192.png`, `apple-touch-icon.png`, `favicon.png`).
- **Custom Unbranded Studio Product Photography:** Generated and optimized 5 clean, unbranded studio product photos (`powerbank.jpg`, `cocotte.jpg`, `edc-sling.jpg`, `outdoor-pack.jpg`, `workspace-desk.jpg` — compacted from 3.8 MB down to **352 KB total** for fast mobile loads).
- **100% Custom ZOPLI SVG Icon Library** ([ZopliIcons.jsx](file:///home/antigravity/zopli/web/src/components/ZopliIcons.jsx)): Hand-crafted 30+ rounded two-tone SVG icons in ZOPLI orange (`#FF6B00`) and sky blue (`#38BDF8`); uninstalled `lucide-react` and removed every system emoji across the UI and share cards.
- **Storefront Design System v3** ([index.css](file:///home/antigravity/zopli/web/src/styles/index.css), [useReveal.js](file:///home/antigravity/zopli/web/src/lib/useReveal.js)): Upgraded typography to crisp **`Plus Jakarta Sans` + `DM Sans`** (inspired by Pura Vida, Pet Finn, and Pure Cycles), added subtle pointer-parallax tilt, smooth scroll-reveal entrances, a **Partake-style continuous sky-blue marquee band**, unobstructed bright hero product photography, expandable vendor-disclosed accordions, a clean below-the-fold light-surface **90-Day Price History & Retailer Comparison**, aspirational quality framing (*"We curate the highest quality available at the best daily deals"*), and a minimal compliance-only footer (`Privacy · Terms · Disclosure` modal).

### C. Complete Web App, Member Portal & Founder Admin (Completed & Verified)
- **Today's Drop (`/`):** Tactile Unwrap wrapper (with `"Always open instantly"`), clean `"Buy It Now"` CTA, 5-second Steal/Pass/Save/Share ritual, vendor-disclosed details/specs/in-the-box accordions, restock/similar alerts, email capture, and automatic Backup Drop #2 failover banner.
- **Editorial Product Archive (`/archive` & `/archive/:slug`):** **10 complete, original 385–500 word product reviews** across all 5 launch categories so affiliate networks approve ZOPLI at Content Publisher rates instead of Coupon/Deal rates.
- **Member Shopping Portal (`/portal`):** Free & Founding Legacy tiers, **Google OAuth + Passwordless Magic Link** via `@supabase/supabase-js`, anonymous SubID attribution (`zpl_*`), Saved/Interested Queue, Tracked Purchases + manual `"Mark Bought"` + Lifetime Dollars Saved, Passed Deals history, and Stripe Checkout + Self-Serve Billing Portal buttons.
- **Founder Admin Command Center (`/admin`):** Optional `VITE_ADMIN_PASSCODE` lock, 30-day bird's-eye KPI strip (net commissions, CTR, orders, returns/reversals, Legacy MRR), Top-3 AI Sourcing Queue with Midnight approval controls, Watchdog & Failover test controls, internal-only Rejection Funnel (hidden from shoppers), Interactive 100-point Z-Score Simulator, Multi-Network Commissions & Payout Ledger, AI Support & Ops Inbox (with live routing simulator), and Phase 2/3 & integration status.

### D. Serverless APIs, Database, AI Agents & MCP Server (Completed & Verified)
- **Vercel Production Config & Serverless APIs** ([web/vercel.json](file:///home/antigravity/zopli/web/vercel.json), `web/api/`):
  - `GET /go/:slug` → [web/api/go/[slug].js](file:///home/antigravity/zopli/web/api/go/%5Bslug%5D.js) (SubID injection + Supabase click telemetry + clean 302 redirect).
  - `POST /api/stripe/create-checkout` → [create-checkout.js](file:///home/antigravity/zopli/web/api/stripe/create-checkout.js).
  - `POST /api/stripe/portal` → [portal.js](file:///home/antigravity/zopli/web/api/stripe/portal.js).
  - `POST /api/stripe/webhook` → [webhook.js](file:///home/antigravity/zopli/web/api/stripe/webhook.js) (timing-safe Node `HMAC-SHA256` signature verification + Supabase sync).
  - `POST /api/support/inbound` → [inbound.js](file:///home/antigravity/zopli/web/api/support/inbound.js) (autonomous support triage + Resend auto-reply).
  - *(Matching Cloudflare Pages Functions also preserved under `web/functions/`.)*
- **Supabase Postgres Schema** ([supabase/schema.sql](file:///home/antigravity/zopli/supabase/schema.sql)): Tables & `CHECK` constraints for `daily_drops`, `subscribers` (with `member_sub_id`), `portal_item_actions`, `outbound_clicks`, `community_verdicts`, `restock_waitlist`, `affiliate_transactions`, `support_tickets`, `legacy_memberships`, and Phase 2 `toss_up_ballots`.
- **Python `$0/mo` AI Discovery, Scoring, Watchdog & Reconciliation Engine** (`engine/`):
  - Silent binary quality floor (`rating >= 4.0`, `review_count >= 100`, `discount >= 20%`, blocks `Restricted` coupons) + 100-pt composite Z-Score + `-8 pt` soft category penalty.
  - 6 Affiliate & Merchant Connectors: `avantlink.py`, `impact.py`, `awin.py`, `cj.py`, `rakuten.py`, `shopify_public.py`, plus `reconcile_commissions.py`, `watchdog.py`, and `ops_concierge.py`.
  - **Verification:** **`11/11` pytest tests passing** (`engine/tests/test_engine.py`), **`0` warnings / `0` errors** on `oxlint`, clean Vite production build (`6.18 kB` gzip CSS, `112.05 kB` gzip JS).
- **MCP Operations Server** ([mcp_server/zopli_mcp_server.py](file:///home/antigravity/zopli/mcp_server/zopli_mcp_server.py), [mcp_config.example.json](file:///home/antigravity/zopli/mcp_server/mcp_config.example.json)): Verified JSON-RPC 2.0 stdio server exposing 5 live ops tools + unified config for Stripe MCP, Supabase MCP, and Awin MCP.
- **3 GitHub Actions Workflows** (`.github/workflows/`): `daily-discovery.yml` (02:00 AM EST), `live-watchdog.yml` (every 2 hours), and `ops-reconcile.yml` (04:00 AM EST).

---

## 2. What We Had Trouble With (Honest Friction & Failure Log)

1. **GitHub Push & Gist `HTTP 403` Permission Block (Biggest Blocker Today):**
   - Even after connecting GitHub as `Dreone6` and verifying the `antigravity-for-github` app had `contents: write`, `workflows: write`, and `repository_selection: all` on `Dreone6/Zopli`, `gh repo create`, `git push -u origin main`, `git push origin HEAD:refs/heads/zopli-launch`, and `gh gist create` all failed with `HTTP 403: Resource not accessible by integration / Permission to Dreone6/Zopli.git denied`.
   - **Root Cause:** This conversation was started **outside an Antigravity Project with `Dreone6/Zopli` attached**. Antigravity scopes remote-VM GitHub write credentials strictly to repositories bound to the conversation's Project — it cannot be unlocked mid-chat from inside the VM.
2. **Preview Pane Routing & Download Friction:**
   - **Routing Bug (Fixed):** Initially, strict `window.location.pathname === "/admin"` checks failed behind the preview reverse proxy, sending every preview link back to `/` with a fresh Unwrap card. Fixed in `App.jsx` with unified hash (`#/admin`), query (`?view=admin`), and suffix-matched routing plus top-bar & footer SPA buttons.
   - **Broken Sub-Path Preview Bookmarks (Fixed):** Creating `.url.json` bookmarks with subpaths (`/?view=admin#/admin`) caused the client UI to open raw `localhost:5173` instead of the Preview pane. Fixed by using one single bare `http://localhost:5173` preview bookmark.
   - **Blank Page on ZIP Download (Fixed):** Using a raw `<a href="/__dev_export/..." download>` link inside the Preview iframe navigated the iframe to a binary file and blanked out the screen. Replaced with an in-page JS `Blob` download + Mac/Windows 1-paste shippers, though sandboxed browser iframes can still restrict file downloads.
3. **Google Drive Plugin Auth State:**
   - Connecting `gdrive` from chat still reported `Authentication Status: Not logged in` inside the VM until the OAuth sign-in completes on the Customizations page.
4. **Early Asset & Calibration Fixes (All Resolved):**
   - Uploaded logo was actually a `JPEG` named `.png` (decoded via PIL and cleanly alpha-cut).
   - First batch of generated product photos had embossed third-party text (`NOMAD`, `LE CREUSET`); regenerated strictly unbranded studio photography.
   - `benchmark_epv_usd` was calibrated from `0.30` → `0.08` in `engine/config.yaml` so extraordinary deals clear the score bar cleanly.

---

## 3. Everything Stopping Us From Going Live Right Now (Aside From Affiliate Signups)

Even before your affiliate applications are approved, here is the **exact list of non-affiliate engineering & infrastructure steps** required to move ZOPLI from local code to a real live production site at `https://zopli.io`:

| # | Blocker / Remaining Step | Current State in Repo | Exact Action Required to Go Live |
| :-: | :--- | :--- | :--- |
| **1** | **Get Code Into `Dreone6/Zopli` on GitHub** | Complete 81-file repo committed locally (`7a1b470`), blocked from pushing by this chat's `403` sandbox scope. | Upload via Google Drive ZIP (once Drive auth completes) or push from a Project-linked chat / local machine into `https://github.com/Dreone6/Zopli`. |
| **2** | **Deploy Frontend + Serverless APIs to Vercel** | `web/vercel.json` and all 5 `web/api/` routes are coded & build cleanly (`npm run build` passes). | In **Vercel → Add New Project**, import `Dreone6/Zopli`, set **Root Directory = `web`**, click **Deploy**, and attach custom domain **`zopli.io`** (DNS A/CNAME records). |
| **3** | **Provision Supabase Postgres + Google OAuth** | `supabase/schema.sql` and `@supabase/supabase-js` OAuth client are coded; currently running in localStorage preview mode. | Create a free Supabase project → run `supabase/schema.sql` → in **Google Cloud Console**, create an OAuth 2.0 Web Client with redirect URI `https://<project>.supabase.co/auth/v1/callback` → enable Google provider in Supabase Auth → add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` to Vercel & GitHub Secrets. |
| **4** | **Activate Live Stripe Checkout & Webhooks** | Checkout, Billing Portal & HMAC-SHA256 Webhook routes are coded (`web/api/stripe/*`); currently runs in simulated preview mode. | In **Stripe Dashboard**, create Founding Legacy product with **\$39/yr** and **\$4.99/mo** recurring prices, enable Customer Billing Portal, create webhook pointing to `https://zopli.io/api/stripe/webhook` (`checkout.session.completed`, `customer.subscription.deleted`), and add `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_LEGACY_ANNUAL_39`, and `STRIPE_PRICE_LEGACY_MONTHLY_499` to Vercel. |
| **5** | **Wire Live Data Into Frontend & `/admin` (Replace Sandbox Demo JSON)** | `TodayPage.jsx` currently reads static `dailyDrop.js` and `AdminDashboardPage.jsx` reads `adminDemoData.js` (clearly labeled Sandbox Mode). | Once Supabase is live, add a lightweight read fetch (or Vercel API route `/api/today` & `/api/admin/metrics`) to hydrate today's active `daily_drops` row and live `/admin` KPIs/tickets from Supabase instead of the demo JSON files. |
| **6** | **Lock Down `/admin` Security** | `VITE_ADMIN_PASSCODE` gate is built in `AdminDashboardPage.jsx` (defaults open when blank for preview convenience). | Set a strong `VITE_ADMIN_PASSCODE` in Vercel Environment Variables before pointing real traffic to `zopli.io` (and later upgrade to Supabase Auth admin-role RLS check). |
| **7** | **Domain Email, Newsletter & Alert Webhooks** | Email capture & AI Support Concierge are wired for Beehiiv + Resend + Slack/Discord webhooks when keys exist. | Set up `hello@zopli.io` & `support@zopli.io` (SPF/DKIM/DMARC), connect **Beehiiv** (`VITE_BEEHIIV_FORM_ENDPOINT`) for daily 7 AM drops, add **Resend** (`RESEND_API_KEY`, `SUPPORT_FROM_EMAIL`) for autonomous support replies, and add a Slack/Discord `ZOPLI_ALERT_WEBHOOK_URL` to GitHub Secrets. |
| **8** | **Enable GitHub Actions Automation Crons** | All 3 workflows exist in `.github/workflows/` (`daily-discovery.yml`, `live-watchdog.yml`, `ops-reconcile.yml`). | Add repo secrets in GitHub Settings → Secrets and enable Actions workflows so discovery, 2-hour watchdog checks, and nightly commission reconciliation run automatically. |
| **9** | **Clean Up Temporary Dev Export Helpers (Optional)** | `web/vite.config.js` and `AdminDashboardPage.jsx` contain dev-only (`import.meta.env.DEV`) export helpers that are stripped from production builds automatically. | Safe to leave as-is (invisible in Vercel production), or remove those ~60 dev lines in a quick cleanup commit after your first Vercel deploy. |

---

## 4. Recommended Order to Ship in Under 1 Hour

1. **Get code into `Dreone6/Zopli`** (ZIP → GitHub).
2. **Import `Dreone6/Zopli` into Vercel (`Root Directory: web`) + connect `zopli.io`** → your live storefront + 10-article `/archive` is immediately online!
3. **Create Supabase project + run `supabase/schema.sql` + enable Google OAuth** → paste keys into Vercel.
4. **Create Stripe prices + webhook + Customer Portal** → paste keys into Vercel + set `VITE_ADMIN_PASSCODE` + redeploy.
5. **Submit Wave 1 Affiliate Applications** (AvantLink, Impact.com, UGREEN/Leatherman/Nomad) linking your now-live `https://zopli.io/archive`.
6. **Paste approved API keys + Resend/Webhook secrets into GitHub Actions Secrets** → turn on all 3 workflows.

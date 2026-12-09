/**
 * Share cards: GET /card/:format/:id.png (rewritten to /api/card).
 *
 * Renders a branded PNG for a drop so every post, story and shared link shows
 * the product, the price and the savings without anyone designing it by hand.
 *
 *   format  feed (1080x1350, Instagram/Facebook feed)
 *           story (1080x1920, Stories, Reels cover, TikTok)
 *           og (1200x630, link previews in iMessage, WhatsApp, Facebook, X)
 *   id      today       the drop that is live now (falls back to a brand card)
 *           brand       the brand card
 *           <uuid>      a staged candidate (unguessable id, so a queued drop
 *                       does not leak before its day)
 *           <slug>      a published drop (only drops dated today or earlier
 *                       are readable, by the public read policy)
 */

import { readFile } from "node:fs/promises";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

const ORANGE = "#FF6B00";
const INK = "#101828";
const SKY = "#D7F1FD";
const SKY_INK = "#0B4A6F";
const GREY = "#667085";
const PANEL = "#F2F4F7";

const SIZES = {
  feed: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
  og: { width: 1200, height: 630 },
  reel: { width: 1080, height: 1920 },
  lastcall: { width: 1080, height: 1920 },
  teaser: { width: 1080, height: 1920 },
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let assetsPromise;
function loadAssets() {
  if (!assetsPromise) {
    const file = (name) => readFile(new URL(`./_assets/${name}`, import.meta.url));
    assetsPromise = Promise.all([
      file("plus-jakarta-sans-latin-800-normal.woff"),
      file("plus-jakarta-sans-latin-700-normal.woff"),
      file("dm-sans-latin-500-normal.woff"),
      file("dm-sans-latin-700-normal.woff"),
      file("jetbrains-mono-latin-600-normal.woff"),
      file("zopli-wordmark.svg"),
    ]).then(([jak800, jak700, dm500, dm700, mono600, logo]) => ({
      fonts: [
        { name: "Jakarta", data: jak800, weight: 800, style: "normal" },
        { name: "Jakarta", data: jak700, weight: 700, style: "normal" },
        { name: "DM Sans", data: dm500, weight: 500, style: "normal" },
        { name: "DM Sans", data: dm700, weight: 700, style: "normal" },
        { name: "Mono", data: mono600, weight: 600, style: "normal" },
      ],
      logo: `data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}`,
    }));
  }
  return assetsPromise;
}

// Tiny element helper: satori takes plain { type, props } objects.
function el(type, style, ...children) {
  const kids = children.flat().filter((c) => c !== null && c !== undefined && c !== false);
  return { type, props: { style: { display: "flex", boxSizing: "border-box", ...style }, children: kids.length === 1 ? kids[0] : kids } };
}
function img(src, style) {
  return { type: "img", props: { src, style } };
}

function money(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  return `$${n.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

function shortTitle(title, brand, max) {
  let t = String(title || "").trim();
  if (brand && t.toLowerCase().startsWith(String(brand).toLowerCase() + " ")) t = t.slice(brand.length + 1);
  if (t.length > max) t = t.replace(/\s*\([^)]*\)\s*$/, "");
  if (t.length > max) t = t.slice(0, max).replace(/\s+\S*$/, "") + "…";
  return t;
}

function dateLabel(isoDate) {
  if (!isoDate) return "";
  const d = new Date(`${isoDate}T12:00:00Z`);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).toUpperCase();
}

function todayET() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
}

function keyHeaders(key) {
  return String(key).startsWith("eyJ") ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
}

async function fetchJson(url, key) {
  const r = await fetch(url, { headers: keyHeaders(key) });
  if (!r.ok) return null;
  return r.json();
}

async function loadDrop(id) {
  const base = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
  const anon = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!base) return null;

  if (UUID.test(id)) {
    const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!service) return null;
    const rows = await fetchJson(
      `${base}/rest/v1/drop_candidates?id=eq.${id}&select=target_date,payload&limit=1`,
      service
    );
    const row = rows?.[0];
    return row ? { ...row.payload, drop_date: row.target_date } : null;
  }
  if (!anon) return null;
  if (id === "today") {
    const rows = await fetchJson(
      `${base}/rest/v1/daily_drops?drop_date=lte.${todayET()}&status=in.(live,sold_out_failover)` +
        `&select=*&order=drop_date.desc&limit=1`,
      anon
    );
    return rows?.[0] || null;
  }
  const rows = await fetchJson(
    `${base}/rest/v1/daily_drops?slug=eq.${encodeURIComponent(id)}&select=*&limit=1`,
    anon
  );
  return rows?.[0] || null;
}

// Product photo as a data URI. Only JPEG and PNG render reliably, so ask for
// those and fall back to a typographic card for anything else.
async function loadPhoto(url) {
  if (!url || !/^https:\/\//i.test(url)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const r = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "image/jpeg,image/png;q=0.9,*/*;q=0.1",
        "User-Agent": "Mozilla/5.0 (compatible; ZopliCard/1.0; +https://zopli.io)",
      },
    });
    const type = (r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!r.ok || !["image/jpeg", "image/jpg", "image/png"].includes(type)) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 6_000_000) return null;
    return `data:${type === "image/jpg" ? "image/jpeg" : type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function photoPanel(photo, brand, style, brandSize) {
  return el(
    "div",
    {
      backgroundColor: photo ? "#FFFFFF" : SKY,
      border: photo ? `3px solid ${PANEL}` : "none",
      borderRadius: 40,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      ...style,
    },
    photo
      ? img(photo, { width: "100%", height: "100%", objectFit: "contain" })
      : el(
          "div",
          {
            fontFamily: "Jakarta",
            fontWeight: 800,
            fontSize: brandSize,
            color: SKY_INK,
            textAlign: "center",
            padding: 40,
            lineHeight: 1.05,
          },
          String(brand || "Zopli")
        )
  );
}

function pricing(drop) {
  const price = Number(drop.current_price);
  const ref = Number(drop.typical_90d_price || drop.list_msrp);
  const saved = Number.isFinite(price) && Number.isFinite(ref) && ref > price ? ref - price : 0;
  const pct = saved ? Math.round((saved / ref) * 100) : 0;
  return { price: money(price), ref: saved ? money(ref) : "", saved: saved ? money(saved) : "", pct };
}

function labelFor(drop) {
  return drop.drop_type === "showpiece" ? "SHOWPIECE FRIDAY" : "TODAY'S DROP";
}

function pill(text, { bg, color, size, padX = 28, padY = 12 }) {
  return el(
    "div",
    {
      backgroundColor: bg,
      color,
      fontFamily: "Mono",
      fontWeight: 600,
      fontSize: size,
      letterSpacing: 2,
      padding: `${padY}px ${padX}px`,
      borderRadius: 999,
    },
    text
  );
}

function priceRow(p, big) {
  return el(
    "div",
    { alignItems: "center", gap: big * 0.28, flexWrap: "wrap" },
    el("div", { fontFamily: "Jakarta", fontWeight: 800, fontSize: big, color: INK, lineHeight: 1 }, p.price),
    p.ref
      ? el(
          "div",
          { fontFamily: "DM Sans", fontWeight: 500, fontSize: big * 0.46, color: GREY, textDecoration: "line-through" },
          p.ref
        )
      : null,
    p.saved
      ? el(
          "div",
          {
            backgroundColor: ORANGE,
            color: INK,
            fontFamily: "Jakarta",
            fontWeight: 800,
            fontSize: big * 0.36,
            padding: `${big * 0.1}px ${big * 0.24}px`,
            borderRadius: 999,
          },
          `SAVE ${p.saved}`
        )
      : null
  );
}

function header(logo, drop, { logoW, pillSize }) {
  return el(
    "div",
    { justifyContent: "space-between", alignItems: "center" },
    img(logo, { width: logoW, height: Math.round((logoW * 459) / 754) }),
    drop
      ? el(
          "div",
          { flexDirection: "column", alignItems: "flex-end", gap: 10 },
          pill(labelFor(drop), { bg: INK, color: "#FFFFFF", size: pillSize }),
          drop.drop_date
            ? el("div", { fontFamily: "Mono", fontWeight: 600, fontSize: pillSize * 0.9, color: GREY, letterSpacing: 2 }, dateLabel(drop.drop_date))
            : null
        )
      : null
  );
}

function brandLine(drop, size) {
  const store = drop.merchant_name ? `SOLD NEW BY ${String(drop.merchant_name).toUpperCase()}` : "";
  const brand = String(drop.brand || "").toUpperCase();
  return el(
    "div",
    { fontFamily: "Mono", fontWeight: 600, fontSize: size, color: GREY, letterSpacing: 3 },
    [brand, store].filter(Boolean).join("  ·  ")
  );
}

function finePrint(size) {
  return el(
    "div",
    { fontFamily: "DM Sans", fontWeight: 500, fontSize: size, color: GREY },
    "Price when posted. Prices and stock can change. Zopli may earn a commission."
  );
}

function feedCard(drop, photo, logo) {
  const p = pricing(drop);
  return el(
    "div",
    { width: 1080, height: 1350, backgroundColor: "#FFFFFF", flexDirection: "column", padding: "56px 64px" },
    header(logo, drop, { logoW: 190, pillSize: 26 }),
    photoPanel(photo, drop.brand, { width: 952, height: 680, marginTop: 36 }, 110),
    el("div", { marginTop: 36 }, brandLine(drop, 26)),
    el(
      "div",
      { fontFamily: "Jakarta", fontWeight: 800, fontSize: 52, color: INK, lineHeight: 1.12, marginTop: 12 },
      shortTitle(drop.title, drop.brand, 46)
    ),
    el("div", { marginTop: 26 }, priceRow(p, 96)),
    el("div", { flexGrow: 1 }),
    el(
      "div",
      { justifyContent: "space-between", alignItems: "flex-end" },
      finePrint(22),
      el("div", { fontFamily: "Jakarta", fontWeight: 800, fontSize: 40, color: INK, borderBottom: `6px solid ${ORANGE}` }, "zopli.io")
    )
  );
}

function storyCard(drop, photo, logo, { lastCall = false } = {}) {
  const p = pricing(drop);
  return el(
    "div",
    { width: 1080, height: 1920, backgroundColor: "#FFFFFF", flexDirection: "column", padding: "240px 72px 280px" },
    lastCall
      ? el(
          "div",
          { justifyContent: "space-between", alignItems: "center" },
          img(logo, { width: 210, height: Math.round((210 * 459) / 754) }),
          pill("LAST CALL", { bg: ORANGE, color: INK, size: 30 })
        )
      : header(logo, drop, { logoW: 210, pillSize: 28 }),
    photoPanel(photo, drop.brand, { width: 936, height: 700, marginTop: 40 }, 120),
    el("div", { marginTop: 40 }, brandLine(drop, 28)),
    el(
      "div",
      { fontFamily: "Jakarta", fontWeight: 800, fontSize: 60, color: INK, lineHeight: 1.1, marginTop: 14 },
      shortTitle(drop.title, drop.brand, 44)
    ),
    el("div", { marginTop: 28 }, priceRow(p, 100)),
    el("div", { flexGrow: 1 }),
    el(
      "div",
      {

        backgroundColor: ORANGE,
        color: INK,
        borderRadius: 999,
        height: 118,
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "Jakarta",
        fontWeight: 800,
        fontSize: 46,
      },
      lastCall ? "Ends at midnight  ·  zopli.io" : "Link in bio  ·  zopli.io"
    )
  );
}

// "Tomorrow at midnight" story: says what kind of piece and what it saves,
// never the brand or the photo, so the drop stays a surprise.
const TEASER_KIND = {
  "Designer Bags & Accessories": "A designer bag",
  "Designer Fashion & Footwear": "A designer piece",
  "Premium Tech & Audio": "Premium tech",
  "Fragrance & Grooming": "A beauty favorite",
  "Watches & Jewelry": "A watch or jewel",
  "Home & Kitchen": "A home upgrade",
};

function teaserCard(drop, logo) {
  const p = pricing(drop);
  const kind = TEASER_KIND[drop.category] || "A luxury piece";
  const show = drop.drop_type === "showpiece";
  return el(
    "div",
    { width: 1080, height: 1920, backgroundColor: INK, flexDirection: "column", alignItems: "center", padding: "300px 90px 380px" },
    img(logo, { width: 260, height: Math.round((260 * 459) / 754) }),
    el("div", { flexGrow: 1 }),
    pill(show ? "SHOWPIECE FRIDAY" : "TOMORROW AT MIDNIGHT", { bg: ORANGE, color: INK, size: 32 }),
    el(
      "div",
      { fontFamily: "Jakarta", fontWeight: 800, fontSize: 104, color: "#FFFFFF", textAlign: "center", lineHeight: 1.05, marginTop: 48 },
      `${kind}.`
    ),
    p.saved
      ? el(
          "div",
          { fontFamily: "Jakarta", fontWeight: 800, fontSize: 120, color: ORANGE, textAlign: "center", lineHeight: 1.05, marginTop: 24 },
          `Save ${p.saved}`
        )
      : null,
    el(
      "div",
      { fontFamily: "DM Sans", fontWeight: 500, fontSize: 44, color: "#D0D5DD", textAlign: "center", lineHeight: 1.3, marginTop: 36 },
      p.saved ? `${p.pct}% off, sold new. Revealed at midnight Eastern.` : "Revealed at midnight Eastern."
    ),
    el("div", { flexGrow: 1 }),
    el(
      "div",
      { backgroundColor: ORANGE, color: INK, borderRadius: 999, padding: "26px 60px", fontFamily: "Jakarta", fontWeight: 800, fontSize: 44 },
      "Get it first  ·  zopli.io"
    )
  );
}

function ogCard(drop, photo, logo) {
  const p = pricing(drop);
  return el(
    "div",
    { width: 1200, height: 630, backgroundColor: "#FFFFFF", padding: 40, gap: 44 },
    photoPanel(photo, drop.brand, { width: 520, height: 550 }, 72),
    el(
      "div",
      { flexDirection: "column", flex: 1, paddingTop: 6 },
      header(logo, drop, { logoW: 130, pillSize: 18 }),
      el("div", { marginTop: 30 }, brandLine(drop, 20)),
      el(
        "div",
        { fontFamily: "Jakarta", fontWeight: 800, fontSize: 40, color: INK, lineHeight: 1.12, marginTop: 10 },
        shortTitle(drop.title, drop.brand, 40)
      ),
      el("div", { marginTop: 22 }, priceRow(p, 72)),
      el("div", { flexGrow: 1 }),
      el(
        "div",
        { fontFamily: "Jakarta", fontWeight: 800, fontSize: 30, color: INK },
        "One luxury deal a day  ·  zopli.io"
      )
    )
  );
}

// Frame for the daily drop reel: white page with the price block up top and a
// transparent window (REEL_WINDOW) where the product video plays. Text stays in
// the upper part of the frame, clear of the Reels and TikTok caption area.
export const REEL_WINDOW = { x: 72, y: 650, width: 936, height: 1040 };

function reelPage(w) {
  const box = (left, top, width, height) =>
    el("div", { position: "absolute", left, top, width, height, backgroundColor: "#FFFFFF" });
  return [
    box(0, 0, 1080, w.y),
    box(0, w.y + w.height, 1080, 1920 - w.y - w.height),
    box(0, w.y, w.x, w.height),
    box(w.x + w.width, w.y, 1080 - w.x - w.width, w.height),
  ];
}

function reelOverlay(drop, logo) {
  const p = pricing(drop);
  const w = REEL_WINDOW;
  return {
    type: "div",
    props: {
      style: { display: "flex", position: "relative", width: 1080, height: 1920 },
      children: [
        // White page around the transparent video window.
        ...reelPage(w),
        el(
          "div",
          { position: "absolute", left: 72, top: 250, width: 936, flexDirection: "column" },
          el(
            "div",
            { justifyContent: "space-between", alignItems: "center" },
            img(logo, { width: 170, height: Math.round((170 * 459) / 754) }),
            pill(labelFor(drop), { bg: INK, color: "#FFFFFF", size: 28 })
          ),
          el("div", { marginTop: 26 }, brandLine(drop, 26)),
          el(
            "div",
            { fontFamily: "Jakarta", fontWeight: 800, fontSize: 52, color: INK, lineHeight: 1.1, marginTop: 8 },
            shortTitle(drop.title, drop.brand, 30)
          ),
          el("div", { marginTop: 18 }, priceRow(p, 92))
        ),
        el(
          "div",
          { position: "absolute", left: 72, top: w.y + w.height + 34, width: 936, justifyContent: "center",
            fontFamily: "Jakarta", fontWeight: 800, fontSize: 36, color: INK },
          "Link in bio  ·  zopli.io"
        ),
      ],
    },
  };
}

function brandCard(format, logo) {
  const { width, height } = SIZES[format];
  const og = format === "og";
  return el(
    "div",
    {
      width,
      height,
      backgroundColor: SKY,
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: og ? 60 : 96,
      gap: og ? 26 : 48,
    },
    img(logo, { width: og ? 360 : 560, height: Math.round(((og ? 360 : 560) * 459) / 754) }),
    el(
      "div",
      { fontFamily: "Jakarta", fontWeight: 800, fontSize: og ? 58 : 84, color: INK, textAlign: "center", lineHeight: 1.08 },
      "Luxury for less. One drop a day."
    ),
    el(
      "div",
      { fontFamily: "DM Sans", fontWeight: 500, fontSize: og ? 28 : 40, color: SKY_INK, textAlign: "center", lineHeight: 1.3 },
      "Designer pieces and premium tech, sold new by retailers we vet, at verified savings."
    ),
    el(
      "div",
      {
        backgroundColor: ORANGE,
        color: INK,
        borderRadius: 999,
        padding: og ? "16px 44px" : "26px 64px",
        fontFamily: "Jakarta",
        fontWeight: 800,
        fontSize: og ? 32 : 48,
      },
      "zopli.io"
    )
  );
}

export async function renderCard({ drop, format, photo }) {
  const { fonts, logo } = await loadAssets();
  const size = SIZES[format] || SIZES.feed;
  const fmt = SIZES[format] ? format : "feed";
  const tree = !drop
    ? brandCard(SIZES[fmt].height === 1920 ? "story" : fmt, logo)
    : fmt === "reel"
      ? reelOverlay(drop, logo)
      : fmt === "teaser"
      ? teaserCard(drop, logo)
      : fmt === "lastcall"
      ? storyCard(drop, photo, logo, { lastCall: true })
      : fmt === "story"
      ? storyCard(drop, photo, logo)
      : fmt === "og"
        ? ogCard(drop, photo, logo)
        : feedCard(drop, photo, logo);
  const svg = await satori(tree, { ...size, fonts });
  return new Resvg(svg, { fitTo: { mode: "width", value: size.width } }).render().asPng();
}

export default async function handler(req, res) {
  const format = SIZES[req.query.f] ? req.query.f : "feed";
  const id = String(req.query.id || "brand").replace(/\.png$/i, "").slice(0, 120);

  let drop = null;
  if (id !== "brand") {
    try {
      drop = await loadDrop(id);
    } catch {
      drop = null;
    }
    if (!drop && id !== "today") {
      res.setHeader("Cache-Control", "no-store");
      return res.status(404).send("Not found");
    }
  }

  try {
    const photo = drop && format !== "reel" && format !== "teaser" ? await loadPhoto(drop.image_url) : null;
    const png = await renderCard({ drop, format, photo });
    res.setHeader("Content-Type", "image/png");
    res.setHeader(
      "Cache-Control",
      id === "brand" ? "public, max-age=86400" : id === "today" ? "public, max-age=300, s-maxage=600" : "public, max-age=600"
    );
    return res.status(200).send(png);
  } catch {
    res.setHeader("Cache-Control", "no-store");
    return res.status(500).send("Card unavailable");
  }
}

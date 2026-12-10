import { supabase } from "./supabase";

const AMAZON_TAG = import.meta.env.VITE_AMAZON_ASSOCIATE_TAG || "";

const CONDITION_LABELS = {
  pre_owned_authenticated: "Pre-owned, authenticated by the seller",
  certified_refurbished: "Certified refurbished",
};

function asList(value) {
  return Array.isArray(value) ? value : [];
}

function toNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * editorial_markdown format: one point per line.
 * Lines starting with "+" are reasons to buy, lines starting with "-" are reasons to skip.
 */
function parseEditorial(markdown) {
  const pros = [];
  const cons = [];
  for (const line of String(markdown || "").split("\n")) {
    const trimmed = line.trim();
    if (trimmed.startsWith("+")) pros.push(trimmed.slice(1).trim());
    else if (trimmed.startsWith("-")) cons.push(trimmed.slice(1).trim());
  }
  return { pros: pros.filter(Boolean), cons: cons.filter(Boolean) };
}

function withAmazonTag(rawUrl) {
  try {
    const url = new URL(rawUrl);
    if (AMAZON_TAG && !url.searchParams.get("tag")) url.searchParams.set("tag", AMAZON_TAG);
    return url.toString();
  } catch {
    return rawUrl;
  }
}

/** Main photo first, then any extra product photos; https links only, no repeats, at most 8. */
function buildImageList(mainUrl, extra) {
  const out = [];
  for (const raw of [mainUrl, ...asList(extra)]) {
    const url = typeof raw === "string" ? raw.trim() : "";
    if (/^https:\/\//i.test(url) && !out.includes(url)) out.push(url);
  }
  return out.slice(0, 8);
}

function formatDateLabel(isoDate) {
  const d = new Date(`${isoDate}T12:00:00Z`);
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** Map a public.daily_drops row onto the shape the Today page renders. */
export function mapDropRow(row) {
  const network = row.affiliate_network || null;
  const isAmazon = /amazon/i.test(network || "") || /(^|\.)amazon\./i.test(row.affiliate_url || "");
  const current = toNumber(row.current_price) ?? 0;
  const typical = toNumber(row.typical_90d_price);
  const editorial = parseEditorial(row.editorial_markdown);
  const description = String(row.vendor_description || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const dateLabel = formatDateLabel(row.drop_date);

  return {
    id: row.id,
    dropNumber: row.drop_number,
    dateLabel,
    slug: row.slug,
    category: row.category,
    brand: row.brand,
    title: row.title,
    subhead: description[0] || "",
    image: row.image_url || "/images/placeholder-drop.svg",
    images: buildImageList(row.image_url, row.gallery_images),
    imageAlt: row.title,
    rating: toNumber(row.rating),
    reviewCount: row.review_count ?? 0,
    currentPrice: current,
    shippingLabel: "See retailer for shipping",
    typical90dPrice: typical,
    listMsrp: toNumber(row.list_msrp),
    msrpDaysHeld180d: row.msrp_days_held_180d ?? null,
    discountVs90dPct: toNumber(row.discount_vs_90d_pct) ?? 0,
    savingsAmount: typical ? Math.max(0, typical - current) : 0,
    priceBadge: row.price_badge || "90-Day Low",
    zScore: toNumber(row.z_score),
    merchantName: row.merchant_name,
    merchantReturnsUrl: row.merchant_returns_url,
    affiliateNetwork: isAmazon ? null : network,
    outboundGoPath: isAmazon ? null : `/go/${row.slug}`,
    directMerchantUrl: isAmazon ? withAmazonTag(row.affiliate_url) : row.affiliate_url,
    isAmazonMerchant: isAmazon,
    promoCode: row.promo_code,
    merchantSaleType: row.merchant_sale_type,
    merchantSaleNote: row.merchant_sale_note,
    lastVerifiedLabel: row.last_verified_at
      ? `Price checked ${new Date(row.last_verified_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
      : "Price checked today",
    priceSourceUrl: row.affiliate_url,
    priceCheckedOn: row.drop_date,
    sourceNote: typical
      ? row.price_basis === "new_retail"
        ? "Compared with the retail price when new."
        : "Compared against its typical price over the last 90 days."
      : null,
    priceBasis: row.price_basis || "typical_90d",
    itemCondition: row.item_condition || "new",
    qualityBasis: row.quality_basis || "reviews",
    qualityNote: row.quality_note || null,
    conditionLabel: CONDITION_LABELS[row.item_condition] || null,
    ratingSource: row.rating_source || null,
    ratingSourceUrl: row.rating_source_url || null,
    ownerSummary: row.owner_summary || null,
    dropType: row.drop_type === "showpiece" ? "showpiece" : "everyday",
    editorialPros: editorial.pros,
    editorialCons: editorial.cons,
    vendorDescription: description,
    vendorSpecs: asList(row.vendor_specs),
    inTheBox: asList(row.in_the_box),
    priceHistory90d: asList(row.price_history_90d),
    landedComparisons: asList(row.landed_comparisons),
    internalAuditReceipt: row.internal_audit_receipt || {},
    initialVerdictCounts: { cop: 0, tempted: 0, pass: 0 },
  };
}

/**
 * Today's drop from Supabase. The database only exposes drops dated today or
 * earlier, so the newest row is today's (or the most recent one if none was
 * published today). Returns null when Supabase is unreachable or empty, and
 * the app falls back to the bundled drop.
 */
export async function fetchTodaysDrop({ timeoutMs = 6000 } = {}) {
  if (!supabase) return null;
  const timeout = new Promise((resolve) => setTimeout(() => resolve({ data: null, error: "timeout" }), timeoutMs));
  try {
    const { data, error } = await Promise.race([timeout, supabase
      .from("daily_drops")
      .select("*")
      .in("status", ["live", "sold_out_failover"])
      .order("drop_date", { ascending: false })
      .limit(1)]);
    if (error || !data || data.length === 0) return null;
    return mapDropRow(data[0]);
  } catch {
    return null;
  }
}

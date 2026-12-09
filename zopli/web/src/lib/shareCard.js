/**
 * Generates clean, spoiler-free daily share cards (zero system emojis)
 * so members can share their daily streak and verdict without spoiling today's surprise item.
 */

const VERDICT_META = {
  cop: { label: "INSTANT STEAL", bar: "[#####]" },
  tempted: { label: "TEMPTED", bar: "[###..]" },
  pass: { label: "EASY PASS", bar: "[.....]" },
};

export function buildSpoilerFreeShareCard({ dropNumber, discountPct, rating, verdict, streakDays }) {
  const meta = VERDICT_META[verdict] || VERDICT_META.tempted;
  const siteUrl = import.meta.env.VITE_SITE_URL || "https://zopli.io";

  return [
    `ZOPLI DROP #${String(dropNumber).padStart(3, "0")}`,
    `${meta.bar}  ${meta.label}`,
    rating != null
      ? `Retailer list comparison: ${Math.round(discountPct)}% lower | Rated ${rating.toFixed(1)}/5`
      : `Retailer list comparison: ${Math.round(discountPct)}% lower (price may change)`,
    `Daily Streak: ${streakDays} day${streakDays === 1 ? "" : "s"}`,
    `Unwrap today's surprise before midnight -> ${siteUrl}`,
  ].join("\n");
}

export async function shareOrCopyText(text) {
  if (typeof navigator !== "undefined" && navigator.share) {
    try {
      await navigator.share({ title: "ZOPLI Daily Drop", text });
      return "shared";
    } catch {
      // User dismissed share sheet; fall through to clipboard
    }
  }

  if (typeof navigator !== "undefined" && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return "copied";
    } catch {
      return "failed";
    }
  }
  return "failed";
}

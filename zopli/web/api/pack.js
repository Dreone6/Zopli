/**
 * Daily social pack: GET /pack/<candidate id>.csv (rewritten to /api/pack).
 *
 * A Metricool CSV with one day's drop posts, ready to import:
 *   09:00  the drop reel (Instagram, Facebook, TikTok, YouTube Shorts), or the
 *          feed card when no reel exists yet
 *   09:05  the drop story card (Instagram and Facebook Stories)
 *   20:30  the "last call" story
 *   21:30  a teaser story for the next day's approved drop, when there is one
 * The evening brand post (18:00) comes from the launch calendar file.
 * The candidate id is the key: unguessable, so a queued drop doesn't leak.
 * Posts are scheduled; add ?draft=1 to import them as drafts instead.
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SITE = "https://www.zopli.io";

// Metricool's CSV columns, in order.
const COLS = [
  "Text", "Date", "Time", "Draft", "Facebook", "Twitter/X", "LinkedIn", "GBP", "Instagram", "Pinterest", "TikTok", "YouTube", "Threads", "Bluesky",
  ...Array.from({ length: 10 }, (_, i) => `Picture Url ${i + 1}`),
  ...Array.from({ length: 10 }, (_, i) => `Alt text picture ${i + 1}`),
  "Document title", "Shortener", "Video Thumbnail Url", "Video Cover Frame", "Twitter/X Can reply", "Twitter/X Type", "Twitter/X Poll Duration minutes",
  ...Array.from({ length: 4 }, (_, i) => `Twitter/X Poll Option ${i + 1}`),
  "Pinterest Board", "Pinterest Pin Title", "Pinterest Pin Link", "Pinterest Pin New Format", "Instagram Post Type", "Instagram Show Reel On Feed",
  "YouTube Video Title", "YouTube Video Type", "YouTube Video Privacy", "YouTube video for kids", "YouTube Video Category", "YouTube Video Tags", "YouTube Playlist", "YouTube Notify Subscribers",
  "GBP Post Type", "Facebook Post Type", "Facebook Title", "First Comment Text", "TikTok Title", "TikTok disable comments", "TikTok disable duet", "TikTok disable stitch",
  "TikTok Post Privacy (personal accounts only)", "TikTok Branded Content (personal accounts only)", "TikTok Your Brand (personal accounts only)", "TikTok Auto Add Music (personal accounts only)",
  "TikTok Photo Cover Index", "TikTok musicId", "TikTok music title", "TikTok music author", "TikTok music previewUrl", "TikTok music thumbnailUrl", "TikTok music soundVolume", "TikTok music originalVolume", "TikTok music startMillis", "TikTok music endMillis",
  "LinkedIn Type", "LinkedIn Poll Question", ...Array.from({ length: 4 }, (_, i) => `LinkedIn Poll Option ${i + 1}`),
  "LinkedIn Poll Duration", "LinkedIn Show link preview", "LinkedIn Images as Carousel", "Threads Reply Control", "Threads Is Spoiler", "Threads Post Type", "Brand name (Optional)",
];

function keyHeaders(key) {
  return String(key).startsWith("eyJ") ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
}

function money(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return "";
  return `$${n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function nextDay(iso) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function buildPackRows({ candidateId, date, drop, reelUrl, teaserId, draft }) {
  const price = Number(drop.current_price);
  const ref = Number(drop.typical_90d_price || drop.list_msrp);
  const saved = Number.isFinite(ref) && ref > price ? ref - price : 0;
  const show = drop.drop_type === "showpiece";
  const lead = show ? "Showpiece Friday" : "Today's drop";
  const brandTag = String(drop.brand || "").normalize("NFD").replace(/[^A-Za-z0-9]/g, "");
  const note = drop.merchant_sale_note && String(drop.merchant_sale_note).length <= 140 ? ` ${drop.merchant_sale_note}` : "";
  const caption =
    `${lead}: ${drop.title}. ${money(price)}${saved ? `, normally ${money(ref)}. You save ${money(saved)}` : ""}. ` +
    `Sold new by ${drop.merchant_name}.${note} One deal a day at zopli.io, link in bio. Zopli may earn a commission. ` +
    `#ZopliDrop #LuxuryForLess #DealOfTheDay${brandTag ? ` #${brandTag}` : ""}`;
  const shortName = String(drop.title || "").replace(/\s*\([^)]*\)\s*$/, "");
  let yt = `${shortName} for ${money(price)}${saved ? ` (save ${money(saved)})` : ""} #shorts`;
  if (yt.length > 100) yt = `${shortName.slice(0, 100 - (yt.length - shortName.length) - 1)}… ${yt.slice(shortName.length + 1)}`;

  const base = (text, time) => ({
    Text: text, Date: date, Time: time, Draft: draft ? "TRUE" : "FALSE",
    "Twitter/X": "FALSE", LinkedIn: "FALSE", GBP: "FALSE", Pinterest: "FALSE", Threads: "FALSE", Bluesky: "FALSE",
  });
  const story = (text, time, url, alt) => ({
    ...base(text, time), Facebook: "TRUE", Instagram: "TRUE", TikTok: "FALSE", YouTube: "FALSE",
    "Instagram Post Type": "STORY", "Facebook Post Type": "STORY", "Picture Url 1": url, "Alt text picture 1": alt,
  });

  const rows = [];
  if (reelUrl) {
    rows.push({
      ...base(caption, "09:00:00"), Facebook: "TRUE", Instagram: "TRUE", TikTok: "TRUE", YouTube: "TRUE",
      "Picture Url 1": reelUrl, "Instagram Post Type": "REEL", "Instagram Show Reel On Feed": "TRUE", "Facebook Post Type": "REEL",
      "YouTube Video Title": yt, "YouTube Video Type": "SHORT", "YouTube Video Privacy": "PUBLIC", "YouTube video for kids": "FALSE",
    });
  } else {
    rows.push({
      ...base(caption, "09:00:00"), Facebook: "TRUE", Instagram: "TRUE", TikTok: "TRUE", YouTube: "FALSE",
      "Picture Url 1": `${SITE}/card/feed/${candidateId}.png`, "Alt text picture 1": `${drop.title}, with today's price and savings`,
      "Instagram Post Type": "POST", "Facebook Post Type": "POST", "TikTok Title": `${lead}: ${shortName}`.slice(0, 90),
    });
  }
  rows.push(story(`${lead} story: ${drop.title}`, "09:05:00", `${SITE}/card/story/${candidateId}.png`, `${drop.title}, ${money(price)}, sold new by ${drop.merchant_name}`));
  rows.push(story(`Last call: ${drop.title}`, "20:30:00", `${SITE}/card/lastcall/${candidateId}.png`, `Last call: ${drop.title}, ends at midnight`));
  if (teaserId) {
    rows.push(story("Tomorrow at midnight teaser", "21:30:00", `${SITE}/card/teaser/${teaserId}.png`, "Tomorrow's drop, revealed at midnight Eastern"));
  }
  return rows;
}

export function toCsv(rows) {
  const lines = [COLS.join(",")];
  for (const r of rows) lines.push(COLS.map((c) => csvCell(r[c] ?? "")).join(","));
  return lines.join("\r\n") + "\r\n";
}

export default async function handler(req, res) {
  const id = String(req.query.id || "").replace(/\.csv$/i, "");
  if (!UUID.test(id)) return res.status(404).send("Not found");
  const base = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !service) return res.status(503).send("Not configured");
  const h = keyHeaders(service);
  const get = async (path) => {
    const r = await fetch(`${base}/rest/v1/${path}`, { headers: h });
    return r.ok ? r.json() : null;
  };

  const cand = (await get(`drop_candidates?id=eq.${id}&select=id,target_date,status,payload&limit=1`))?.[0];
  if (!cand) return res.status(404).send("Not found");
  const date = cand.target_date;
  const reel = (await get(`drop_reels?candidate_id=eq.${id}&select=reel_url&limit=1`))?.[0];
  const next = (await get(`drop_candidates?target_date=eq.${nextDay(date)}&status=eq.approved&select=id&limit=1`))?.[0];

  const rows = buildPackRows({
    candidateId: id,
    date,
    drop: cand.payload || {},
    reelUrl: reel?.reel_url || null,
    teaserId: next?.id || null,
    draft: req.query.draft === "1",
  });
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="Zopli posts ${date}.csv"`);
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).send(toCsv(rows));
}

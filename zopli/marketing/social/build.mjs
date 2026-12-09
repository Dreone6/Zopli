import { mkdirSync, rmSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { statement, slide, story, teaserFrame, png, el, H, P, THEMES, ORANGE, INK, GREY, WHITE } from "./render.mjs";

const OUT = "/home/claude/zopli/zopli/web/public/images/social/";
mkdirSync(OUT, { recursive: true });
const T = THEMES;

// ---------- Single-image posts (1080x1350) ----------
const strike = el("div", { flexDirection: "column", gap: 24 },
  el("div", { fontFamily: "Jakarta", fontWeight: 800, fontSize: 150, color: GREY, textDecoration: "line-through" }, "40% off"),
  el("div", { alignSelf: "flex-start", backgroundColor: ORANGE, color: INK, borderRadius: 999, padding: "18px 44px", fontFamily: "Jakarta", fontWeight: 800, fontSize: 92 }, "You save $1,497"));

const inbox = el("div", { flexDirection: "column", backgroundColor: WHITE, borderRadius: 36, padding: 40, gap: 18, border: "3px solid #E4E7EC" },
  el("div", { alignItems: "center", gap: 22 },
    el("div", { width: 84, height: 84, borderRadius: 999, backgroundColor: ORANGE, color: INK, alignItems: "center", justifyContent: "center", fontFamily: "Jakarta", fontWeight: 800, fontSize: 48 }, "Z"),
    el("div", { flexDirection: "column", flexGrow: 1 },
      el("div", { fontFamily: "Jakarta", fontWeight: 800, fontSize: 40, color: INK }, "Zopli"),
      el("div", { fontFamily: "DM Sans", fontWeight: 700, fontSize: 34, color: INK }, "Today's drop is live")),
    el("div", { fontFamily: "Mono", fontWeight: 600, fontSize: 30, color: GREY }, "7:00 AM")),
  el("div", { fontFamily: "DM Sans", fontWeight: 500, fontSize: 32, color: GREY, lineHeight: 1.3 }, "One luxury deal. The price, the store, and what you save, in dollars."));

const priceCard = el("div", { flexDirection: "column", backgroundColor: WHITE, borderRadius: 36, padding: "40px 48px", gap: 26, border: "3px solid #E4E7EC" },
  el("div", { fontFamily: "Mono", fontWeight: 600, fontSize: 26, color: GREY, letterSpacing: 3 }, "EXAMPLE"),
  el("div", { justifyContent: "space-between", alignItems: "center" },
    el("div", { fontFamily: "DM Sans", fontWeight: 500, fontSize: 42, color: GREY }, "Original retail"),
    el("div", { fontFamily: "DM Sans", fontWeight: 700, fontSize: 48, color: GREY, textDecoration: "line-through" }, "$2,495")),
  el("div", { justifyContent: "space-between", alignItems: "center" },
    el("div", { fontFamily: "DM Sans", fontWeight: 700, fontSize: 42, color: INK }, "Today, at the store"),
    el("div", { fontFamily: "Jakarta", fontWeight: 800, fontSize: 72, color: INK }, "$998")),
  el("div", { height: 3, backgroundColor: "#E4E7EC" }),
  el("div", { justifyContent: "space-between", alignItems: "center" },
    el("div", { fontFamily: "DM Sans", fontWeight: 700, fontSize: 42, color: INK }, "You save"),
    el("div", { backgroundColor: ORANGE, color: INK, borderRadius: 999, padding: "10px 30px", fontFamily: "Jakarta", fontWeight: 800, fontSize: 52 }, "$1,497")));

const posts = {
  "post-2026-12-13": { theme: "ink", kicker: "HOW BUYING WORKS", headline: "You pay the store directly.", sub: "Zopli never sees your card, your billing address or your shipping address." },
  "post-2026-12-18": { theme: "orange", kicker: "SHOWPIECE FRIDAY", headline: "Every Friday: one piece worth $1,000+ at half off or better.", size: 92 },
  "post-2026-12-20": { theme: "white", kicker: "DOLLARS BEAT PERCENTAGES", headline: null, body: strike, sub: "Every Zopli drop leads with what stays in your pocket." },
  "post-2026-12-22": { theme: "sky", kicker: "HOLIDAY SHIPPING", headline: "Check the store's holiday shipping cutoff before you buy.", sub: "Every store sets its own. It's on the checkout page.", size: 92 },
  "post-2026-12-25": { theme: "ink", kicker: "DECEMBER 25", headline: "Merry Christmas from Zopli.", sub: "Thank you for being here for the first weeks. Today's drop is live." },
  "post-2026-12-27": { theme: "sky", kicker: "GET IT BY EMAIL", headline: "Your 7 a.m. deal.", body: inbox, sub: "Free. One email a day. Unsubscribe in one click." },
  "post-2026-12-29": { theme: "orange", headline: "Tag the friend who always finds the deal.", size: 112 },
  "post-2027-01-01": { theme: "ink", kicker: "HAPPY NEW YEAR", headline: "Spend less on luxury. Not less luxury.", size: 112 },
  "post-2027-01-03": { theme: "sky", kicker: "HOW TO READ A DROP", headline: "Why we show the was price.", body: priceCard, size: 88 },
  "post-2027-01-05": { theme: "white", headline: "One great deal beats 100 okay ones.", sub: "That's the whole idea behind Zopli.", size: 120 },
  "post-2027-01-10": { theme: "ink", kicker: "FREE. DAILY. 7 A.M.", headline: "One email a day. One deal.", sub: "Never miss a drop. Link in bio." , size: 116 },
};
for (const [name, spec] of Object.entries(posts)) await png(statement(spec), 1080, 1350, OUT + name + ".png");

// ---------- Carousels (1080x1350) ----------
const carousels = {
  "carousel-2026-12-12": { theme: "sky", cover: "4 checks before anything drops.", slides: [
    ["New only.", "Never used, never refurbished."],
    ["Sold by the brand or a retailer we vet.", "No marketplace mystery sellers."],
    ["Price checked at the store.", "We open the store's own listing that day."],
    ["Real savings, in dollars.", "If the saving isn't real, it doesn't drop."]] },
  "carousel-2026-12-16": { theme: "white", cover: "Gift luxury without paying luxury prices.", slides: [
    ["Buy new, from a real retailer.", "The brand or a store with a real return policy."],
    ["Judge the dollars saved, not the %.", "\"You save $1,000\" says more than \"40% off.\""],
    ["Check the return policy first.", "Especially for gifts. Final sale means final."]] },
  "carousel-2026-12-28": { theme: "ink", cover: "\"Is it real?\"", slides: [
    ["Sold new.", "Every Zopli drop is new, never used."],
    ["By the brand or a retailer we vet.", "We name the store on every drop."],
    ["If a seller isn't an authorized dealer, the drop says so.", "And it names whose warranty applies."]] },
  "carousel-2027-01-11": { theme: "sky", cover: "Who handles returns?", slides: [
    ["The store does.", "You buy from the store, so returns go back to the store."],
    ["Its own policy applies.", "Check it on the store's site before you buy."],
    ["Final sale is flagged.", "If an item is final sale, the drop says so in plain words."]] },
};
for (const [name, c] of Object.entries(carousels)) {
  const total = c.slides.length + 1;
  await png(slide({ theme: c.theme, cover: true, headline: c.cover }), 1080, 1350, `${OUT}${name}-1.png`);
  for (const [i, [h, b]] of c.slides.entries())
    await png(slide({ theme: c.theme, index: i + 2, total, headline: h, body: b }), 1080, 1350, `${OUT}${name}-${i + 2}.png`);
}

// ---------- Stories (1080x1920). Add the poll or question sticker in the Instagram app. ----------
const stories = {
  "story-2026-12-14": { theme: "ink", kicker: "PONDER OR PASS", headline: "A $2,500 bag for $1,000?", sub: "Vote below." },
  "story-2026-12-23": { theme: "sky", kicker: "YOU PICK", headline: "What should we hunt next?", sub: "Bags or tech? Vote below." },
  "story-2026-12-30": { theme: "orange", kicker: "QUESTION", headline: "What would you do with $1,000 saved?", sub: "Tell us below.", size: 100 },
  "story-2027-01-06": { theme: "sky", kicker: "QUESTION", headline: "Which brand should we hunt next?", sub: "Tell us below." },
  "story-2027-01-08": { theme: "ink", kicker: "SHOWPIECE FRIDAY", headline: "Never miss a Showpiece.", sub: "Every Friday at midnight Eastern. Set a reminder below." },
  "story-2027-01-13": { theme: "orange", kicker: "YOU PICK", headline: "Which drop was your favorite?", sub: "Vote below." },
};
for (const [name, spec] of Object.entries(stories)) await png(story(spec), 1080, 1920, OUT + name + ".png");

// ---------- Teaser reels (1080x1920, about 8 seconds, silent) ----------
const teasers = {
  "teaser-2026-12-10": { title: "The first Showpiece Friday", line: "One piece worth $1,000+ at full price. Half off or better.", cta: "Midnight Eastern · zopli.io" },
  "teaser-2026-12-17": { title: "Showpiece Friday", line: "One piece worth $1,000+ at full price. Half off or better.", cta: "Midnight Eastern · zopli.io" },
  "teaser-2026-12-24": { title: "A Christmas Day Showpiece", line: "One piece worth $1,000+ at full price. Half off or better.", cta: "Midnight Eastern · zopli.io" },
  "teaser-2026-12-31": { title: "2027 starts with a Showpiece", line: "One piece worth $1,000+ at full price. Half off or better.", cta: "Midnight Eastern · zopli.io" },
  "teaser-2027-01-07": { title: "Showpiece Friday", line: "One piece worth $1,000+ at full price. Half off or better.", cta: "Midnight Eastern · zopli.io" },
};
const tmp = "/tmp/teaser/"; mkdirSync(tmp, { recursive: true });
for (const [name, t] of Object.entries(teasers)) {
  const frames = [];
  for (const step of [1, 2, 3, 4]) {
    const f = `${tmp}${name}-${step}.png`; frames.push(f);
    await png(teaserFrame({ step, ...t }), 1080, 1920, f);
  }
  // Each frame holds, then crossfades into the next: 1.4s, 1.8s, 1.8s, 3.0s.
  const holds = [1.4, 1.8, 1.8, 3.0], fade = 0.35;
  const args = ["-y"];
  frames.forEach((f, i) => args.push("-loop", "1", "-t", String(holds[i] + fade), "-i", f));
  let chain = "", last = "[0:v]", offset = 0;
  for (let i = 1; i < frames.length; i++) {
    offset += holds[i - 1];
    const outL = i === frames.length - 1 ? "[v]" : `[x${i}]`;
    chain += `${last}[${i}:v]xfade=transition=fade:duration=${fade}:offset=${offset.toFixed(2)}${outL};`;
    last = outL; offset += 0; 
  }
  args.push("-filter_complex", chain.replace(/;$/, ""), "-map", "[v]", "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT + name + ".mp4");
  execFileSync("ffmpeg", args, { stdio: "ignore" });
}
console.log("done");

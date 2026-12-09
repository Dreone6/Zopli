// Profile pictures, banners and Meta test ad images.
import { mkdirSync } from "node:fs";
import { png, el, H, P, THEMES, ORANGE, INK, SKY, SKY_INK, WHITE, kicker, logo } from "./render.mjs";

const OUT = "/home/claude/zopli/work/kit/";
mkdirSync(OUT + "profile", { recursive: true });
mkdirSync(OUT + "ads", { recursive: true });

// ---------- Profile pictures (1080x1080; every network crops to a circle) ----------
for (const [name, theme] of [["Zopli profile picture orange", "orange"], ["Zopli profile picture dark", "ink"]]) {
  const th = THEMES[theme];
  await png(el("div", { width: 1080, height: 1080, backgroundColor: th.bg, alignItems: "center", justifyContent: "center" }, logo(700, th)), 1080, 1080, `${OUT}profile/${name}.png`);
}

// ---------- Facebook cover (1640x624; key content kept in the middle 1000px) ----------
await png(
  el("div", { width: 1640, height: 624, backgroundColor: SKY, alignItems: "center", justifyContent: "center", gap: 60 },
    logo(380),
    el("div", { flexDirection: "column", gap: 14, maxWidth: 560 },
      H("Luxury for less. One drop a day.", { text: INK }, 56),
      P("Designer pieces and premium tech, sold new, at verified savings. Free daily email.", { sub: SKY_INK }, 28))),
  1640, 624, `${OUT}profile/Zopli Facebook cover.png`);

// ---------- YouTube banner (2560x1440; safe area is the middle 1546x423) ----------
await png(
  el("div", { width: 2560, height: 1440, backgroundColor: INK, alignItems: "center", justifyContent: "center", gap: 80 },
    logo(460),
    el("div", { flexDirection: "column", gap: 18, maxWidth: 900 },
      H("Luxury for less. One drop a day.", { text: WHITE }, 72),
      P("New drop at midnight Eastern  ·  zopli.io", { sub: "#D0D5DD" }, 40))),
  2560, 1440, `${OUT}profile/Zopli YouTube banner.png`);

// ---------- Meta test ads: no brand names, the offer is the free daily drop ----------
const ads = [
  { name: "Ad A Luxury for less", theme: "sky", kick: "FREE DAILY EMAIL", head: "Luxury for less. One drop a day.", sub: "Designer pieces and premium tech, sold new by stores we vet. The savings shown in dollars." },
  { name: "Ad B Stop scrolling", theme: "ink", kick: "ONE DEAL A DAY", head: "Stop scrolling for deals. We send one a day.", sub: "We check the price at the store. You get the deal at 7 a.m." },
  { name: "Ad C Showpiece Friday", theme: "orange", kick: "EVERY FRIDAY", head: "One $1,000+ piece. Half off or better.", sub: "Showpiece Friday, free in your inbox." },
  { name: "Ad D Dollars", theme: "white", kick: "REAL SAVINGS", head: "Not 40% off. You save $1,497.", sub: "Every drop shows what stays in your pocket, in dollars." },
];
for (const a of ads) {
  const th = THEMES[a.theme];
  const cta = el("div", { alignSelf: "flex-start", backgroundColor: a.theme === "orange" ? INK : ORANGE, color: a.theme === "orange" ? WHITE : INK, borderRadius: 999, padding: "22px 48px", fontFamily: "Jakarta", fontWeight: 800, fontSize: 40 }, "Get it free at zopli.io");
  // Feed 4:5
  await png(el("div", { width: 1080, height: 1350, backgroundColor: th.bg, flexDirection: "column", padding: "88px 88px 80px" },
      el("div", { justifyContent: "space-between", alignItems: "center" }, logo(200, th), kicker(a.kick, th, 26)),
      el("div", { flexGrow: 1, flexDirection: "column", justifyContent: "center", gap: 36 }, H(a.head, th, 104), P(a.sub, th, 42)),
      cta),
    1080, 1350, `${OUT}ads/${a.name} feed.png`);
  // Stories and Reels 9:16 (top 14% and bottom 20% kept clear for Meta's interface)
  await png(el("div", { width: 1080, height: 1920, backgroundColor: th.bg, flexDirection: "column", alignItems: "center", padding: "290px 90px 420px" },
      logo(260, th),
      el("div", { flexGrow: 1, flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 40 },
        kicker(a.kick, th, 30), H(a.head, th, 110, { textAlign: "center" }), P(a.sub, th, 46, { textAlign: "center" })),
      el("div", { backgroundColor: a.theme === "orange" ? INK : ORANGE, color: a.theme === "orange" ? WHITE : INK, borderRadius: 999, padding: "24px 56px", fontFamily: "Jakarta", fontWeight: 800, fontSize: 44 }, "Get it free at zopli.io")),
    1080, 1920, `${OUT}ads/${a.name} story.png`);
}
console.log("kit done");

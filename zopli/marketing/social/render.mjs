// Renders Zopli brand graphics (posts, carousel slides, stories, teaser frames)
// with the same fonts and colors as the share cards. Output: PNG files.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const NM = "/home/claude/zopli/zopli/web/node_modules/";
const satori = (await import(NM + "satori/dist/index.js")).default;
const { Resvg } = await import(NM + "@resvg/resvg-js/index.js");
const A = "/home/claude/zopli/zopli/web/api/_assets/";
const fonts = [
  ["Jakarta", "plus-jakarta-sans-latin-800-normal.woff", 800],
  ["Jakarta", "plus-jakarta-sans-latin-700-normal.woff", 700],
  ["DM Sans", "dm-sans-latin-500-normal.woff", 500],
  ["DM Sans", "dm-sans-latin-700-normal.woff", 700],
  ["Mono", "jetbrains-mono-latin-600-normal.woff", 600],
].map(([name, f, weight]) => ({ name, data: readFileSync(A + f), weight, style: "normal" }));
const LOGO_SVG = readFileSync(A + "zopli-wordmark.svg", "utf8");
const LOGO = "data:image/svg+xml;base64," + Buffer.from(LOGO_SVG).toString("base64");
const LOGO_INK = "data:image/svg+xml;base64," + Buffer.from(LOGO_SVG.replaceAll("#FF6B00", "#101828")).toString("base64");

const ORANGE = "#FF6B00", INK = "#101828", SKY = "#D7F1FD", SKY_INK = "#0B4A6F", WHITE = "#FFFFFF", GREY = "#667085";
const THEMES = {
  sky: { bg: SKY, text: INK, sub: SKY_INK, kickBg: INK, kickText: WHITE },
  ink: { bg: INK, text: WHITE, sub: "#D0D5DD", kickBg: ORANGE, kickText: INK, accent: ORANGE },
  white: { bg: WHITE, text: INK, sub: GREY, kickBg: INK, kickText: WHITE },
  orange: { bg: ORANGE, text: INK, sub: INK, kickBg: INK, kickText: WHITE },
};

export function el(type, style, ...children) {
  const kids = children.flat().filter((c) => c !== null && c !== undefined && c !== false);
  return { type, props: { style: { display: "flex", boxSizing: "border-box", ...style }, children: kids.length === 1 ? kids[0] : kids } };
}
const img = (src, style) => ({ type: "img", props: { src, style } });
const logo = (w, th) => img(th && th.bg === ORANGE ? LOGO_INK : LOGO, { width: w, height: Math.round((w * 459) / 754) });
const kicker = (t, th, size = 28) =>
  el("div", { backgroundColor: th.kickBg, color: th.kickText, fontFamily: "Mono", fontWeight: 600, fontSize: size, letterSpacing: 3, padding: "12px 28px", borderRadius: 999 }, t);
const H = (t, th, size, extra = {}) => el("div", { fontFamily: "Jakarta", fontWeight: 800, fontSize: size, color: th.text, lineHeight: 1.06, letterSpacing: -1, ...extra }, t);
const P = (t, th, size, extra = {}) => el("div", { fontFamily: "DM Sans", fontWeight: 500, fontSize: size, color: th.sub, lineHeight: 1.3, ...extra }, t);
const footer = (th, handle = "zopli.io") =>
  el("div", { justifyContent: "space-between", alignItems: "flex-end" }, logo(170, th),
    el("div", { fontFamily: "Jakarta", fontWeight: 800, fontSize: 36, color: th.text }, handle));

export function statement({ theme = "sky", kicker: k, headline, sub, size = 104, body }) {
  const th = THEMES[theme];
  return el("div", { width: 1080, height: 1350, backgroundColor: th.bg, flexDirection: "column", padding: "88px 88px 80px" },
    k ? el("div", {}, kicker(k, th)) : null,
    el("div", { flexGrow: 1, flexDirection: "column", justifyContent: "center", gap: 36 },
      headline ? H(headline, th, size) : null, body || null, sub ? P(sub, th, 42) : null),
    footer(th));
}

export function slide({ theme = "sky", index, total, headline, body, cover }) {
  const th = THEMES[theme];
  return el("div", { width: 1080, height: 1350, backgroundColor: th.bg, flexDirection: "column", padding: "88px 88px 80px" },
    el("div", { justifyContent: "space-between", alignItems: "center" },
      cover ? kicker("SWIPE", th) : el("div", { fontFamily: "Mono", fontWeight: 600, fontSize: 30, color: th.sub, letterSpacing: 3 }, `${index} / ${total}`),
      cover ? null : el("div", { width: 96, height: 96, borderRadius: 999, backgroundColor: ORANGE, color: INK, alignItems: "center", justifyContent: "center", fontFamily: "Jakarta", fontWeight: 800, fontSize: 52 }, String(index - 1))),
    el("div", { flexGrow: 1, flexDirection: "column", justifyContent: "center", gap: 36 },
      H(headline, th, cover ? 112 : 92), body ? P(body, th, 44) : null),
    footer(th));
}

export function story({ theme = "ink", kicker: k, headline, sub, size = 112 }) {
  const th = THEMES[theme];
  return el("div", { width: 1080, height: 1920, backgroundColor: th.bg, flexDirection: "column", alignItems: "center", padding: "280px 90px 380px" },
    logo(240, th),
    el("div", { flexDirection: "column", alignItems: "center", gap: 40, marginTop: 90 },
      k ? kicker(k, th) : null,
      H(headline, th, size, { textAlign: "center" }),
      sub ? P(sub, th, 46, { textAlign: "center" }) : null),
    el("div", { flexGrow: 1 }),
    el("div", { fontFamily: "Jakarta", fontWeight: 800, fontSize: 40, color: th.text }, "zopli.io"));
}

export function teaserFrame({ step, title, line, cta }) {
  const th = THEMES.ink;
  const show = (n, node) => el("div", { opacity: step >= n ? 1 : 0 }, node);
  return el("div", { width: 1080, height: 1920, backgroundColor: INK, flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "300px 90px 420px", gap: 56 },
    logo(260),
    kicker("TOMORROW", th, 34),
    show(2, H(title, { text: ORANGE }, 120, { textAlign: "center" })),
    show(3, P(line, th, 54, { textAlign: "center", color: WHITE })),
    show(4, el("div", { backgroundColor: ORANGE, color: INK, borderRadius: 999, padding: "26px 56px", fontFamily: "Jakarta", fontWeight: 800, fontSize: 44 }, cta)));
}

export async function png(tree, w, h, path) {
  const svg = await satori(tree, { width: w, height: h, fonts });
  writeFileSync(path, new Resvg(svg, { fitTo: { mode: "width", value: w } }).render().asPng());
}
export { ORANGE, INK, SKY, SKY_INK, WHITE, GREY, THEMES, H, P, kicker, logo };

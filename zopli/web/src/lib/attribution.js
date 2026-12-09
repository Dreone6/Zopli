// First-touch attribution: remembers which post or ad first brought a visitor
// (from ?utm_source=…&utm_campaign=… on the link), so the founder dashboard can
// show where subscribers come from. Stored only in this browser; nothing personal.

const KEY = "zopli_first_touch";

function clean(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9_.\-]/g, "")
    .slice(0, 40);
}

export function captureAttribution() {
  try {
    const params = new URLSearchParams(window.location.search);
    const source = clean(params.get("utm_source"));
    if (!source) return;
    if (window.localStorage.getItem(KEY)) return; // keep the first touch
    window.localStorage.setItem(
      KEY,
      JSON.stringify({
        source,
        medium: clean(params.get("utm_medium")),
        campaign: clean(params.get("utm_campaign")),
        at: new Date().toISOString(),
      })
    );
  } catch {
    // Storage blocked: signups just fall back to the default source.
  }
}

/** "instagram/dec-test", or the fallback when the visitor came in untagged. */
export function signupSource(fallback) {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return fallback;
    const t = JSON.parse(raw);
    if (!t?.source) return fallback;
    return t.campaign ? `${t.source}/${t.campaign}` : t.source;
  } catch {
    return fallback;
  }
}

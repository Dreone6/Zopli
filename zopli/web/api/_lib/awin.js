/**
 * Awin helpers shared by the /go redirect and the programme sync.
 *
 * A store that has approved Zopli on Awin gets its links rewritten to an Awin
 * deep link (www.awin1.com/cread.php), which is how Awin tracks the sale. The
 * list of approved stores comes from the Awin Publisher API and is kept in the
 * awin_programmes table.
 */

const API = "https://api.awin.com";

export function keyHeaders(key) {
  return String(key).startsWith("eyJ") ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
}

/** "https://www.wempe.com/en-us" or {domain: "*.wempe.com"} -> "wempe.com" */
export function normalizeDomain(value) {
  const raw = typeof value === "string" ? value : value && (value.domain || value.url || "");
  if (!raw) return null;
  let host = String(raw).trim().toLowerCase();
  host = host.replace(/^[a-z]+:\/\//, "").split(/[/?#]/)[0].split(":")[0];
  host = host.replace(/^\*\./, "").replace(/^www\d*\./, "");
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) ? host : null;
}

export function programmeDomains(p) {
  const set = new Set();
  for (const d of Array.isArray(p.validDomains) ? p.validDomains : []) {
    const n = normalizeDomain(d);
    if (n) set.add(n);
  }
  for (const u of [p.displayUrl, p.clickThroughUrl && !/awin1\.com/i.test(p.clickThroughUrl) ? p.clickThroughUrl : null]) {
    const n = normalizeDomain(u);
    if (n) set.add(n);
  }
  return [...set];
}

/** The joined programme whose domain matches the link's host, if any. */
export function matchProgramme(hostname, programmes) {
  const host = normalizeDomain(hostname);
  if (!host) return null;
  let best = null;
  for (const p of programmes) {
    for (const d of p.domains || []) {
      if ((host === d || host.endsWith(`.${d}`)) && (!best || d.length > best.len)) best = { p, len: d.length };
    }
  }
  return best ? best.p : null;
}

export function awinDeepLink({ advertiserId, publisherId, url, clickref }) {
  const link = new URL("https://www.awin1.com/cread.php");
  link.searchParams.set("awinmid", String(advertiserId));
  link.searchParams.set("awinaffid", String(publisherId));
  if (clickref) link.searchParams.set("clickref", String(clickref).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 50));
  link.searchParams.set("ued", url);
  return link.toString();
}

/** Links that already carry a network's tracking: never wrap them again. */
export function isTrackedLink(hostname) {
  return /(^|\.)(awin1\.com|sovrn\.co|viglink\.com|anrdoezrs\.net|jdoqocy\.com|tkqlhce\.com|dpbolvw\.net|kqzyfj\.com|linksynergy\.com|click\.linksynergy\.com|sjv\.io|pxf\.io|avantlink\.com|shareasale\.com)$/i.test(
    hostname
  );
}

async function fetchProgrammes(publisherId, token, relationship) {
  const r = await fetch(`${API}/publishers/${publisherId}/programmes?relationship=${relationship}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
  });
  if (!r.ok) {
    const err = new Error(`Awin ${relationship} programmes: HTTP ${r.status}`);
    err.status = r.status;
    throw err;
  }
  const body = await r.json();
  return Array.isArray(body) ? body : [];
}

/**
 * Pull joined and pending programmes from Awin into awin_programmes. Rows not
 * returned this time (a store that left or suspended Zopli) become "lapsed",
 * so the redirect stops using them.
 */
export async function syncAwinProgrammes({ supabaseUrl, serviceKey, publisherId, token }) {
  const startedAt = new Date().toISOString();
  const lists = {};
  for (const rel of ["joined", "pending"]) lists[rel] = await fetchProgrammes(publisherId, token, rel);
  const rows = [];
  for (const rel of Object.keys(lists)) {
    for (const p of lists[rel]) {
      if (!p || !p.id) continue;
      rows.push({
        advertiser_id: p.id,
        name: String(p.name || `Advertiser ${p.id}`).slice(0, 200),
        display_url: p.displayUrl || null,
        domains: programmeDomains(p),
        relationship: rel,
        primary_region: (p.primaryRegion && (p.primaryRegion.countryCode || p.primaryRegion.name)) || null,
        currency: p.currencyCode || null,
        logo_url: p.logoUrl || null,
        synced_at: startedAt,
      });
    }
  }
  const h = { ...keyHeaders(serviceKey), "Content-Type": "application/json" };
  if (rows.length) {
    const up = await fetch(`${supabaseUrl}/rest/v1/awin_programmes?on_conflict=advertiser_id`, {
      method: "POST",
      headers: { ...h, Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(rows),
    });
    if (!up.ok) throw new Error(`Saving Awin programmes failed: HTTP ${up.status}`);
  }
  await fetch(`${supabaseUrl}/rest/v1/awin_programmes?synced_at=lt.${encodeURIComponent(startedAt)}&relationship=neq.lapsed`, {
    method: "PATCH",
    headers: { ...h, Prefer: "return=minimal" },
    body: JSON.stringify({ relationship: "lapsed" }),
  });
  return { joined: lists.joined.length, pending: lists.pending.length };
}

export async function recordSync(supabaseUrl, serviceKey, name, ok, detail) {
  await fetch(`${supabaseUrl}/rest/v1/integration_syncs?on_conflict=name`, {
    method: "POST",
    headers: { ...keyHeaders(serviceKey), "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ name, ok, detail, synced_at: new Date().toISOString() }),
  });
}

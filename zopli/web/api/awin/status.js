/**
 * GET /api/awin/status
 *
 * Syncs the list of Awin stores that have approved Zopli (at most every
 * 6 hours; Vercel Cron also calls it daily) and reports counts only. No names,
 * links or keys leave the server, so it is safe to call without a login.
 */
import { syncAwinProgrammes, recordSync, keyHeaders } from "../_lib/awin.js";

const MIN_GAP_MS = 6 * 60 * 60 * 1000;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const supabaseUrl = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publisherId = process.env.AWIN_PUBLISHER_ID;
  const token = process.env.AWIN_API_TOKEN;
  if (!supabaseUrl || !serviceKey || !publisherId || !token) {
    return res.status(200).json({ configured: false });
  }
  const h = keyHeaders(serviceKey);
  let last = null;
  try {
    const r = await fetch(`${supabaseUrl}/rest/v1/integration_syncs?name=eq.awin&select=synced_at,ok,detail&limit=1`, { headers: h });
    if (r.ok) last = (await r.json())[0] || null;
  } catch {
    last = null;
  }
  const fresh = last && last.ok && Date.now() - Date.parse(last.synced_at) < MIN_GAP_MS;
  if (fresh) return res.status(200).json({ configured: true, ok: true, ...last.detail, synced_at: last.synced_at, cached: true });

  try {
    const counts = await syncAwinProgrammes({ supabaseUrl, serviceKey, publisherId, token });
    await recordSync(supabaseUrl, serviceKey, "awin", true, counts);
    return res.status(200).json({ configured: true, ok: true, ...counts, synced_at: new Date().toISOString() });
  } catch (e) {
    const detail = { error: e.status === 401 || e.status === 403 ? "Awin rejected the API token" : String(e.message || e).slice(0, 200) };
    try {
      await recordSync(supabaseUrl, serviceKey, "awin", false, detail);
    } catch {
      // ignore
    }
    return res.status(200).json({ configured: true, ok: false, ...detail });
  }
}

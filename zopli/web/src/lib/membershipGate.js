import { supabase } from "./supabase";

// Paid membership opens once Zopli reaches this many confirmed subscribers.
// The live number comes from Supabase (public.membership_gate); this is only
// the fallback shown when the database cannot be reached.
export const DEFAULT_MEMBERSHIP_UNLOCK_AT = 500;

/**
 * Normalize the membership_gate() payload. Anything missing or malformed is
 * treated as locked ("unknown"), so the paid tier never opens by accident.
 */
export function interpretMembershipGate(raw) {
  const unlockAt =
    raw && Number.isFinite(Number(raw.unlock_at)) && Number(raw.unlock_at) > 0
      ? Number(raw.unlock_at)
      : DEFAULT_MEMBERSHIP_UNLOCK_AT;

  if (!raw || typeof raw !== "object" || !Number.isFinite(Number(raw.confirmed_subscribers))) {
    return { status: "unknown", unlocked: false, confirmed: null, unlockAt, remaining: null, progressPct: 0 };
  }

  const confirmed = Math.max(0, Math.floor(Number(raw.confirmed_subscribers)));
  const unlocked = raw.unlocked === true;
  return {
    status: unlocked ? "unlocked" : "locked",
    unlocked,
    confirmed,
    unlockAt,
    remaining: unlocked ? 0 : Math.max(0, unlockAt - confirmed),
    progressPct: unlocked ? 100 : Math.min(100, Math.round((confirmed / unlockAt) * 100)),
  };
}

export async function fetchMembershipGate() {
  if (!supabase) return interpretMembershipGate(null);
  try {
    const { data, error } = await supabase.rpc("membership_gate");
    return interpretMembershipGate(error ? null : data);
  } catch {
    return interpretMembershipGate(null);
  }
}

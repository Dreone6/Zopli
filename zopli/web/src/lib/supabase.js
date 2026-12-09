import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
// Publishable key (sb_publishable_...) replaces the legacy anon key, which Supabase retires at the end of 2026.
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || "";

/** Headers for raw REST calls with the public key. New sb_ keys are not JWTs, so they go in `apikey` only. */
export function publicKeyHeaders() {
  return supabaseAnonKey.startsWith("eyJ")
    ? { apikey: supabaseAnonKey, Authorization: `Bearer ${supabaseAnonKey}` }
    : { apikey: supabaseAnonKey };
}

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export async function signInWithGoogleOAuth() {
  if (!supabase) {
    return {
      ok: false,
      previewMode: true,
      message: "Preview sign-in activated. Add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in Vercel to enable live Google OAuth.",
    };
  }

  const redirectTo = `${window.location.origin}/portal`;
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });

  if (error) {
    return { ok: false, previewMode: false, message: error.message };
  }
  return { ok: true, previewMode: false };
}

export async function sendMagicLinkEmail(email) {
  if (!supabase) {
    return {
      ok: false,
      previewMode: true,
      message: "Signed into Member Portal (Preview Mode). Connect Supabase Auth in Vercel for live passwordless magic-link emails.",
    };
  }

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${window.location.origin}/portal`,
    },
  });

  if (error) {
    return { ok: false, previewMode: false, message: error.message };
  }
  return {
    ok: true,
    previewMode: false,
    message: `Magic sign-in link sent to ${email}. Check your inbox!`,
  };
}

export async function signOutOAuth() {
  if (supabase) {
    await supabase.auth.signOut();
  }
}

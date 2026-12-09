/**
 * Unified ZOPLI client state:
 * - Forgiving non-purchase Streak + free Sky-Blue Umbrella
 * - Optional Member Portal profile (Free vs. Founding Legacy) with unique anonymous SubID (`zpl_*`)
 * - Saved / Interested Queue, Passed Deals, Tracked Clicks / Verified Purchases & Lifetime Dollars Saved
 * - Supabase Auth (Google OAuth + Magic Link) + Beehiiv + Stripe API integration helpers
 */

import { publicKeyHeaders } from "./supabase";

const STORAGE_KEY = "zopli_state_v2";

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(isoA, isoB) {
  if (!isoA || !isoB) return 999;
  const a = new Date(`${isoA}T00:00:00Z`).getTime();
  const b = new Date(`${isoB}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

function generateSubId() {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let token = "zpl_";
  for (let i = 0; i < 8; i += 1) {
    token += chars[Math.floor(Math.random() * chars.length)];
  }
  return token;
}

const DEFAULT_STATE = {
  streakDays: 1,
  umbrellas: 1,
  lastActiveDate: null,
  unwrappedDates: {},
  instantOpenPref: false,
  umbrellaUsedNotice: false,

  // Member Profile (Zero login required to browse; optional OAuth / Email sign-in unlocks /portal & SubID sync)
  memberEmail: null,
  memberName: null,
  authProvider: null, // 'google' | 'magic_link' | 'email' | null
  memberSubId: null,
  memberTier: "free", // 'free' | 'founding_legacy'
  legacyBillingInterval: null, // 'annual_39' | 'monthly_499'
  stripeCustomerId: null,

  // Member Portal Activity Lists
  savedQueue: [],
  passedItems: [],
  shoppingActivity: [],

  verdicts: {},
  waitlistJoined: {},
  outboundClickCount: 0,
};

export function loadZopliState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_STATE, memberSubId: generateSubId() };
    }
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      memberSubId: parsed.memberSubId || generateSubId(),
    };
  } catch {
    return { ...DEFAULT_STATE, memberSubId: generateSubId() };
  }
}

export function saveZopliState(next) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function isUnwrappedToday(state) {
  return Boolean(state.instantOpenPref || state.unwrappedDates[todayKey()]);
}

export function recordDailyCheckIn(state, { unwrapped = false, verdict = null, drop = null } = {}) {
  const today = todayKey();
  const next = {
    ...state,
    unwrappedDates: { ...state.unwrappedDates },
    verdicts: { ...state.verdicts },
    passedItems: [...state.passedItems],
    umbrellaUsedNotice: false,
  };

  if (unwrapped) next.unwrappedDates[today] = true;

  if (verdict && drop) {
    next.verdicts[drop.id] = verdict;
    if (verdict === "pass" && !next.passedItems.some((i) => i.slug === drop.slug)) {
      next.passedItems.unshift({
        id: drop.id,
        slug: drop.slug,
        title: drop.title,
        brand: drop.brand,
        category: drop.category,
        price: drop.currentPrice,
        passedAt: today,
      });
    }
  }

  if (next.lastActiveDate !== today) {
    const gap = daysBetween(next.lastActiveDate, today);
    if (!next.lastActiveDate) {
      next.streakDays = 1;
    } else if (gap === 1) {
      next.streakDays += 1;
      if (next.streakDays % 7 === 0) next.umbrellas = Math.min(3, next.umbrellas + 1);
    } else if (gap === 2 && next.umbrellas > 0) {
      next.umbrellas -= 1;
      next.streakDays += 1;
      next.umbrellaUsedNotice = true;
    } else if (gap > 1) {
      next.streakDays = 1;
    }
    next.lastActiveDate = today;
  }

  return saveZopliState(next);
}

export function toggleSavedQueueItem(state, item) {
  const exists = state.savedQueue.some((x) => x.slug === item.slug);
  const savedQueue = exists
    ? state.savedQueue.filter((x) => x.slug !== item.slug)
    : [
        {
          id: item.id || item.slug,
          slug: item.slug,
          title: item.title,
          brand: item.brand,
          category: item.category,
          price: item.currentPrice ?? item.auditedDealPrice,
          typical90d: item.typical90dPrice,
          image: item.image,
          savedAt: todayKey(),
        },
        ...state.savedQueue,
      ];
  return saveZopliState({ ...state, savedQueue });
}

export function logBuyItNowClick(state, drop) {
  const existingIdx = state.shoppingActivity.findIndex((a) => a.slug === drop.slug);
  const entry = {
    id: drop.id,
    slug: drop.slug,
    title: drop.title,
    brand: drop.brand,
    merchantName: drop.merchantName,
    price: drop.currentPrice,
    typical90d: drop.typical90dPrice,
    savings: Math.max(0, Number(((drop.typical90dPrice ?? drop.listMsrp ?? drop.currentPrice) - drop.currentPrice).toFixed(2))),
    status: existingIdx >= 0 ? state.shoppingActivity[existingIdx].status : "clicked",
    subId: state.memberSubId,
    clickedAt: new Date().toLocaleString(),
  };

  const nextActivity =
    existingIdx >= 0
      ? state.shoppingActivity.map((item, idx) => (idx === existingIdx ? entry : item))
      : [entry, ...state.shoppingActivity];

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (supabaseUrl && supabaseKey) {
    fetch(`${supabaseUrl}/rest/v1/outbound_clicks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...publicKeyHeaders(),
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        drop_slug: drop.slug,
        merchant_name: drop.merchantName,
        affiliate_network: drop.affiliateNetwork,
        member_sub_id: state.memberSubId,
        cta_slot: "buy_it_now",
      }),
    }).catch(() => {});
  }

  return saveZopliState({
    ...state,
    outboundClickCount: (state.outboundClickCount || 0) + 1,
    shoppingActivity: nextActivity,
  });
}

export function markActivityPurchased(state, slug) {
  const shoppingActivity = state.shoppingActivity.map((item) =>
    item.slug === slug
      ? { ...item, status: item.status === "manual_bought" ? "clicked" : "manual_bought" }
      : item
  );
  return saveZopliState({ ...state, shoppingActivity });
}

export function buildCleanBuyUrl(drop, memberSubId) {
  // Amazon links are never cloaked: send shoppers straight to Amazon (tag already applied).
  if (drop.isAmazonMerchant) {
    try {
      const destination = new URL(drop.directMerchantUrl);
      return destination.protocol === "https:" ? destination.toString() : "#";
    } catch {
      return "#";
    }
  }
  // Until the publisher has an approved tracking link, send shoppers to the
  // actual product page. Never send a purchase button to a network signup page.
  if (!drop.outboundGoPath || !drop.affiliateNetwork) {
    try {
      const destination = new URL(drop.directMerchantUrl);
      return destination.protocol === "https:" && destination.pathname.startsWith("/products/")
        ? destination.toString()
        : "#";
    } catch {
      return "#";
    }
  }
  const isLocalDev =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
  if (isLocalDev) {
    const url = new URL(drop.directMerchantUrl);
    if (memberSubId) url.searchParams.set("subId1", memberSubId);
    return url.toString();
  }
  const suffix = memberSubId ? `?sub=${encodeURIComponent(memberSubId)}` : "";
  return `${drop.outboundGoPath}${suffix}`;
}

export async function submitSubscriberEmail(email, source = "homepage", extra = {}) {
  const clean = email.trim().toLowerCase();
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;
  const beehiivEndpoint = import.meta.env.VITE_BEEHIIV_FORM_ENDPOINT;

  const current = loadZopliState();

  if (supabaseUrl && supabaseKey) {
    try {
      await fetch(`${supabaseUrl}/rest/v1/subscribers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...publicKeyHeaders(),
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          email: clean,
          member_sub_id: current.memberSubId,
          source,
        }),
      });
    } catch {
      // Non-blocking
    }
  }

  if (beehiivEndpoint) {
    try {
      await fetch(beehiivEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: clean }),
      });
    } catch {
      // Non-blocking
    }
  }

  return saveZopliState({
    ...current,
    memberEmail: clean,
    memberName: extra.name || current.memberName,
    authProvider: extra.provider || current.authProvider || "email",
  });
}

export function signOutLocalMember(state) {
  return saveZopliState({
    ...state,
    memberEmail: null,
    memberName: null,
    authProvider: null,
  });
}

export async function startStripeLegacyCheckout({ email, interval = "annual" }) {
  try {
    const resp = await fetch("/api/stripe/create-checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, interval }),
    });
    if (resp.status === 403) {
      const data = await resp.json().catch(() => ({}));
      return {
        redirected: false,
        locked: true,
        message: data.message || "Membership is not open yet.",
      };
    }
    if (resp.ok) {
      const data = await resp.json();
      if (data.url) {
        window.location.href = data.url;
        return { redirected: true };
      }
      return { redirected: false, demoMode: true, message: data.message };
    }
  } catch {
    // Local Vite preview falls through cleanly into interactive demo activation
  }
  return {
    redirected: false,
    demoMode: true,
    message: "Preview Legacy Mode activated. Add STRIPE_SECRET_KEY in Vercel Environment Variables to launch live Stripe Checkout.",
  };
}

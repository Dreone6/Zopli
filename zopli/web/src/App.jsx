import { useCallback, useEffect, useState } from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import TodayPage from "./pages/TodayPage";
import ArchiveListPage from "./pages/ArchiveListPage";
import ArchiveDetailPage from "./pages/ArchiveDetailPage";
import MemberPortalPage from "./pages/MemberPortalPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import { BACKUP_FAILOVER_DROP, TODAYS_DROP } from "./data/dailyDrop";
import { findArchiveReviewBySlug } from "./data/archiveReviews";
import { supabase } from "./lib/supabase";
import { fetchMembershipGate, interpretMembershipGate } from "./lib/membershipGate";
import { fetchTodaysDrop } from "./lib/dailyDropSource";
import DailyApprovalPanel from "./components/DailyApprovalPanel";
import FirstDropSoon from "./components/FirstDropSoon";
import { AboutPage, FaqPage, ContactPage } from "./pages/InfoPages";
import {
  isUnwrappedToday,
  loadZopliState,
  logBuyItNowClick,
  markActivityPurchased,
  recordDailyCheckIn,
  saveZopliState,
  signOutLocalMember,
  toggleSavedQueueItem,
} from "./lib/storage";

/**
 * Bulletproof route resolver that works identically on:
 * - Vercel / Cloudflare production clean URLs (/admin, /portal, /archive, /archive/:slug)
 * - Hash routes (#/admin, #/portal, #/archive, #admin)
 * - Query param routes (?view=admin, ?view=portal, ?view=archive)
 * - Remote preview reverse proxies (even when hosted under /proxy/<port>/...)
 */
function normalizeRouteCandidate(raw) {
  if (!raw) return "/";
  let cleaned = String(raw).trim();
  if (cleaned.startsWith("#")) cleaned = cleaned.slice(1);
  if (!cleaned.startsWith("/")) cleaned = `/${cleaned}`;
  cleaned = cleaned.replace(/\/+$/, "") || "/";

  // Match suffix routes cleanly even behind reverse-proxy path prefixes
  if (/(^|\/)(admin|founder-preview)$/i.test(cleaned)) return "/admin";
  if (/(^|\/)portal$/i.test(cleaned)) return "/portal";
  if (/(^|\/)archive$/i.test(cleaned)) return "/archive";
  if (/(^|\/)(about|faq|contact)$/i.test(cleaned)) return `/${cleaned.match(/(about|faq|contact)$/i)[1].toLowerCase()}`;

  const archiveMatch = cleaned.match(/\/archive\/([^/?#]+)$/i);
  if (archiveMatch) return `/archive/${decodeURIComponent(archiveMatch[1])}`;

  return "/";
}

function resolveCurrentRoute() {
  if (typeof window === "undefined") return "/";

  // 1. Hash route takes top priority (never stripped by proxies or iframes)
  const rawHash = window.location.hash || "";
  // Ignore Supabase OAuth callback hash tokens (#access_token=...)
  if (rawHash && !rawHash.includes("access_token=") && !rawHash.includes("error_description=")) {
    const fromHash = normalizeRouteCandidate(rawHash);
    if (fromHash !== "/" || rawHash === "#/" || rawHash === "#") {
      return fromHash;
    }
  }

  // 2. Query parameter (?view=admin | ?view=portal | ?view=archive)
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get("view");
  if (viewParam) {
    return normalizeRouteCandidate(viewParam);
  }

  // 3. Pathname (supports both clean Vercel URLs and prefixed proxy paths)
  return normalizeRouteCandidate(window.location.pathname || "/");
}

function isReverseProxiedPath() {
  if (typeof window === "undefined") return false;
  return /^\/(proxy|preview|ports|devbox)\b/i.test(window.location.pathname || "");
}

// Right after a new subscriber confirms (they land on /?confirmed=1 signed in),
// ask the server for welcome email #1. The server sends it at most once.
function requestWelcomeEmail(session) {
  try {
    if (!session?.access_token) return;
    if (new URLSearchParams(window.location.search).get("confirmed") !== "1") return;
    if (window.sessionStorage.getItem("zopli_welcome_requested")) return;
    window.sessionStorage.setItem("zopli_welcome_requested", "1");
    fetch("/api/welcome", { method: "POST", headers: { Authorization: `Bearer ${session.access_token}` } }).catch(() => {});
  } catch {
    // Storage or network unavailable: the next morning email carries the welcome instead.
  }
}

export default function App() {
  const [path, setPath] = useState(resolveCurrentRoute);
  const [state, setState] = useState(loadZopliState);
  const [failoverActive, setFailoverActive] = useState(false);
  // Paid membership is locked (fail closed) until Supabase reports it open.
  const [membershipGate, setMembershipGate] = useState(() => interpretMembershipGate(null));

  // Today's drop comes from Supabase; the bundled drop is only a fallback.
  const [liveDrop, setLiveDrop] = useState(null);
  const [dropLoaded, setDropLoaded] = useState(false);

  // Sample drops exist only for local development. Production shows real drops only.
  const IS_DEV = import.meta.env.DEV;
  const activeDrop = IS_DEV ? (failoverActive ? BACKUP_FAILOVER_DROP : liveDrop || TODAYS_DROP) : liveDrop;
  const unwrapped = isUnwrappedToday(state);

  const navigate = useCallback((nextRaw) => {
    const nextPath = normalizeRouteCandidate(nextRaw);
    setPath(nextPath);

    try {
      const targetHash = `#${nextPath}`;
      if (isReverseProxiedPath()) {
        // Keep proxy pathname intact and route safely via hash
        if (window.location.hash !== targetHash) {
          window.location.hash = targetHash;
        }
      } else {
        // Clean URLs on localhost & Vercel production (remove stale ?view= param)
        window.history.pushState({ route: nextPath }, "", nextPath);
      }
    } catch {
      // Fallback safely if sandboxed iframe restricts history.pushState
      window.location.hash = `#${nextPath}`;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const syncRoute = () => setPath(resolveCurrentRoute());
    window.addEventListener("popstate", syncRoute);
    window.addEventListener("hashchange", syncRoute);
    return () => {
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener("hashchange", syncRoute);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchTodaysDrop().then((drop) => {
      if (cancelled) return;
      if (drop) setLiveDrop(drop);
      setDropLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchMembershipGate().then((gate) => {
      if (!cancelled) setMembershipGate(gate);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync live Supabase OAuth session (Google OAuth / Magic Link) when configured
  useEffect(() => {
    if (!supabase) return undefined;

    supabase.auth.getSession().then(({ data }) => {
      requestWelcomeEmail(data?.session);
      const user = data?.session?.user;
      if (user?.email) {
        setState((prev) =>
          saveZopliState({
            ...prev,
            memberEmail: user.email.toLowerCase(),
            memberName: user.user_metadata?.full_name || user.user_metadata?.name || prev.memberName,
            authProvider: user.app_metadata?.provider || "google",
          })
        );
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      requestWelcomeEmail(session);
      const user = session?.user;
      if (user?.email) {
        setState((prev) =>
          saveZopliState({
            ...prev,
            memberEmail: user.email.toLowerCase(),
            memberName: user.user_metadata?.full_name || user.user_metadata?.name || prev.memberName,
            authProvider: user.app_metadata?.provider || "google",
          })
        );
      }
    });

    return () => sub?.subscription?.unsubscribe();
  }, []);

  useEffect(() => {
    if (path === "/archive") {
      document.title = "Product Review Archive | ZOPLI";
    } else if (path.startsWith("/archive/")) {
      const slug = path.replace("/archive/", "").replace(/\/+$/, "");
      const review = findArchiveReviewBySlug(slug);
      document.title = review ? `${review.title} | ZOPLI` : "Archive Review | ZOPLI";
    } else if (path === "/portal") {
      document.title = "Member Portal | ZOPLI";
    } else if (path === "/admin") {
      document.title = "Founder Command Center | ZOPLI";
    } else if (path === "/about") {
      document.title = "About | Zopli";
    } else if (path === "/faq") {
      document.title = "Help and FAQ | Zopli";
    } else if (path === "/contact") {
      document.title = "Contact | Zopli";
    } else {
      document.title = "ZOPLI — One Day. One Deal. One Surprise.";
    }
  }, [path]);

  function handleUnwrap() {
    setState((prev) => recordDailyCheckIn(prev, { unwrapped: true, drop: activeDrop }));
  }

  function handleEnableInstantOpen() {
    setState((prev) => {
      const checked = recordDailyCheckIn(prev, { unwrapped: true, drop: activeDrop });
      return saveZopliState({ ...checked, instantOpenPref: true });
    });
  }

  function handleResetUnwrap() {
    setState((prev) => saveZopliState({ ...prev, unwrappedDates: {}, instantOpenPref: false }));
  }

  function handleVote(verdict) {
    setState((prev) => recordDailyCheckIn(prev, { verdict, drop: activeDrop }));
  }

  function handleSaveQueue(item) {
    setState((prev) => toggleSavedQueueItem(prev, item));
  }

  function handleBuyClick(drop) {
    setState((prev) => logBuyItNowClick(prev, drop));
  }

  function handleMarkBought(slug) {
    setState((prev) => markActivityPurchased(prev, slug));
  }

  function handleSignOut() {
    setState((prev) => signOutLocalMember(prev));
  }

  // Local development only: lets the portal preview a paid member without Stripe.
  // Never grants a tier in a deployed build.
  function handleSimulateLegacyUpgrade(interval) {
    if (!import.meta.env.DEV) return;
    setState((prev) =>
      saveZopliState({
        ...prev,
        memberTier: "founding_legacy",
        legacyBillingInterval: interval,
      })
    );
  }

  function handleJoinWaitlist(email) {
    setState((prev) =>
      saveZopliState({
        ...prev,
        waitlistJoined: { ...prev.waitlistJoined, [activeDrop.id]: email },
      })
    );
  }

  let view = null;
  if (path === "/admin" && !import.meta.env.DEV) {
    // Production founder view: only the daily approval queue, protected by
    // Supabase sign-in plus the admin email list checked inside the database.
    view = <DailyApprovalPanel membershipGate={membershipGate} />;
  } else if (path === "/portal" && !import.meta.env.DEV) {
    view = <section className="z-container"><h1>Coming soon</h1><p>Member accounts open soon. Shopping never requires an account.</p><button className="z-btn-orange" onClick={() => navigate("/")}>Back to today</button></section>;
  } else if (path === "/admin") {
    view = (
      <AdminDashboardPage
        failoverActive={failoverActive}
        onToggleFailover={() => setFailoverActive((v) => !v)}
        onResetUnwrap={handleResetUnwrap}
        outboundClicksLive={state.outboundClickCount || 0}
        membershipGate={membershipGate}
        navigate={navigate}
      />
    );
  } else if (path === "/portal") {
    view = (
      <MemberPortalPage
        state={state}
        onSignedIn={(updated) => setState(updated)}
        onSignOut={handleSignOut}
        onRemoveSaved={handleSaveQueue}
        onMarkBought={handleMarkBought}
        onSimulateLegacyUpgrade={handleSimulateLegacyUpgrade}
        membershipGate={membershipGate}
        navigate={navigate}
      />
    );
  } else if (!IS_DEV && (path === "/archive" || path.startsWith("/archive/"))) {
    view = (
      <div className="z-container z-anim-enter">
        <div className="z-page-hero">
          <span className="z-eyebrow">Archive</span>
          <h1 className="z-page-title">Past Drops</h1>
          <p className="z-page-sub">Every daily pick will be kept here once it has run, with its price at the time it was featured.</p>
        </div>
        <button className="z-btn-orange" onClick={() => navigate("/")}>Back to today</button>
      </div>
    );
  } else if (path === "/archive") {
    view = <ArchiveListPage navigate={navigate} savedQueue={state.savedQueue} onSaveQueue={handleSaveQueue} />;
  } else if (path.startsWith("/archive/")) {
    const slug = path.replace("/archive/", "").replace(/\/+$/, "");
    view = (
      <ArchiveDetailPage
        slug={slug}
        navigate={navigate}
        savedQueue={state.savedQueue}
        onSaveQueue={handleSaveQueue}
      />
    );
  } else if (path === "/about") {
    view = <AboutPage navigate={navigate} />;
  } else if (path === "/faq") {
    view = <FaqPage navigate={navigate} />;
  } else if (path === "/contact") {
    view = <ContactPage />;
  } else if (!activeDrop) {
    view = (
      <FirstDropSoon
        loading={!dropLoaded}
        subscribedEmail={state.memberEmail}
        onSubscribed={(updated) => setState(updated)}
        navigate={navigate}
      />
    );
  } else {
    view = (
      <TodayPage
        drop={activeDrop}
        failoverActive={failoverActive}
        unwrapped={unwrapped}
        state={state}
        onUnwrap={handleUnwrap}
        onEnableInstantOpen={handleEnableInstantOpen}
        onVote={handleVote}
        onSaveQueue={handleSaveQueue}
        onBuyClick={handleBuyClick}
        onSubscribed={(updated) => setState(updated)}
        onJoinWaitlist={() => {}}
        membershipGate={membershipGate}
        navigate={navigate}
      />
    );
  }

  return (
    <div className="z-app">
      {IS_DEV && (
        <div role="status" style={{ background: "#FFF3CD", color: "#4A3100", padding: "10px 16px", textAlign: "center", fontWeight: 700 }}>
          LOCAL DEVELOPMENT: sample products, prices and statistics.
        </div>
      )}
      <Header
        currentPath={path}
        navigate={navigate}
        streakDays={state.streakDays}
        umbrellas={state.umbrellas}
        umbrellaUsedNotice={state.umbrellaUsedNotice}
        memberTier={state.memberTier}
        savedCount={state.savedQueue.length}
      />
      <main className="z-main" key={path}>
        {view}
      </main>
      <Footer navigate={navigate} />
    </div>
  );
}

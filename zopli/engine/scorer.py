"""ZOPLI Two-Stage Daily Deal Scoring Engine.

Stage 1: Non-negotiable Binary Quality Gate. New items only (founder rule,
         December 9, 2026): no pre-owned, no refurbished. Quality comes from
         reviews (rating >= 4.0, reviews >= 100), a brand-authorized retailer,
         or an independent retailer with a disclosure note. Price: >= 20% below
         the 90-day typical price, or >= 30% below original retail.
         Also in stock, no Restricted coupon, no systemic defect flags.
         High commission can NEVER override Stage 1.

Stage 2: 100-Point Composite Z_score balancing subscriber value & bottom-line EPV,
         with a -8 pt soft consecutive-category penalty (never hard-blocking a >=90 gem).

Price strategy: everyday drops favor the $150-$1,000 sweet spot (soft penalty
outside it, hard cap at $2,000). One weekday is the Showpiece: an item worth
$1,000+ at full price, at least 50% off. It falls back to an everyday pick if
none qualify.
"""

from __future__ import annotations

import math
from datetime import date
from pathlib import Path
from typing import Any

import yaml

from models import CandidateDeal, GateResult, ScoredDeal


def load_config(config_path: Path | None = None) -> dict[str, Any]:
    path = config_path or Path(__file__).parent / "config.yaml"
    with path.open("r", encoding="utf-8") as fh:
        return yaml.safe_load(fh)


EXPECTED_CONDITION = {
    "authorized_retailer": "new",
    "authenticated_resale": "pre_owned_authenticated",
    "certified_refurbished": "certified_refurbished",
    "independent_retailer": "new",
}

BASIS_QUALITY_SCORE = {
    "authorized_retailer": 82.0,
    "authenticated_resale": 76.0,
    "certified_refurbished": 70.0,
    "independent_retailer": 66.0,
}


DROP_TYPES = ("everyday", "showpiece")
WEEKDAYS = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")


def drop_type_for(day: date, cfg: dict[str, Any]) -> str:
    """The configured showpiece weekday gets a showpiece drop; every other day is everyday."""
    weekday = str(cfg.get("price_strategy", {}).get("showpiece", {}).get("weekday", "")).strip().lower()
    return "showpiece" if weekday in WEEKDAYS and WEEKDAYS[day.weekday()] == weekday else "everyday"


def price_slot_fit(candidate: CandidateDeal, cfg: dict[str, Any], drop_type: str) -> tuple[bool, float]:
    """Return (price fits today's slot, soft penalty). Without a price_strategy, everything fits."""
    if drop_type not in DROP_TYPES:
        raise ValueError(f"Unknown drop type '{drop_type}'")
    band = cfg.get("price_strategy", {}).get(drop_type)
    if not band:
        return True, 0.0
    price = candidate.landed_price
    fits = float(band.get("min_usd", 0.0)) <= price <= float(band.get("max_usd", math.inf))
    if drop_type == "showpiece":
        fits = (
            fits
            and candidate.typical_90d_price >= float(band.get("min_reference_usd", 0.0))
            and candidate.discount_vs_90d_pct >= float(band.get("min_discount_pct", 0.0))
        )
    penalty = 0.0
    if drop_type == "everyday" and "sweet_spot_min_usd" in band and "sweet_spot_max_usd" in band:
        if not (float(band["sweet_spot_min_usd"]) <= price <= float(band["sweet_spot_max_usd"])):
            penalty = float(band.get("off_sweet_spot_penalty", 0.0))
    return fits, penalty


def merchant_profile(merchant_name: str, cfg: dict[str, Any]) -> dict[str, Any] | None:
    """Look up a retailer in config.yaml luxury_merchants (case-insensitive, by name or alias)."""
    target = (merchant_name or "").strip().lower()
    for entry in cfg.get("luxury_merchants", []):
        names = [entry["name"], *entry.get("aliases", [])]
        if any(target == n.lower() for n in names):
            return entry
    return None


def apply_merchant_profile(candidate: CandidateDeal, cfg: dict[str, Any]) -> CandidateDeal:
    """For feed items without ratings, take the quality basis from the retailer's config entry."""
    profile = merchant_profile(candidate.merchant_name, cfg)
    if not profile or (candidate.rating >= cfg["quality_gate"]["min_rating"] and candidate.review_count >= cfg["quality_gate"]["min_review_count"]):
        return candidate
    candidate.quality_basis = profile["quality_basis"]
    candidate.item_condition = EXPECTED_CONDITION[profile["quality_basis"]]
    if candidate.item_condition != "new":
        candidate.price_basis = "new_retail"
    if profile.get("disclosure") and not candidate.quality_note:
        candidate.quality_note = profile["disclosure"]
    return candidate


def watchlist_match(candidate: CandidateDeal, cfg: dict[str, Any]) -> str:
    """Name of the hot-seller watchlist item this candidate is, or "".

    Curated items match when every word of one of their match phrases is in
    the title or brand. Anything reviewed at least auto_hot_min_reviews times
    at auto_hot_min_rating or better counts as a proven seller too.
    """
    wl = cfg.get("hot_watchlist") or {}
    text = f"{candidate.brand} {candidate.title}".lower()
    for item in wl.get("items", []):
        for phrase in item.get("match", []):
            if all(word in text for word in phrase.lower().split()):
                return item["name"]
    min_reviews = int(wl.get("auto_hot_min_reviews", 0) or 0)
    if min_reviews and candidate.review_count >= min_reviews and candidate.rating >= float(wl.get("auto_hot_min_rating", 5.0)):
        return "Proven seller (reviews)"
    return ""


def watchlist_bonus(candidate: CandidateDeal, cfg: dict[str, Any], match: str) -> float:
    """Points a watchlist hit earns: bonus_points at min_discount_pct off, prime_bonus_points at prime_discount_pct."""
    if not match:
        return 0.0
    wl = cfg.get("hot_watchlist") or {}
    pct = candidate.discount_vs_90d_pct
    if pct >= float(wl.get("prime_discount_pct", 30.0)):
        return float(wl.get("prime_bonus_points", 0.0))
    if pct >= float(wl.get("min_discount_pct", 20.0)):
        return float(wl.get("bonus_points", 0.0))
    return 0.0


def evaluate_stage1_gate(candidate: CandidateDeal, cfg: dict[str, Any]) -> GateResult:
    """Run hard eligibility rules protecting ZOPLI subscribers from low-quality or fake deals."""
    gate = cfg["quality_gate"]
    reasons: list[str] = []

    if gate.get("new_items_only") and candidate.item_condition != "new":
        reasons.append("New items only: Zopli does not feature pre-owned or refurbished goods")

    basis = candidate.quality_basis
    if basis == "reviews":
        if candidate.rating < gate["min_rating"]:
            reasons.append(f"Rating {candidate.rating:.1f} below hard floor {gate['min_rating']:.1f}")
        if candidate.review_count < gate["min_review_count"]:
            reasons.append(f"Reviews ({candidate.review_count}) below hard floor {gate['min_review_count']}")
    elif basis not in EXPECTED_CONDITION:
        reasons.append(f"Unknown quality basis '{basis}'")
    else:
        listed = merchant_profile(candidate.merchant_name, cfg)
        if not listed or listed.get("quality_basis") != basis:
            reasons.append(f"{candidate.merchant_name} is not listed as {basis.replace('_', ' ')} in config.yaml")
        if candidate.item_condition != EXPECTED_CONDITION[basis]:
            reasons.append(f"Condition '{candidate.item_condition}' does not match {basis.replace('_', ' ')}")
        if basis == "independent_retailer" and len(candidate.quality_note.strip()) < 20:
            reasons.append("Independent retailer needs a disclosure note (not an authorized dealer, whose warranty)")
        if candidate.rating and candidate.rating < gate["min_rating"]:
            reasons.append(f"Rating {candidate.rating:.1f} below hard floor {gate['min_rating']:.1f}")

    if candidate.item_condition != "new" and candidate.price_basis != "new_retail":
        reasons.append("Pre-owned and refurbished items must be priced against retail when new")
    min_discount = (
        gate["min_discount_vs_new_retail_pct"] if candidate.price_basis == "new_retail" else gate["min_discount_vs_90d_pct"]
    )
    big_ticket = float(gate.get("big_ticket_over_usd", math.inf))
    if candidate.landed_price > big_ticket:
        min_discount = max(min_discount, float(gate.get("big_ticket_min_discount_pct", 0.0)))
    if candidate.discount_vs_90d_pct < min_discount:
        if candidate.price_basis == "new_retail":
            reference = "original retail" if candidate.item_condition == "new" else "retail when new"
        else:
            reference = "90d median"
        reasons.append(
            f"Real discount vs {reference} ({candidate.discount_vs_90d_pct:.1f}%) below {min_discount:.1f}%"
        )

    if gate["require_in_stock"] and not candidate.in_stock:
        reasons.append("Product is currently out of stock or backordered")

    if candidate.merchant_trust_score < gate["min_merchant_trust_score"]:
        reasons.append(f"Merchant trust score ({candidate.merchant_trust_score:.2f}) below threshold")

    if candidate.durability_defect_flag:
        reasons.append(f"Systemic durability/defect flag: {candidate.defect_notes or 'flagged in owner reviews'}")

    if gate["block_restricted_coupons"] and candidate.coupon_type.lower() == "restricted":
        reasons.append("AvantLink/Network Restricted coupon voids publisher commission")

    if candidate.estimated_return_rate > gate["max_estimated_return_rate"]:
        reasons.append(
            f"Estimated return rate ({candidate.estimated_return_rate*100:.1f}%) exceeds {gate['max_estimated_return_rate']*100:.1f}% cap"
        )

    if not (gate["min_price_usd"] <= candidate.landed_price <= gate["max_price_usd"]):
        reasons.append(
            f"Landed price (${candidate.landed_price:.2f}) outside target band (${gate['min_price_usd']:.0f}-${gate['max_price_usd']:.0f})"
        )

    return GateResult(passed=len(reasons) == 0, rejection_reasons=reasons)


def compute_epv(candidate: CandidateDeal, cfg: dict[str, Any]) -> float:
    """Calculate expected net affiliate earnings per qualified visitor (USD)."""
    epv_cfg = cfg["epv_model"]
    realization = (1.0 - epv_cfg["attribution_loss_rate"]) * (1.0 - candidate.estimated_return_rate)
    return (
        epv_cfg["estimated_outbound_ctr"]
        * epv_cfg["estimated_merchant_cr"]
        * candidate.current_price
        * candidate.commission_rate
        * realization
    )


def score_candidate(
    candidate: CandidateDeal,
    cfg: dict[str, Any],
    recent_categories: list[str] | None = None,
    drop_type: str = "everyday",
) -> ScoredDeal:
    """Evaluate Stage 1 Gate and Stage 2 100-point Z_score with soft variety and price-fit penalties."""
    gate = evaluate_stage1_gate(candidate, cfg)
    epv_usd = compute_epv(candidate, cfg)
    fits_slot, price_fit_penalty = price_slot_fit(candidate, cfg, drop_type)
    hot = watchlist_match(candidate, cfg)

    if not gate.passed:
        return ScoredDeal(
            candidate=candidate,
            gate=gate,
            base_z_score=0.0,
            variety_penalty=0.0,
            final_z_score=0.0,
            expected_epv_usd=epv_usd,
            component_scores={},
            price_fit_penalty=price_fit_penalty,
            fits_slot=fits_slot,
            watchlist_match=hot,
        )

    weights = cfg["scoring_weights"]

    # 1. Price Advantage (25%): 40%+ verified discount vs 90d median = 100 pts
    v_price = min(100.0, max(0.0, candidate.discount_vs_90d_pct * 2.5))

    # 2. Quality & Review Depth (20%): 4.0★ baseline (55 pts) -> 4.9★+ (90 pts) + up to 10 pts review-volume bonus.
    #    Without reviews, the retailer basis sets the score (authorized > resale > refurbished > independent).
    star_norm = min(1.0, max(0.0, (candidate.rating - 4.0) / 0.9))
    if candidate.quality_basis == "reviews":
        volume_bonus = min(10.0, math.log10(max(100, candidate.review_count) / 100.0) * 6.5)
        q_cred = min(100.0, 55.0 + (star_norm * 35.0) + volume_bonus)
    else:
        q_cred = min(100.0, BASIS_QUALITY_SCORE.get(candidate.quality_basis, 60.0) + star_norm * 10.0)

    # 3. Purchase Demand & Search Momentum (20%)
    d_momentum = min(100.0, max(0.0, 0.5 * candidate.search_momentum_score + 0.5 * candidate.sales_rank_velocity_score))

    # 4. Expected Affiliate Earnings per Visitor (15%): benchmark $0.30 EPV = 100 pts
    e_epv = min(100.0, (epv_usd / cfg["epv_model"]["benchmark_epv_usd"]) * 100.0)

    # 5. Attention, Usefulness & Shareability (10%)
    s_viral = min(100.0, max(0.0, candidate.attention_shareability_score))

    # 6. Return & Stock Safety (10%)
    return_safety = max(0.0, 100.0 - (candidate.estimated_return_rate * 500.0))
    r_safety = min(100.0, 0.5 * return_safety + 0.5 * candidate.stock_depth_score)

    components = {
        "price_advantage": v_price,
        "quality_credibility": q_cred,
        "demand_momentum": d_momentum,
        "expected_epv": e_epv,
        "attention_shareability": s_viral,
        "return_stock_safety": r_safety,
    }

    base_z = (
        weights["price_advantage"] * v_price
        + weights["quality_credibility"] * q_cred
        + weights["demand_momentum"] * d_momentum
        + weights["expected_epv"] * e_epv
        + weights["attention_shareability"] * s_viral
        + weights["return_stock_safety"] * r_safety
    )

    # Dollars-saved bonus: up to savings_bonus_max_points for saving
    # savings_bonus_full_usd or more (entry-level luxury: "save $1,000 on that bag").
    full_savings = float(cfg.get("savings_bonus_full_usd", 0.0))
    saved_usd = max(0.0, candidate.typical_90d_price - candidate.landed_price)
    savings_bonus = (
        min(1.0, saved_usd / full_savings) * float(cfg.get("savings_bonus_max_points", 0.0)) if full_savings > 0 else 0.0
    )
    components["savings_bonus"] = savings_bonus
    # Hot-seller watchlist: a proven best seller at 20%+ off jumps the queue.
    hot_bonus = watchlist_bonus(candidate, cfg, hot)
    components["hot_watchlist_bonus"] = hot_bonus
    base_z = min(100.0, base_z + savings_bonus + hot_bonus)

    # Soft Category Variety Penalty (never hard-blocks a >=90 score anomaly!)
    variety_penalty = 0.0
    history = recent_categories or []
    if history and history[0] == candidate.category:
        variety_penalty += float(cfg["variety_guardrails"]["consecutive_category_penalty"])
    if history[:7].count(candidate.category) >= 2:
        variety_penalty += float(cfg["variety_guardrails"]["twice_in_7_days_penalty"])

    final_z = max(0.0, base_z - variety_penalty - price_fit_penalty)

    return ScoredDeal(
        candidate=candidate,
        gate=gate,
        base_z_score=base_z,
        variety_penalty=variety_penalty,
        final_z_score=final_z,
        expected_epv_usd=epv_usd,
        component_scores=components,
        price_fit_penalty=price_fit_penalty,
        fits_slot=fits_slot,
        watchlist_match=hot,
    )


def watchlist_report(scored: list[ScoredDeal], cfg: dict[str, Any]) -> list[dict[str, Any]]:
    """Where each curated watchlist item stands this run: ready (passed the gate at
    20%+ off), close (found, not deep enough yet), or not seen."""
    wl = cfg.get("hot_watchlist") or {}
    min_pct = float(wl.get("min_discount_pct", 20.0))
    rows = []
    for item in wl.get("items", []):
        hits = [s for s in scored if s.watchlist_match == item["name"]]
        if not hits:
            rows.append({"name": item["name"], "status": "not seen", "best_discount_pct": None})
            continue
        best = max(hits, key=lambda s: s.candidate.discount_vs_90d_pct)
        ready = [s for s in hits if s.gate.passed and s.candidate.discount_vs_90d_pct >= min_pct]
        pick = max(ready, key=lambda s: s.final_z_score) if ready else best
        rows.append({
            "name": item["name"],
            "status": "ready" if ready else "close",
            "best_discount_pct": round(pick.candidate.discount_vs_90d_pct, 1),
            "price": pick.candidate.landed_price,
            "merchant": pick.candidate.merchant_name,
            "title": pick.candidate.title,
        })
    order = {"ready": 0, "close": 1, "not seen": 2}
    return sorted(rows, key=lambda r: (order[r["status"]], -(r["best_discount_pct"] or 0)))


def rank_daily_shortlist(
    candidates: list[CandidateDeal],
    cfg: dict[str, Any] | None = None,
    recent_categories: list[str] | None = None,
    top_n: int = 3,
    drop_type: str = "everyday",
) -> dict[str, Any]:
    """Score all candidates, build the Transparency Rejection Receipt, and return Top N finalists.

    Gate-passing items whose price does not fit today's slot are held, not
    rejected: a $4,000 watch waits for the Showpiece. If a showpiece day has
    no eligible item, the day falls back to an everyday ranking.
    """
    config = cfg or load_config()
    scored = [
        score_candidate(c, config, recent_categories=recent_categories, drop_type=drop_type) for c in candidates
    ]

    passed = [s for s in scored if s.gate.passed]
    rejected = [s for s in scored if not s.gate.passed]
    eligible = [s for s in passed if s.fits_slot]

    if drop_type == "showpiece" and not eligible:
        fallback = rank_daily_shortlist(
            candidates, cfg=config, recent_categories=recent_categories, top_n=top_n, drop_type="everyday"
        )
        fallback["showpiece_fallback"] = True
        return fallback

    eligible.sort(key=lambda s: s.final_z_score, reverse=True)

    # Aggregate rejection receipt counts for the public BS-Detector transparency strip
    receipt_counts = {
        "scanned_total": len(candidates),
        "rejected_fake_or_weak_discount": 0,
        "rejected_quality_or_reviews": 0,
        "rejected_restricted_or_stock": 0,
        "passed_hard_gate": len(passed),
        "held_for_other_slot": len(passed) - len(eligible),
    }

    for item in rejected:
        joined = " | ".join(item.gate.rejection_reasons).lower()
        if "rating" in joined or "reviews" in joined or "durability" in joined:
            receipt_counts["rejected_quality_or_reviews"] += 1
        elif "discount" in joined:
            receipt_counts["rejected_fake_or_weak_discount"] += 1
        else:
            receipt_counts["rejected_restricted_or_stock"] += 1

    return {
        "drop_type": drop_type,
        "showpiece_fallback": False,
        "rejection_receipt": receipt_counts,
        "top_finalists": [s.to_summary_dict() for s in eligible[:top_n]],
        "all_passed_count": len(passed),
        "eligible_today_count": len(eligible),
        "rejected_sample": [s.to_summary_dict() for s in rejected[:10]],
        "hot_watchlist": watchlist_report(scored, config),
    }

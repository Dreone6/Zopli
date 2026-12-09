"""Typed domain models for the ZOPLI AI deal-discovery and verification engine."""

from __future__ import annotations

from dataclasses import dataclass, field, asdict
from typing import Any


@dataclass
class CandidateDeal:
    """Normalized product deal ingested from AvantLink, Impact, Awin, or Shopify feeds."""

    sku: str
    title: str
    brand: str
    category: str
    merchant_name: str
    affiliate_network: str
    product_url: str
    affiliate_url: str
    image_url: str

    # Verified Pricing & History
    current_price: float
    shipping_cost: float
    typical_90d_price: float
    list_msrp: float
    msrp_days_held_180d: int = 0
    price_history_90d: list[dict[str, Any]] = field(default_factory=list)

    # Quality & Review Gate Inputs (Hard floor: rating >= 4.0, review_count >= 100)
    rating: float = 0.0
    review_count: int = 0

    # Luxury quality basis. "reviews" uses the rating floor above; the others
    # stand in for it when a product has no ratings (designer and pre-owned
    # pieces): authorized_retailer | authenticated_resale |
    # certified_refurbished | independent_retailer (needs quality_note).
    quality_basis: str = "reviews"
    item_condition: str = "new"  # new | pre_owned_authenticated | certified_refurbished
    quality_note: str = ""
    # typical_90d: typical_90d_price is the 90-day typical price.
    # new_retail: typical_90d_price holds the retail price when new (pre-owned, refurbished).
    price_basis: str = "typical_90d"
    durability_defect_flag: bool = False
    defect_notes: str = ""

    # Commercial & Affiliate Compliance Inputs
    commission_rate: float = 0.05  # e.g., 0.08 = 8%
    estimated_return_rate: float = 0.05
    merchant_trust_score: float = 0.90
    in_stock: bool = True
    stock_depth_score: float = 85.0  # 0-100 stability score
    promo_code: str | None = None
    # AvantLink AffiliateMerchantDiscounts categories: None | Exclusive | Qualified | Public | Restricted
    coupon_type: str = "None"
    merchant_sale_type: str = "ongoing_clearance"  # verified_24h_flash | ongoing_clearance

    # Demand & Editorial Signals (0-100 normalized)
    search_momentum_score: float = 70.0
    sales_rank_velocity_score: float = 70.0
    attention_shareability_score: float = 75.0

    @property
    def landed_price(self) -> float:
        return round(self.current_price + self.shipping_cost, 2)

    @property
    def discount_vs_90d_pct(self) -> float:
        if self.typical_90d_price <= 0:
            return 0.0
        return round(((self.typical_90d_price - self.landed_price) / self.typical_90d_price) * 100.0, 2)

    @property
    def is_fake_msrp(self) -> bool:
        """True if list MSRP is inflated >15% above typical 90d street price and held <27 days (<15% of 180d)."""
        return (
            self.list_msrp > self.typical_90d_price * 1.15
            and self.msrp_days_held_180d < 27
        )


@dataclass
class GateResult:
    """Binary Stage 1 hard-gate outcome."""

    passed: bool
    rejection_reasons: list[str] = field(default_factory=list)


@dataclass
class ScoredDeal:
    """Candidate evaluated through Stage 1 Gate and Stage 2 Z_score composite."""

    candidate: CandidateDeal
    gate: GateResult
    base_z_score: float
    variety_penalty: float
    final_z_score: float
    expected_epv_usd: float
    component_scores: dict[str, float] = field(default_factory=dict)
    # Price strategy: soft points off outside the everyday sweet spot, and
    # whether the price fits today's slot (everyday or showpiece) at all.
    price_fit_penalty: float = 0.0
    fits_slot: bool = True
    # Hot-seller watchlist item this deal matched, or "" (see hot_watchlist).
    watchlist_match: str = ""

    def to_summary_dict(self) -> dict[str, Any]:
        return {
            "sku": self.candidate.sku,
            "title": self.candidate.title,
            "brand": self.candidate.brand,
            "category": self.candidate.category,
            "merchant_name": self.candidate.merchant_name,
            "affiliate_network": self.candidate.affiliate_network,
            "landed_price": self.candidate.landed_price,
            "typical_90d_price": self.candidate.typical_90d_price,
            "list_msrp": self.candidate.list_msrp,
            "discount_vs_90d_pct": self.candidate.discount_vs_90d_pct,
            "is_fake_msrp": self.candidate.is_fake_msrp,
            "rating": self.candidate.rating if self.candidate.rating > 0 else None,
            "review_count": self.candidate.review_count if self.candidate.review_count > 0 else None,
            "quality_basis": self.candidate.quality_basis,
            "item_condition": self.candidate.item_condition,
            "quality_note": self.candidate.quality_note or None,
            "price_basis": self.candidate.price_basis,
            "image_url": self.candidate.image_url,
            "commission_rate": self.candidate.commission_rate,
            "coupon_type": self.candidate.coupon_type,
            "passed_gate": self.gate.passed,
            "rejection_reasons": self.gate.rejection_reasons,
            "base_z_score": round(self.base_z_score, 2),
            "variety_penalty": round(self.variety_penalty, 2),
            "price_fit_penalty": round(self.price_fit_penalty, 2),
            "fits_slot": self.fits_slot,
            "watchlist_match": self.watchlist_match or None,
            "final_z_score": round(self.final_z_score, 2),
            "expected_epv_usd": round(self.expected_epv_usd, 4),
            "component_scores": {k: round(v, 2) for k, v in self.component_scores.items()},
            "affiliate_url": self.candidate.affiliate_url,
        }


@dataclass
class WatchdogCheck:
    """Live pre-publication / 2-hour verification check result."""

    sku: str
    url: str
    ok: bool
    http_status: int | None
    affiliate_param_verified: bool
    in_stock: bool
    approved_price: float
    observed_price: float | None
    price_drift_pct: float | None
    trigger_failover: bool
    reason: str
    checked_at_utc: str

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

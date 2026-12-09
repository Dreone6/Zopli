"""ZOPLI Daily Discovery & Ranking CLI Orchestrator ($0/mo GitHub Actions Runner).

Usage:
  python3 run_daily_pipeline.py --demo
  python3 run_daily_pipeline.py --live --last-category "Watches & Jewelry"
  python3 run_daily_pipeline.py --live --drop-date 2026-12-11   # a Friday: Showpiece

The drop date defaults to tomorrow (New York time). Its weekday decides the
slot: the showpiece weekday in config.yaml gets a $1,000+ grail, every other
day an everyday pick that favors the $150-$1,000 sweet spot.
"""

from __future__ import annotations

import argparse
import json
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from connectors.avantlink import AvantLinkConnector
from connectors.impact import ImpactConnector
from connectors.shopify_public import scan_shopify_store
from models import CandidateDeal
from scorer import DROP_TYPES, apply_merchant_profile, drop_type_for, load_config, rank_daily_shortlist


def build_demo_candidates() -> list[CandidateDeal]:
    """Representative 8-candidate audit batch demonstrating Stage 1 rejections & Stage 2 ranking."""
    return [
        CandidateDeal(
            sku="UGREEN-NEXODE-25K-200W",
            title="UGREEN Nexode 25,000mAh 200W Smart-Display Power Bank",
            brand="UGREEN",
            category="Smart Tech & Charging",
            merchant_name="UGREEN Official",
            affiliate_network="UGREEN Direct",
            product_url="https://www.ugreen.com/products/nexode-power-bank-25000mah-200w",
            affiliate_url="https://www.ugreen.com/products/nexode-power-bank-25000mah-200w?ref=zopli",
            image_url="/images/powerbank.jpg",
            current_price=94.99,
            shipping_cost=0.0,
            typical_90d_price=139.99,
            list_msrp=159.99,
            msrp_days_held_180d=14,
            rating=4.7,
            review_count=1840,
            commission_rate=0.12,
            estimated_return_rate=0.035,
            merchant_trust_score=0.95,
            in_stock=True,
            stock_depth_score=92.0,
            search_momentum_score=89.0,
            sales_rank_velocity_score=86.0,
            attention_shareability_score=88.0,
        ),
        CandidateDeal(
            sku="STAUB-55QT-COCOTTE-GREN",
            title="Staub 5.5-Qt Cast Iron Round Cocotte (Visual Imperfections)",
            brand="Staub / ZWILLING",
            category="Kitchen & Coffee",
            merchant_name="ZWILLING Official",
            affiliate_network="CJ Affiliate",
            product_url="https://www.zwilling.com/us/staub-cast-iron-5.5-qt-round-cocotte/",
            affiliate_url="https://www.zwilling.com/us/staub-cast-iron-5.5-qt-round-cocotte/?utm_source=zopli",
            image_url="/images/cocotte.jpg",
            current_price=189.99,
            shipping_cost=0.0,
            typical_90d_price=329.99,
            list_msrp=399.99,
            msrp_days_held_180d=22,
            rating=4.9,
            review_count=3240,
            commission_rate=0.06,
            estimated_return_rate=0.03,
            merchant_trust_score=0.97,
            in_stock=True,
            stock_depth_score=82.0,
            search_momentum_score=84.0,
            sales_rank_velocity_score=81.0,
            attention_shareability_score=90.0,
        ),
        CandidateDeal(
            sku="ALPAKA-BRAVO-SLING-MAX",
            title="ALPAKA Bravo Sling Max V2 Weatherproof Tech Bag",
            brand="ALPAKA",
            category="EDC & Multi-Tools",
            merchant_name="ALPAKA Gear",
            affiliate_network="AvantLink",
            product_url="https://alpakagear.com/products/bravo-sling-max-v2",
            affiliate_url="https://www.avantlink.com/click.php?tt=cl&mi=19369&url=bravo-sling-max-v2",
            image_url="/images/edc-sling.jpg",
            current_price=89.00,
            shipping_cost=0.0,
            typical_90d_price=129.00,
            list_msrp=139.00,
            msrp_days_held_180d=45,
            rating=4.7,
            review_count=612,
            commission_rate=0.08,
            estimated_return_rate=0.03,
            merchant_trust_score=0.94,
            in_stock=True,
            stock_depth_score=88.0,
            search_momentum_score=80.0,
            sales_rank_velocity_score=79.0,
            attention_shareability_score=85.0,
        ),
        CandidateDeal(
            sku="ECOFLOW-RIVER-2-PRO",
            title="EcoFlow RIVER 2 Pro Portable Power Station (768Wh)",
            brand="EcoFlow",
            category="Outdoor & Travel",
            merchant_name="EcoFlow Official",
            affiliate_network="AvantLink",
            product_url="https://us.ecoflow.com/products/river-2-pro-portable-power-station",
            affiliate_url="https://www.avantlink.com/click.php?tt=cl&mi=32645&url=river-2-pro",
            image_url="/images/outdoor-pack.jpg",
            current_price=369.00,
            shipping_cost=0.0,
            typical_90d_price=529.00,
            list_msrp=599.00,
            msrp_days_held_180d=38,
            rating=4.6,
            review_count=1420,
            commission_rate=0.05,
            estimated_return_rate=0.04,
            merchant_trust_score=0.93,
            in_stock=True,
            stock_depth_score=85.0,
            search_momentum_score=85.0,
            sales_rank_velocity_score=82.0,
            attention_shareability_score=80.0,
        ),
        # Deliberate Stage 1 Rejections (proving subscriber protection!)
        CandidateDeal(
            sku="GENERIC-VIRAL-LAMP-01",
            title="Viral Sunset Galaxy Projector Pro",
            brand="NoNameDrop",
            category="Workspace & Hobby",
            merchant_name="GenericShop",
            affiliate_network="Impact",
            product_url="https://example.com/lamp",
            affiliate_url="https://example.com/lamp?ref=zopli",
            image_url="/images/workspace-desk.jpg",
            current_price=29.99,
            shipping_cost=0.0,
            typical_90d_price=59.99,
            list_msrp=79.99,
            rating=3.7,  # FAILS >= 4.0 floor
            review_count=410,
            commission_rate=0.25,  # High commission MUST NOT override quality floor
            in_stock=True,
        ),
        CandidateDeal(
            sku="NEW-UNTESTED-GADGET-02",
            title="Brand-New Titanium EDC Prybar V1",
            brand="FreshKick",
            category="EDC & Multi-Tools",
            merchant_name="FreshKick Direct",
            affiliate_network="AvantLink",
            product_url="https://example.com/prybar",
            affiliate_url="https://example.com/prybar?ref=zopli",
            image_url="/images/edc-sling.jpg",
            current_price=48.00,
            shipping_cost=0.0,
            typical_90d_price=72.00,
            list_msrp=72.00,
            rating=4.9,
            review_count=14,  # FAILS >= 100 reviews floor
            commission_rate=0.15,
            in_stock=True,
        ),
        CandidateDeal(
            sku="FAKE-MSRP-CHARGER-03",
            title="Overpriced Desk Hub '50% Off Fake MSRP'",
            brand="InflatoTech",
            category="Smart Tech & Charging",
            merchant_name="InflatoTech",
            affiliate_network="Impact",
            product_url="https://example.com/hub",
            affiliate_url="https://example.com/hub?ref=zopli",
            image_url="/images/powerbank.jpg",
            current_price=74.99,
            shipping_cost=0.0,
            typical_90d_price=79.99,  # Real discount only 6.25% — FAILS >= 20% floor
            list_msrp=149.99,
            msrp_days_held_180d=4,
            rating=4.5,
            review_count=520,
            commission_rate=0.12,
            in_stock=True,
        ),
        CandidateDeal(
            sku="RESTRICTED-COUPON-PACK-04",
            title="Travel Pack With Commission-Killing Coupon",
            brand="SneakyCo",
            category="Outdoor & Travel",
            merchant_name="SneakyCo",
            affiliate_network="AvantLink",
            product_url="https://example.com/pack",
            affiliate_url="https://example.com/pack?ref=zopli",
            image_url="/images/outdoor-pack.jpg",
            current_price=120.00,
            shipping_cost=0.0,
            typical_90d_price=180.00,
            list_msrp=190.00,
            rating=4.6,
            review_count=310,
            commission_rate=0.10,
            promo_code="VIP30",
            coupon_type="Restricted",  # FAILS AvantLink Restricted coupon filter
            in_stock=True,
        ),
    ]


def collect_live_candidates(cfg: dict) -> list[CandidateDeal]:
    """Ingest live discounted candidates from configured $0 network APIs & public Shopify stores."""
    candidates: list[CandidateDeal] = []

    avant = AvantLinkConnector()
    if avant.is_configured:
        for merchant in cfg.get("avantlink_priority_merchants", []):
            try:
                candidates.extend(
                    avant.search_discounted_products(
                        search_term="sale",
                        merchant_id=merchant["merchant_id"],
                        category=merchant["category"],
                    )
                )
            except Exception:
                continue

    impact = ImpactConnector()
    if impact.is_configured:
        # Luxury searches plus every hot-seller watchlist item, checked each run.
        queries = list(cfg.get("luxury_catalog_queries", []))
        queries += [
            {"query": w["query"], "category": w["category"]}
            for w in (cfg.get("hot_watchlist") or {}).get("items", [])
        ]
        for item in queries:
            try:
                candidates.extend(impact.search_catalog_items(query=item["query"], category=item["category"]))
            except Exception:
                continue

    for store in cfg.get("shopify_public_watch", []):
        candidates.extend(
            scan_shopify_store(
                domain=store["domain"],
                brand=store["brand"],
                category=store["category"],
                affiliate_network=store["affiliate_network"],
                commission_rate=store["default_commission_rate"],
                estimated_return_rate=store["estimated_return_rate"],
            )
        )

    # Feed items from listed luxury retailers rarely carry ratings: take their
    # quality basis from config so the gate can judge them.
    return [apply_merchant_profile(c, cfg) for c in candidates]


def main() -> None:
    parser = argparse.ArgumentParser(description="Run ZOPLI daily discovery & Z_score ranking pipeline")
    parser.add_argument("--demo", action="store_true", help="Run against curated verification batch")
    parser.add_argument("--live", action="store_true", help="Poll configured AvantLink, Impact & Shopify feeds")
    parser.add_argument("--last-category", default="", help="Yesterday's drop category for -8 soft variety penalty")
    parser.add_argument("--drop-date", help="Date this shortlist is for (YYYY-MM-DD). Default: tomorrow, New York time.")
    parser.add_argument(
        "--drop-type",
        choices=["auto", *DROP_TYPES],
        default="auto",
        help="auto: showpiece on the configured weekday, everyday otherwise",
    )
    parser.add_argument(
        "--out",
        default=str(Path(__file__).parent / "daily_shortlist_output.json"),
        help="Path to write ranked Top 3 shortlist JSON",
    )
    args = parser.parse_args()

    cfg = load_config()
    if args.live:
        candidates = collect_live_candidates(cfg)
    else:
        candidates = build_demo_candidates()

    drop_date = (
        date.fromisoformat(args.drop_date)
        if args.drop_date
        else datetime.now(ZoneInfo("America/New_York")).date() + timedelta(days=1)
    )
    drop_type = drop_type_for(drop_date, cfg) if args.drop_type == "auto" else args.drop_type

    recent = [args.last_category] if args.last_category else []
    report = rank_daily_shortlist(candidates, cfg=cfg, recent_categories=recent, top_n=3, drop_type=drop_type)
    report["drop_date"] = drop_date.isoformat()
    report["generated_at_utc"] = datetime.now(timezone.utc).isoformat()
    report["mode"] = "live" if args.live else "demo"

    out_path = Path(args.out)
    out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    slot = report["drop_type"] + (" (no showpiece qualified, fell back)" if report["showpiece_fallback"] else "")
    print(
        f"[ZOPLI Pipeline] Mode={report['mode']} | Drop={report['drop_date']} {slot} | "
        f"Scanned={report['rejection_receipt']['scanned_total']} | Passed={report['all_passed_count']} | "
        f"Held for other slot={report['rejection_receipt']['held_for_other_slot']}"
    )
    for idx, finalist in enumerate(report["top_finalists"], start=1):
        print(
            f"  #{idx} [{finalist['final_z_score']:.1f}] {finalist['title']} "
            f"(${finalist['landed_price']:.2f} vs ${finalist['typical_90d_price']:.2f}, "
            f"-{finalist['discount_vs_90d_pct']:.1f}%, {finalist['rating'] or '-'}★/{finalist['review_count'] or 0} revs)"
        )
    hot = [w for w in report.get("hot_watchlist", []) if w["status"] != "not seen"]
    if hot:
        print("[ZOPLI Watchlist]")
        for w in hot:
            print(f"  {w['status'].upper():5} {w['name']}: -{w['best_discount_pct']}% at {w['merchant']} (${w['price']:.2f})")
    print(f"Saved shortlist to {out_path}")


if __name__ == "__main__":
    main()

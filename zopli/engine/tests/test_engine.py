"""Comprehensive pytest suite covering ZOPLI Engine, All Network Connectors,
Commission Reconciler, Support Concierge Agent, and Operations MCP Server."""

from __future__ import annotations

import sys
from pathlib import Path

ENGINE_DIR = Path(__file__).resolve().parent.parent
REPO_ROOT = ENGINE_DIR.parent
for p in (ENGINE_DIR, REPO_ROOT):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))

from connectors.awin import AwinFeedConnector
from connectors.cj import CJAffiliateConnector
from connectors.rakuten import RakutenConnector
from connectors.reconcile_commissions import (
    NormalizedTransaction,
    build_subid_affiliate_url,
    summarize_network_ledger,
)
from mcp_server.zopli_mcp_server import handle_rpc_request
from models import CandidateDeal
from ops_concierge import triage_inbound_inquiry
from run_daily_pipeline import build_demo_candidates
from scorer import evaluate_stage1_gate, load_config, rank_daily_shortlist, score_candidate
from watchdog import evaluate_live_snapshot, extract_json_ld_offer, verify_affiliate_params


def _base_good_deal(**overrides) -> CandidateDeal:
    defaults = dict(
        sku="TEST-SKU-1",
        title="Verified High-Rating Hardgoods Item",
        brand="TestBrand",
        category="Smart Tech & Charging",
        merchant_name="TestBrand Official",
        affiliate_network="Impact",
        product_url="https://example.com/item",
        affiliate_url="https://example.com/item?aff_id=zopli123",
        image_url="/images/powerbank.jpg",
        current_price=99.00,
        shipping_cost=0.0,
        typical_90d_price=149.00,
        list_msrp=179.00,
        msrp_days_held_180d=12,
        rating=4.7,
        review_count=850,
        commission_rate=0.10,
        estimated_return_rate=0.04,
        merchant_trust_score=0.95,
        in_stock=True,
    )
    defaults.update(overrides)
    return CandidateDeal(**defaults)


def test_hard_gate_rejects_under_4_stars_even_with_huge_commission() -> None:
    cfg = load_config()
    deal = _base_good_deal(rating=3.9, review_count=5000, commission_rate=0.30)
    gate = evaluate_stage1_gate(deal, cfg)
    assert not gate.passed
    assert any("below hard floor 4.0" in r for r in gate.rejection_reasons)


def test_hard_gate_rejects_under_100_reviews() -> None:
    cfg = load_config()
    deal = _base_good_deal(rating=5.0, review_count=99)
    gate = evaluate_stage1_gate(deal, cfg)
    assert not gate.passed
    assert any("below hard floor 100" in r for r in gate.rejection_reasons)


def test_hard_gate_rejects_fake_msrp_weak_real_discount() -> None:
    cfg = load_config()
    deal = _base_good_deal(current_price=85.0, typical_90d_price=100.0, list_msrp=199.0)
    assert deal.is_fake_msrp is True
    gate = evaluate_stage1_gate(deal, cfg)
    assert not gate.passed
    assert any("discount vs 90d median" in r for r in gate.rejection_reasons)


def test_hard_gate_blocks_restricted_commission_killing_coupons() -> None:
    cfg = load_config()
    deal = _base_good_deal(promo_code="SAVE25", coupon_type="Restricted")
    gate = evaluate_stage1_gate(deal, cfg)
    assert not gate.passed
    assert any("Restricted coupon" in r for r in gate.rejection_reasons)


def test_soft_category_penalty_never_hard_blocks_extraordinary_deal() -> None:
    cfg = load_config()
    deal = _base_good_deal(
        category="Kitchen & Coffee",
        current_price=160.0,
        typical_90d_price=320.0,
        rating=4.9,
        review_count=2500,
        search_momentum_score=90.0,
        sales_rank_velocity_score=90.0,
        attention_shareability_score=90.0,
    )
    no_penalty = score_candidate(deal, cfg, recent_categories=["EDC & Multi-Tools"])
    with_penalty = score_candidate(deal, cfg, recent_categories=["Kitchen & Coffee"])
    assert with_penalty.gate.passed is True
    assert with_penalty.variety_penalty == 8.0
    assert round(no_penalty.final_z_score - with_penalty.final_z_score, 2) == 8.0
    assert no_penalty.base_z_score >= 90.0
    assert with_penalty.final_z_score >= cfg["variety_guardrails"]["min_shortlist_score"]


def test_demo_pipeline_filters_junk_and_ranks_top_3() -> None:
    cfg = load_config()
    result = rank_daily_shortlist(build_demo_candidates(), cfg=cfg, top_n=3)
    assert result["rejection_receipt"]["scanned_total"] == 8
    assert result["all_passed_count"] == 4
    assert len(result["top_finalists"]) == 3
    scores = [item["final_z_score"] for item in result["top_finalists"]]
    assert scores == sorted(scores, reverse=True)


def test_awin_cj_and_rakuten_parsers() -> None:
    csv_sample = (
        "id,title,brand,merchant_name,price,sale_price,rrp_price,availability,aw_deep_link,image_link\n"
        "SKU-1,Staub 5.5Qt Cocotte,Staub,ZWILLING,329.99 USD,189.99 USD,399.99 USD,in_stock,https://awin1.com/pclick?a=1,https://img.test/1.jpg\n"
    )
    assert len(AwinFeedConnector().parse_google_feed_csv(csv_sample, category="Kitchen & Coffee")) == 1

    cj_payload = {
        "data": {
            "shoppingProducts": {
                "resultList": [
                    {
                        "id": "ZW-55",
                        "title": "Staub Cocotte",
                        "brand": "Staub",
                        "advertiserName": "ZWILLING",
                        "availability": "in_stock",
                        "price": {"amount": "329.99", "currency": "USD"},
                        "salePrice": {"amount": "189.99", "currency": "USD"},
                        "imageLink": "https://img.test/staub.jpg",
                        "link": "https://zwilling.com/staub",
                        "linkCode": {"clickUrl": "https://dpbolvw.net/click-1"},
                    }
                ]
            }
        }
    }
    cj_deals = CJAffiliateConnector.parse_graphql_products(cj_payload, category="Kitchen & Coffee")
    assert len(cj_deals) == 1 and cj_deals[0].affiliate_url == "https://dpbolvw.net/click-1"

    rakuten_xml = """
    <result><item>
      <sku>BELL-CADDY</sku><productname>Bellroy Desk Caddy</productname><merchantname>Bellroy</merchantname>
      <price>108.00</price><saleprice>74.00</saleprice><linkurl>https://click.linksynergy.com/1</linkurl>
      <imageurl>https://img.test/bellroy.jpg</imageurl>
    </item></result>
    """
    rk_deals = RakutenConnector.parse_xml_results(rakuten_xml, category="Workspace & Hobby")
    assert len(rk_deals) == 1 and rk_deals[0].current_price == 74.0


def test_subid_injection_and_commission_ledger_reconciliation() -> None:
    assert "subId1=zpl_abc" in build_subid_affiliate_url("https://impact.test/go", "Impact", "zpl_abc")
    assert "ctc=zpl_abc" in build_subid_affiliate_url("https://avant.test/go", "AvantLink", "zpl_abc")
    assert "clickref=zpl_abc" in build_subid_affiliate_url("https://awin.test/go", "Awin", "zpl_abc")
    # Amazon must never be mutated/cloaked
    assert build_subid_affiliate_url("https://amazon.com/dp/B001", "Amazon", "zpl_abc") == "https://amazon.com/dp/B001"

    txs = [
        NormalizedTransaction("Impact", "TX1", "Anker", "anker-26k", "zpl_01", 200.0, 22.0, "approved", None, "2026-12-01"),
        NormalizedTransaction("Impact", "TX2", "UGREEN", "ugreen-25k", "zpl_02", 95.0, 11.4, "reversed_return", "Returned", "2026-12-01"),
        NormalizedTransaction("AvantLink", "TX3", "ALPAKA", "alpaka-sling", "zpl_01", 90.0, 7.2, "approved", None, "2026-12-01"),
    ]
    ledger = summarize_network_ledger(txs)
    assert ledger["totals"]["gross_orders"] == 3
    assert ledger["totals"]["returned_orders"] == 1
    assert ledger["totals"]["cash_ready_usd"] == 22.0  # Impact >= $20 floor clears; AvantLink $7.2 < $50 waits
    assert len(ledger["member_verified_purchases"]) == 2


def test_ops_concierge_routes_returns_billing_watchdog_and_brands() -> None:
    ret = triage_inbound_inquiry("buyer@test.com", "Return my UGREEN charger", "Need a refund on my order")
    assert ret.category == "merchant_return_refund"
    assert ret.merchant_return_url and "ugreen.com" in ret.merchant_return_url

    bill = triage_inbound_inquiry("vip@test.com", "Cancel my Legacy membership", "Please stop my Stripe subscription")
    assert bill.category == "legacy_billing_cancel"
    assert "zopli.io/portal" in bill.ai_auto_reply

    oos = triage_inbound_inquiry("reader@test.com", "Deal sold out", "The price changed and shows out of stock")
    assert oos.category == "broken_deal_price_report"
    assert oos.trigger_watchdog_recheck is True

    brand = triage_inbound_inquiry("ceo@brand.com", "Brand partnership", "We want to offer an exclusive code via Shopify Collective")
    assert brand.category == "brand_partnership_pitch"
    assert brand.status == "needs_founder_review"


def test_zopli_mcp_server_rpc_interface() -> None:
    list_resp = handle_rpc_request({"jsonrpc": "2.0", "id": 1, "method": "tools/list"})
    tool_names = [t["name"] for t in list_resp["result"]["tools"]]
    assert "run_daily_discovery" in tool_names
    assert "triage_support_ticket" in tool_names

    eval_resp = handle_rpc_request(
        {
            "jsonrpc": "2.0",
            "id": 2,
            "method": "tools/call",
            "params": {
                "name": "evaluate_deal_candidate",
                "arguments": {
                    "title": "Test Junk Item",
                    "brand": "BadCo",
                    "category": "Smart Tech & Charging",
                    "current_price": 40,
                    "typical_90d_price": 80,
                    "rating": 3.5,
                    "review_count": 250,
                },
            },
        }
    )
    assert eval_resp["result"]["isError"] is False
    assert '"passed_gate": false' in eval_resp["result"]["content"][0]["text"]


def test_watchdog_triggers_failover_on_price_spike_or_oos() -> None:
    html = '<script type="application/ld+json">{"@type":"Product","offers":{"price":"109.99","availability":"https://schema.org/InStock"}}</script>'
    price, in_stock = extract_json_ld_offer(html)
    assert price == 109.99
    assert in_stock is True

    spike = evaluate_live_snapshot(
        sku="UGREEN-25K",
        url="https://www.ugreen.com/item?ref=zopli",
        approved_price=94.99,
        http_status=200,
        observed_price=109.99,
        in_stock=True,
        required_affiliate_params=["ref"],
    )
    assert spike.ok is False and spike.trigger_failover is True
    assert verify_affiliate_params("https://www.ugreen.com/item?ref=zopli", ["ref"]) is True


# ---------------------------------------------------------------------------
# Luxury lane (December 9, 2026)
# ---------------------------------------------------------------------------


def _luxury_deal(**overrides) -> CandidateDeal:
    defaults = dict(
        sku="LUX-1",
        title="Balmain B-Buzz Shoulder Bag",
        brand="Balmain",
        category="Designer Bags & Accessories",
        merchant_name="SSENSE",
        affiliate_network="Impact",
        product_url="https://www.ssense.com/en-us/women/product/x",
        affiliate_url="https://www.ssense.com/en-us/women/product/x?irgwc=1",
        image_url="https://example.com/bag.jpg",
        current_price=950.0,
        shipping_cost=0.0,
        typical_90d_price=2400.0,  # original retail
        list_msrp=2400.0,
        rating=0.0,
        review_count=0,
        quality_basis="authorized_retailer",
        item_condition="new",
        price_basis="new_retail",
        commission_rate=0.07,
        estimated_return_rate=0.05,
    )
    defaults.update(overrides)
    return CandidateDeal(**defaults)


def test_authorized_retailer_passes_without_ratings() -> None:
    cfg = load_config()
    gate = evaluate_stage1_gate(_luxury_deal(), cfg)
    assert gate.passed, gate.rejection_reasons
    scored = score_candidate(_luxury_deal(), cfg)
    assert scored.component_scores["quality_credibility"] >= 70


def test_original_retail_basis_needs_30_percent_off() -> None:
    gate = evaluate_stage1_gate(_luxury_deal(current_price=900.0, typical_90d_price=1200.0, list_msrp=1200.0), load_config())
    assert not gate.passed and any("original retail" in r for r in gate.rejection_reasons)  # 25% off


def test_unlisted_retailer_cannot_claim_a_luxury_basis() -> None:
    gate = evaluate_stage1_gate(_luxury_deal(merchant_name="Random Bag Shop"), load_config())
    assert not gate.passed and any("not listed" in r for r in gate.rejection_reasons)


def test_independent_retailer_needs_disclosure_and_profile_supplies_it() -> None:
    cfg = load_config()
    from scorer import apply_merchant_profile

    raw = _base_good_deal(
        merchant_name="Jomashop", category="Watches & Jewelry", rating=0.0, review_count=0,
        current_price=3200.0, typical_90d_price=6800.0, list_msrp=6800.0,
    )
    assert not evaluate_stage1_gate(raw, cfg).passed  # no ratings, still "reviews"
    profiled = apply_merchant_profile(raw, cfg)
    assert profiled.quality_basis == "independent_retailer" and "not an authorized dealer" in profiled.quality_note
    assert evaluate_stage1_gate(profiled, cfg).passed


def test_new_items_only_no_used_or_refurbished() -> None:
    """Founder rule: no pre-owned, no refurbished, even from a well-known reseller."""
    cfg = load_config()
    assert cfg["quality_gate"]["new_items_only"] is True
    used = _luxury_deal(merchant_name="The RealReal", quality_basis="authenticated_resale",
                        item_condition="pre_owned_authenticated", current_price=700.0)
    refurb = _base_good_deal(item_condition="certified_refurbished", price_basis="new_retail")
    for deal in (used, refurb):
        gate = evaluate_stage1_gate(deal, cfg)
        assert not gate.passed and any("New items only" in r for r in gate.rejection_reasons)
    names = {m["name"] for m in cfg["luxury_merchants"]}
    assert not names & {"The RealReal", "FASHIONPHILE", "Rebag", "Vestiaire Collective", "Bob's Watches", "Back Market"}
    assert all(m["quality_basis"] in ("authorized_retailer", "independent_retailer") for m in cfg["luxury_merchants"])
    assert not any("pre-owned" in q["query"].lower() for q in cfg["luxury_catalog_queries"])
    # Paused, not deleted: kept for a possible thrift version later.
    paused = {m["name"] for m in cfg["paused_preowned"]["merchants"]}
    assert {"The RealReal", "FASHIONPHILE", "Bob's Watches", "Back Market"} <= paused


def test_reviewed_products_still_use_the_star_floor() -> None:
    gate = evaluate_stage1_gate(_base_good_deal(rating=3.9), load_config())
    assert not gate.passed


# Price strategy: everyday sweet spot and the weekly Showpiece (December 9, 2026)

def test_showpiece_weekday_comes_from_config() -> None:
    from datetime import date

    from scorer import drop_type_for

    cfg = load_config()
    assert cfg["price_strategy"]["showpiece"]["weekday"] == "friday"
    assert drop_type_for(date(2026, 12, 11), cfg) == "showpiece"  # Friday
    assert drop_type_for(date(2026, 12, 10), cfg) == "everyday"  # Thursday


def test_everyday_penalizes_prices_outside_the_sweet_spot() -> None:
    cfg = load_config()
    penalty = cfg["price_strategy"]["everyday"]["off_sweet_spot_penalty"]
    in_spot = score_candidate(_base_good_deal(current_price=400.0, typical_90d_price=600.0), cfg)
    cheap = score_candidate(_base_good_deal(current_price=99.0, typical_90d_price=149.0), cfg)
    pricey = score_candidate(_luxury_deal(current_price=1300.0, typical_90d_price=2800.0), cfg)
    assert in_spot.price_fit_penalty == 0.0
    assert cheap.price_fit_penalty == penalty and cheap.fits_slot
    assert pricey.price_fit_penalty == penalty and pricey.fits_slot
    assert round(pricey.base_z_score - pricey.final_z_score, 2) == penalty


def test_everyday_holds_grails_for_the_showpiece() -> None:
    cfg = load_config()
    grail = _luxury_deal(sku="GRAIL-1", title="Cartier Panthere", merchant_name="Neiman Marcus",
                         category="Watches & Jewelry", current_price=4200.0, typical_90d_price=9800.0,
                         list_msrp=9800.0)
    everyday_pick = _luxury_deal(sku="COACH-1", title="Coach Tabby 26", current_price=245.0,
                                 typical_90d_price=495.0, list_msrp=495.0)
    result = rank_daily_shortlist([grail, everyday_pick], cfg=cfg, drop_type="everyday")
    assert result["drop_type"] == "everyday"
    assert [f["sku"] for f in result["top_finalists"]] == ["COACH-1"]
    assert result["rejection_receipt"]["held_for_other_slot"] == 1
    assert result["all_passed_count"] == 2  # held, not rejected

    showpiece = rank_daily_shortlist([grail, everyday_pick], cfg=cfg, drop_type="showpiece")
    assert showpiece["drop_type"] == "showpiece" and not showpiece["showpiece_fallback"]
    assert [f["sku"] for f in showpiece["top_finalists"]] == ["GRAIL-1"]
    assert showpiece["top_finalists"][0]["price_fit_penalty"] == 0.0


def test_showpiece_day_falls_back_when_nothing_qualifies() -> None:
    cfg = load_config()
    result = rank_daily_shortlist(build_demo_candidates(), cfg=cfg, drop_type="showpiece")
    assert result["showpiece_fallback"] is True
    assert result["drop_type"] == "everyday"
    assert len(result["top_finalists"]) == 3


def test_staged_payload_carries_drop_type() -> None:
    from stage_candidates import finalist_to_payload

    cfg = load_config()
    report = rank_daily_shortlist(
        [_luxury_deal(merchant_name="Neiman Marcus", category="Watches & Jewelry",
                      current_price=4200.0, typical_90d_price=9800.0, list_msrp=9800.0)],
        cfg=cfg, drop_type="showpiece",
    )
    payload = finalist_to_payload(report["top_finalists"][0], report)
    assert payload["drop_type"] == "showpiece"
    assert payload["internal_audit_receipt"]["showpiece_fallback"] is False


def test_showpiece_must_be_a_serious_deal() -> None:
    """Worth $1,000+ at full price and at least half off; today's price can be low."""
    cfg = load_config()
    expensive_but_mild = _luxury_deal(sku="MILD", current_price=9800.0, typical_90d_price=14500.0,
                                      list_msrp=14500.0)  # 32% off
    steal = _luxury_deal(sku="STEAL", current_price=700.0, typical_90d_price=5000.0,
                         list_msrp=5000.0)  # 86% off a $5,000 item
    cheap_item = _luxury_deal(sku="SMALL", current_price=300.0, typical_90d_price=800.0,
                              list_msrp=800.0)  # 62% off, but only worth $800
    result = rank_daily_shortlist([expensive_but_mild, steal, cheap_item], cfg=cfg, drop_type="showpiece")
    assert result["drop_type"] == "showpiece"
    assert [f["sku"] for f in result["top_finalists"]] == ["STEAL"]
    assert result["rejection_receipt"]["held_for_other_slot"] == 1  # SMALL; MILD fails the $1,000 rule


def test_over_1000_needs_a_jaw_dropping_deal_any_day() -> None:
    """Founder rule: any drop priced over $1,000 must be at least 50% off."""
    cfg = load_config()
    mild = evaluate_stage1_gate(_luxury_deal(current_price=1400.0, typical_90d_price=2300.0, list_msrp=2300.0), cfg)
    big = evaluate_stage1_gate(_luxury_deal(current_price=1400.0, typical_90d_price=3100.0, list_msrp=3100.0), cfg)
    under = evaluate_stage1_gate(_luxury_deal(current_price=950.0, typical_90d_price=1500.0, list_msrp=1500.0), cfg)
    assert not mild.passed and any("50.0%" in r for r in mild.rejection_reasons)  # 39% off
    assert big.passed  # 55% off
    assert under.passed  # $950 at 37% off: normal rules apply


def test_bigger_dollar_savings_rank_higher() -> None:
    """Two bags at 60% off: the one that saves $1,497 beats the one that saves $750."""
    cfg = load_config()
    kw = dict(price_basis="new_retail", item_condition="new", quality_basis="authorized_retailer", merchant_name="SSENSE")
    balmain = score_candidate(_luxury_deal(current_price=998.0, typical_90d_price=2495.0, list_msrp=2495.0, **kw), cfg)
    small = score_candidate(_luxury_deal(current_price=500.0, typical_90d_price=1250.0, list_msrp=1250.0, **kw), cfg)
    assert balmain.gate.passed and small.gate.passed
    assert balmain.component_scores["savings_bonus"] == 5.0  # $1,497 saved
    assert small.component_scores["savings_bonus"] == 3.75  # $750 saved
    assert balmain.base_z_score > small.base_z_score


def test_hot_watchlist_hit_jumps_the_queue() -> None:
    """Founder rule: a proven best seller at 20%+ off beats an ordinary deal; 30%+ earns more."""
    cfg = load_config()
    plain = _base_good_deal(sku="PLAIN", title="Generic Premium Headphones", brand="Acme",
                            current_price=339.0, typical_90d_price=449.0, list_msrp=449.0)
    hot20 = _base_good_deal(sku="HOT20", title="Bose QuietComfort Ultra Headphones", brand="Bose",
                            current_price=339.0, typical_90d_price=449.0, list_msrp=449.0)
    hot30 = _base_good_deal(sku="HOT30", title="Bose QuietComfort Ultra Headphones", brand="Bose",
                            current_price=299.0, typical_90d_price=449.0, list_msrp=449.0)
    s_plain, s20, s30 = (score_candidate(c, cfg) for c in (plain, hot20, hot30))
    assert s_plain.watchlist_match == "" and s_plain.component_scores["hot_watchlist_bonus"] == 0
    assert s20.watchlist_match == "Bose QuietComfort Ultra"
    assert s20.component_scores["hot_watchlist_bonus"] == cfg["hot_watchlist"]["bonus_points"]
    assert s30.component_scores["hot_watchlist_bonus"] == cfg["hot_watchlist"]["prime_bonus_points"]
    assert s20.final_z_score > s_plain.final_z_score

    report = rank_daily_shortlist([plain, hot20], cfg=cfg, top_n=1)
    assert report["top_finalists"][0]["sku"] == "HOT20"
    row = next(w for w in report["hot_watchlist"] if w["name"] == "Bose QuietComfort Ultra")
    assert row["status"] == "ready" and row["best_discount_pct"] >= 20


def test_watchlist_item_below_20_percent_is_close_not_ready() -> None:
    cfg = load_config()
    br540 = _luxury_deal(sku="BR540", title="Baccarat Rouge 540 Eau de Parfum 200ml",
                         brand="Maison Francis Kurkdjian", category="Fragrance & Grooming", merchant_name="Macy's",
                         current_price=607.0, typical_90d_price=715.0, list_msrp=715.0, price_basis="typical_90d")
    s = score_candidate(br540, cfg)
    assert s.watchlist_match == "Baccarat Rouge 540"
    assert not s.gate.passed  # 15% off misses the 20% floor
    row = next(w for w in rank_daily_shortlist([br540], cfg=cfg)["hot_watchlist"] if w["name"] == "Baccarat Rouge 540")
    assert row["status"] == "close" and 14 < row["best_discount_pct"] < 20


def test_heavily_reviewed_products_count_as_proven_sellers() -> None:
    cfg = load_config()
    star = _base_good_deal(sku="STAR", title="Some Cult Favorite Gadget", brand="Acme", rating=4.7, review_count=12000)
    assert score_candidate(star, cfg).watchlist_match == "Proven seller (reviews)"

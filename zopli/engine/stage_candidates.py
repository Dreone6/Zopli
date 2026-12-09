"""Stage the engine's top 3 finalists for founder approval, or auto-publish.

Usage:
  python stage_candidates.py                  # stage for the shortlist's drop date
                                              # (tomorrow, America/New_York, if the shortlist has none)
  python stage_candidates.py --date 2026-12-10
  python stage_candidates.py --auto-publish   # publish today's pick automatically
                                              # (works only after the 500-subscriber milestone)

Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.
Optional finalist fields the site will show: image_url, vendor_description
(paragraphs separated by blank lines), vendor_specs, in_the_box, and
editorial_markdown (one point per line: "+ reason to buy", "- reason to skip").

Demo shortlists are refused unless --allow-demo is passed, so test data never
reaches the live approval queue by accident.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

ET = ZoneInfo("America/New_York")
DEFAULT_SHORTLIST = Path(__file__).parent / "daily_shortlist_output.json"


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:80]


def finalist_to_payload(f: dict, report: dict) -> dict:
    """Map one engine finalist onto daily_drops columns."""
    landed = float(f["landed_price"])
    return {
        "slug": f.get("slug") or slugify(f["title"]),
        "category": f["category"],
        "title": f["title"],
        "brand": f["brand"],
        "merchant_name": f["merchant_name"],
        "merchant_returns_url": f.get("merchant_returns_url"),
        "affiliate_network": f["affiliate_network"],
        "affiliate_url": f["affiliate_url"],
        "image_url": f.get("image_url") or "",
        "rating": f.get("rating") or None,
        "review_count": f.get("review_count") or None,
        # Feed ratings come from the merchant's own listing; always attribute them.
        "rating_source": (f.get("rating_source") or f["merchant_name"]) if f.get("rating") else None,
        "rating_source_url": f.get("rating_source_url"),
        "quality_basis": f.get("quality_basis") or "reviews",
        "item_condition": f.get("item_condition") or "new",
        "quality_note": f.get("quality_note") or None,
        "price_basis": f.get("price_basis") or "typical_90d",
        "price_badge": "Below Retail" if f.get("price_basis") == "new_retail" else "90-Day Low",
        "current_price": landed,
        "typical_90d_price": f["typical_90d_price"],
        "list_msrp": f["list_msrp"],
        "discount_vs_90d_pct": f["discount_vs_90d_pct"],
        "promo_code": f.get("promo_code"),
        "promo_code_type": f.get("coupon_type") or "None",
        "merchant_sale_type": f.get("merchant_sale_type") or "ongoing_clearance",
        "merchant_sale_note": f.get("merchant_sale_note")
        or f"Price checked {datetime.now(ET):%B %-d, %Y}. Confirm current price at checkout.",
        "z_score": f["final_z_score"],
        "drop_type": report.get("drop_type") or "everyday",
        "vendor_description": f.get("vendor_description") or "",
        "editorial_markdown": f.get("editorial_markdown") or "",
        "vendor_specs": f.get("vendor_specs") or [],
        "in_the_box": f.get("in_the_box") or [],
        "price_history_90d": f.get("price_history_90d") or [],
        "internal_audit_receipt": {
            "rejection_receipt": report.get("rejection_receipt", {}),
            "component_scores": f.get("component_scores", {}),
            "price_fit_penalty": f.get("price_fit_penalty"),
            "showpiece_fallback": report.get("showpiece_fallback", False),
            "expected_epv_usd": f.get("expected_epv_usd"),
            "commission_rate": f.get("commission_rate"),
            "engine_mode": report.get("mode"),
            "generated_at_utc": report.get("generated_at_utc"),
        },
    }


def rest(method: str, path: str, body: object | None = None, prefer: str | None = None) -> object:
    base = os.environ.get("SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not base or not key:
        sys.exit("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.")
    # sb_secret_ keys are not JWTs: send them as apikey only. Legacy JWT keys also go in Authorization.
    headers = {"apikey": key, "Content-Type": "application/json"}
    if key.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {key}"
    if prefer:
        headers["Prefer"] = prefer
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(f"{base}{path}", data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as err:
        sys.exit(f"Supabase {method} {path} failed ({err.code}): {err.read().decode(errors='replace')}")


def stage(report: dict, target: date) -> None:
    finalists = report.get("top_finalists", [])[:3]
    if not finalists:
        sys.exit("Shortlist has no finalists; nothing staged.")
    rows = [
        {
            "target_date": target.isoformat(),
            "slot": slot,
            "final_z_score": f["final_z_score"],
            "payload": finalist_to_payload(f, report),
        }
        for slot, f in enumerate(finalists, start=1)
    ]
    # Re-running for the same date replaces candidates still pending; decided ones are kept.
    rest(
        "DELETE",
        f"/rest/v1/drop_candidates?target_date=eq.{target.isoformat()}&status=eq.pending",
    )
    rest("POST", "/rest/v1/drop_candidates", rows, prefer="return=minimal,resolution=ignore-duplicates")
    print(f"Staged {len(rows)} candidates for {target} ({rows[0]['payload']['drop_type']} drop):")
    for r in rows:
        print(f"  #{r['slot']} [{r['final_z_score']:.1f}] {r['payload']['title']}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--shortlist", default=str(DEFAULT_SHORTLIST))
    parser.add_argument("--date", help="Target drop date (YYYY-MM-DD). Default: tomorrow, New York time.")
    parser.add_argument("--allow-demo", action="store_true", help="Allow staging a demo shortlist.")
    parser.add_argument("--auto-publish", action="store_true", help="Publish today's pick automatically.")
    args = parser.parse_args()

    today = datetime.now(ET).date()
    if args.auto_publish:
        target = date.fromisoformat(args.date) if args.date else today
        new_id = rest("POST", "/rest/v1/rpc/auto_publish_drop", {"p_date": target.isoformat()})
        print(f"Published drop {new_id} for {target}.")
        return

    report = json.loads(Path(args.shortlist).read_text(encoding="utf-8"))
    if report.get("mode") != "live" and not args.allow_demo:
        sys.exit("Shortlist was produced in demo mode. Re-run the pipeline with --live, or pass --allow-demo.")
    planned = report.get("drop_date")
    if args.date:
        target = date.fromisoformat(args.date)
        if planned and planned != target.isoformat():
            print(
                f"Warning: this shortlist was built for {planned} ({report.get('drop_type', 'everyday')}). "
                f"Staging it for {target} anyway."
            )
    else:
        target = date.fromisoformat(planned) if planned else today + timedelta(days=1)
    stage(report, target)


if __name__ == "__main__":
    main()

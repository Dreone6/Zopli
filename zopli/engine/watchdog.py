"""ZOPLI Pre-Drop & 2-Hour Live Price/Stock/Affiliate-Param Watchdog.

Checks live merchant URL status, verifies affiliate attribution query params,
parses JSON-LD Schema.org Offer price & availability, and flags automatic
failover to Runner-Up #2 if price drifts >2% or stock flips to OutOfStock.
"""

from __future__ import annotations

import json
import os
import re
from datetime import datetime, timezone
from typing import Any
from urllib.parse import parse_qs, urlparse

import httpx

from models import WatchdogCheck

JSON_LD_PATTERN = re.compile(
    r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',
    re.IGNORECASE | re.DOTALL,
)


def verify_affiliate_params(url: str, required_params: list[str] | None = None) -> bool:
    """Confirm affiliate URL contains required tracking parameters (e.g. aff_id, irclickid, tag)."""
    if not required_params:
        return True
    parsed = urlparse(url)
    query = parse_qs(parsed.query)
    return all(param in query and bool(query[param][0]) for param in required_params)


def extract_json_ld_offer(html: str) -> tuple[float | None, bool]:
    """Parse Schema.org Product/Offer JSON-LD blocks to extract live price and stock status."""
    for match in JSON_LD_PATTERN.findall(html):
        try:
            blob = json.loads(match.strip())
        except json.JSONDecodeError:
            continue

        nodes = blob if isinstance(blob, list) else [blob]
        for node in nodes:
            if not isinstance(node, dict):
                continue
            offers = node.get("offers")
            if not offers:
                continue
            offer_list = offers if isinstance(offers, list) else [offers]
            for offer in offer_list:
                if not isinstance(offer, dict):
                    continue
                raw_price = offer.get("price") or offer.get("lowPrice")
                availability = str(offer.get("availability") or "InStock").lower()
                in_stock = "outofstock" not in availability and "soldout" not in availability
                if raw_price is not None:
                    try:
                        return float(str(raw_price).replace("$", "").replace(",", "")), in_stock
                    except ValueError:
                        continue

    return None, True


def evaluate_live_snapshot(
    sku: str,
    url: str,
    approved_price: float,
    http_status: int | None,
    observed_price: float | None,
    in_stock: bool,
    required_affiliate_params: list[str] | None = None,
    max_price_drift_pct: float = 2.0,
) -> WatchdogCheck:
    """Pure decision logic evaluating whether today's live drop is healthy or needs auto-failover."""
    now_iso = datetime.now(timezone.utc).isoformat()
    aff_ok = verify_affiliate_params(url, required_affiliate_params)

    if http_status != 200:
        return WatchdogCheck(
            sku=sku,
            url=url,
            ok=False,
            http_status=http_status,
            affiliate_param_verified=aff_ok,
            in_stock=False,
            approved_price=approved_price,
            observed_price=observed_price,
            price_drift_pct=None,
            trigger_failover=True,
            reason=f"Merchant endpoint returned HTTP {http_status}",
            checked_at_utc=now_iso,
        )

    if not aff_ok:
        return WatchdogCheck(
            sku=sku,
            url=url,
            ok=False,
            http_status=http_status,
            affiliate_param_verified=False,
            in_stock=in_stock,
            approved_price=approved_price,
            observed_price=observed_price,
            price_drift_pct=None,
            trigger_failover=True,
            reason="Missing required affiliate tracking parameter in outbound URL",
            checked_at_utc=now_iso,
        )

    if not in_stock:
        return WatchdogCheck(
            sku=sku,
            url=url,
            ok=False,
            http_status=http_status,
            affiliate_param_verified=aff_ok,
            in_stock=False,
            approved_price=approved_price,
            observed_price=observed_price,
            price_drift_pct=None,
            trigger_failover=True,
            reason="Product flipped to OutOfStock — auto-failover to Runner-Up #2 triggered",
            checked_at_utc=now_iso,
        )

    drift_pct: float | None = None
    if observed_price is not None and approved_price > 0:
        drift_pct = round(((observed_price - approved_price) / approved_price) * 100.0, 2)
        if drift_pct > max_price_drift_pct:
            return WatchdogCheck(
                sku=sku,
                url=url,
                ok=False,
                http_status=http_status,
                affiliate_param_verified=aff_ok,
                in_stock=in_stock,
                approved_price=approved_price,
                observed_price=observed_price,
                price_drift_pct=drift_pct,
                trigger_failover=True,
                reason=f"Live price rose +{drift_pct:.2f}% (${observed_price:.2f} vs approved ${approved_price:.2f})",
                checked_at_utc=now_iso,
            )

    return WatchdogCheck(
        sku=sku,
        url=url,
        ok=True,
        http_status=http_status,
        affiliate_param_verified=aff_ok,
        in_stock=in_stock,
        approved_price=approved_price,
        observed_price=observed_price,
        price_drift_pct=drift_pct,
        trigger_failover=False,
        reason="Verified live: HTTP 200, in stock, price & affiliate params intact",
        checked_at_utc=now_iso,
    )


def run_live_check(
    sku: str,
    url: str,
    approved_price: float,
    required_affiliate_params: list[str] | None = None,
    max_price_drift_pct: float = 2.0,
    timeout: float = 12.0,
) -> WatchdogCheck:
    """Execute HTTP GET against the live merchant landing page and run watchdog validation."""
    headers = {"User-Agent": "ZOPLI-Watchdog/1.0 (+https://zopli.io)"}
    try:
        with httpx.Client(timeout=timeout, follow_redirects=True) as client:
            resp = client.get(url, headers=headers)
            observed_price, in_stock = extract_json_ld_offer(resp.text)
            return evaluate_live_snapshot(
                sku=sku,
                url=str(resp.url),
                approved_price=approved_price,
                http_status=resp.status_code,
                observed_price=observed_price,
                in_stock=in_stock,
                required_affiliate_params=required_affiliate_params,
                max_price_drift_pct=max_price_drift_pct,
            )
    except httpx.HTTPError as exc:
        return evaluate_live_snapshot(
            sku=sku,
            url=url,
            approved_price=approved_price,
            http_status=None,
            observed_price=None,
            in_stock=False,
            required_affiliate_params=required_affiliate_params,
            max_price_drift_pct=max_price_drift_pct,
        )


def dispatch_alert(check: WatchdogCheck, webhook_url: str | None = None) -> bool:
    """Send optional Slack/Discord webhook alert if failover triggers."""
    target = webhook_url or os.getenv("ZOPLI_ALERT_WEBHOOK_URL", "")
    if not target:
        return False
    payload: dict[str, Any] = {
        "text": f"[ZOPLI Watchdog] SKU {check.sku} | Failover={check.trigger_failover} | {check.reason}"
    }
    try:
        with httpx.Client(timeout=8.0) as client:
            resp = client.post(target, json=payload)
            return resp.status_code < 300
    except httpx.HTTPError:
        return False

"""Public Shopify /products.json Zero-Cost Scanner for Phase 1 Validation.

Detects live price vs. compare_at_price anomalies on Shopify-hosted DTC brands
that expose public JSON product endpoints. Gracefully skips 403/429 WAF endpoints.
"""

from __future__ import annotations

import httpx

from models import CandidateDeal


def scan_shopify_store(
    domain: str,
    brand: str,
    category: str,
    affiliate_network: str,
    commission_rate: float = 0.08,
    estimated_return_rate: float = 0.04,
    min_discount_pct: float = 20.0,
    limit: int = 50,
    timeout: float = 12.0,
) -> list[CandidateDeal]:
    """Poll https://<domain>/products.json and return discounted in-stock variants."""
    url = f"https://{domain}/products.json?limit={limit}"
    headers = {
        "User-Agent": "ZOPLI-PriceAuditBot/1.0 (+https://zopli.io)",
        "Accept": "application/json",
    }

    try:
        with httpx.Client(timeout=timeout, follow_redirects=True) as client:
            resp = client.get(url, headers=headers)
            if resp.status_code != 200:
                return []
            data = resp.json()
    except (httpx.HTTPError, ValueError):
        return []

    products = data.get("products", [])
    candidates: list[CandidateDeal] = []

    for prod in products:
        variants = prod.get("variants", [])
        images = prod.get("images", [])
        image_url = images[0].get("src", "") if images else ""
        handle = prod.get("handle", "")

        for var in variants:
            if not var.get("available", False):
                continue

            try:
                price = float(var.get("price") or 0.0)
                compare_at = float(var.get("compare_at_price") or 0.0)
            except (TypeError, ValueError):
                continue

            if price <= 0 or compare_at <= price:
                continue

            discount_pct = ((compare_at - price) / compare_at) * 100.0
            if discount_pct < min_discount_pct:
                continue

            product_url = f"https://{domain}/products/{handle}"
            candidates.append(
                CandidateDeal(
                    sku=str(var.get("sku") or var.get("id") or handle),
                    title=str(prod.get("title") or "").strip(),
                    brand=brand,
                    category=category,
                    merchant_name=f"{brand} Official",
                    affiliate_network=affiliate_network,
                    product_url=product_url,
                    affiliate_url=product_url,
                    image_url=image_url,
                    current_price=price,
                    shipping_cost=0.0 if price >= 75.0 else 6.95,
                    typical_90d_price=compare_at,
                    list_msrp=compare_at,
                    commission_rate=commission_rate,
                    estimated_return_rate=estimated_return_rate,
                    in_stock=True,
                )
            )
            # Keep strongest variant per product handle
            break

    return candidates

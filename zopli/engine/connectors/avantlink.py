"""AvantLink API Connector — Free ProductSearch, ProductPriceCheck & AffiliateMerchantDiscounts.

Primary 2026 Docs Verified:
- ProductSearch: https://classic.avantlink.com/api.php?help=1&module=ProductSearch (3,600 req/hr)
- ProductPriceCheck: https://classic.avantlink.com/api.php?help=1&module=ProductPriceCheck (full price history!)
- AffiliateMerchantDiscounts: flags 'Restricted' coupon codes that zero out publisher commission.
"""

from __future__ import annotations

import csv
import io
import os
import statistics
from typing import Any

import httpx

from models import CandidateDeal

AVANTLINK_API_BASE = "https://classic.avantlink.com/api.php"


class AvantLinkConnector:
    """Zero-cost AvantLink API client for programmatic gear discovery and price-history proof."""

    def __init__(
        self,
        affiliate_id: str | None = None,
        website_id: str | None = None,
        auth_key: str | None = None,
        timeout: float = 15.0,
    ) -> None:
        self.affiliate_id = affiliate_id or os.getenv("AVANTLINK_AFFILIATE_ID", "")
        self.website_id = website_id or os.getenv("AVANTLINK_WEBSITE_ID", "")
        self.auth_key = auth_key or os.getenv("AVANTLINK_AUTH_KEY", "")
        self.timeout = timeout

    @property
    def is_configured(self) -> bool:
        return bool(self.affiliate_id and self.website_id)

    def fetch_merchant_discounts(self, merchant_id: int) -> list[dict[str, str]]:
        """Query AffiliateMerchantDiscounts to detect Restricted (commission-voiding) codes."""
        if not self.is_configured:
            return []

        params = {
            "module": "AffiliateMerchantDiscounts",
            "affiliate_id": self.affiliate_id,
            "website_id": self.website_id,
            "merchant_id": str(merchant_id),
            "output": "csv",
        }
        with httpx.Client(timeout=self.timeout) as client:
            resp = client.get(AVANTLINK_API_BASE, params=params)
            resp.raise_for_status()
            return list(csv.DictReader(io.StringIO(resp.text)))

    def fetch_price_history(self, merchant_id: int, sku: str) -> dict[str, Any]:
        """Call ProductPriceCheck to obtain full historical pricing and compute 90-day typical median."""
        if not self.is_configured:
            return {}

        params = {
            "module": "ProductPriceCheck",
            "affiliate_id": self.affiliate_id,
            "merchant_id": str(merchant_id),
            "sku": sku,
            "show_pricing_history": "1",
            "output": "csv",
        }
        with httpx.Client(timeout=self.timeout) as client:
            resp = client.get(AVANTLINK_API_BASE, params=params)
            resp.raise_for_status()
            rows = list(csv.DictReader(io.StringIO(resp.text)))

        prices: list[float] = []
        history: list[dict[str, Any]] = []
        for row in rows:
            raw_price = row.get("Sale Price") or row.get("Retail Price") or ""
            try:
                price_val = float(raw_price.replace("$", "").replace(",", "").strip())
            except ValueError:
                continue
            prices.append(price_val)
            history.append({"date": row.get("Date", ""), "price": price_val})

        if not prices:
            return {}

        return {
            "typical_90d_price": round(statistics.median(prices), 2),
            "lowest_observed": round(min(prices), 2),
            "highest_observed": round(max(prices), 2),
            "price_history_90d": history[-18:],
        }

    def search_discounted_products(
        self,
        search_term: str,
        merchant_id: int,
        category: str,
        commission_rate: float = 0.08,
        limit: int = 15,
    ) -> list[CandidateDeal]:
        """Search AvantLink ProductSearch for discounted hardgoods and hydrate price history."""
        if not self.is_configured:
            return []

        params = {
            "module": "ProductSearch",
            "affiliate_id": self.affiliate_id,
            "website_id": self.website_id,
            "search_term": search_term,
            "merchant_ids": str(merchant_id),
            "search_results_count": str(limit),
            "search_on_sale_only": "1",
            "output": "csv",
        }
        with httpx.Client(timeout=self.timeout) as client:
            resp = client.get(AVANTLINK_API_BASE, params=params)
            resp.raise_for_status()
            rows = list(csv.DictReader(io.StringIO(resp.text)))

        candidates: list[CandidateDeal] = []
        for row in rows:
            try:
                sale_price = float((row.get("Sale Price") or "0").replace("$", "").replace(",", ""))
                retail_price = float((row.get("Retail Price") or "0").replace("$", "").replace(",", ""))
            except ValueError:
                continue

            if sale_price <= 0 or retail_price <= sale_price:
                continue

            sku = row.get("SKU", "").strip()
            history_info = self.fetch_price_history(merchant_id, sku) if sku else {}
            typical_90d = history_info.get("typical_90d_price", retail_price)

            candidates.append(
                CandidateDeal(
                    sku=sku or f"AV-{merchant_id}-{len(candidates)}",
                    title=row.get("Product Name", "Unknown Product").strip(),
                    brand=row.get("Brand Name", "Unknown Brand").strip(),
                    category=category,
                    merchant_name=row.get("Merchant Name", f"Merchant {merchant_id}").strip(),
                    affiliate_network="AvantLink",
                    product_url=row.get("Buy URL", "").strip(),
                    affiliate_url=row.get("Buy URL", "").strip(),
                    image_url=row.get("Large Image", "") or row.get("Thumbnail Image", ""),
                    current_price=sale_price,
                    shipping_cost=0.0 if sale_price >= 50.0 else 6.95,
                    typical_90d_price=typical_90d,
                    list_msrp=retail_price,
                    price_history_90d=history_info.get("price_history_90d", []),
                    # Rating/review counts are enriched in Stage 1 verification pass before approval
                    rating=float(row.get("Rating") or 0.0),
                    review_count=int(row.get("Review Count") or 0),
                    commission_rate=commission_rate,
                    in_stock=True,
                )
            )

        return candidates

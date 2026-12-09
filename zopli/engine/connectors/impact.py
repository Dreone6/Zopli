"""Impact.com Partner API v16 Connector — Cross-Catalog Item Search & Deals.

Primary 2026 Docs Verified:
- https://integrations.impact.com/partner-api-reference/reference/catalogs/catalogs.md
- Schema fields: CurrentPrice, OriginalPrice, DiscountPercentage, StockAvailability
"""

from __future__ import annotations

import os

import httpx

from models import CandidateDeal

IMPACT_API_BASE = "https://api.impact.com"


class ImpactConnector:
    """Impact Partner API v16 publisher client (Basic Auth via AccountSID + AuthToken)."""

    def __init__(
        self,
        account_sid: str | None = None,
        auth_token: str | None = None,
        timeout: float = 15.0,
    ) -> None:
        self.account_sid = account_sid or os.getenv("IMPACT_ACCOUNT_SID", "")
        self.auth_token = auth_token or os.getenv("IMPACT_AUTH_TOKEN", "")
        self.timeout = timeout

    @property
    def is_configured(self) -> bool:
        return bool(self.account_sid and self.auth_token)

    def search_catalog_items(
        self,
        query: str,
        category: str,
        min_discount_pct: float = 20.0,
        commission_rate: float = 0.08,
        page_size: int = 25,
    ) -> list[CandidateDeal]:
        """Search across all approved brand catalogs in one Partner API v16 call."""
        if not self.is_configured:
            return []

        url = f"{IMPACT_API_BASE}/Mediapartners/{self.account_sid}/Catalogs/ItemSearch"
        params = {"Query": query, "PageSize": str(page_size)}
        headers = {"Accept": "application/json"}

        with httpx.Client(timeout=self.timeout, auth=(self.account_sid, self.auth_token)) as client:
            resp = client.get(url, params=params, headers=headers)
            resp.raise_for_status()
            payload = resp.json()

        items = payload.get("Items", [])
        candidates: list[CandidateDeal] = []

        for item in items:
            try:
                current_price = float(item.get("CurrentPrice") or 0.0)
                original_price = float(item.get("OriginalPrice") or 0.0)
                discount_pct = float(item.get("DiscountPercentage") or 0.0)
            except (TypeError, ValueError):
                continue

            if current_price <= 0 or original_price <= current_price:
                continue
            if discount_pct < min_discount_pct:
                continue

            availability = str(item.get("StockAvailability") or "").lower()
            in_stock = availability in ("instock", "in_stock", "in stock", "")

            candidates.append(
                CandidateDeal(
                    sku=str(item.get("CatalogItemId") or item.get("Id") or ""),
                    title=str(item.get("Name") or "").strip(),
                    brand=str(item.get("Manufacturer") or item.get("CampaignName") or "").strip(),
                    category=category,
                    merchant_name=str(item.get("CampaignName") or "Impact Partner").strip(),
                    affiliate_network="Impact",
                    product_url=str(item.get("Url") or "").strip(),
                    affiliate_url=str(item.get("Url") or "").strip(),
                    image_url=str(item.get("ImageUrl") or "").strip(),
                    current_price=current_price,
                    shipping_cost=float(item.get("ShippingRate") or 0.0),
                    typical_90d_price=original_price,
                    list_msrp=original_price,
                    commission_rate=commission_rate,
                    in_stock=in_stock,
                )
            )

        return candidates

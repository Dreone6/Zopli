"""CJ Affiliate GraphQL Product Feed & Commission Detail Connector.

Primary 2026 Docs Verified:
- https://developers.cj.com/ (GraphQL Product Feed & Commission Detail APIs)
- Auth: Bearer Personal Access Token from https://iam.cj.com/api/token
"""

from __future__ import annotations

import os
from typing import Any

import httpx

from models import CandidateDeal

CJ_PRODUCT_GRAPHQL_URL = "https://ads.api.cj.com/query"
CJ_COMMISSIONS_GRAPHQL_URL = "https://commissions.api.cj.com/query"


class CJAffiliateConnector:
    """CJ Affiliate GraphQL client for product discovery (e.g., ZWILLING/Staub, Wayfair) and commissions."""

    def __init__(
        self,
        access_token: str | None = None,
        publisher_cid: str | None = None,
        website_id: str | None = None,
        timeout: float = 15.0,
    ) -> None:
        self.access_token = access_token or os.getenv("CJ_PERSONAL_ACCESS_TOKEN", "")
        self.publisher_cid = publisher_cid or os.getenv("CJ_PUBLISHER_CID", "")
        self.website_id = website_id or os.getenv("CJ_WEBSITE_ID", "")
        self.timeout = timeout

    @property
    def is_configured(self) -> bool:
        return bool(self.access_token and self.publisher_cid)

    def _headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self.access_token}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        }

    def search_products(
        self,
        keywords: str,
        category: str,
        commission_rate: float = 0.06,
        min_discount_pct: float = 20.0,
        limit: int = 20,
    ) -> list[CandidateDeal]:
        """Query CJ shoppingProducts GraphQL endpoint for discounted in-stock catalog SKUs."""
        if not self.is_configured:
            return []

        query = """
        query SearchProducts($companyId: ID!, $keywords: [String!], $limit: Int!) {
          shoppingProducts(companyId: $companyId, keywords: $keywords, limit: $limit) {
            resultList {
              id
              title
              brand
              advertiserName
              availability
              price { amount currency }
              salePrice { amount currency }
              imageLink
              link
              linkCode(pid: "%s") { clickUrl }
            }
          }
        }
        """ % (self.website_id or "0")

        payload = {
            "query": query,
            "variables": {
                "companyId": self.publisher_cid,
                "keywords": [keywords],
                "limit": limit,
            },
        }
        with httpx.Client(timeout=self.timeout) as client:
            resp = client.post(CJ_PRODUCT_GRAPHQL_URL, headers=self._headers(), json=payload)
            resp.raise_for_status()
            data = resp.json()

        return self.parse_graphql_products(
            data, category=category, commission_rate=commission_rate, min_discount_pct=min_discount_pct
        )

    @staticmethod
    def parse_graphql_products(
        payload: dict[str, Any],
        category: str,
        commission_rate: float = 0.06,
        min_discount_pct: float = 20.0,
    ) -> list[CandidateDeal]:
        """Normalize CJ GraphQL shoppingProducts payload into CandidateDeal objects."""
        items = payload.get("data", {}).get("shoppingProducts", {}).get("resultList", [])
        deals: list[CandidateDeal] = []

        for item in items:
            try:
                base_price = float((item.get("price") or {}).get("amount") or 0.0)
                sale_raw = (item.get("salePrice") or {}).get("amount")
                sale_price = float(sale_raw) if sale_raw else base_price
            except (TypeError, ValueError):
                continue

            if sale_price <= 0 or base_price <= sale_price:
                continue

            discount = ((base_price - sale_price) / base_price) * 100.0
            if discount < min_discount_pct:
                continue

            avail = str(item.get("availability") or "in_stock").lower()
            in_stock = "out" not in avail

            click_url = ((item.get("linkCode") or {}).get("clickUrl") or item.get("link") or "").strip()
            deals.append(
                CandidateDeal(
                    sku=str(item.get("id") or ""),
                    title=str(item.get("title") or "").strip(),
                    brand=str(item.get("brand") or "").strip(),
                    category=category,
                    merchant_name=str(item.get("advertiserName") or "CJ Merchant").strip(),
                    affiliate_network="CJ",
                    product_url=str(item.get("link") or "").strip(),
                    affiliate_url=click_url,
                    image_url=str(item.get("imageLink") or "").strip(),
                    current_price=sale_price,
                    shipping_cost=0.0 if sale_price >= 99.0 else 7.95,
                    typical_90d_price=base_price,
                    list_msrp=base_price,
                    commission_rate=commission_rate,
                    in_stock=in_stock,
                )
            )

        return deals

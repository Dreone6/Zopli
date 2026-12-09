"""Rakuten Advertising OAuth2 Product Search Connector (e.g., Bellroy Official Outlet).

Primary 2026 Docs Verified:
- https://bellroy.com/affiliate-program (Bellroy US hosted on Rakuten Advertising)
- https://rakutenadvertising.com/publishers/
"""

from __future__ import annotations

import base64
import os
import xml.etree.ElementTree as ET

import httpx

from models import CandidateDeal

RAKUTEN_TOKEN_URL = "https://api.linksynergy.com/token"
RAKUTEN_PRODUCT_SEARCH_URL = "https://api.linksynergy.com/productsearch/1.0"


class RakutenConnector:
    """Rakuten Advertising OAuth2 Product Search client."""

    def __init__(
        self,
        client_id: str | None = None,
        client_secret: str | None = None,
        sid: str | None = None,
        timeout: float = 15.0,
    ) -> None:
        self.client_id = client_id or os.getenv("RAKUTEN_CLIENT_ID", "")
        self.client_secret = client_secret or os.getenv("RAKUTEN_CLIENT_SECRET", "")
        self.sid = sid or os.getenv("RAKUTEN_SID", "")
        self.timeout = timeout

    @property
    def is_configured(self) -> bool:
        return bool(self.client_id and self.client_secret and self.sid)

    def _fetch_bearer_token(self) -> str:
        raw = f"{self.client_id}:{self.client_secret}".encode("utf-8")
        basic = base64.b64encode(raw).decode("ascii")
        headers = {
            "Authorization": f"Basic {basic}",
            "Content-Type": "application/x-www-form-urlencoded",
        }
        with httpx.Client(timeout=self.timeout) as client:
            resp = client.post(RAKUTEN_TOKEN_URL, headers=headers, data={"scope": self.sid})
            resp.raise_for_status()
            return resp.json()["access_token"]

    def search_products(
        self,
        keyword: str,
        category: str,
        mid: str | None = None,
        commission_rate: float = 0.08,
        min_discount_pct: float = 20.0,
        max_results: int = 20,
    ) -> list[CandidateDeal]:
        """Search Rakuten Product Search XML API for discounted authorized outlet SKUs."""
        if not self.is_configured:
            return []

        token = self._fetch_bearer_token()
        params = {"keyword": keyword, "max": str(max_results)}
        if mid:
            params["mid"] = mid

        with httpx.Client(timeout=self.timeout) as client:
            resp = client.get(
                RAKUTEN_PRODUCT_SEARCH_URL,
                params=params,
                headers={"Authorization": f"Bearer {token}"},
            )
            resp.raise_for_status()
            return self.parse_xml_results(
                resp.text, category=category, commission_rate=commission_rate, min_discount_pct=min_discount_pct
            )

    @staticmethod
    def parse_xml_results(
        xml_text: str,
        category: str,
        commission_rate: float = 0.08,
        min_discount_pct: float = 20.0,
    ) -> list[CandidateDeal]:
        """Parse Rakuten Product Search XML response into CandidateDeal records."""
        root = ET.fromstring(xml_text)
        deals: list[CandidateDeal] = []

        for item in root.findall(".//item"):
            try:
                price = float((item.findtext("price") or "0").strip())
                sale_text = (item.findtext("saleprice") or "").strip()
                sale = float(sale_text) if sale_text else price
            except ValueError:
                continue

            if sale <= 0 or price <= sale:
                continue

            discount = ((price - sale) / price) * 100.0
            if discount < min_discount_pct:
                continue

            deals.append(
                CandidateDeal(
                    sku=(item.findtext("sku") or item.findtext("linkid") or "").strip(),
                    title=(item.findtext("productname") or "").strip(),
                    brand=(item.findtext("merchantname") or "Rakuten Brand").strip(),
                    category=category,
                    merchant_name=(item.findtext("merchantname") or "Rakuten Merchant").strip(),
                    affiliate_network="Rakuten",
                    product_url=(item.findtext("linkurl") or "").strip(),
                    affiliate_url=(item.findtext("linkurl") or "").strip(),
                    image_url=(item.findtext("imageurl") or "").strip(),
                    current_price=sale,
                    shipping_cost=0.0,
                    typical_90d_price=price,
                    list_msrp=price,
                    commission_rate=commission_rate,
                    in_stock=True,
                )
            )

        return deals

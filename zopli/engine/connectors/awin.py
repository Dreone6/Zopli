"""Awin Enhanced Product Feed Connector (Includes Migrated ShareASale Merchants).

Primary 2026 Docs Verified:
- https://help.awin.com/developers/docs/enhanced-feeds-prod-spec.md (Google Merchant Center spec)
- https://help.awin.com/developers/docs/downloading-feeds-using-create-a-feed.md
"""

from __future__ import annotations

import csv
import gzip
import io
import os

import httpx

from models import CandidateDeal


class AwinFeedConnector:
    """Downloads and parses Awin Google-format Enhanced Product Feeds (CSV / GZIP)."""

    def __init__(
        self,
        feed_api_key: str | None = None,
        publisher_id: str | None = None,
        timeout: float = 25.0,
    ) -> None:
        self.feed_api_key = feed_api_key or os.getenv("AWIN_FEED_API_KEY", "")
        self.publisher_id = publisher_id or os.getenv("AWIN_PUBLISHER_ID", "")
        self.timeout = timeout

    @property
    def is_configured(self) -> bool:
        return bool(self.feed_api_key and self.publisher_id)

    def parse_google_feed_csv(
        self,
        csv_text: str,
        category: str,
        commission_rate: float = 0.08,
        min_discount_pct: float = 20.0,
    ) -> list[CandidateDeal]:
        """Parse an Awin Google-spec product CSV string into normalized CandidateDeal records."""
        reader = csv.DictReader(io.StringIO(csv_text))
        candidates: list[CandidateDeal] = []

        for row in reader:
            raw_price = (row.get("price") or row.get("search_price") or "0").split()[0]
            raw_sale = (row.get("sale_price") or row.get("store_price") or "0").split()[0]
            raw_rrp = (row.get("rrp_price") or raw_price).split()[0]

            try:
                base_price = float(raw_price.replace("$", "").replace(",", ""))
                sale_price = float(raw_sale.replace("$", "").replace(",", "")) if raw_sale else base_price
                list_msrp = float(raw_rrp.replace("$", "").replace(",", ""))
            except ValueError:
                continue

            effective_price = sale_price if 0 < sale_price < base_price else base_price
            reference = max(base_price, list_msrp)
            if effective_price <= 0 or reference <= effective_price:
                continue

            discount_pct = ((reference - effective_price) / reference) * 100.0
            if discount_pct < min_discount_pct:
                continue

            availability = (row.get("availability") or row.get("in_stock") or "in_stock").lower()
            in_stock = availability in ("in stock", "in_stock", "1", "true", "yes")

            candidates.append(
                CandidateDeal(
                    sku=(row.get("id") or row.get("merchant_product_id") or "").strip(),
                    title=(row.get("title") or row.get("product_name") or "").strip(),
                    brand=(row.get("brand") or row.get("brand_name") or "").strip(),
                    category=category,
                    merchant_name=(row.get("merchant_name") or "Awin Partner").strip(),
                    affiliate_network="Awin",
                    product_url=(row.get("merchant_deep_link") or row.get("link") or "").strip(),
                    affiliate_url=(row.get("aw_deep_link") or row.get("link") or "").strip(),
                    image_url=(row.get("image_link") or row.get("merchant_image_url") or "").strip(),
                    current_price=effective_price,
                    shipping_cost=float((row.get("delivery_cost") or "0").split()[0] or 0.0),
                    typical_90d_price=reference,
                    list_msrp=list_msrp,
                    commission_rate=commission_rate,
                    in_stock=in_stock,
                )
            )

        return candidates

    def fetch_feed_url(self, feed_url: str, category: str, commission_rate: float = 0.08) -> list[CandidateDeal]:
        """Download a Create-a-Feed URL (plain CSV or .csv.gz) and parse discounted candidates."""
        if not feed_url:
            return []

        with httpx.Client(timeout=self.timeout, follow_redirects=True) as client:
            resp = client.get(feed_url)
            resp.raise_for_status()
            content = resp.content

        if feed_url.endswith(".gz") or content[:2] == b"\x1f\x8b":
            csv_text = gzip.decompress(content).decode("utf-8", errors="replace")
        else:
            csv_text = content.decode("utf-8", errors="replace")

        return self.parse_google_feed_csv(csv_text, category=category, commission_rate=commission_rate)

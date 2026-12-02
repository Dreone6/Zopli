"""ZOPLI Agent 2 — Autonomous Customer Support, Refund Routing & Ops Concierge Agent.

Because ZOPLI is a zero-inventory affiliate curator (Phase 1-2), merchants own
physical shipping, returns, and merchandise refunds, while Stripe handles paid
Legacy Membership billing. This agent classifies incoming `support@zopli.io`
inquiries, drafts/dispatches exact self-serve resolutions, triggers live watchdog
checks on broken-deal reports, and escalates brand partnership leads to /admin.
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
from datetime import datetime, timezone
from typing import Any

MERCHANT_SUPPORT_DIRECTORY = {
    "ugreen": "https://www.ugreen.com/pages/return-policy",
    "anker": "https://www.anker.com/refund-exchange",
    "zwilling": "https://www.zwilling.com/us/returns-exchanges.html",
    "staub": "https://www.zwilling.com/us/returns-exchanges.html",
    "bh": "https://www.bhphotovideo.com/find/HelpCenter/ReturnExchange.jsp",
    "rei": "https://www.rei.com/help/returns",
    "alpaka": "https://alpakagear.com/pages/returns-warranty",
    "ecoflow": "https://us.ecoflow.com/pages/return-policy",
    "leatherman": "https://www.leatherman.com/customerservice-warranty.html",
    "bellroy": "https://bellroy.com/customer-care/returns-and-exchanges",
}


@dataclass
class SupportTriageResult:
    sender_email: str
    subject: str
    category: str
    status: str  # auto_resolved | needs_founder_review
    matched_merchant: str | None
    merchant_return_url: str | None
    trigger_watchdog_recheck: bool
    ai_auto_reply: str
    triaged_at_utc: str

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def triage_inbound_inquiry(
    sender_email: str,
    subject: str,
    body: str,
    stripe_portal_url: str = "https://zopli.io/portal",
) -> SupportTriageResult:
    """Classify and resolve incoming customer service & ops emails deterministically."""
    text = f"{subject} {body}".lower()
    now_iso = datetime.now(timezone.utc).isoformat()

    # Detect merchant mention if present
    matched_merchant = None
    return_url = None
    for key, url in MERCHANT_SUPPORT_DIRECTORY.items():
        if key in text:
            matched_merchant = key.upper() if len(key) <= 3 else key.title()
            return_url = url
            break

    # 1. Brand Partnership / Exclusive Drop Pitch -> Route to Founder Admin CRM
    if any(k in text for k in ("brand partner", "feature our product", "exclusive code", "sponsor", "wholesale", "collab", "shopify collective")):
        return SupportTriageResult(
            sender_email=sender_email,
            subject=subject,
            category="brand_partnership_pitch",
            status="needs_founder_review",
            matched_merchant=matched_merchant,
            merchant_return_url=None,
            trigger_watchdog_recheck=False,
            ai_auto_reply=(
                "Thanks for reaching out to ZOPLI! Every featured item must clear our >=4.0 star / 100+ verified review "
                "quality floor and offer >=20% off trailing 90-day street pricing. We've routed your note straight to our "
                "partnerships desk and will respond within 1 business day."
            ),
            triaged_at_utc=now_iso,
        )

    # 2. Paid Legacy Membership Billing / Cancel / Refund -> Stripe Self-Serve Portal
    if any(k in text for k in ("legacy", "subscription", "cancel my membership", "billing", "charged $", "stripe", "annual plan", "invoice")):
        return SupportTriageResult(
            sender_email=sender_email,
            subject=subject,
            category="legacy_billing_cancel",
            status="auto_resolved",
            matched_merchant=None,
            merchant_return_url=None,
            trigger_watchdog_recheck=False,
            ai_auto_reply=(
                f"Hi there — you can update payment methods, switch plans, view invoices, or cancel your ZOPLI Legacy "
                f"Membership in one click inside your secure Billing Portal here: {stripe_portal_url}. "
                "If you accidentally renewed within the last 7 days and want a courtesy refund, reply 'REFUND' and we'll process it right away."
            ),
            triaged_at_utc=now_iso,
        )

    # 3. Broken Link / Price Jump / Out of Stock Report -> Trigger Live Watchdog
    if any(k in text for k in ("sold out", "out of stock", "price changed", "wrong price", "link broken", "expired", "404")):
        return SupportTriageResult(
            sender_email=sender_email,
            subject=subject,
            category="broken_deal_price_report",
            status="auto_resolved",
            matched_merchant=matched_merchant,
            merchant_return_url=None,
            trigger_watchdog_recheck=True,
            ai_auto_reply=(
                "Good catch—thank you for flagging that! Our automated Watchdog is re-verifying live stock and checkout "
                "pricing right now. If the merchant sold out or raised the price by more than 2%, ZOPLI automatically "
                "swaps in today's vetted Backup Drop #2 so nobody wastes a click."
            ),
            triaged_at_utc=now_iso,
        )

    # 4. Physical Order / Return / Warranty / Merchant Refund Inquiry
    if any(k in text for k in ("return", "refund", "shipping", "tracking", "damaged", "warranty", "order #", "defective", "exchange")):
        merchant_line = (
            f"Because your order was fulfilled directly by {matched_merchant}, you can start a return, exchange, or "
            f"warranty claim directly on their official portal here: {return_url}"
            if matched_merchant and return_url
            else (
                "Because ZOPLI connects you directly to authorized brand checkouts (never a third-party drop-shipper), "
                "your receipt email from the merchant contains your direct order tracking and return portal link."
            )
        )
        return SupportTriageResult(
            sender_email=sender_email,
            subject=subject,
            category="merchant_return_refund",
            status="auto_resolved",
            matched_merchant=matched_merchant,
            merchant_return_url=return_url,
            trigger_watchdog_recheck=False,
            ai_auto_reply=(
                f"Hi! Happy to point you to the fastest resolution. {merchant_line} "
                "If the merchant gives you any trouble, reply to this email with your order confirmation date—we track "
                "merchant fulfillment reliability and pull brands that fail our readers."
            ),
            triaged_at_utc=now_iso,
        )

    # 5. General Question / Product Suggestion
    return SupportTriageResult(
        sender_email=sender_email,
        subject=subject,
        category="general_question",
        status="needs_founder_review",
        matched_merchant=matched_merchant,
        merchant_return_url=return_url,
        trigger_watchdog_recheck=False,
        ai_auto_reply=(
            "Thanks for writing to ZOPLI! We received your note and logged it for our editorial team. "
            "You can also check today's live drop or manage your saved queue anytime at https://zopli.io/portal."
        ),
        triaged_at_utc=now_iso,
    )

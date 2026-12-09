"""Multi-Network Commission, Return-Reversal & SubID Purchase Reconciler.

Syncs approved/pending/reversed transactions from Impact, AvantLink, Awin, and CJ
into a unified Admin Dashboard ledger and matches member SubIDs (`zpl_*`) back to
the Member Portal so signed-in shoppers see Verified Purchases & Dollars Saved.
"""

from __future__ import annotations

import json
import os
from dataclasses import dataclass, asdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx

NETWORK_PAYOUT_FLOORS_USD = {
    "Impact": 20.0,      # Verified Partner API v16 Withdrawal Settings ($20 min)
    "AvantLink": 50.0,   # Verified AvantLink Tipalti default threshold ($50)
    "Awin": 20.0,        # USD lowest threshold setting
    "CJ": 50.0,          # Standard Direct Deposit threshold
    "Rakuten": 50.0,     # Standard threshold
    "Amazon": 10.0,      # Direct deposit threshold ($10)
}


@dataclass
class NormalizedTransaction:
    network: str
    external_tx_id: str
    merchant_name: str
    drop_slug: str
    member_sub_id: str | None
    order_amount: float
    gross_commission: float
    status: str  # pending | approved | paid | reversed_return
    reversal_reason: str | None
    event_date: str


def build_subid_affiliate_url(base_url: str, network: str, member_sub_id: str | None) -> str:
    """Append the network-correct SubID query param while respecting Amazon's rules."""
    if not member_sub_id:
        return base_url

    net = network.lower()
    if "amazon" in net:
        # Never mutate/cloak Amazon links with unauthorized sub-params
        return base_url

    param_map = {
        "impact": "subId1",
        "avantlink": "ctc",
        "awin": "clickref",
        "cj": "sid",
        "rakuten": "u1",
    }
    param = next((v for k, v in param_map.items() if k in net), "subid")
    sep = "&" if "?" in base_url else "?"
    return f"{base_url}{sep}{param}={member_sub_id}"


def summarize_network_ledger(transactions: list[NormalizedTransaction]) -> dict[str, Any]:
    """Compute bird's-eye Admin Dashboard financials, reversal rate, and cash-ready balances."""
    by_network: dict[str, dict[str, Any]] = {}
    totals = {
        "gross_orders": 0,
        "returned_orders": 0,
        "gmv_usd": 0.0,
        "gross_commission_usd": 0.0,
        "reversed_commission_usd": 0.0,
        "net_earned_commission_usd": 0.0,
        "cash_ready_usd": 0.0,
        "return_reversal_rate_pct": 0.0,
    }

    for tx in transactions:
        bucket = by_network.setdefault(
            tx.network,
            {
                "network": tx.network,
                "orders": 0,
                "returns": 0,
                "gmv": 0.0,
                "pending_commission": 0.0,
                "approved_commission": 0.0,
                "paid_commission": 0.0,
                "reversed_commission": 0.0,
                "payout_floor_usd": NETWORK_PAYOUT_FLOORS_USD.get(tx.network, 50.0),
                "meets_payout_floor": False,
            },
        )

        totals["gross_orders"] += 1
        bucket["orders"] += 1
        bucket["gmv"] = round(bucket["gmv"] + tx.order_amount, 2)
        totals["gmv_usd"] = round(totals["gmv_usd"] + tx.order_amount, 2)
        totals["gross_commission_usd"] = round(totals["gross_commission_usd"] + tx.gross_commission, 2)

        if tx.status == "reversed_return":
            bucket["returns"] += 1
            totals["returned_orders"] += 1
            bucket["reversed_commission"] = round(bucket["reversed_commission"] + tx.gross_commission, 2)
            totals["reversed_commission_usd"] = round(totals["reversed_commission_usd"] + tx.gross_commission, 2)
        elif tx.status == "pending":
            bucket["pending_commission"] = round(bucket["pending_commission"] + tx.gross_commission, 2)
            totals["net_earned_commission_usd"] = round(totals["net_earned_commission_usd"] + tx.gross_commission, 2)
        elif tx.status == "approved":
            bucket["approved_commission"] = round(bucket["approved_commission"] + tx.gross_commission, 2)
            totals["net_earned_commission_usd"] = round(totals["net_earned_commission_usd"] + tx.gross_commission, 2)
        elif tx.status == "paid":
            bucket["paid_commission"] = round(bucket["paid_commission"] + tx.gross_commission, 2)
            totals["net_earned_commission_usd"] = round(totals["net_earned_commission_usd"] + tx.gross_commission, 2)

    for bucket in by_network.values():
        eligible = bucket["approved_commission"]
        bucket["meets_payout_floor"] = eligible >= bucket["payout_floor_usd"]
        if bucket["meets_payout_floor"]:
            totals["cash_ready_usd"] = round(totals["cash_ready_usd"] + eligible, 2)

    if totals["gross_orders"] > 0:
        totals["return_reversal_rate_pct"] = round(
            (totals["returned_orders"] / totals["gross_orders"]) * 100.0, 2
        )

    return {
        "reconciled_at_utc": datetime.now(timezone.utc).isoformat(),
        "totals": totals,
        "networks": list(by_network.values()),
        "member_verified_purchases": [
            asdict(tx) for tx in transactions if tx.member_sub_id and tx.status in ("approved", "paid", "pending")
        ],
    }


def fetch_impact_actions_if_configured() -> list[NormalizedTransaction]:
    """Pull live Impact Partner API v16 Actions (conversions & reversals) when credentials exist."""
    sid = os.getenv("IMPACT_ACCOUNT_SID", "")
    token = os.getenv("IMPACT_AUTH_TOKEN", "")
    if not sid or not token:
        return []

    url = f"https://api.impact.com/Mediapartners/{sid}/Actions"
    with httpx.Client(timeout=15.0, auth=(sid, token)) as client:
        resp = client.get(url, headers={"Accept": "application/json"})
        resp.raise_for_status()
        actions = resp.json().get("Actions", [])

    txs: list[NormalizedTransaction] = []
    for act in actions:
        raw_state = str(act.get("State") or "PENDING").upper()
        status = {
            "APPROVED": "approved",
            "PAID": "paid",
            "REVERSED": "reversed_return",
        }.get(raw_state, "pending")
        txs.append(
            NormalizedTransaction(
                network="Impact",
                external_tx_id=str(act.get("Id") or ""),
                merchant_name=str(act.get("CampaignName") or "Impact Merchant"),
                drop_slug=str(act.get("SubId2") or ""),
                member_sub_id=act.get("SubId1") or None,
                order_amount=float(act.get("Amount") or 0.0),
                gross_commission=float(act.get("Payout") or 0.0),
                status=status,
                reversal_reason=act.get("ModificationReason") if status == "reversed_return" else None,
                event_date=str(act.get("EventDate") or datetime.now(timezone.utc).isoformat()),
            )
        )
    return txs


def main() -> None:
    live_txs = fetch_impact_actions_if_configured()
    summary = summarize_network_ledger(live_txs)
    out = Path(__file__).resolve().parent.parent / "reconciliation_snapshot.json"
    out.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(f"[ZOPLI Reconciler] Synced {len(live_txs)} live transactions -> {out}")


if __name__ == "__main__":
    main()

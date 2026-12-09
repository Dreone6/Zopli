"""ZOPLI Operations MCP Server (Model Context Protocol — stdio JSON-RPC 2.0).

Exposes ZOPLI's AI Deal-Discovery, Hard Quality Gate Scorer, Live Watchdog,
Affiliate Commission Reconciler, and Support Concierge Agent as standard MCP tools
compatible with Claude Desktop, Cursor, Antigravity, and automated agent runners.

Run standalone test:
  echo '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | python3 mcp_server/zopli_mcp_server.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
ENGINE_DIR = REPO_ROOT / "engine"
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))

from connectors.reconcile_commissions import (
    NormalizedTransaction,
    build_subid_affiliate_url,
    summarize_network_ledger,
)
from models import CandidateDeal
from ops_concierge import triage_inbound_inquiry
from run_daily_pipeline import build_demo_candidates, collect_live_candidates
from scorer import load_config, rank_daily_shortlist, score_candidate
from watchdog import evaluate_live_snapshot, run_live_check

SERVER_INFO = {
    "name": "zopli-ops-mcp",
    "version": "1.0.0",
}

TOOLS = [
    {
        "name": "run_daily_discovery",
        "description": "Scan affiliate feeds (demo or live) and return the Top 3 ZOPLI finalists + internal rejection funnel.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "mode": {"type": "string", "enum": ["demo", "live"], "default": "demo"},
                "last_category": {"type": "string", "default": ""},
            },
        },
    },
    {
        "name": "evaluate_deal_candidate",
        "description": "Evaluate a single product against ZOPLI's >=4.0 star, >=100 review, >=20% real-discount hard gate and compute its 100-point Z_score.",
        "inputSchema": {
            "type": "object",
            "required": ["title", "brand", "category", "current_price", "typical_90d_price", "rating", "review_count"],
            "properties": {
                "title": {"type": "string"},
                "brand": {"type": "string"},
                "category": {"type": "string"},
                "current_price": {"type": "number"},
                "typical_90d_price": {"type": "number"},
                "list_msrp": {"type": "number"},
                "rating": {"type": "number"},
                "review_count": {"type": "integer"},
                "commission_rate": {"type": "number", "default": 0.08},
                "coupon_type": {"type": "string", "default": "None"},
                "last_category": {"type": "string", "default": ""},
            },
        },
    },
    {
        "name": "triage_support_ticket",
        "description": "Run ZOPLI Agent 2 (Support & Ops Concierge) to classify a customer inquiry and draft an automated self-serve resolution.",
        "inputSchema": {
            "type": "object",
            "required": ["sender_email", "subject", "body"],
            "properties": {
                "sender_email": {"type": "string"},
                "subject": {"type": "string"},
                "body": {"type": "string"},
            },
        },
    },
    {
        "name": "build_tracked_outbound_url",
        "description": "Append the network-compliant SubID tracking parameter (Impact, AvantLink, Awin, CJ, Rakuten) for Member Portal purchase attribution.",
        "inputSchema": {
            "type": "object",
            "required": ["base_url", "network", "member_sub_id"],
            "properties": {
                "base_url": {"type": "string"},
                "network": {"type": "string"},
                "member_sub_id": {"type": "string"},
            },
        },
    },
    {
        "name": "check_live_watchdog",
        "description": "Verify a live merchant URL for HTTP 200, stock status, affiliate params, and <=2% price drift.",
        "inputSchema": {
            "type": "object",
            "required": ["sku", "url", "approved_price"],
            "properties": {
                "sku": {"type": "string"},
                "url": {"type": "string"},
                "approved_price": {"type": "number"},
                "dry_run_observed_price": {"type": "number"},
                "dry_run_in_stock": {"type": "boolean"},
            },
        },
    },
]


def execute_tool(name: str, args: dict[str, Any]) -> dict[str, Any]:
    cfg = load_config()

    if name == "run_daily_discovery":
        mode = args.get("mode", "demo")
        candidates = collect_live_candidates(cfg) if mode == "live" else build_demo_candidates()
        recent = [args["last_category"]] if args.get("last_category") else []
        return rank_daily_shortlist(candidates, cfg=cfg, recent_categories=recent, top_n=3)

    if name == "evaluate_deal_candidate":
        deal = CandidateDeal(
            sku=f"MCP-{args['brand'][:6].upper()}",
            title=args["title"],
            brand=args["brand"],
            category=args["category"],
            merchant_name=f"{args['brand']} Official",
            affiliate_network="Direct",
            product_url="https://zopli.io",
            affiliate_url="https://zopli.io",
            image_url="",
            current_price=float(args["current_price"]),
            shipping_cost=0.0,
            typical_90d_price=float(args["typical_90d_price"]),
            list_msrp=float(args.get("list_msrp") or args["typical_90d_price"]),
            rating=float(args["rating"]),
            review_count=int(args["review_count"]),
            commission_rate=float(args.get("commission_rate", 0.08)),
            coupon_type=str(args.get("coupon_type", "None")),
        )
        recent = [args["last_category"]] if args.get("last_category") else []
        return score_candidate(deal, cfg, recent_categories=recent).to_summary_dict()

    if name == "triage_support_ticket":
        return triage_inbound_inquiry(
            sender_email=args["sender_email"],
            subject=args["subject"],
            body=args["body"],
        ).to_dict()

    if name == "build_tracked_outbound_url":
        return {
            "tracked_url": build_subid_affiliate_url(
                base_url=args["base_url"],
                network=args["network"],
                member_sub_id=args["member_sub_id"],
            )
        }

    if name == "check_live_watchdog":
        if "dry_run_observed_price" in args:
            return evaluate_live_snapshot(
                sku=args["sku"],
                url=args["url"],
                approved_price=float(args["approved_price"]),
                http_status=200,
                observed_price=float(args["dry_run_observed_price"]),
                in_stock=bool(args.get("dry_run_in_stock", True)),
            ).to_dict()
        return run_live_check(
            sku=args["sku"],
            url=args["url"],
            approved_price=float(args["approved_price"]),
        ).to_dict()

    raise ValueError(f"Unknown MCP tool: {name}")


def handle_rpc_request(req: dict[str, Any]) -> dict[str, Any]:
    req_id = req.get("id")
    method = req.get("method", "")
    params = req.get("params") or {}

    if method == "initialize":
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "protocolVersion": "2024-11-05",
                "capabilities": {"tools": {}},
                "serverInfo": SERVER_INFO,
            },
        }

    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": req_id, "result": {"tools": TOOLS}}

    if method == "tools/call":
        tool_name = params.get("name", "")
        tool_args = params.get("arguments") or {}
        try:
            output = execute_tool(tool_name, tool_args)
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "content": [{"type": "text", "text": json.dumps(output, indent=2)}],
                    "isError": False,
                },
            }
        except Exception as exc:
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "content": [{"type": "text", "text": f"Tool error: {exc}"}],
                    "isError": True,
                },
            }

    return {
        "jsonrpc": "2.0",
        "id": req_id,
        "error": {"code": -32601, "message": f"Method not found: {method}"},
    }


def main() -> None:
    for line in sys.stdin:
        raw = line.strip()
        if not raw:
            continue
        try:
            req = json.loads(raw)
        except json.JSONDecodeError:
            continue
        if "id" not in req:
            # Notification (e.g., notifications/initialized) requires no response
            continue
        resp = handle_rpc_request(req)
        sys.stdout.write(json.dumps(resp) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()

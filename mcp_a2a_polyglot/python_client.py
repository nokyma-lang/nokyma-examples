#!/usr/bin/env python3
"""External Python 3 agent interoperating with Nokyma over MCP HTTP & A2A v0.2+."""
import os
import sys

from nokyma_client import NokymaAgentClient

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8085"
TOKEN = os.environ.get("NOKYMA_TOKEN")
USE_SSE = "--sse" in sys.argv

client = NokymaAgentClient(BASE, token=TOKEN)

card = client.discover()
assert card["name"] == "polyglot-agent", card
assert len(card.get("nokyma_signature", "")) == 128, card

# 1. MCP JSON-RPC tools/call (JSON or SSE)
mcp_resp = client.mcp_call_tool(
    "quote_order",
    {"unit_cents": 1200, "qty": 3, "discount_pct": 10},
    stream_sse=USE_SSE,
)
assert "3240" in mcp_resp["result"]["content"][0]["text"], mcp_resp

# 2. A2A tasks/send (and optional tasks/sendSubscribe over SSE)
a2a_resp = client.a2a_send_task(
    "quote_order",
    {"unit_cents": 500, "qty": 4, "discount_pct": 25},
    task_id="task-py-1",
)
assert a2a_resp["result"]["status"]["state"] == "completed", a2a_resp
assert "1500" in a2a_resp["result"]["artifacts"][0]["parts"][0]["text"], a2a_resp

if USE_SSE:
    events = client.a2a_send_subscribe(
        "quote_order",
        {"unit_cents": 500, "qty": 4, "discount_pct": 25},
        task_id="task-py-sse-1",
    )
    assert len(events) >= 2, events
    final_payload = events[-1]["data"]
    final_task = final_payload.get("result", final_payload)
    assert final_task["status"]["state"] == "completed", events

print("PYTHON_POLYGLOT_OK:", a2a_resp["result"]["artifacts"][0]["parts"][0]["text"])

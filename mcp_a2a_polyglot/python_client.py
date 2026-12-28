#!/usr/bin/env python3
"""External Python 3 agent interoperating with Nokyma over MCP HTTP & A2A v0.2+."""
import json
import sys
import urllib.request

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8085"

with urllib.request.urlopen(f"{BASE}/.well-known/agent.json", timeout=5) as r:
    card = json.loads(r.read().decode())
assert card["name"] == "polyglot-agent", card
assert len(card.get("nokyma_signature", "")) == 128, card

# 1. MCP JSON-RPC tools/call
req = urllib.request.Request(
    f"{BASE}/mcp",
    data=json.dumps({
        "jsonrpc": "2.0",
        "id": 1,
        "method": "tools/call",
        "params": {"name": "quote_order", "arguments": {"unit_cents": 1200, "qty": 3, "discount_pct": 10}},
    }).encode(),
    headers={"Content-Type": "application/json"},
)
with urllib.request.urlopen(req, timeout=5) as r:
    mcp_resp = json.loads(r.read().decode())
assert "3240" in mcp_resp["result"]["content"][0]["text"], mcp_resp

# 2. A2A tasks/send
req = urllib.request.Request(
    f"{BASE}/a2a/tasks/send",
    data=json.dumps({
        "jsonrpc": "2.0",
        "id": "py-1",
        "method": "tasks/send",
        "params": {
            "id": "task-py-1",
            "skill": "quote_order",
            "arguments": {"unit_cents": 500, "qty": 4, "discount_pct": 25},
        },
    }).encode(),
    headers={"Content-Type": "application/json"},
)
with urllib.request.urlopen(req, timeout=5) as r:
    a2a_resp = json.loads(r.read().decode())
assert a2a_resp["result"]["status"]["state"] == "completed", a2a_resp
assert "1500" in a2a_resp["result"]["artifacts"][0]["parts"][0]["text"], a2a_resp
print("PYTHON_POLYGLOT_OK:", a2a_resp["result"]["artifacts"][0]["parts"][0]["text"])

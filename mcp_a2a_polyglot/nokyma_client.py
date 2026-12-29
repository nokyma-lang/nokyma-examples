"""Reusable zero-dependency Python 3 client SDK for Nokyma MCP HTTP & A2A v0.2+ servers.

Supports:
- Agent Card discovery (`GET /.well-known/agent.json`)
- Streamable MCP JSON-RPC (`POST /mcp`) with optional SSE (`Accept: text/event-stream`)
- Google A2A tasks (`POST /a2a/tasks/send`) and SSE streaming (`POST /a2a/tasks/sendSubscribe`)
- Optional Bearer / Macaroon token authentication (`Authorization: Bearer <token>`)
"""

from __future__ import annotations

import json
import urllib.request
from typing import Any, Dict, List, Optional


class NokymaAgentClient:
    """Minimal copy-pasteable client for Nokyma `mcp-serve --http` endpoints."""

    def __init__(
        self,
        base_url: str,
        token: Optional[str] = None,
        timeout: float = 10.0,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.token = token
        self.timeout = timeout
        self._req_id = 0

    def _next_id(self) -> int:
        self._req_id += 1
        return self._req_id

    def _headers(self, accept: str = "application/json") -> Dict[str, str]:
        headers = {
            "Content-Type": "application/json",
            "Accept": accept,
        }
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        return headers

    def discover(self) -> Dict[str, Any]:
        """Fetch the signed A2A Agent Card from `/.well-known/agent.json`."""
        req = urllib.request.Request(
            f"{self.base_url}/.well-known/agent.json",
            headers=self._headers(),
        )
        with urllib.request.urlopen(req, timeout=self.timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))

    def mcp_list_tools(self) -> List[Dict[str, Any]]:
        """List MCP tools exposed by the Nokyma agent (`POST /mcp`, `tools/list`)."""
        payload = {
            "jsonrpc": "2.0",
            "id": self._next_id(),
            "method": "tools/list",
            "params": {},
        }
        resp = self._post_json("/mcp", payload)
        return resp.get("result", {}).get("tools", [])

    def mcp_call_tool(
        self,
        name: str,
        arguments: Dict[str, Any],
        stream_sse: bool = False,
    ) -> Dict[str, Any]:
        """Invoke an MCP tool over JSON or `text/event-stream` SSE (`POST /mcp`)."""
        payload = {
            "jsonrpc": "2.0",
            "id": self._next_id(),
            "method": "tools/call",
            "params": {"name": name, "arguments": arguments},
        }
        if stream_sse:
            events = self._post_sse("/mcp", payload)
            return events[-1]["data"] if events else {}
        return self._post_json("/mcp", payload)

    def a2a_send_task(
        self,
        skill: str,
        arguments: Dict[str, Any],
        task_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Execute an A2A v0.2+ task synchronously (`POST /a2a/tasks/send`)."""
        tid = task_id or f"task-py-{self._next_id()}"
        payload = {
            "jsonrpc": "2.0",
            "id": f"py-{self._req_id}",
            "method": "tasks/send",
            "params": {
                "id": tid,
                "skill": skill,
                "arguments": arguments,
            },
        }
        return self._post_json("/a2a/tasks/send", payload)

    def a2a_send_subscribe(
        self,
        skill: str,
        arguments: Dict[str, Any],
        task_id: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        """Stream A2A task lifecycle events over SSE (`POST /a2a/tasks/sendSubscribe`)."""
        tid = task_id or f"task-py-sse-{self._next_id()}"
        payload = {
            "jsonrpc": "2.0",
            "id": f"py-sse-{self._req_id}",
            "method": "tasks/sendSubscribe",
            "params": {
                "id": tid,
                "skill": skill,
                "arguments": arguments,
            },
        }
        return self._post_sse("/a2a/tasks/sendSubscribe", payload)

    def _post_json(self, path: str, body: Dict[str, Any]) -> Dict[str, Any]:
        req = urllib.request.Request(
            f"{self.base_url}{path}",
            data=json.dumps(body).encode("utf-8"),
            headers=self._headers("application/json"),
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=self.timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))

    def _post_sse(self, path: str, body: Dict[str, Any]) -> List[Dict[str, Any]]:
        req = urllib.request.Request(
            f"{self.base_url}{path}",
            data=json.dumps(body).encode("utf-8"),
            headers=self._headers("text/event-stream"),
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=self.timeout) as resp:
            raw = resp.read().decode("utf-8")
        return parse_sse_events(raw)


def parse_sse_events(raw_stream: str) -> List[Dict[str, Any]]:
    """Parse standard `event:` / `data:` Server-Sent Events frames."""
    events: List[Dict[str, Any]] = []
    event_name = "message"
    data_lines: List[str] = []

    for line in raw_stream.splitlines():
        if line == "":
            if data_lines:
                raw_data = "\n".join(data_lines)
                try:
                    parsed: Any = json.loads(raw_data)
                except json.JSONDecodeError:
                    parsed = raw_data
                events.append({"event": event_name, "data": parsed})
                event_name = "message"
                data_lines = []
        elif line.startswith("event:"):
            event_name = line[len("event:") :].strip()
        elif line.startswith("data:"):
            data_lines.append(line[len("data:") :].strip())

    if data_lines:
        raw_data = "\n".join(data_lines)
        try:
            parsed = json.loads(raw_data)
        except json.JSONDecodeError:
            parsed = raw_data
        events.append({"event": event_name, "data": parsed})

    return events

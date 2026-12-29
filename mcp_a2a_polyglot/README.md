# Polyglot MCP + A2A HTTP Showcase & Client SDKs (`Nokyma v2.x`)

Demonstrates a **Nokyma Edition 2027** agent ([`agent.nk`](agent.nk)) serving **Streamable MCP HTTP** (`POST /mcp`) and **Google A2A v0.2+** (`GET /.well-known/agent.json`, `POST /a2a/tasks/send`, `POST /a2a/tasks/sendSubscribe`) to reusable zero-dependency **Python 3** and **Node.js / TypeScript** client SDKs.

## Reusable Client SDKs

- **Python 3**: [`nokyma_client.py`](nokyma_client.py) — `NokymaAgentClient(base_url, token=...)` with `discover()`, `mcp_list_tools()`, `mcp_call_tool(..., stream_sse=...)`, `a2a_send_task()`, and `a2a_send_subscribe()`.
- **TypeScript / Node.js**: [`nokyma_client.mjs`](nokyma_client.mjs) + [`nokyma_client.d.ts`](nokyma_client.d.ts) — `NokymaAgentClient` with `discover()`, `mcpListTools()`, `mcpCallTool()`, `a2aSendTask()`, and `a2aSendSubscribe()`.
- Both SDKs support **SSE (`text/event-stream`)** and **Bearer / Macaroon token authentication** (`NOKYMA_TOKEN`).

## Run Locally

```bash
# 1. Start Nokyma MCP + A2A HTTP server (optionally with --auth-key secret123)
nokymac mcp-serve mcp_a2a_polyglot/agent.nk --http 127.0.0.1:8085 --name polyglot-agent --version 2.3.0

# 2. In another terminal, run both external clients (add --sse and NOKYMA_TOKEN=... for streaming + auth):
python3 mcp_a2a_polyglot/python_client.py http://127.0.0.1:8085
node mcp_a2a_polyglot/ts_client.mjs http://127.0.0.1:8085
```

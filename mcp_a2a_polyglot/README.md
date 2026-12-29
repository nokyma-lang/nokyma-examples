# Polyglot MCP + A2A HTTP Showcase (`Nokyma v2.0.0`)

Demonstrates a **Nokyma Edition 2027** agent ([`agent.nk`](agent.nk)) serving **Streamable MCP HTTP** (`POST /mcp`) and **Google A2A v0.2+** (`GET /.well-known/agent.json`, `POST /a2a/tasks/send`) to external **Python 3** ([`python_client.py`](python_client.py)) and **Node.js / TypeScript** ([`ts_client.mjs`](ts_client.mjs)) agents.

## Run Locally

```bash
# 1. Start Nokyma MCP + A2A HTTP server
nokymac mcp-serve mcp_a2a_polyglot/agent.nk --http 127.0.0.1:8085 --name polyglot-agent --version 2.0.0

# 2. In another terminal, run both external clients:
python3 mcp_a2a_polyglot/python_client.py http://127.0.0.1:8085
node mcp_a2a_polyglot/ts_client.mjs http://127.0.0.1:8085
```

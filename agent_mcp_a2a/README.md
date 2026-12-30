# Nokyma Agent Showcase: Auto-MCP, A2A Agent Card, Signed Contracts, Macaroon Delegation & Sandbox/WASM

Runnable reference examples demonstrating Nokyma's AI-First agent features (`v1.3`–`v3.0.0`).

## Files

- [`pricing_agent.nk`](pricing_agent.nk): Annotated `/// @mcp` & `/// @a2a` tools + generic `[T: Ord]` / `[T: Eq + Hash]` algorithms.
- [`delegation_and_queue.nk`](delegation_and_queue.nk): End-to-end Ed25519 A2A envelopes, Macaroon capability attenuation, persistent `KvStore` sliding-window replay guard, and idempotent `QueueCap` with W3C `traceparent` propagation.
- [`wasm_pricing_kernel.nk`](wasm_pricing_kernel.nk): Pure deterministic WebAssembly 1.0 MVP kernel using linear memory (`String`, `List`, `struct`) and fuel metering (`v3.0.0`).
- [`demo_ast_patch.sh`](demo_ast_patch.sh): End-to-end canonical AST JSON (`nokymac ast --json`) and atomic structural patching (`nokymac patch --ops-json`) demo (`v3.0.0`).

## Try It Step by Step

### 1. Run & Test Both Modules
```bash
nokymac test agent_mcp_a2a/pricing_agent.nk agent_mcp_a2a/delegation_and_queue.nk
nokymac run agent_mcp_a2a/delegation_and_queue.nk
```

### 2. Zero-Boilerplate A2A Agent Card & MCP Server
```bash
# Generate /.well-known/agent.json directly from /// @mcp / /// @a2a functions
nokymac agent-card agent_mcp_a2a/pricing_agent.nk \
  --name pricing-agent --version 3.0.0 --url https://agent.example.com

# Generate a standalone typed .nk MCP server wrapper (zero manual JSON Schema!)
nokymac mcp-codegen agent_mcp_a2a/pricing_agent.nk --out /tmp/pricing_mcp_server.nk

# Serve pricing_agent.nk directly over MCP JSON-RPC 2.0 stdio
printf '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}\n{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"quote_price_cents","arguments":{"base_cents":10000,"tax_bps":2100}}}\n' \
  | nokymac mcp-serve agent_mcp_a2a/pricing_agent.nk
```

### 3. Ed25519-Signed Inter-Agent Contracts & CI Diff
```bash
# Emit and sign contract (AST SHA-256 + JSON Schema 2020-12 + OpenAPI 3.1.0 + Ed25519)
nokymac contract emit agent_mcp_a2a/pricing_agent.nk \
  --sign-key 1111111111111111111111111111111111111111111111111111111111111111 \
  --out /tmp/pricing.contract.json

# Verify Ed25519 signature & canonical SHA-256 (fail-closed)
nokymac contract verify /tmp/pricing.contract.json

# Compare two contract versions in CI (exits 1 on breaking changes)
nokymac contract diff /tmp/pricing.contract.json /tmp/pricing.contract.json --json
```

### 4. Canonical AST JSON & Structural Patching (`v3.0.0`)
```bash
./agent_mcp_a2a/demo_ast_patch.sh
```

### 5. Hardened OS Sandbox & Deterministic WebAssembly (`v3.0.0` Linear Memory)
```bash
# Execute under Linux rlimits + PR_SET_NO_NEW_PRIVS + seccomp-BPF + Landlock
nokymac run --sandbox --max-steps 100000 agent_mcp_a2a/pricing_agent.nk

# Compile String/List/struct pricing kernel to standalone WebAssembly 1.0 MVP with fuel metering
nokymac build --target wasm --max-steps 50000 -o /tmp/pricing_kernel.wasm agent_mcp_a2a/wasm_pricing_kernel.nk
node -e 'import("node:fs").then(async fs => { const { instance } = await WebAssembly.instantiate(fs.readFileSync("/tmp/pricing_kernel.wasm"), {}); console.log("WASM main() =", Number(instance.exports.main())); })'
```

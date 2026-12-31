# Examples Catalog & Maturity Status (`v0.10.0-alpha.2`)

| Example | Category | Current Status | Notes |
| :--- | :--- | :--- | :--- |
| [`golden_crud/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/golden_crud) | Minimal HTTP CRUD | Prototype | Good starting point for syntax & `Result`/`?` |
| [`golden_tx/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/golden_tx) | PostgreSQL TX | Prototype | Illustrates `unique PgTx` & migrations |
| [`golden_validation/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/golden_validation) | Validation & ADTs | Prototype | Pure validation pipelines |
| [`golden_workers/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/golden_workers) | Concurrency | Prototype | `sync`/`spawn` + `Channel[JobMsg]` |
| [`agent_mcp_a2a/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/agent_mcp_a2a) | MCP / A2A / AST Patch | Updated (`v0.10.0-alpha.2`) | Uses MCP `2026-07-28` (`server/discover`), A2A `1.0` (`/.well-known/agent-card.json`) & loopback-default HTTP (`nokyma#257`–`#259` closed) |
| [`mcp_a2a_polyglot/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/mcp_a2a_polyglot) | Python & TS Clients | Updated (`v0.10.0-alpha.2`) | Compatible with A2A `1.0` and MCP `2026-07-28` |
| [`agent_wasm_plugin/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/agent_wasm_plugin) | WASM Sandbox | Hardening (Gate 2) | All Gate 1 P0s closed; do not run untrusted code in production until Gate 2 external audit closes |
| [`signed_packages/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/signed_packages) | Ed25519 Provenance | Hardened (`v0.9.0-alpha.2+`) | Fail-closed empty `allow_caps` enforced (`nokyma#253` closed) |
| [`pet_shop/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/pet_shop) | Full-Stack CQRS | Prototype (MongoDB frozen) | MongoDB driver is frozen during Gate 1 (`nokyma#262`) |
| [`concurrency_pool/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/concurrency_pool) | Worker Pool | Prototype | VM & AOT pthreads |
| [`aot_benchmarks/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/aot_benchmarks) | C11 AOT Compute | Prototype | Numeric & matrix compute kernels |

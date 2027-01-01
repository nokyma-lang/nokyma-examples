# Examples Catalog & Maturity Status (`v0.10.0-beta.2`)

| Example | Category | Current Status | Notes |
| :--- | :--- | :--- | :--- |
| [`pet_shop/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/pet_shop) | **Reference App (CQRS + MCP)** | **Updated (`v0.10.0-beta.2`)** | Flagship AI-First reference app: P0-1 root-only caps, CI `nokymac perms` gate, modular `mcp_tools.nk` (MCP `2026-07-28`), dedicated `<70ms` `petshop_test.nk`, [File-by-File Guide](PetShop-Architecture-and-File-by-File-Guide). MongoDB driver remains frozen during Gate 1 (`nokyma#262`). |
| [`golden_crud/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/golden_crud) | Minimal HTTP CRUD | Updated (`v0.10.0-beta.2`) | P0-1 root-only `NetCap`; minimal starting point for syntax & `Result`/`?` |
| [`golden_tx/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/golden_tx) | PostgreSQL TX | Updated (`v0.10.0-beta.2`) | P0-1 root-only caps; illustrates `unique PgTx` auto-rollback & migrations |
| [`golden_validation/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/golden_validation) | Validation & ADTs | Prototype | Pure validation pipelines |
| [`golden_workers/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/golden_workers) | Concurrency | Prototype | `sync`/`spawn` + `Channel[JobMsg]` |
| [`agent_mcp_a2a/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/agent_mcp_a2a) | MCP / A2A / AST Patch | Updated (`v0.10.0-beta.2`) | Uses MCP `2026-07-28` (`server/discover`), A2A `1.0` (`/.well-known/agent-card.json`) & loopback-default HTTP (`nokyma#257`–`#259` closed) |
| [`mcp_a2a_polyglot/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/mcp_a2a_polyglot) | Python & TS Clients | Updated (`v0.10.0-beta.2`) | Compatible with A2A `1.0` and MCP `2026-07-28` |
| [`agent_wasm_plugin/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/agent_wasm_plugin) | WASM Sandbox | Hardening (Gate 2) | All Gate 1 P0s closed; do not run untrusted code in production until Gate 2 external audit closes |
| [`signed_packages/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/signed_packages) | Ed25519 Provenance | Hardened (`v0.9.0-alpha.2+`) | Fail-closed empty `allow_caps` enforced (`nokyma#253` closed) |
| [`concurrency_pool/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/concurrency_pool) | Worker Pool | Prototype | VM & AOT pthreads |
| [`aot_benchmarks/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/aot_benchmarks) | C11 AOT Compute | Prototype | Numeric & matrix compute kernels |

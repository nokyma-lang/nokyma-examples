# Examples Catalog & Maturity Status (`v0.10.0-beta.4`)

## Progressive Learning Ramp
- **Level 1 (Minimal Foundations):** `golden_crud/` → `golden_tx/` → `golden_validation/` → `golden_workers/`
- **Level 2 (Agent & Protocol Services):** `agent_mcp_a2a/` → `mcp_a2a_polyglot/` → `agent_wasm_plugin/`
- **Level 3 (Full Reference Architecture):** `pet_shop/` (SQL migrations, resilient outbox leases & DLQ replay, staged content-addressed photo saga, MCP `2026-07-28`, `GET /ready`, `O(1)` `/metrics`)

| Example | Category | Current Status | Notes |
| :--- | :--- | :--- | :--- |
| [`pet_shop/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/pet_shop) | **Level 3 — Reference App (CQRS + MCP)** | **Updated (`v0.10.0-beta.4`)** | Flagship AI-First reference app: P0-1 root-only caps, CI `nokymac perms` gate, versioned SQL migrations (`001`+`002`), resilient outbox leases & DLQ replay, staged photo saga, recoverable `*_try` drivers, modular `mcp_tools.nk` (MCP `2026-07-28`), dedicated `<70ms` `petshop_test.nk` (`8/8`), [File-by-File Guide](PetShop-Architecture-and-File-by-File-Guide). |
| [`golden_json/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/golden_json) | Level 1 — JSON and integer cents | VM on `v0.10.0-beta.4` | IDs as strings, monetary amounts in cents. See [native caveat](https://github.com/nokyma-lang/nokyma/issues/289). |
| [`golden_crud/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/golden_crud) | Level 1 — Minimal HTTP CRUD | Updated (`v0.10.0-beta.4`) | P0-1 root-only `NetCap`; minimal starting point for syntax & `Result`/`?` |
| [`golden_tx/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/golden_tx) | Level 1 — PostgreSQL TX | Updated (`v0.10.0-beta.4`) | P0-1 root-only caps; illustrates `unique PgTx` auto-rollback & migrations |
| [`golden_validation/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/golden_validation) | Level 1 — Validation & ADTs | Prototype | Pure validation pipelines |
| [`golden_workers/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/golden_workers) | Level 1 — Concurrency | Prototype | `sync`/`spawn` + `Channel[JobMsg]` |
| [`agent_mcp_a2a/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/agent_mcp_a2a) | MCP / A2A / AST Patch | Updated (`v0.10.0-beta.4`) | Uses MCP `2026-07-28` (`server/discover`), A2A `1.0` (`/.well-known/agent-card.json`) & loopback-default HTTP (`nokyma#257`–`#259` closed) |
| [`mcp_a2a_polyglot/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/mcp_a2a_polyglot) | Python & TS Clients | Updated (`v0.10.0-beta.4`) | Compatible with A2A `1.0` and MCP `2026-07-28` |
| [`agent_wasm_plugin/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/agent_wasm_plugin) | WASM Sandbox | Hardening (Gate 2) | All Gate 1 P0s closed; do not run untrusted code in production until Gate 2 external audit closes |
| [`signed_packages/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/signed_packages) | Ed25519 Provenance | Hardened (`v0.9.0-alpha.2+`) | Fail-closed empty `allow_caps` enforced (`nokyma#253` closed) |
| [`concurrency_pool/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/concurrency_pool) | Worker Pool | Prototype | VM & AOT pthreads |
| [`aot_benchmarks/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/aot_benchmarks) | C11 AOT Compute | Prototype | Numeric & matrix compute kernels |

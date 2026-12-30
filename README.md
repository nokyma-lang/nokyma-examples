<p align="right"><strong>English</strong> | <a href="README.es.md">Español</a></p>

<p align="center"><img src="assets/logo.jpeg" alt="Nokyma — The LLM-Native Language" width="180" /></p>

# Nokyma Official Examples (`nokyma-examples` — Edition 2027 LTS · `v3.0.0`)

> [!WARNING]
> **Status: Edition 2027 (`v3.0.0`, Pre-External Audit).** These showcase applications consume pinned `nokymac` binaries (`v3.0.0`, SHA-256 verified) from [**`nokyma-lang/nokyma`**](https://github.com/nokyma-lang/nokyma/releases). In `staging` and `prod`, `pet_shop/server.nk` enforces **fail-closed secret validation** (rejecting empty, default, and `.env.example` placeholder credentials) and disables demo login accounts in `prod`.

## Included Showcases

| Example | Highlights |
| :--- | :--- |
| [**`pet_shop/`**](pet_shop/) | Modern Nokyma-branded 8-language Web UI (`http://localhost:8080`, light/dark mode) + CQRS REST API with PostgreSQL 16 (`unique PgTx` + auto-ROLLBACK), typed `json_decode[T]`, `FsCap`-confined companion animal photo storage (`POST/GET/DELETE /pets/:id/photo` with JPEG/PNG/WebP magic-byte validation), 6 seeded pets with real photos in `dev`, live `POST /mcp` JSON-RPC 2.0 server (`std/mcp.nk`), Transactional Outbox -> MongoDB 7 CQRS projections, `GET /metrics` (16 Prometheus v3 families), `GET /admin/traces`, **Prometheus (`:9090`) + Grafana 11.5 (`:3000`)**, and 0 EUR/mo Cloud Run deploy guide. |
| [**`agent_wasm_plugin/`**](agent_wasm_plugin/) | **Zero-Trust Untrusted Agent Plugin Runtime (`v3.0.0`)**: Ed25519 signature check + static capability audit (`nokymac inspect --json`) + declarative `nokyma.wasm_policy.v1` (`policy.json`) + structured JSONL audit log (`nokymac wasm-policy run`) + deterministic fuel/memory trap verification. |
| [**`agent_mcp_a2a/`**](agent_mcp_a2a/) | Native MCP & A2A agent server with attenuated Macaroon verification, Production WASM pricing kernel (`wasm_pricing_kernel.nk`), and deep AST `v3` + structural `nokymac patch` workflow (`demo_ast_patch.sh`). |
| [**`mcp_a2a_polyglot/`**](mcp_a2a_polyglot/) | Reusable **Python & TypeScript** A2A + MCP client SDKs talking to a live Nokyma agent over HTTP/SSE + Macaroons. |
| [**`golden_crud/`**](golden_crud/) | Minimal HTTP CRUD + JSON validation using generic `Result[T, E]`, `?`, `Money`, and `std/http_router.nk`. |
| [**`golden_tx/`**](golden_tx/) | Transactional PostgreSQL ledger loading `migrations/001_init.sql`, generic `Result[String, String]`, `?`, and Perceus auto-ROLLBACK. |
| [**`golden_validation/`**](golden_validation/) | Declarative inline validation with `std/validation.nk`, pipelines, and custom ADTs. |
| [**`golden_workers/`**](golden_workers/) | Structured concurrency (`sync`/`spawn`) with typed `JobMsg` ADT over `Channel[JobMsg]`. |
| [**`concurrency_pool/`**](concurrency_pool/) | Bounded multi-threaded fan-out/fan-in worker pool using typed `JobMsg` ADT (VM & Native AOT pthreads). |
| [**`signed_packages/`**](signed_packages/) | Supply-chain provenance with Ed25519 AST-anchored signatures and `nokyma.policy.json` (`allow_caps = ["PURE_COMPUTATION"]`). |
| [**`aot_benchmarks/`**](aot_benchmarks/) | Native C11 AOT (`-O3`) numeric and Perceus zero-copy matrix benchmarks. |

## Quick Start (`v3.0.0`)

```bash
# 1. Launch PetShop Web UI (:8080) + CQRS API + PostgreSQL 16 + MongoDB 7 + Prometheus (:9090) + Grafana (:3000)
cp .env.example .env   # Dev defaults work out of the box; set NOKYMA_STAGE=prod + strong secrets for production
docker compose up -d --build

# 2. Run the Zero-Trust WASM Agent Plugin showcase with declarative policy & JSONL audit log
nokymac build --target wasm --wasm-policy agent_wasm_plugin/policy.json \
  -o /tmp/pricing_plugin.wasm agent_wasm_plugin/plugins/pricing_plugin.nk
nokymac wasm-policy run /tmp/pricing_plugin.wasm \
  --policy agent_wasm_plugin/policy.json --audit-log /tmp/audit.jsonl --json
node agent_wasm_plugin/runner.mjs

# 3. Or run PetShop verification, Ed25519 package verify, or C11 AOT benchmark locally
nokymac check-config pet_shop/config prod
nokymac run pet_shop/e2e_verify.nk
nokymac pkg verify signed_packages/vendor/pure_pricing/lib.nk --allow-caps PURE_COMPUTATION
nokymac build --native -o /tmp/fib aot_benchmarks/fib_collatz.nk && /tmp/fib
```

## Related Repositories

- [**`nokyma-lang/nokyma`**](https://github.com/nokyma-lang/nokyma) — Core compiler (`nokymac v3.0.0` Edition 2027 LTS), 13 workspace crates, Edition 2027 Spec, MCP/A2A server, and GitHub Releases.
- [**`nokyma-lang/nokyma-playground`**](https://github.com/nokyma-lang/nokyma-playground) — Interactive 8-language Web Playground with Browser WASM runner, WASM Host sandbox, AST `v3` & Patch inspector, and `nokyma-doc`.

## License

Dual-licensed under **MIT OR Apache-2.0**.

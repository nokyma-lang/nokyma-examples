<p align="right"><strong>English</strong> | <a href="README.es.md">Español</a></p>

<p align="center"><img src="assets/logo.jpeg" alt="Nokyma — The LLM-Native Language" width="180" /></p>

# Nokyma Official Examples (`nokyma-examples` — Technical Preview)

> [!WARNING]
> **Status: Technical Preview (Pre-Audit).** These showcase applications consume pinned `nokymac` binaries (`v1.3.0`, SHA-256 verified) from [**`nokyma-lang/nokyma`**](https://github.com/nokyma-lang/nokyma/releases). In `staging` and `prod`, `pet_shop/server.nk` enforces **fail-closed secret validation** (rejecting empty, default, and `.env.example` placeholder credentials) and disables demo login accounts in `prod`.

## Included Showcases

| Example | Highlights |
| :--- | :--- |
| [**`pet_shop/`**](pet_shop/) | Modern Nokyma-branded 8-language Web UI (`http://localhost:8080`, light/dark mode) + CQRS REST API with PostgreSQL 16 (`unique PgTx` + auto-ROLLBACK), typed `json_decode[T]`, `FsCap`-confined companion animal photo storage (`POST/GET/DELETE /pets/:id/photo` with JPEG/PNG/WebP magic-byte validation), 6 seeded pets with real photos in `dev`, live `POST /mcp` JSON-RPC 2.0 server (`std/mcp.nk`), Transactional Outbox -> MongoDB 7 CQRS projections, `GET /metrics` (16 Prometheus v3 families), `GET /admin/traces`, and pre-provisioned **Prometheus (`:9090`) + Grafana 11.5 (`:3000`)** 24-panel observability dashboard. |
| [**`golden_crud/`**](golden_crud/) | Minimal HTTP CRUD + JSON validation using generic `Result[T, E]`, `?`, `Money`, and `std/http_router.nk`. |
| [**`golden_tx/`**](golden_tx/) | Transactional PostgreSQL ledger loading `migrations/001_init.sql`, generic `Result[String, String]`, `?`, and Perceus auto-ROLLBACK. |
| [**`golden_validation/`**](golden_validation/) | Declarative inline validation with `std/validation.nk`, pipelines, and custom ADTs. |
| [**`golden_workers/`**](golden_workers/) | Structured concurrency (`sync`/`spawn`) with typed `JobMsg` ADT over `Channel[JobMsg]`. |
| [**`concurrency_pool/`**](concurrency_pool/) | Bounded multi-threaded fan-out/fan-in worker pool using typed `JobMsg` ADT (VM & Native AOT pthreads). |
| [**`signed_packages/`**](signed_packages/) | Supply-chain provenance with Ed25519 AST-anchored signatures and `nokyma.policy.json` (`allow_caps = ["PURE_COMPUTATION"]`). |
| [**`aot_benchmarks/`**](aot_benchmarks/) | Native C11 AOT (`-O3`) numeric and Perceus zero-copy matrix benchmarks. |

## Quick Start

```bash
# 1. Launch PetShop Web UI (:8080) + CQRS API + PostgreSQL 16 + MongoDB 7 + Prometheus (:9090) + Grafana (:3000)
cp .env.example .env   # Dev defaults work out of the box; set NOKYMA_STAGE=prod + strong secrets for production
docker compose up -d --build

# 2. Or run directly with a local `nokymac` binary
nokymac check-config pet_shop/config prod
nokymac run pet_shop/e2e_verify.nk
nokymac pkg verify signed_packages/vendor/pure_pricing/lib.nk --allow-caps PURE_COMPUTATION
nokymac build --native -o /tmp/fib aot_benchmarks/fib_collatz.nk && /tmp/fib
```

## Related Repositories

- [**`nokyma-lang/nokyma`**](https://github.com/nokyma-lang/nokyma) — Core compiler (`nokymac`), 12 workspace crates, MCP server, and GitHub Releases.
- [**`nokyma-lang/nokyma-playground`**](https://github.com/nokyma-lang/nokyma-playground) — Interactive 8-language Web Playground with read-only PetShop proxy & fail-closed Language Lab.

## License

Dual-licensed under **MIT OR Apache-2.0**.

<p align="right"><strong>English</strong> | <a href="README.es.md">Español</a></p>

<p align="center"><img src="assets/logo.jpeg" alt="Nokyma — Experimental Reference Examples" width="180" /></p>

# Nokyma Experimental Examples (`nokyma-examples` · `v0.10.0-beta.4` Pre-1.0)

<p align="center">
  <a href="https://github.com/nokyma-lang/nokyma-examples/wiki"><strong>📖 Examples Wiki</strong></a> ·
  <a href="https://github.com/nokyma-lang/nokyma/wiki">Core Nokyma Wiki</a> ·
  <a href="https://github.com/nokyma-lang/nokyma-playground/wiki">Playground Wiki</a>
</p>

> [!CAUTION]
> **Status: Experimental Pre-1.0 (`v0.10.0-beta.4` — NOT Production-Ready).**
> These are **experimental reference prototypes** illustrating Nokyma syntax, MCP `2026-07-28`, A2A `1.0`, WASM policies, and CQRS architectures. Phases 61–62 closed all reproduced **P0** defects (`#253`, `#254`, `#257`, `#258`) and **P1-5** (`#259`), leaving **zero open P0s**; however, **do NOT deploy to production** until Gate 1 exit (live multi-model benchmark) and Gate 2 independent external security audits are completed.
>
> *Versioning Note:* Nokyma uses honest pre-1.0 SemVer (`v0.10.0-beta.4`). `Dockerfile`, `pet_shop/Dockerfile.cloudrun`, and CI all pin the signed `v0.10.0-beta.4` release archive with verified SHA-256 checksums.

## Progressive Learning Ramp (Start Small, Scale Up)

Instead of duplicating PetShop into multiple variants, follow this three-level ramp (for both humans and LLM coding agents):

1. **Level 1 — Minimal Foundations (`~50–90 LOC`):** [`golden_crud/`](golden_crud/) (HTTP + JSON + `Result`/`?`) → [`golden_tx/`](golden_tx/) (PostgreSQL `unique PgTx` + SQL migrations) → [`golden_validation/`](golden_validation/) & [`golden_workers/`](golden_workers/).
2. **Level 2 — Agent & Protocol Services:** [`agent_mcp_a2a/`](agent_mcp_a2a/) (MCP `2026-07-28`, A2A `1.0`, AST `v3` & `nokymac patch`) + [`mcp_a2a_polyglot/`](mcp_a2a_polyglot/) (Python/TS clients) + [`agent_wasm_plugin/`](agent_wasm_plugin/).
3. **Level 3 — Full Reference Architecture:** [`pet_shop/`](pet_shop/) (PostgreSQL 16 versioned migrations, resilient Outbox with leases & DLQ replay, content-addressed photo saga + GC, MongoDB CQRS read view, JWT HS256 RBAC, live `POST /mcp`, and `O(1)` Prometheus `/metrics`).

## Included Experimental Showcases

| Example | Highlights |
| :--- | :--- |
| [**`pet_shop/`**](pet_shop/) | **Level 3 Reference App:** Web UI (`http://localhost:8080`) + CQRS REST API with PostgreSQL 16 (`unique PgTx` + versioned SQL migrations), recoverable `*_try` drivers, Outbox leases & DLQ replay, content-addressed `FsCap` photo saga, live `POST /mcp`, `GET /ready`, and `O(1)` Prometheus (`:9090`) + Grafana (`:3000`). See [`pet_shop/DEPLOY_CLOUD_RUN.md`](pet_shop/DEPLOY_CLOUD_RUN.md). |
| [**`agent_wasm_plugin/`**](agent_wasm_plugin/) | Prototype WASM agent plugin runner with `nokyma.wasm_policy.v1`, JSONL audit log, and fuel/memory trap verification. *(Hardening in Gate 2.)* |
| [**`agent_mcp_a2a/`**](agent_mcp_a2a/) | Prototype MCP `2026-07-28` & A2A `1.0` server + WASM pricing kernel + AST `v3` & `nokymac patch` script (`demo_ast_patch.sh`). |
| [**`mcp_a2a_polyglot/`**](mcp_a2a_polyglot/) | Python & TypeScript A2A + MCP client scripts talking to a local Nokyma server. |
| [**`golden_crud/`**](golden_crud/) | Minimal HTTP CRUD + JSON validation using `Result[T, E]`, `?`, `Money`, and `std/http_router.nk`. |
| [**`golden_tx/`**](golden_tx/) | Transactional PostgreSQL ledger loading `migrations/001_init.sql` with Perceus auto-ROLLBACK. |
| [**`golden_validation/`**](golden_validation/) | Declarative inline validation with `std/validation.nk`, pipelines, and custom ADTs. |
| [**`golden_workers/`**](golden_workers/) | Structured concurrency (`sync`/`spawn`) with typed `JobMsg` ADT over `Channel[JobMsg]`. |
| [**`concurrency_pool/`**](concurrency_pool/) | Bounded multi-threaded fan-out/fan-in worker pool (VM & Native AOT pthreads). |
| [**`signed_packages/`**](signed_packages/) | Ed25519 AST-anchored signatures and `nokyma.policy.json` (fail-closed empty `allow_caps` enforced in `v0.9.0-alpha.2`). |
| [**`aot_benchmarks/`**](aot_benchmarks/) | Native C11 AOT (`-O3`) numeric and Perceus zero-copy matrix benchmarks. |

## Quick Start (Local Development Only)

```bash
# 1. Launch PetShop stack locally (dev defaults only; do NOT expose publicly)
cp .env.example .env
docker compose up -d --build

# 2. Run the prototype WASM plugin showcase locally
nokymac build --target wasm --wasm-policy agent_wasm_plugin/policy.json \
  -o /tmp/pricing_plugin.wasm agent_wasm_plugin/plugins/pricing_plugin.nk
nokymac wasm-policy run /tmp/pricing_plugin.wasm \
  --policy agent_wasm_plugin/policy.json --audit-log /tmp/audit.jsonl --json
node agent_wasm_plugin/runner.mjs
```

## Related Repositories & Wikis

- [**`nokyma-lang/nokyma`**](https://github.com/nokyma-lang/nokyma) ([Wiki](https://github.com/nokyma-lang/nokyma/wiki)) — Core compiler (`nokymac v0.10.0-beta.4`), Gate 1–3 Roadmap, and Gate 1 exit tracker.
- [**`nokyma-lang/nokyma-playground`**](https://github.com/nokyma-lang/nokyma-playground) ([Wiki](https://github.com/nokyma-lang/nokyma-playground/wiki)) — Experimental Web Playground with Linux OS kernel isolation (`THREAT_MODEL.md`).

## License

Dual-licensed under **MIT OR Apache-2.0**.

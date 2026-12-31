<p align="right"><strong>English</strong> | <a href="README.es.md">Español</a></p>

<p align="center"><img src="assets/logo.jpeg" alt="Nokyma — Experimental Reference Examples" width="180" /></p>

# Nokyma Experimental Examples (`nokyma-examples` · `v0.9.0-alpha.1` Pre-1.0)

<p align="center">
  <a href="https://github.com/nokyma-lang/nokyma-examples/wiki"><strong>📖 Examples Wiki</strong></a> ·
  <a href="https://github.com/nokyma-lang/nokyma/wiki">Core Nokyma Wiki</a> ·
  <a href="https://github.com/nokyma-lang/nokyma-playground/wiki">Playground Wiki</a>
</p>

> [!CAUTION]
> **Status: Experimental Pre-1.0 (`v0.9.0-alpha.1` — NOT Production-Ready).**
> These are **experimental reference prototypes** illustrating Nokyma syntax, MCP/A2A patterns, WASM policies, and CQRS architectures. **Do NOT deploy them to production or use them to execute untrusted agent-generated code** while Gate 1 P0 defects ([`nokyma#253`](https://github.com/nokyma-lang/nokyma/issues/253), [`nokyma#254`](https://github.com/nokyma-lang/nokyma/issues/254), [`nokyma#257`](https://github.com/nokyma-lang/nokyma/issues/257), [`nokyma#258`](https://github.com/nokyma-lang/nokyma/issues/258)) remain open.
>
> *Versioning Note:* Nokyma reset its version from legacy prototype tags (`v1.x`–`v3.0.0`) to honest pre-1.0 SemVer (`0.9.0-alpha.1`). Until the first `v0.9.0-alpha.x` binary release is published, `Dockerfile` may pin the latest published legacy release artifact or build from `nokyma` `main`.

## Included Experimental Showcases

| Example | Highlights |
| :--- | :--- |
| [**`pet_shop/`**](pet_shop/) | Prototype Web UI (`http://localhost:8080`) + CQRS REST API with PostgreSQL 16 (`unique PgTx`), typed `json_decode[T]`, `FsCap` photo storage, `POST /mcp` JSON-RPC endpoint, Outbox → MongoDB 7 projections, Prometheus (`:9090`) + Grafana (`:3000`). *(Experimental prototype; MongoDB driver is frozen during Gate 1.)* |
| [**`agent_wasm_plugin/`**](agent_wasm_plugin/) | Prototype WASM agent plugin runner with `nokyma.wasm_policy.v1`, JSONL audit log, and fuel/memory trap verification. *(Hardening in Gate 1–2.)* |
| [**`agent_mcp_a2a/`**](agent_mcp_a2a/) | Prototype MCP & A2A server + WASM pricing kernel + AST `v3` & `nokymac patch` script (`demo_ast_patch.sh`). *(Upgrading to MCP `2026-07-28` and A2A `1.0` in Gate 1 [`#258`](https://github.com/nokyma-lang/nokyma/issues/258).)* |
| [**`mcp_a2a_polyglot/`**](mcp_a2a_polyglot/) | Python & TypeScript A2A + MCP client scripts talking to a local Nokyma server. |
| [**`golden_crud/`**](golden_crud/) | Minimal HTTP CRUD + JSON validation using `Result[T, E]`, `?`, `Money`, and `std/http_router.nk`. |
| [**`golden_tx/`**](golden_tx/) | Transactional PostgreSQL ledger loading `migrations/001_init.sql` with Perceus auto-ROLLBACK. |
| [**`golden_validation/`**](golden_validation/) | Declarative inline validation with `std/validation.nk`, pipelines, and custom ADTs. |
| [**`golden_workers/`**](golden_workers/) | Structured concurrency (`sync`/`spawn`) with typed `JobMsg` ADT over `Channel[JobMsg]`. |
| [**`concurrency_pool/`**](concurrency_pool/) | Bounded multi-threaded fan-out/fan-in worker pool (VM & Native AOT pthreads). |
| [**`signed_packages/`**](signed_packages/) | Ed25519 AST-anchored signatures and `nokyma.policy.json`. *(Default-deny empty `allow_caps` hardening tracked in [`nokyma#253`](https://github.com/nokyma-lang/nokyma/issues/253).)* |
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

- [**`nokyma-lang/nokyma`**](https://github.com/nokyma-lang/nokyma) ([Wiki](https://github.com/nokyma-lang/nokyma/wiki)) — Core compiler (`nokymac v0.9.0-alpha.1`), Gate 1–3 Roadmap, and open P0 issues.
- [**`nokyma-lang/nokyma-playground`**](https://github.com/nokyma-lang/nokyma-playground) ([Wiki](https://github.com/nokyma-lang/nokyma-playground/wiki)) — Experimental Web Playground with Linux OS kernel isolation (`THREAT_MODEL.md`).

## License

Dual-licensed under **MIT OR Apache-2.0**.

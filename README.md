<p align="right"><strong>English</strong> | <a href="README.es.md">Español</a></p>

<p align="center"><img src="assets/logo.jpeg" alt="Nokyma — The LLM-Native Language" width="180" /></p>

# Nokyma Official Examples (`nokyma-examples`)

Production-grade applications written in **Nokyma (`.nk`)** consuming prebuilt `nokymac` binaries from [**`nokyma-lang/nokyma`**](https://github.com/nokyma-lang/nokyma/releases) just like an external engineering team.

## Included Showcases

| Example | Highlights |
| :--- | :--- |
| [**`pet_shop/`**](pet_shop/) | Full CQRS REST API with PostgreSQL 16 (`unique PgTx` + auto-ROLLBACK), Transactional Outbox, MongoDB 7 read projections, multi-stage `ConfigCap` (`dev`/`staging`/`prod`), exact ISO 4217 multi-currency `/quote`, and 8-language `Accept-Language` error messages. |
| [**`signed_packages/`**](signed_packages/) | Supply-chain security with Ed25519 (RFC 8032) AST-anchored signatures and `nokyma.policy.json` (`allow_caps = ["PURE_COMPUTATION"]`). |
| [**`aot_benchmarks/`**](aot_benchmarks/) | Native AOT (`-O3` SIMD) numeric and Perceus zero-copy matrix benchmarks. |

## Quick Start

```bash
# 1. Launch PetShop CQRS + PostgreSQL 16 + MongoDB 7 via Docker Compose
docker compose up -d --build

# 2. Or run directly with a local `nokymac` binary
nokymac check-config pet_shop/config prod
nokymac run pet_shop/e2e_verify.nk
nokymac pkg verify signed_packages/vendor/pure_pricing/lib.nk --allow-caps PURE_COMPUTATION
nokymac build --native -o /tmp/fib aot_benchmarks/fib_collatz.nk && /tmp/fib
```

## Related Repositories

- [**`nokyma-lang/nokyma`**](https://github.com/nokyma-lang/nokyma) — Core compiler (`nokymac`), 11 stdlib crates, MCP server, and GitHub Releases.
- [**`nokyma-lang/nokyma-playground`**](https://github.com/nokyma-lang/nokyma-playground) — Interactive 8-language Web Playground with live PetShop UI & sandboxed Language Lab.

## License

Dual-licensed under **MIT OR Apache-2.0**.

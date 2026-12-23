<p align="right"><a href="README.md">English</a> | <strong>Español</strong></p>

<p align="center"><img src="assets/logo.jpeg" alt="Nokyma — The LLM-Native Language" width="180" /></p>

# Ejemplos Oficiales de Nokyma (`nokyma-examples`)

Aplicaciones escaparate escritas en **Nokyma (`.nk`)** que consumen binarios fijados de `nokymac` (`v1.1.2`, verificados con SHA-256) desde [**`nokyma-lang/nokyma`**](https://github.com/nokyma-lang/nokyma/releases) exactamente igual que un equipo externo.

## Aplicaciones Incluidas

| Ejemplo | Aspectos Destacados |
| :--- | :--- |
| [**`pet_shop/`**](pet_shop/) | Web UI interactiva (`http://localhost:8080`) + API REST CQRS con PostgreSQL 16 (`unique PgTx` + auto-ROLLBACK), `price_cents` entero, Transactional Outbox, proyecciones MongoDB 7, `POST /auth/login` JWT HS256 RBAC (cuentas demo deshabilitadas en `prod`), `ConfigCap` (`dev`/`staging`/`prod`), cotización ISO 4217 `/quote` y errores en 8 idiomas vía `Accept-Language`. |
| [**`golden_crud/`**](golden_crud/) | CRUD HTTP mínimo con `Result[T, E]`, `?`, `Money` y `std/http_router.nk`. |
| [**`golden_tx/`**](golden_tx/) | Transacciones PostgreSQL cargando `migrations/001_init.sql`, `Result[String, String]`, `?` y auto-ROLLBACK con Perceus. |
| [**`golden_validation/`**](golden_validation/) | Validación declarativa con `std/validation.nk`, pipelines y ADTs propios. |
| [**`golden_workers/`**](golden_workers/) | Concurrencia estructurada (`sync`/`spawn`) con ADT `JobMsg` tipado sobre `Channel[JobMsg]`. |
| [**`concurrency_pool/`**](concurrency_pool/) | Pool fan-out/fan-in acotado multihilo con ADT `JobMsg` tipado (VM y Nativo AOT pthreads). |
| [**`signed_packages/`**](signed_packages/) | Seguridad *supply-chain* con firmas Ed25519 (RFC 8032) ancladas al AST y política `nokyma.policy.json` (`allow_caps = ["PURE_COMPUTATION"]`). |
| [**`aot_benchmarks/`**](aot_benchmarks/) | Benchmarks numéricos y matriciales Perceus cero-copia con compilación nativa AOT (`-O3` SIMD). |

## Inicio Rápido

```bash
# 1. Configurar secretos y levantar PetShop Web UI (http://localhost:8080) + API CQRS + PostgreSQL 16 + MongoDB 7
cp .env.example .env   # Edita PG_PASS, MONGO_PASS y API_SECRET (>=16 chars)
docker compose up -d --build

# 2. O ejecutar directamente con el binario local `nokymac`
nokymac check-config pet_shop/config prod
nokymac run pet_shop/e2e_verify.nk
nokymac pkg verify signed_packages/vendor/pure_pricing/lib.nk --allow-caps PURE_COMPUTATION
nokymac build --native -o /tmp/fib aot_benchmarks/fib_collatz.nk && /tmp/fib
```

## Repositorios Relacionados

- [**`nokyma-lang/nokyma`**](https://github.com/nokyma-lang/nokyma) — Compilador core (`nokymac`), 12 crates en el workspace, servidor MCP y GitHub Releases.
- [**`nokyma-lang/nokyma-playground`**](https://github.com/nokyma-lang/nokyma-playground) — Playground Web interactivo en 8 idiomas con UI PetShop Live y Language Lab en sandbox.

## Licencia

Licencia dual **MIT OR Apache-2.0**.

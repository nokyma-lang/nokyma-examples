<p align="right"><a href="README.md">English</a> | <strong>Español</strong></p>

<p align="center"><img src="assets/logo.jpeg" alt="Nokyma — Ejemplos Experimentales de Referencia" width="180" /></p>

# Ejemplos Experimentales de Nokyma (`nokyma-examples` · `v0.10.0-beta.3` Pre-1.0)

<p align="center">
  <a href="https://github.com/nokyma-lang/nokyma-examples/wiki/Inicio-ES"><strong>📖 Wiki de Ejemplos</strong></a> ·
  <a href="https://github.com/nokyma-lang/nokyma/wiki/Inicio-ES">Wiki de Nokyma</a> ·
  <a href="https://github.com/nokyma-lang/nokyma-playground/wiki/Inicio-ES">Wiki del Playground</a>
</p>

> [!CAUTION]
> **Estado: Experimental Pre-1.0 (`v0.10.0-beta.3` — NO apto para producción).**
> Son **prototipos experimentales de referencia** para explorar sintaxis Nokyma, MCP `2026-07-28`, A2A `1.0`, políticas WASM y CQRS. Las Fases 61–62 cerraron todos los defectos **P0** reproducidos (`#253`, `#254`, `#257`, `#258`) y **P1-5** (`#259`), dejando **cero P0 abiertos**; aun así, **NO los despliegues en producción** hasta cerrar la salida de Puerta 1 (benchmark multi-modelo) y la auditoría externa de Puerta 2.
>
> *Nota de Versionado:* Nokyma usa SemVer pre-1.0 honesto (`v0.10.0-beta.3`). `Dockerfile`, `pet_shop/Dockerfile.cloudrun` y CI fijan el binario oficial `v0.10.0-beta.3` con SHA-256 verificado.

## Rampa Progresiva de Aprendizaje

En lugar de duplicar PetShop en varias apps, sigue esta rampa de tres niveles (tanto para humanos como para agentes LLM):

1. **Nivel 1 — Fundamentos Mínimos (`~50–90 líneas`):** [`golden_crud/`](golden_crud/) (HTTP + JSON + `Result`/`?`) → [`golden_tx/`](golden_tx/) (PostgreSQL `unique PgTx` + migraciones SQL) → [`golden_validation/`](golden_validation/) y [`golden_workers/`](golden_workers/).
2. **Nivel 2 — Servicios de Agentes y Protocolos:** [`agent_mcp_a2a/`](agent_mcp_a2a/) (MCP `2026-07-28`, A2A `1.0`, AST `v3` y `nokymac patch`) + [`mcp_a2a_polyglot/`](mcp_a2a_polyglot/) (clientes Python/TS) + [`agent_wasm_plugin/`](agent_wasm_plugin/).
3. **Nivel 3 — Arquitectura de Referencia Completa:** [`pet_shop/`](pet_shop/) (migraciones SQL versionadas, Outbox recuperable con leases y replay DLQ, saga de fotos *content-addressed* + GC, vista CQRS MongoDB, JWT HS256 RBAC, `POST /mcp`, `GET /ready` y `/metrics` `O(1)`). Ver [`pet_shop/DEPLOY_CLOUD_RUN.es.md`](pet_shop/DEPLOY_CLOUD_RUN.es.md).

## Ejemplos Incluidos

- [**`pet_shop/`**](pet_shop/) — **Nivel 3 (Referencia):** Web + API CQRS (PostgreSQL 16 + MongoDB 7 + `POST /mcp` + Prometheus/Grafana).
- [**`agent_wasm_plugin/`**](agent_wasm_plugin/) — Prototipo de plugins WASM con `nokyma.wasm_policy.v1` y auditoría JSONL.
- [**`agent_mcp_a2a/`**](agent_mcp_a2a/) — Prototipo MCP `2026-07-28` / A2A `1.0` + AST `v3` & `nokymac patch`.
- [**`mcp_a2a_polyglot/`**](mcp_a2a_polyglot/) — Clientes Python y TypeScript contra un servidor Nokyma local.
- [**`golden_crud/`**](golden_crud/), [**`golden_tx/`**](golden_tx/), [**`golden_validation/`**](golden_validation/), [**`golden_workers/`**](golden_workers/), [**`concurrency_pool/`**](concurrency_pool/), [**`signed_packages/`**](signed_packages/), [**`aot_benchmarks/`**](aot_benchmarks/).

## Inicio Rápido (Solo Desarrollo Local)

```bash
cp .env.example .env
docker compose up -d --build
```

## Licencia

Doble licencia bajo **MIT OR Apache-2.0**.

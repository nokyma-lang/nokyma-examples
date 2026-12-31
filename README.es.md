<p align="right"><a href="README.md">English</a> | <strong>Español</strong></p>

<p align="center"><img src="assets/logo.jpeg" alt="Nokyma — Ejemplos Experimentales de Referencia" width="180" /></p>

# Ejemplos Experimentales de Nokyma (`nokyma-examples` · `v0.10.0-alpha.1` Pre-1.0)

<p align="center">
  <a href="https://github.com/nokyma-lang/nokyma-examples/wiki/Inicio-ES"><strong>📖 Wiki de Ejemplos</strong></a> ·
  <a href="https://github.com/nokyma-lang/nokyma/wiki/Inicio-ES">Wiki de Nokyma</a> ·
  <a href="https://github.com/nokyma-lang/nokyma-playground/wiki/Inicio-ES">Wiki del Playground</a>
</p>

> [!CAUTION]
> **Estado: Experimental Pre-1.0 (`v0.10.0-alpha.1` — NO apto para producción).**
> Son **prototipos experimentales de referencia** para explorar sintaxis Nokyma, MCP `2026-07-28`, A2A `1.0`, políticas WASM y CQRS. Las Fases 61–62 cerraron todos los defectos **P0** reproducidos (`#253`, `#254`, `#257`, `#258`) y **P1-5** (`#259`), dejando **cero P0 abiertos**; aun así, **NO los despliegues en producción** hasta cerrar la salida de Puerta 1 (benchmark multi-modelo) y la auditoría externa de Puerta 2.
>
> *Nota de Versionado:* Nokyma usa SemVer pre-1.0 honesto (`0.10.0-alpha.1`).

## Ejemplos Incluidos

- [**`pet_shop/`**](pet_shop/) — Prototipo Web + API CQRS (PostgreSQL 16 + MongoDB 7 + `POST /mcp` + Prometheus/Grafana). *(Driver MongoDB congelado durante Puerta 1.)*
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

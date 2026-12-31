<p align="right"><a href="README.md">English</a> | <strong>Español</strong></p>

<p align="center"><img src="assets/logo.jpeg" alt="Nokyma — Ejemplos Experimentales de Referencia" width="180" /></p>

# Ejemplos Experimentales de Nokyma (`nokyma-examples` · `v0.9.0-alpha.2` Pre-1.0)

<p align="center">
  <a href="https://github.com/nokyma-lang/nokyma-examples/wiki/Inicio-ES"><strong>📖 Wiki de Ejemplos</strong></a> ·
  <a href="https://github.com/nokyma-lang/nokyma/wiki/Inicio-ES">Wiki de Nokyma</a> ·
  <a href="https://github.com/nokyma-lang/nokyma-playground/wiki/Inicio-ES">Wiki del Playground</a>
</p>

> [!CAUTION]
> **Estado: Experimental Pre-1.0 (`v0.9.0-alpha.2` — NO apto para producción).**
> Son **prototipos experimentales de referencia** para explorar sintaxis Nokyma, patrones MCP/A2A, políticas WASM y CQRS. Aunque la Fase 61 cerró P0-1 (capacidades ambientales) y P0-2 (análisis de retorno), **NO los despliegues en producción ni los uses para ejecutar código no confiable generado por agentes** mientras sigan abiertos los bloqueos de Puerta 1 ([`nokyma#257`](https://github.com/nokyma-lang/nokyma/issues/257), [`nokyma#258`](https://github.com/nokyma-lang/nokyma/issues/258), [`nokyma#259`](https://github.com/nokyma-lang/nokyma/issues/259)) y la auditoría externa.
>
> *Nota de Versionado:* Nokyma ha reiniciado su versionado desde las etiquetas prototipo históricas (`v1.x`–`v3.0.0`) a SemVer pre-1.0 honesto (`0.9.0-alpha.2`).

## Ejemplos Incluidos

- [**`pet_shop/`**](pet_shop/) — Prototipo Web + API CQRS (PostgreSQL 16 + MongoDB 7 + `POST /mcp` + Prometheus/Grafana). *(Driver MongoDB congelado durante Puerta 1.)*
- [**`agent_wasm_plugin/`**](agent_wasm_plugin/) — Prototipo de plugins WASM con `nokyma.wasm_policy.v1` y auditoría JSONL.
- [**`agent_mcp_a2a/`**](agent_mcp_a2a/) — Prototipo MCP/A2A + AST `v3` & `nokymac patch`. *(En actualización a MCP `2026-07-28` y A2A `1.0` en [`#258`](https://github.com/nokyma-lang/nokyma/issues/258).)*
- [**`mcp_a2a_polyglot/`**](mcp_a2a_polyglot/) — Clientes Python y TypeScript contra un servidor Nokyma local.
- [**`golden_crud/`**](golden_crud/), [**`golden_tx/`**](golden_tx/), [**`golden_validation/`**](golden_validation/), [**`golden_workers/`**](golden_workers/), [**`concurrency_pool/`**](concurrency_pool/), [**`signed_packages/`**](signed_packages/), [**`aot_benchmarks/`**](aot_benchmarks/).

## Inicio Rápido (Solo Desarrollo Local)

```bash
cp .env.example .env
docker compose up -d --build
```

## Licencia

Doble licencia bajo **MIT OR Apache-2.0**.

# Nokyma Examples Wiki (`v0.10.0-beta.4` — Experimental · Pre-1.0)

Welcome to the **`nokyma-examples`** Wiki (maintained as Docs-as-Code in [`docs/wiki/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/docs/wiki) and auto-synced on every push to `main`).

> [!CAUTION]
> **Not Production-Ready:** All examples in this repository are **experimental prototypes** targeting Nokyma `v0.10.0-beta.4`. Phases 61–64e closed the P0 defects from those phases, added zero-ambient-authority root capabilities across all examples, and modernized `pet_shop/` as the AI-First reference app; do **not** deploy to production until Gate 1 exit (live multi-model benchmark) and Gate 2 independent external security audits are completed.

---

## Navigation

| Page | Description |
| :--- | :--- |
| [⭐ PetShop Reference App & File-by-File Guide](PetShop-Architecture-and-File-by-File-Guide) | Deep architectural walkthrough of `pet_shop/`: flat AI-First design vs. hexagonal layers, endpoint map, every file explained, and safe agent evolution loop. |
| [Examples Catalog & Status](Examples-Catalog-and-Status) | Honest maturity status of every showcase (`pet_shop`, `agent_wasm_plugin`, `agent_mcp_a2a`, `golden_*`, etc.). |
| [Running Locally](Running-Locally) | How to build and run examples locally with Docker Compose or a local `nokymac` binary. |
| [Known Limitations & Security](Known-Limitations) | Current Gate 1/2 status, frozen drivers (MongoDB), and HTTP/CORS cautions. |
| [🇪🇸 Inicio (Español)](Inicio-ES) | Resumen y enlaces en español. |


## JSON integers · VM on v0.10.0-beta.4

Run [the example](https://github.com/nokyma-lang/nokyma-examples/blob/main/golden_json/main.nk) with `nokymac run golden_json/main.nk`. Expect ID `9007199254740993` as text and `1000` cents from `1e3`. Preserve external IDs as strings. The pinned native compiler reads this exponent incorrectly. Follow [core #289](https://github.com/nokyma-lang/nokyma/issues/289) for candidate status.

# Wiki de Nokyma Examples — Inicio en Español (`v0.10.0-beta.4`)

> [!CAUTION]
> **Estado Experimental Pre-1.0:** Todos los ejemplos de este repositorio son **prototipos de referencia**. Se cerraron los P0 de las fases 61–64e (`v0.10.0-beta.4`), pero no despliegues en producción hasta completar la Puerta 1 (benchmark multi-modelo) y las auditorías externas de Puerta 2 en [`nokyma-lang/nokyma`](https://github.com/nokyma-lang/nokyma/wiki/Inicio-ES).

## Páginas de esta Wiki
- [Home (EN)](Home)
- [⭐ PetShop Reference App & File-by-File Guide](PetShop-Architecture-and-File-by-File-Guide) — Guía arquitectónica fichero a fichero de `pet_shop/`, mapa de endpoints del frontend, por qué evitamos capas hexagonales y cómo evolucionarla con agentes.
- [Examples Catalog & Status](Examples-Catalog-and-Status) — Estado honesto de cada ejemplo.
- [Running Locally](Running-Locally) — Ejecución local segura en `127.0.0.1`.
- [Known Limitations & Security](Known-Limitations) — Limitaciones actuales y enlaces a las issues P0/P1.

## Otros Recursos
- [README en Español](https://github.com/nokyma-lang/nokyma-examples/blob/main/README.es.md)
- [Wiki Principal de Nokyma (ES)](https://github.com/nokyma-lang/nokyma/wiki/Inicio-ES)
- [Wiki del Playground (ES)](https://github.com/nokyma-lang/nokyma-playground/wiki/Inicio-ES)


## Enteros JSON · VM de v0.10.0-beta.4

Ejecuta [el ejemplo](https://github.com/nokyma-lang/nokyma-examples/blob/main/golden_json/main.nk) con `nokymac run golden_json/main.nk`. Debe mostrar el identificador `9007199254740993` como texto y `1000` céntimos a partir de `1e3`. Conserva los identificadores externos como texto. El compilador nativo de esta versión interpreta mal el exponente. Sigue la corrección en [core #289](https://github.com/nokyma-lang/nokyma/issues/289).

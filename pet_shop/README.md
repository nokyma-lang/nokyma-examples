# PetShop Full-Stack Reference App (`v0.10.0-beta.3` — Pre-1.0) — PostgreSQL 16 + Outbox + MongoDB 7 CQRS + Fotos `FsCap` + MCP `2026-07-28` + Prometheus v3 & Grafana

> 📖 **Guía arquitectónica fichero a fichero:** Lee el recorrido completo en la Wiki: **[PetShop Reference Architecture & File-by-File Guide](https://github.com/nokyma-lang/nokyma-examples/wiki/PetShop-Architecture-and-File-by-File-Guide)** (mapa de endpoints del frontend, por qué evitamos capas hexagonales, política de tests y flujo seguro de evolución con agentes).

Aplicación de referencia AI-First escrita 100% en **Nokyma (`.nk`)** sobre **`v0.10.0-beta.3`** (P0-1 *Zero Ambient Authority* con capacidades raíz atenuadas, gate CI `nokymac perms --fail-on-escalation`, tests nativos `<70ms` y Docker fijado al binario release `v0.10.0-beta.3` con verificación `SHA-256`):

- **Web UI oficial en 8 idiomas (`http://localhost:8080`):** modo claro/oscuro, paleta Nokyma (`#0f766e`/`#14b8a6`), buscador y filtros en vivo, gestión visual de mascotas y fotografías, calculadora multi-divisa ISO 4217 y selector de rol en 1 clic (`Anonymous`, `USER`, `ADMIN`).
- **Fotos binarias seguras confinadas en `FsCap` (`POST/GET/DELETE /pets/:id/photo`):** almacenamiento atómico en volumen persistente (`/app/data/photos`), límite de 2 MiB (`413`), verificación real de *magic bytes* (`image/jpeg`, `image/png`, `image/webp`; rechaza SVG/HTML/ejecutables con `415`), cabecera `X-Content-Type-Options: nosniff` y precarga automática en `dev` de 6 mascotas con fotos reales ([`seed_photos/`](seed_photos/)).
- **Decodificación JSON tipada (`json_decode[T]`):** validadores `where` **no-abortantes** que devuelven errores estructurados `DecodeError { path, expected, found, message }` sin abortar el servidor.
- **Servidor MCP vivo (`POST /mcp` vía [`mcp_tools.nk`](mcp_tools.nk) + `std/mcp.nk`):** JSON-RPC 2.0 (`2026-07-28`) exponiendo 4 herramientas (`petshop_list_catalog`, `petshop_get_pet`, `petshop_quote_currency`, `petshop_system_status`).
- **Observabilidad de producción (Prometheus v3 + Grafana 11.5):** `GET /metrics` con 16 familias agrupadas con `# TYPE`, histogramas de latencia, inspector `GET /admin/traces`, simulador de ráfaga en vivo y tablero **Grafana pre-provisionado de 24 paneles** en `http://localhost:3000/d/nokyma-petshop`.
- **Seguridad & consistencia CQRS:** PostgreSQL 16 (`SCRAM-SHA-256`, consultas parametrizadas `$1..$n`, `unique PgTx` con **`ROLLBACK` automático vía Perceus**), Transactional Outbox hacia MongoDB 7 (`OP_MSG` + `BSON`), JWT HS256 + RBAC (`std/auth.nk`), `ConfigCap` multi-stage (`dev`/`staging`/`prod`, fail-closed), `nokymac perms` CI gate y errores `401`/`403`/`415` localizados en 8 idiomas vía `Accept-Language`.

---

## Recorrido Visual

### 1. Catálogo CQRS con Fotos Binarias `FsCap` (Modo Claro)
Las 6 mascotas precargadas en `dev` muestran sus imágenes servidas directamente por Nokyma (`GET /pets/:id/photo`), formato/tamaño detectados por *magic bytes*, estado de disponibilidad y precios exactos en céntimos enteros ISO 4217.

![Catálogo Pet Shop con 6 mascotas y fotos binarias reales desde FsCap (modo claro)](docs/screenshots/catalog_light.png)

### 2. Laboratorio AI-First, Seguridad Perceus y MCP en Vivo (Modo Oscuro)
Permite autenticar JWT `USER`/`ADMIN`, probar el rechazo `403 Forbidden`, disparar un `ROLLBACK` automático de `unique PgTx`, validar errores `json_decode[T]` y ejecutar llamadas JSON-RPC 2.0 reales contra `POST /mcp`.

![Laboratorio Nokyma AI-First & Safety en modo oscuro ejecutando POST /mcp tools/list en vivo](docs/screenshots/lab_mcp_dark.png)

### 3. Observabilidad en Vivo y Trazas HTTP (`GET /metrics` & `GET /admin/traces`)
Incluye un simulador de ráfaga de 30 peticiones mixtas para poblar inmediatamente contadores, histogramas `p50`/`p95` y la tabla de trazas recientes.

![Pestaña de Observabilidad en vivo tras ráfaga de 30 peticiones: KPIs, p50/p95 y tabla de trazas](docs/screenshots/observability_live.png)

### 4. Tablero Grafana 11.5 Pre-Provisionado (24 Paneles)
Alimentado por Prometheus `v3.2.1` (`http://localhost:9090`) raspando `/metrics` cada 5s: disponibilidad, tasas RED, latencia `p50`/`p95`/`p99`, drift CQRS (`|PG - Mongo|`), cola Outbox/DLQ, rollbacks Perceus, almacenamiento `FsCap`, pool PostgreSQL, RBAC y uso MCP.

![Tablero Grafana 11.5.2 pre-provisionado con 24 paneles alimentados por Prometheus v3](docs/screenshots/grafana_dashboard.png)

---

## Arquitectura Modular (Plana, AI-First, Cero Autoridad Ambiental)

| Archivo | Rol y Perfil de Capacidades |
| :--- | :--- |
| [`domain.nk`](domain.nk) | Tipos refinados (`PrecioMascota` en céntimos enteros, `NombreMascota`), DTOs `json_decode[T]` (`PetInput`, `PhotoUploadInput`, `LoginInput`), structs REST (`Mascota`, `PhotoUploadResult`, `AdminStats`, `TraceEntry`, `PetQuote`) e interfaces `CommandStorePets` y `QueryViewPets`. **0 capacidades I/O**. |
| [`create_pet.nk`](create_pet.nk) | Esquema SQL idempotente y `RepoPostgresOutbox` con `unique PgTx` + rollback determinista Perceus + métrica `petshop_perceus_rollbacks_total`. |
| [`outbox_relay.nk`](outbox_relay.nk) | Relay en 3 fases `procesar_outbox_batch_sized(pg, mongo, clk, batch_size)` (`FOR UPDATE SKIP LOCKED` -> `MongoCap` + DLQ) con `ClockCap` explícito e histograma Prometheus v3. |
| [`mcp_tools.nk`](mcp_tools.nk) | Catálogo y dispatcher MCP `2026-07-28` (`petshop_mcp_tools`, `dispatch_petshop_mcp`) y mapa FX exacto ISO 4217 (`tasa_desde_eur`). Separado de `handlers.nk` para lectura/extensión directa por agentes. |
| [`handlers.nk`](handlers.nk) | Enrutador HTTP/1.1 REST con **Tabla de Endpoints del Frontend** en cabecera + `POST/GET/DELETE /pets/:id/photo` (`FsCap`) + delegación a `mcp_tools.nk` + `GET /metrics` + `GET /admin/traces` + JWT HS256/RBAC + i18n (`fs_i18n`). |
| [`server.nk`](server.nk) | Raíz de composición P0-1 (`fn main(root_env, root_fs, root_net, clk, rng)`): atenuación mínima (`env_narrow`, `fs_readonly(fs_narrow(...))`, `net_narrow`), secretos fail-closed fuera de `dev` y seed automático en `dev`. |
| [`petshop_test.nk`](petshop_test.nk) | Suite nativa de 6 tests unitarios y de contrato (`nokymac test pet_shop/petshop_test.nk`, `<75ms`, 0 BD): refinamientos, `s with { ... }`, rutas/MIME, FX ISO 4217, JWT RBAC, catálogo MCP y `std/context`+`std/validation`+`Page[T]`. |
| [`petshop_perms.baseline.json`](petshop_perms.baseline.json) | Manifiesto estático de capacidades verificado en CI (`nokymac perms pet_shop/server.nk --fail-on-escalation`). |
| [`e2e_verify.nk`](e2e_verify.nk) | Suite End-to-End automatizada contra PostgreSQL 16 + MongoDB 7 (CRUD, `/metrics`, `/mcp`, `415` SVG / `200` PNG, RBAC `401`/`403`, `ROLLBACK` Perceus y CQRS). |
| [`web/`](web/) | Interfaz Web oficial ([`index.html`](web/index.html), [`app.css`](web/app.css), [`app.js`](web/app.js), [`i18n.js`](web/i18n.js)) y proxy Nginx ([`nginx.conf`](web/nginx.conf)). |
| [`seed_photos/`](seed_photos/) | 6 fotografías reales de animales de compañía (`jpeg`, `png`, `webp`) precargadas en `dev`. |
| [`config/`](config/) | Parametrización por entorno CI/CD: `default.json`, `dev.json`, `staging.json` y `prod.json`. |

---

## Ejecución Rápida con Docker Compose

Desde la raíz del repositorio:

```bash
# 0. Validar esquemas de configuración CI/CD en todos los stages
nokymac check-config pet_shop/config dev
nokymac check-config pet_shop/config staging
nokymac check-config pet_shop/config prod

# 1. Levantar PostgreSQL 16 + MongoDB 7 + PetShop API + Web UI (:8080) + Prometheus (:9090) + Grafana (:3000)
cp .env.example .env   # Valores de dev listos; en prod usa NOKYMA_STAGE=prod y secretos aleatorios (>=16 chars)
docker compose up -d --build
```

- **Pet Shop Web UI:** `http://localhost:8080`
- **Prometheus v3:** `http://localhost:9090`
- **Grafana 11.5 (24 paneles, acceso anónimo Viewer):** `http://localhost:3000/d/nokyma-petshop`

### Cuentas Demo (`POST /auth/login` — Solo `dev`/`staging`)

| Email | Contraseña | Roles JWT | Permisos |
| :--- | :--- | :--- | :--- |
| `user@petshop.local` | `petshop-user-2026` | `USER` | Lectura de catálogo (`GET /pets`, `GET /pets/:id`, `GET /pets/:id/photo`), cotización (`GET /pets/:id/quote`); recibe `403 Forbidden` en escritura, fotos y `/admin/*`. |
| `admin@petshop.local` | `petshop-admin-2026` | `ADMIN,WRITER` | CRUD completo, subida/borrado de fotos, `POST /outbox/flush`, `GET /admin/stats` y `GET /admin/traces`. |

---

## Verificación Autónoma End-to-End

```bash
nokymac run pet_shop/e2e_verify.nk
nokymac test pet_shop/petshop_test.nk
```

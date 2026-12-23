# PetShop Full-Stack CRUD — PostgreSQL 16 + Transactional Outbox + MongoDB 7 CQRS + Web UI

Caso real de referencia empresarial escrito 100% en **Nokyma (`.nk`)** (fijado a **`nokymac v1.1.2`**), demostrando cómo interactúan en un entorno contenedorizado (`Docker Compose`) los pilares del lenguaje junto con autenticación JWT HS256, RBAC (`USER` vs `ADMIN`) y una **Web UI interactiva en `http://localhost:8080`**:

- **Autenticación JWT HS256 + RBAC (`POST /auth/login` + `std/auth`):** emite tokens HS256 firmados en `dev`/`staging` para dos perfiles demo (`USER` buscador de mascotas y `ADMIN,WRITER` gestor del espacio; **deshabilitados en `prod`** con `403 demo_login_disabled_in_prod`), con errores `401`/`403` localizados en 8 idiomas vía `Accept-Language` (fallback a `en.json`).
- **Web UI Interactiva (`http://localhost:8080`):** servida mediante `petshop-web` (`nginx:1.27-alpine` + proxy inverso hacia `petshop-api:8080`) con buscador en vivo sobre MongoDB CQRS, calculadora multi-divisa ISO 4217, selector de rol en 1 clic (`Anonymous` / `USER` / `ADMIN`), panel `/admin/stats` y prueba en vivo de `403 Forbidden`.
- **JSON de Pasada Única y Cero Re-Parseo (`JsonDoc` + `pg_query_doc`):** el cuerpo HTTP se parsea **una única vez** en la frontera (`json_parse(cuerpo)` -> `JsonDoc`), validando campos requeridos en memoria con `jdoc_has_all(doc, ["name", "category", "price_cents"])` (`O(log K)`), mientras que el worker Outbox itera lotes SQL directamente en `O(N)` mediante `pg_query_doc` + `jdoc_at` sin serializar ni re-parsear texto.
- **Respuestas HTTP Tipadas sin Escapes (`http_json` + OpenAPI 3.1):** cero cadenas `"{\"error\":...}"` manuales; cada ruta responde con structs explícitos (`Mascota`, `LoginResponse`, `LocalizedApiError`, `AdminStats`, `PetQuote`, `HealthStatus`, `OutboxFlushResult`, `DeletePetResult`).
- **Escritura Relacional (`Command Model` en PostgreSQL 16):** driver nativo sobre protocolo binario v3.0 con autenticación `SCRAM-SHA-256`, consultas parametrizadas anti-SQLi (`$1..$n`) y transacciones lineales **`unique PgTx`** con **`ROLLBACK` automático vía Perceus (`PERCEUS_DROP`)** en cualquier `return` temprano.
- **Patrón Transactional Outbox + MongoDB 7 CQRS:** la mutación de `pets` y la inserción en `outbox_events` ocurren en la **misma `unique PgTx`**, y `procesar_outbox_batch_sized` proyecta idempotentemente (`_id` upsert sobre `OP_MSG` + `BSON`) hacia `pets_view`.
- **Configuración Empresarial Multi-Stage CI/CD (`ConfigCap`):** [`config/`](config/) define `default.json` + `{dev,staging,prod}.json` fusionados con secretos inyectados por `EnvCap` (`NOKYMA_CFG__*`) y verificados en CI con `nokymac check-config`.

---

## Arquitectura Modular

| Archivo | Rol y Perfil de Capacidades |
| :--- | :--- |
| [`domain.nk`](domain.nk) | Tipos refinados (`PrecioMascota` en céntimos enteros, `NombreMascota`), structs REST (`Mascota`, `LoginResponse`, `AdminStats`, `PetQuote`, `LocalizedApiError`) e interfaces Liskov `CommandStorePets` y `QueryViewPets`. |
| [`create_pet.nk`](create_pet.nk) | Esquema SQL e implementación `RepoPostgresOutbox` con `unique PgTx`, `jdoc_has_all`/`jdoc_*` y `outbox_events`. |
| [`outbox_relay.nk`](outbox_relay.nk) | Relay `procesar_outbox_batch_sized` en `O(N)` (`pg_query_doc` + `jdoc_at` -> `MongoCap`) e implementación `VistaMongoPets`. |
| [`handlers.nk`](handlers.nk) | Enrutador HTTP/1.1 REST con `POST /auth/login` (solo `dev`/`staging`), RBAC (`USER` vs `ADMIN`), cotización ISO 4217 `/pets/:id/quote`, `/admin/stats` con `COUNT(*)` e i18n (`Accept-Language` con fallback a `en.json`). |
| [`server.nk`](server.nk) | Punto de entrada multi-stage (`ConfigCap` + `EnvCap` + `FsCap`) con validación fail-closed de secretos (vacíos, por defecto o placeholders `replace-with-*`) en `staging`/`prod`. |
| [`web/`](web/) | Interfaz Web interactiva ([`index.html`](web/index.html)) y proxy inverso Nginx ([`nginx.conf`](web/nginx.conf)) servidos en `http://localhost:8080`. |
| [`config/`](config/) | Parametrización por entorno CI/CD: `default.json`, `dev.json`, `staging.json` y `prod.json`. |
| [`e2e_verify.nk`](e2e_verify.nk) | Suite End-to-End automatizada (verifica anónimo `401`, `USER` `200`/`403`, `ADMIN` `200`/`201` CRUD + stats, `ROLLBACK` Perceus y proyección CQRS). |

---

## Ejecución Rápida con Docker Compose y Navegador (`http://localhost:8080`)

Desde la raíz del repositorio:

```bash
# 0. Validar esquemas de configuración CI/CD en todos los stages
nokymac check-config pet_shop/config dev
nokymac check-config pet_shop/config staging
nokymac check-config pet_shop/config prod

# 1. Configurar secretos y levantar PostgreSQL 16 + MongoDB 7 + PetShop API + Web UI
cp .env.example .env   # Edita PG_PASS, MONGO_PASS y API_SECRET (>=16 chars); usa NOKYMA_STAGE=dev para demo login
docker compose up -d --build
```

Abre **`http://localhost:8080`** en tu navegador para interactuar con el catálogo CQRS, la calculadora ISO 4217, el selector de rol en 1 clic (`Anonymous`, `USER`, `ADMIN`) y el panel `/admin/stats`.

### Cuentas Demo (`POST /auth/login` — Solo `dev`/`staging`)

| Email | Contraseña | Roles JWT | Permisos |
| :--- | :--- | :--- | :--- |
| `user@petshop.local` | `petshop-user-2026` | `USER` | Lectura de catálogo (`GET /pets`, `GET /pets/:id`), cotización (`GET /pets/:id/quote`); recibe `403 Forbidden` en escritura y `/admin/stats`. |
| `admin@petshop.local` | `petshop-admin-2026` | `ADMIN,WRITER` | CRUD completo (`POST`/`PUT`/`DELETE /pets`), `POST /outbox/flush` y métricas `GET /admin/stats`. |

---

## Flujo `curl` por Rol (Anonymous, `USER` y `ADMIN`)

```bash
# 1. Lectura anónima (200) y estadísticas protegidas sin token (401)
curl -i http://localhost:8080/pets
curl -i http://localhost:8080/admin/stats

# 2. Obtener JWT para USER y verificar RBAC (200 lectura/quote, 403 escritura/stats)
USER_JWT=$(curl -s -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@petshop.local","password":"petshop-user-2026"}' \
  | jq -r .token)

curl -i -H "X-Nokyma-Token: $USER_JWT" http://localhost:8080/pets
curl -i -H "X-Nokyma-Token: $USER_JWT" -H "Accept-Language: es" \
  -X POST http://localhost:8080/pets \
  -d '{"id":"pet-01","name":"Luna","category":"cat","price_cents":12050}'   # -> 403 Forbidden
curl -i -H "X-Nokyma-Token: $USER_JWT" http://localhost:8080/admin/stats   # -> 403 Forbidden

# 3. Obtener JWT para ADMIN y ejecutar CRUD completo + /admin/stats
ADMIN_JWT=$(curl -s -X POST http://localhost:8080/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@petshop.local","password":"petshop-admin-2026"}' \
  | jq -r .token)

curl -i -X POST http://localhost:8080/pets \
  -H "X-Nokyma-Token: $ADMIN_JWT" \
  -d '{"id":"pet-01","name":"Luna","category":"cat","price_cents":12050,"status":"available"}'

curl -s http://localhost:8080/pets/pet-01
curl -s "http://localhost:8080/pets/pet-01/quote?currency=USD" -H "Accept-Language: en"
curl -s -H "X-Nokyma-Token: $ADMIN_JWT" http://localhost:8080/admin/stats

curl -X PUT http://localhost:8080/pets/pet-01 \
  -H "X-Nokyma-Token: $ADMIN_JWT" \
  -d '{"name":"Luna Adoptada","category":"cat","price_cents":15000,"status":"adopted"}'

curl -X DELETE http://localhost:8080/pets/pet-01 \
  -H "X-Nokyma-Token: $ADMIN_JWT"
```

Para ejecutar la verificación End-to-End autónoma desde `nokymac`:

```bash
nokymac run pet_shop/e2e_verify.nk
```

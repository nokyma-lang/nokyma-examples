# PetShop CQRS — Reference Architecture & File-by-File Guide (`v0.10.0-beta.4`)

> [!NOTE]
> **Reference Prototype (`v0.10.0-beta.4`):** `pet_shop/` is Nokyma's flagship **AI-First reference application** demonstrating how humans and LLM agents build, verify, and safely evolve a full-stack service without hexagonal-architecture ceremony. Like all `0.x` artifacts, it is pre-1.0 (do not deploy to production until Gate 2 independent security audits complete; MongoDB driver features remain frozen during Gate 1 per [`nokyma#262`](https://github.com/nokyma-lang/nokyma/issues/262)).

---

## 1. Architectural Philosophy: Flat AI-First vs. Hexagonal Boilerplate

Traditional enterprise backends (Java/Spring, NestJS, Clean/Hexagonal Go) introduce 6–8 layers of indirection — controllers, DTOs, mappers, application services, domain services, port interfaces, repository adapters, and DI containers — primarily to compensate for weak type systems, implicit global I/O, and runtime `null`/exception hazards.

For both **human developers** and **LLM coding agents**, excessive layering increases token overhead, scatters business invariants across dozens of files, and hides which functions can touch the network, disk, or database.

Nokyma replaces ceremony with **compiler-enforced guarantees** in a **flat 7-module structure**:

| Traditional Hexagonal Layer | Nokyma AI-First Equivalent in `pet_shop/` | Guarantee |
| :--- | :--- | :--- |
| Input DTOs + Validators | Refined types (`PrecioMascota where > 0`, `NombreMascota`) + `json_decode[PetInput]` | Checked statically and at JSON boundary; zero `null` |
| DI Container / Service Locator | Explicit root capabilities in `fn main(root_env, root_fs, root_net, clk, rng)` | **P0-1 Zero Ambient Authority** — no hidden I/O anywhere |
| Transaction Manager / AOP `@Transactional` | Linear `unique PgTx` + Perceus deterministic `Drop` | Uncommitted transactions **auto-rollback on any early return** |
| Security Filter Chain / IAM Audit | `nokymac perms pet_shop/server.nk --fail-on-escalation` | CI blocks any PR that silently escalates capabilities |
| Separate API & AI Agent Gateways | `handlers.nk` (REST) + `mcp_tools.nk` (MCP `2026-07-28`) sharing the same CQRS views | Single source of truth for Frontend & AI Agents |

```mermaid
flowchart LR
    Front["Frontend SPA / curl"] -->|REST + JWT HS256| H["handlers.nk"]
    Agent["LLM Agent (MCP 2026-07-28)"] -->|POST /mcp| M["mcp_tools.nk"]
    H -->|POST /mcp| M
    S["server.nk<br/>(Root Caps: Env, Fs, Net, Clock, Rand)"] -->|attenuated caps| H
    H -->|Command: unique PgTx| C["create_pet.nk"]
    C -->|Write + Outbox| PG[(PostgreSQL 16)]
    PG -->|FOR UPDATE SKIP LOCKED| O["outbox_relay.nk"]
    O -->|Project Read View| MG[(MongoDB 7)]
    H -->|Query| MG
    M -->|Query / FX Quote| MG
    H -->|Confined FsCap| FS[("photos/ & i18n/")]
```

---

## 2. Where Should Tests Live? (Inline `test` vs. Dedicated `*_test.nk`)

Nokyma supports native `test "name" { ... }` blocks executed via `nokymac test`. A common architectural question is whether to place tests inline inside business modules or in a separate file:

- **Single-file libraries (`std/*.nk`, small scripts):** Inline `test "..."` blocks work great for co-locating small unit checks with pure helpers.
- **Multi-file business applications (`pet_shop/`):** We deliberately keep tests in a dedicated [`pet_shop/petshop_test.nk`](https://github.com/nokyma-lang/nokyma-examples/blob/main/pet_shop/petshop_test.nk) module because:
  1. **Compact LLM context windows:** When an agent inspects `domain.nk`, `handlers.nk`, or `mcp_tools.nk`, it reads only production contracts and logic — saving tokens and reducing noise.
  2. **Clean capability manifests:** Production modules stay free of test-only helpers (`clock_fixed`, mock fixtures), keeping `nokymac perms pet_shop/server.nk` strictly scoped to production authority.
  3. **Instant zero-DB feedback (`<70ms`):** `nokymac test pet_shop/petshop_test.nk` verifies domain refinements, `s with { ... }` immutable updates, route normalization, MIME safety, ISO 4217 FX math, JWT HS256 RBAC, and the MCP tool catalog without starting PostgreSQL or MongoDB.

---

## 3. Frontend REST & MCP Endpoint Map

Every HTTP endpoint exposed to the Frontend SPA and external AI Agents is indexed at the top of [`pet_shop/handlers.nk`](https://github.com/nokyma-lang/nokyma-examples/blob/main/pet_shop/handlers.nk):

| Method & Path | Auth Role | Module | Backing Capability / Purpose |
| :--- | :--- | :--- | :--- |
| `GET /health` | Public | `handlers.nk` | Process liveness probe (`version: "0.10.0-beta.4"`, `stage`) — never blocks on DBs |
| `GET /ready` | Public | `handlers.nk` | Dependency readiness probe (`200` when PG + MongoDB ping OK via `*_try`, `503` otherwise) |
| `GET /metrics` | Public | `handlers.nk` | O(1) Prometheus v3 counters, gauges (incl. outbox leases) & histograms — zero full MongoDB scan |
| `POST /mcp` | Public (safe read-only tools) | `mcp_tools.nk` | Live MCP `2026-07-28` JSON-RPC 2.0 server (4 tools, query-layer category filter, public-safe status) |
| `POST /auth/login` | Public (disabled in `prod`) | `handlers.nk` | Demo HS256 JWT issuance (`USER` / `ADMIN` roles) |
| `GET /pets?category=...&status=...&limit=...&cursor=...` | Public | `handlers.nk` | Lists CQRS catalog (MongoDB category filter) or bounded keyset/cursor pagination (`1..100`, PostgreSQL) |
| `GET /pets/:id` | Public | `handlers.nk` | Fetches single pet profile from `pets_view` (`MongoCap`) |
| `GET /pets/:id/photo` | Public | `handlers.nk` | Serves content-addressed JPEG/PNG/WebP photo from confined `FsCap` |
| `GET /pets/:id/quote?currency=USD` | Public | `handlers.nk` | Exact integer ISO 4217 FX quote (`source_amount_minor`/`amount_minor`/`target_currency`; rejects unknown codes with `400`) |
| `POST /pets/:id/reserve` | `USER` / `WRITER` / `ADMIN` | `handlers.nk` → `create_pet.nk` | Concurrency-safe reservation (`FOR UPDATE`, `idempotency_key`, optimistic `version`, `std/http_middleware.nk`) |
| `POST /pets/:id/adopt/confirm` | `USER` / `WRITER` / `ADMIN` | `handlers.nk` → `create_pet.nk` | Confirms reservation to `adopted` (owner-checked, idempotent, emits `adoption_history` + Outbox) |
| `POST /pets/:id/adopt/cancel` | `USER` / `WRITER` / `ADMIN` | `handlers.nk` → `create_pet.nk` | Cancels active reservation back to `available` (owner-checked, idempotent) |
| `POST /pets` | `WRITER` / `ADMIN` | `handlers.nk` → `create_pet.nk` | Creates pet + outbox event inside `unique PgTx` (`PgCap`) |
| `PUT /pets/:id` | `WRITER` / `ADMIN` | `handlers.nk` → `create_pet.nk` | Updates pet + outbox event atomically (`PgCap`) |
| `DELETE /pets/:id` | `WRITER` / `ADMIN` | `handlers.nk` → `create_pet.nk` | Deletes pet + enqueues photo GC + outbox tombstone atomically; removes blob only post-commit |
| `POST /pets/:id/photo` | `WRITER` / `ADMIN` | `handlers.nk` | Staged content-addressed upload (≤2 MiB, magic-byte checked, old blob deleted only post-commit) |
| `DELETE /pets/:id/photo` | `WRITER` / `ADMIN` | `handlers.nk` | Clears PG photo metadata + schedules `photo_blob_gc` atomically; removes blob post-commit |
| `POST /outbox/flush` | `WRITER` / `ADMIN` | `handlers.nk` → `outbox_relay.nk` | Recovers expired leases & drains pending outbox respecting per-aggregate causal order |
| `GET /admin/stats` | `ADMIN` | `handlers.nk` | Live PG vs. MongoDB sync counts, outbox pending/processing/expired leases, DLQ & photo totals |
| `POST /admin/outbox/dlq/:id/replay` | `ADMIN` | `handlers.nk` → `outbox_relay.nk` | Safely replays a DLQ event back to `PENDING` (idempotent projection) |
| `POST /admin/photos/reconcile` | `ADMIN` | `handlers.nk` → `create_pet.nk` | Runs recoverable GC over `photo_blob_gc` and unreferenced orphan blobs |
| `GET /admin/traces` | `ADMIN` | `handlers.nk` | Recent structured HTTP trace ring buffer (`KvStore`) |
| `POST /__shutdown` | `ADMIN` (disabled in `prod`) | `handlers.nk` | Clean shutdown hook for E2E verification |

---

## 4. File-by-File Architectural Walkthrough

### 4.1. [`domain.nk`](https://github.com/nokyma-lang/nokyma-examples/blob/main/pet_shop/domain.nk) — Pure Domain Contracts & Refinements
- **Why it exists:** Single source of truth for all data shapes, domain invariants, and CQRS boundaries — with **zero I/O capabilities** (`nokymac perms` reports `[]` for every function in `domain.nk`).
- **Key Nokyma features used:**
  - **Refined types:** `type PrecioMascota = Int where self > 0` and `type NombreMascota = String where self.length > 0`.
  - **Algebraic Data Types (`CmdResult`) & Recoverable Driver Mapping:** Forces exhaustive `match` handling (`CmdOk | CmdDeleted | CmdErr`) and maps every `DriverError` (`ErrorKind::Unavailable`, `Timeout`, `Conflict`, `AmbiguousWrite`, etc.) via `driver_error_http_status` / `driver_error_code` to clean HTTP/MCP responses without leaking internal secrets.
  - **Nominal interfaces:** `CommandStorePets` (write side) and `QueryViewPets` (read side, including `listar_por_categoria` returning `Result[_, DriverError]`) define the CQRS contract cleanly without factory classes.

### 4.2. [`create_pet.nk`](https://github.com/nokyma-lang/nokyma-examples/blob/main/pet_shop/create_pet.nk) — PostgreSQL Command Side, Linear Transactions & Photo GC Saga
- **Why it exists:** Encapsulates all PostgreSQL writes (`registrar_mascota`, `actualizar_mascota`, `eliminar_mascota`, `actualizar_foto_en_pg`), orphan photo reconciliation (`reconciliar_fotos_huerfanas`), readiness probing (`pg_check_ready`), and fail-fast migration verification (`verify_pg_schema`) using 100% recoverable `pg_*_try` APIs. Versioned SQL migrations in [`pet_shop/migrations/`](https://github.com/nokyma-lang/nokyma-examples/tree/main/pet_shop/migrations) (`001_petshop_schema.sql`, `002_outbox_leases_and_photo_blobs.sql`) are the sole schema source of truth — zero ad-hoc DDL exists in application code.
- **What we achieve:**
  - **Deterministic Perceus Auto-Rollback:** `let tx = pg_begin(self.pg)` produces a linear `unique PgTx`. If validation fails (e.g., `price_cents <= 0`) after opening the transaction, returning `CmdResult::CmdErr(...)` drops `tx` deterministically at scope exit and rolls back PostgreSQL automatically — making leaked transactions unrepresentable.
  - **Atomic Outbox Pattern:** Every pet mutation inserts its corresponding `outbox_events` row in the **same** `unique PgTx`, guaranteeing zero dual-write drift between PostgreSQL and MongoDB.

### 4.3. [`outbox_relay.nk`](https://github.com/nokyma-lang/nokyma-examples/blob/main/pet_shop/outbox_relay.nk) — 3-Phase Lock-Free Outbox Relay & MongoDB View
- **Why it exists:** Projects committed PostgreSQL outbox events into the MongoDB `pets_view` read model (`VistaMongoPets`).
- **What we achieve:**
  - **Zero PG locks held across network I/O:** Phase 1 claims a batch via `FOR UPDATE SKIP LOCKED` and commits immediately; Phase 2 upserts/deletes in MongoDB; Phase 3 marks events published or moves poisoned rows to `outbox_dlq` after retries.
  - **Causal ordering per aggregate:** If an earlier event for `agg_id` fails, subsequent events for that same `agg_id` in the batch are returned to `PENDING` so projections never apply out of order.
  - **Explicit `ClockCap` injection:** `procesar_outbox_batch_sized(pg, mongo, clk, batch_size)` takes `clk: ClockCap` explicitly (zero ambient `clock_system()`), making relay latency histograms deterministic and auditable.

### 4.4. [`mcp_tools.nk`](https://github.com/nokyma-lang/nokyma-examples/blob/main/pet_shop/mcp_tools.nk) — Dedicated MCP `2026-07-28` Tool Surface
- **Why it exists:** Extracted from `handlers.nk` in Phase 64e so AI agents and developers can discover, audit, or extend PetShop's MCP tools (`petshop_list_catalog`, `petshop_get_pet`, `petshop_quote_currency`, `petshop_system_status`) in a focused 150-line file instead of scrolling through 750 lines of HTTP REST routing.
- **What we achieve:**
  - **Exact ISO 4217 FX (`tasa_desde_eur`):** Uses native `Map[String, String]` + `money_from_minor`/`money_convert` (integer minor units, zero `Float` rounding drift across 8 currencies: `USD`, `GBP`, `JPY`, `MXN`, `BRL`, `INR`, `CHF`, `CNY`).
  - **Up-to-date MCP protocol (`2026-07-28`):** Delegates JSON-RPC 2.0 framing to `std/mcp.nk` (`mcp_dispatch_jsonrpc`) with Prometheus call counters.

### 4.5. [`handlers.nk`](https://github.com/nokyma-lang/nokyma-examples/blob/main/pet_shop/handlers.nk) — Flat HTTP/1.1 REST Router
- **Why it exists:** Handles all frontend HTTP traffic in one readable, top-to-bottom router with a **Frontend REST & MCP Route Table** pinned at lines 1–27.
- **What we achieve:**
  - **Fail-closed JWT HS256 RBAC (`verificar_jwt_rbac`):** Enforces `USER` / `WRITER` / `ADMIN` roles with explicit `ClockCap` expiration checks.
  - **Safe binary media uploads:** Sniffs real image magic bytes (`base64_image_mime`), rejects SVG/XSS (`ext_for_mime`), enforces a 2 MiB cap, writes exclusively inside the narrowed `fs_photos: FsCap`, and cleans up stale extensions.
  - **Localized API errors (`traducir_error_api`):** Negotiates `Accept-Language` and reads translations strictly from the read-only `fs_i18n: FsCap`.

### 4.6. [`server.nk`](https://github.com/nokyma-lang/nokyma-examples/blob/main/pet_shop/server.nk) — Zero-Ambient-Authority Composition Root
- **Why it exists:** The **only** file that receives root host capabilities:
  ```nokyma
  fn main(root_env: EnvCap, root_fs: FsCap, root_net: NetCap, clk: ClockCap, rng: RandCap) -> String
  ```
- **What we achieve:**
  - **Least-privilege attenuation at startup:**
    - `env_narrow(root_env, [...])` whitelists only the 17 exact environment keys PetShop needs.
    - `fs_readonly(fs_narrow(root_fs, cfg_dir))`, `fs_readonly(fs_narrow(root_fs, "pet_shop/i18n"))`, and `fs_readonly(fs_narrow(root_fs, "pet_shop/seed_photos"))` cannot write to disk even if compromised.
    - `fs_narrow(root_fs, photos_dir)` is strictly jailed to the photo storage directory.
    - `net_narrow(root_net, [pg_ep, mongo_ep, bind_addr])` permits sockets **only** to PostgreSQL, MongoDB, and the HTTP bind address — preventing SSRF exfiltration by construction.
  - **Fail-closed `staging`/`prod` secrets:** Defaults to `NOKYMA_STAGE="prod"` and aborts startup if `PG_PASS` or `API_SECRET` uses demo/placeholder values.

### 4.7. [`petshop_test.nk`](https://github.com/nokyma-lang/nokyma-examples/blob/main/pet_shop/petshop_test.nk) & [`e2e_verify.nk`](https://github.com/nokyma-lang/nokyma-examples/blob/main/pet_shop/e2e_verify.nk) — Fast Unit Suite + Live E2E Verifier
- **`petshop_test.nk`:** 6 native `test "..."` blocks running in `<75ms` with 0 databases (domain refinements + `s with { ... }` functional struct updates, route normalization + SVG rejection, exact ISO 4217 FX math, `clock_fixed` JWT HS256 RBAC, MCP catalog, and enterprise `RequestContext` + cumulative i18n `Validation` + generic `Page[T]`).
- **`e2e_verify.nk`:** Runs against real PostgreSQL 16 + MongoDB 7 containers in CI to prove full CRUD, Perceus rollback on invalid price, Outbox relay separation (`auto_relay = false`), and JWT RBAC end-to-end.

### 4.8. [`petshop_perms.baseline.json`](https://github.com/nokyma-lang/nokyma-examples/blob/main/pet_shop/petshop_perms.baseline.json) — CI Capability-Escalation Gate
- **Why it exists:** Machine-readable snapshot generated by `nokymac perms pet_shop/server.nk --json`.
- **What we achieve:** Every CI run executes:
  ```bash
  nokymac perms pet_shop/server.nk --fail-on-escalation pet_shop/petshop_perms.baseline.json
  ```
  If an AI agent or contributor introduces a new capability (e.g., `ExecCap` for shell execution or an unauthorized socket), CI fails closed immediately until a human reviewer explicitly audits and updates the baseline.

### 4.9. Infrastructure & Operational Files
- [`migrations/001_petshop_schema.sql`](https://github.com/nokyma-lang/nokyma-examples/blob/main/pet_shop/migrations/001_petshop_schema.sql): Idempotent DDL for `pets`, `outbox_events`, and `outbox_dlq`.
- [`config/{dev,staging,prod}.json`](https://github.com/nokyma-lang/nokyma-examples/tree/main/pet_shop/config): Stage-scoped non-secret configuration loaded via `fs_readonly` + `config_load`.
- [`i18n/*.json`](https://github.com/nokyma-lang/nokyma-examples/tree/main/pet_shop/i18n): Localized API error catalogs read via `fs_i18n`.
- [`Dockerfile.cloudrun`](https://github.com/nokyma-lang/nokyma-examples/blob/main/pet_shop/Dockerfile.cloudrun): Minimal container image pinned to the verified Nokyma release binary (`v0.10.0-beta.4`) with explicit `--allow-env`, `--allow-fs`, and `--allow-net` runtime capability grants.

---

## 5. Safe LLM & Developer Evolution Workflow

When asking an AI coding agent (Claude Code, Codex, Gemini CLI, Cursor) or a human developer to add a new feature or MCP tool to PetShop, follow this 5-step verified loop:

```bash
# 1. Inspect the module's symbols & types without dumping the whole repo
nokymac inspect pet_shop/mcp_tools.nk --json

# 2. Check blast radius before editing a shared struct or function
nokymac impact pet_shop/domain.nk Mascota --json

# 3. Apply edits (or semantic AST patches via `nokymac patch`) and auto-fix deterministic syntax drifts
nokymac check --fix pet_shop/server.nk

# 4. Verify zero capability escalation against the committed baseline
nokymac perms pet_shop/server.nk --fail-on-escalation pet_shop/petshop_perms.baseline.json

# 5. Run the instant native unit & contract suite (<70ms, 0 DBs)
nokymac test pet_shop/petshop_test.nk
```

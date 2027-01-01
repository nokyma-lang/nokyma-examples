-- PetShop CQRS Migration 003 (Phase 74 `#44`):
-- 1) Optimistic concurrency version & adoption reservation/ownership columns on `pets`
-- 2) Deterministic keyset/cursor pagination index on `pets`
-- 3) `adoption_history` audit trail and `idempotency_keys` table for safe agent retries

ALTER TABLE pets ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 1 CHECK (version >= 1);
ALTER TABLE pets ADD COLUMN IF NOT EXISTS reserved_by TEXT NOT NULL DEFAULT '';
ALTER TABLE pets ADD COLUMN IF NOT EXISTS reserved_until_ms BIGINT NOT NULL DEFAULT 0 CHECK (reserved_until_ms >= 0);
ALTER TABLE pets ADD COLUMN IF NOT EXISTS adopted_by TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_pets_catalogue_cursor
    ON pets (id ASC, category, status);

CREATE TABLE IF NOT EXISTS adoption_history (
    id SERIAL PRIMARY KEY,
    pet_id TEXT NOT NULL,
    action TEXT NOT NULL,
    actor TEXT NOT NULL,
    from_status TEXT NOT NULL,
    to_status TEXT NOT NULL,
    version BIGINT NOT NULL CHECK (version >= 1),
    idempotency_key TEXT NOT NULL DEFAULT '',
    created_at_ms BIGINT NOT NULL CHECK (created_at_ms >= 0)
);

CREATE INDEX IF NOT EXISTS idx_adoption_history_pet
    ON adoption_history (pet_id, id DESC);

CREATE TABLE IF NOT EXISTS idempotency_keys (
    key TEXT PRIMARY KEY,
    pet_id TEXT NOT NULL,
    action TEXT NOT NULL,
    response_status INTEGER NOT NULL,
    response_json TEXT NOT NULL,
    created_at_ms BIGINT NOT NULL CHECK (created_at_ms >= 0)
);

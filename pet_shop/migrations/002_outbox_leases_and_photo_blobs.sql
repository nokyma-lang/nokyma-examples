-- PetShop CQRS Migration 002 (Phase 67/68/69):
-- 1) Recoverable Outbox leases, worker ownership, per-aggregate ordering & DLQ replay tracking
-- 2) Content-addressed photo blobs & recoverable orphan GC table

ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS lease_owner TEXT NOT NULL DEFAULT '';
ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS lease_until_ms BIGINT NOT NULL DEFAULT 0 CHECK (lease_until_ms >= 0);
ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS aggregate_version BIGINT NOT NULL DEFAULT 0 CHECK (aggregate_version >= 0);
ALTER TABLE outbox_events ADD COLUMN IF NOT EXISTS last_error TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_outbox_events_unresolved_agg
    ON outbox_events (aggregate_id, id)
    WHERE published = FALSE;

CREATE INDEX IF NOT EXISTS idx_outbox_events_lease_expiry
    ON outbox_events (status, lease_until_ms)
    WHERE published = FALSE;

ALTER TABLE outbox_dlq ADD COLUMN IF NOT EXISTS replayed BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE outbox_dlq ADD COLUMN IF NOT EXISTS replayed_at_ms BIGINT NOT NULL DEFAULT 0 CHECK (replayed_at_ms >= 0);

ALTER TABLE pets ADD COLUMN IF NOT EXISTS photo_sha256 TEXT NOT NULL DEFAULT '';
ALTER TABLE pets ADD COLUMN IF NOT EXISTS photo_filename TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS photo_blob_gc (
    id SERIAL PRIMARY KEY,
    filename TEXT NOT NULL UNIQUE,
    pet_id TEXT NOT NULL,
    scheduled_at_ms BIGINT NOT NULL CHECK (scheduled_at_ms >= 0),
    delete_after_ms BIGINT NOT NULL CHECK (delete_after_ms >= 0),
    deleted BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_photo_blob_gc_due
    ON photo_blob_gc (deleted, delete_after_ms);

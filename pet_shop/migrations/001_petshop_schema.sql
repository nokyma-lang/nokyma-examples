-- PetShop CQRS Canonical PostgreSQL 16 Schema (v1.2.0 — includes photo metadata & pet profile)
CREATE TABLE IF NOT EXISTS pets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    breed TEXT NOT NULL DEFAULT '',
    age_months INTEGER NOT NULL DEFAULT 0 CHECK (age_months >= 0),
    price_cents BIGINT NOT NULL CHECK (price_cents > 0),
    status TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    photo_url TEXT NOT NULL DEFAULT '',
    photo_mime TEXT NOT NULL DEFAULT '',
    photo_bytes INTEGER NOT NULL DEFAULT 0 CHECK (photo_bytes >= 0)
);

CREATE TABLE IF NOT EXISTS outbox_events (
    id SERIAL PRIMARY KEY,
    event_type TEXT NOT NULL,
    aggregate_id TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    published BOOLEAN NOT NULL DEFAULT FALSE,
    status TEXT NOT NULL DEFAULT 'PENDING',
    retry_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS outbox_dlq (
    id SERIAL PRIMARY KEY,
    outbox_event_id INTEGER NOT NULL,
    event_type TEXT NOT NULL,
    aggregate_id TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    reason TEXT NOT NULL
);

-- Canonical SQL migration for golden_tx (usable via `nokymac migrate up`)
CREATE TABLE IF NOT EXISTS golden_ledger (
    id TEXT PRIMARY KEY,
    account TEXT NOT NULL,
    amount_cents BIGINT NOT NULL CHECK (amount_cents > 0)
);

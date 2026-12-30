#!/usr/bin/env bash
# Demonstrates Nokyma v2.4.0 full AST v2 (`nokymac ast --json --full`),
# atomic structural patching (`nokymac patch --ops-json`), and single-turn `nokymac verify --json`.
set -euo pipefail

WORKDIR="$(mktemp -d)"
trap 'rm -rf "$WORKDIR"' EXIT

cp "$(dirname "$0")/pricing_agent.nk" "$WORKDIR/pricing_agent.nk"

echo "=== 1. Full Canonical AST v2 (nokyma.ast.v2: imports, contracts, calls, statements) ==="
nokymac ast --json --full "$WORKDIR/pricing_agent.nk" | head -c 400
echo -e "\n..."

echo "=== 2. Structural Patch (add contract + canonical fmt + atomic typecheck) ==="
nokymac patch "$WORKDIR/pricing_agent.nk" \
  --ops-json '[{"op":"add_contract","fn":"quote_price_cents","kind":"requires","expr":"base_cents >= 0"}]' \
  --json

echo "=== 3. Single-turn verification (nokymac verify --json) ==="
nokymac verify --json --no-fmt "$WORKDIR/pricing_agent.nk"
echo "OK: structural patch applied and verified in a single turn."

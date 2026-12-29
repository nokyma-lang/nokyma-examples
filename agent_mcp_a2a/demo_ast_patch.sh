#!/usr/bin/env bash
# Demonstrates Nokyma v2.0.0 canonical AST JSON (`nokymac ast --json`) and
# atomic structural patching (`nokymac patch --ops-json`) for AI agents.
set -euo pipefail

WORKDIR="$(mktemp -d)"
trap 'rm -rf "$WORKDIR"' EXIT

cp "$(dirname "$0")/pricing_agent.nk" "$WORKDIR/pricing_agent.nk"

echo "=== 1. Canonical AST JSON (nokyma.ast.v1 + ast_hash) ==="
nokymac ast --json "$WORKDIR/pricing_agent.nk" | head -c 400
echo -e "\n..."

echo "=== 2. Structural Patch (add contract + canonical fmt + atomic typecheck) ==="
nokymac patch "$WORKDIR/pricing_agent.nk" \
  --ops-json '[{"op":"add_contract","fn":"quote_price_cents","kind":"requires","expr":"base_cents >= 0"}]' \
  --json

echo "=== 3. Verify patched module checks cleanly ==="
nokymac check "$WORKDIR/pricing_agent.nk"
echo "OK: structural patch applied and verified with zero syntax errors."

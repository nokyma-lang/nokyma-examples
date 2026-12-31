# Known Limitations & Security Advisory (`v0.10.0-alpha.3`)

1. ✅ **P0-1 (`nokyma#253`) — Closed in `v0.9.0-alpha.2`**: Ambient capability constructors removed; root capabilities enter only via `main` parameters; empty `allow_caps` in signed packages is fail-closed; `nokymac perms` and `tests/redteam_soundness.rs` active.
2. ✅ **P0-2 (`nokyma#254`) — Closed in `v0.9.0-alpha.2`**: Typechecker definite-return analysis enforced across all control-flow paths.
3. ✅ **P0-3 / P0-4 (`nokyma#257`, `nokyma#258`) — Closed in `v0.10.0-alpha.3`**: Complete MCP `$defs`, optional defaulted parameters, unified MCP `2026-07-28` (`server/discover` + stateless), and A2A `1.0` (`/.well-known/agent-card.json`, `SendMessage`/`GetTask`/`CancelTask`).
4. ✅ **P1-5 (`nokyma#259`) — Closed in `v0.10.0-alpha.3`**: HTTP listener binds `127.0.0.1` by default, rejects non-loopback binds without `--allow-public-bind` + `--auth-key`, removes wildcard CORS, and enforces strict `Origin` allowlist validation.
5. **Surface Freeze (`nokyma#262`) & Gate 2 Audit (`nokyma#268`)**: MongoDB, SFTP, Email, Tensor, and `rust_emit` are frozen during Gate 1; independent external security audit is scheduled for Gate 2.

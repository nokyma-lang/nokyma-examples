# Known Limitations & Security Advisory (`v0.9.0-alpha.2`)

1. ✅ **P0-1 (`nokyma#253`) — Closed in `v0.9.0-alpha.2`**: Ambient capability constructors removed; root capabilities enter only via `main` parameters; empty `allow_caps` in signed packages is fail-closed; `nokymac perms` and `tests/redteam_soundness.rs` active.
2. ✅ **P0-2 (`nokyma#254`) — Closed in `v0.9.0-alpha.2`**: Typechecker definite-return analysis enforced across all control-flow paths.
3. **P0-3 / P0-4 (`nokyma#257`, `nokyma#258`) — Open**: MCP struct `$defs`, default parameters, MCP `2026-07-28`, and A2A `1.0` upgrades are in progress.
4. **P1-5 (`nokyma#259`) — Open**: HTTP listener currently binds `0.0.0.0` with wildcard CORS by default—keep all local runs firewalled/loopback-only until fixed.
5. **Surface Freeze (`nokyma#262`)**: MongoDB, SFTP, Email, Tensor, and `rust_emit` are frozen during Gate 1 so engineering effort stays focused on security and MCP core soundness.

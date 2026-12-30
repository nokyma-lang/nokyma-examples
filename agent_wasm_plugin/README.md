# Zero-Trust Agent WASM Plugin Showcase (`agent_wasm_plugin/`)

This showcase demonstrates Nokyma's core security beachhead: **executing untrusted `.nk` code sent by another AI agent without trusting it**.

## Zero-Trust Verification Pipeline

```mermaid
flowchart LR
    A["Untrusted Agent .nk Plugin"] --> B["1. Ed25519 Signature<br/>nokymac pkg verify"]
    B --> C["2. Static Capability Audit<br/>nokymac inspect --json"]
    C -->|FsCap / NetCap detected| X["BLOCKED before compile"]
    C -->|0 OS Capabilities| D["3. Fuel-Metered WASM Build<br/>--target wasm --wasm-host --max-steps"]
    D --> E["4. Host Bridge Sandbox<br/>env.nk_host_log / env.nk_host_call"]
    E -->|Infinite loop| T["Deterministic Fuel Trap"]
```

## Files
- [`plugins/pricing_plugin.nk`](plugins/pricing_plugin.nk): Pure plugin using only `host_log` and `host_call("upper" | "rate_eur", ...)` with zero OS capabilities.
- [`plugins/rogue_fs_exfil.nk`](plugins/rogue_fs_exfil.nk): Adversarial plugin requesting `FsCap` — rejected statically by `nokymac inspect --json` before compilation.
- [`plugins/rogue_infinite_loop.nk`](plugins/rogue_infinite_loop.nk): Adversarial DoS infinite loop — traps deterministically via `--max-steps 5000`.
- [`runner.mjs`](runner.mjs): Zero-dependency Node.js 22+ host runner executing all 4 verification stages end-to-end.

## Run Locally

```bash
# Uses `nokymac` from PATH (or override via NOKYMAC_BIN=/path/to/nokymac)
node agent_wasm_plugin/runner.mjs
```

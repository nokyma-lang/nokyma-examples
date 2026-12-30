# Zero-Trust Agent WASM Plugin Showcase (`agent_wasm_plugin/` — Nokyma `v3.0.0`)

This showcase demonstrates Nokyma's core security beachhead: **executing untrusted `.nk` code sent by another AI agent without trusting it**, using declarative capability policies (`nokyma.wasm_policy.v1`), structured JSONL audit logs, and unified fuel + memory budgets.

## Zero-Trust Verification Pipeline

```mermaid
flowchart LR
    A["Untrusted Agent .nk Plugin"] --> B["1. Ed25519 Signature<br/>nokymac pkg verify"]
    B --> C["2. Static Capability Audit<br/>nokymac inspect --json"]
    C -->|FsCap / NetCap detected| X["BLOCKED before compile"]
    C -->|0 OS Capabilities| D["3. Policy-Bound WASM Build<br/>--target wasm --wasm-policy policy.json"]
    D --> E["4. Fail-Closed Host Runner<br/>nokymac wasm-policy run --audit-log audit.jsonl"]
    E -->|Unauthorized op / loop / OOM| T["Deterministic Deny / Trap + Audit Entry"]
```

## Files
- [`policy.json`](policy.json): Declarative `nokyma.wasm_policy.v1` policy (`default_action: "deny"`, `max_steps: 50000`, `max_memory_bytes: 262144`, explicit allowlist for `upper` & `rate_eur`).
- [`plugins/pricing_plugin.nk`](plugins/pricing_plugin.nk): Pure plugin using only `host_log` and `host_call("upper" | "rate_eur", ...)` with zero OS capabilities.
- [`plugins/rogue_fs_exfil.nk`](plugins/rogue_fs_exfil.nk): Adversarial plugin requesting `FsCap` — rejected statically by `nokymac inspect --json` before compilation.
- [`plugins/rogue_infinite_loop.nk`](plugins/rogue_infinite_loop.nk): Adversarial DoS infinite loop — traps deterministically via unified `max_steps`.
- [`runner.mjs`](runner.mjs): Zero-dependency Node.js 22+ host runner executing all verification stages end-to-end.

## Run Locally (`v3.0.0`)

```bash
# 1. Declarative CLI workflow (v3.0.0)
nokymac wasm-policy check agent_wasm_plugin/policy.json --json
nokymac build --target wasm --wasm-policy agent_wasm_plugin/policy.json \
  -o /tmp/pricing_plugin.wasm agent_wasm_plugin/plugins/pricing_plugin.nk
nokymac wasm-policy run /tmp/pricing_plugin.wasm \
  --policy agent_wasm_plugin/policy.json \
  --audit-log /tmp/pricing_audit.jsonl --json

# 2. Or run the full 4-stage Node.js adversarial pipeline (including rogue_fs_exfil & rogue_infinite_loop)
node agent_wasm_plugin/runner.mjs
```

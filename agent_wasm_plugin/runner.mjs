#!/usr/bin/env node
/**
 * Nokyma Zero-Trust Agent WASM Plugin Host Runner (Phase 55 / v2.6)
 *
 * Demonstrates executing untrusted `.nk` code sent by another AI agent without trusting it:
 *   1. Cryptographic provenance: Ed25519 signing & verification (`nokymac pkg keygen/sign/verify`)
 *   2. Static capability gate: `nokymac inspect --json` rejects any OS capability (`FsCap`, `NetCap`, ...)
 *   3. Fuel-metered WASM compilation: `nokymac build --target wasm --wasm-host --max-steps 50000`
 *   4. Deterministic host bridge: `env.nk_host_log` & `env.nk_host_call` with capability allowlist & audit log
 *   5. DoS fuel-trap proof: adversarial infinite loop traps deterministically via `--max-steps 5000`
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const NOKYMAC = process.env.NOKYMAC_BIN || "nokymac";

function runNokymac(args, allowFailure = false) {
  try {
    const stdout = execFileSync(NOKYMAC, args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { ok: true, stdout, stderr: "" };
  } catch (err) {
    if (allowFailure) {
      return {
        ok: false,
        stdout: String(err.stdout || ""),
        stderr: String(err.stderr || ""),
      };
    }
    throw new Error(
      `nokymac ${args.join(" ")} failed:\n${err.stdout || ""}\n${err.stderr || ""}`
    );
  }
}

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

function readNokymaString(memory, rawPtr) {
  const ptr = Number(rawPtr);
  const view = new DataView(memory.buffer);
  const len = view.getUint32(ptr, true);
  return new TextDecoder("utf-8").decode(new Uint8Array(memory.buffer, ptr + 4, len));
}

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "nokyma-agent-wasm-plugin-"));
  try {
    console.log("==> 1. Ed25519 Package Provenance (nokymac pkg keygen / sign / verify)");
    const pkgDir = path.join(tmpDir, "pricing_pkg");
    fs.mkdirSync(pkgDir, { recursive: true });
    const pluginFile = path.join(pkgDir, "lib.nk");
    const pluginSrc = fs.readFileSync(
      path.join(__dirname, "plugins", "pricing_plugin.nk"),
      "utf8"
    );
    fs.writeFileSync(pluginFile, pluginSrc);

    const keygen = JSON.parse(runNokymac(["pkg", "keygen"]).stdout);
    assert(
      typeof keygen.secret_key === "string" && typeof keygen.public_key === "string",
      "Ed25519 keypair generated"
    );
    runNokymac([
      "pkg",
      "sign",
      pluginFile,
      "--name",
      "pricing-plugin",
      "--version",
      "1.0.0",
      "--key",
      keygen.secret_key,
    ]);
    const verifyOk = runNokymac(["pkg", "verify", pluginFile, "--pubkey", keygen.public_key]);
    assert(verifyOk.ok, "Signed plugin package verified cleanly");
    console.log("    [OK] Ed25519 signature verified for pricing_pkg/lib.nk");

    // Prove AST code tampering fails closed (canonical AST SHA-256 mismatch)
    fs.writeFileSync(pluginFile, pluginSrc.replace("nokyma-enterprise", "tampered-sku"));
    const verifyTampered = runNokymac(
      ["pkg", "verify", pluginFile, "--pubkey", keygen.public_key],
      true
    );
    assert(!verifyTampered.ok, "Tampered package MUST fail Ed25519 verification");
    fs.writeFileSync(pluginFile, pluginSrc);
    console.log("    [OK] Tampered package rejected fail-closed");

    console.log("\n==> 2. Static Capability Audit (nokymac inspect --json)");
    const cleanInspect = JSON.parse(
      runNokymac(["inspect", "--json", path.join(pkgDir, "lib.nk")]).stdout
    );
    const cleanCaps = [
      ...(cleanInspect.capabilities_required || []),
      ...(cleanInspect.capabilities_minted || []),
    ];
    assert(cleanCaps.length === 0, `Expected 0 OS caps for trusted plugin, got: ${cleanCaps}`);
    console.log("    [OK] pricing_plugin.nk requires 0 OS capabilities (PURE_COMPUTATION)");

    const rogueFsPath = path.join(__dirname, "plugins", "rogue_fs_exfil.nk");
    const rogueInspect = JSON.parse(runNokymac(["inspect", "--json", rogueFsPath]).stdout);
    const rogueCaps = rogueInspect.capabilities_required || [];
    assert(
      rogueCaps.includes("FsCap"),
      `Expected rogue_fs_exfil.nk to declare FsCap, got: ${JSON.stringify(rogueCaps)}`
    );
    console.log(
      `    [OK] rogue_fs_exfil.nk blocked statically before compilation (detected: ${rogueCaps.join(", ")})`
    );

    console.log("\n==> 3. Compile & Run Trusted Plugin in WASM Host Bridge (--wasm-host --max-steps 50000)");
    const wasmOut = path.join(tmpDir, "pricing_plugin.wasm");
    runNokymac([
      "build",
      "--target",
      "wasm",
      "--wasm-host",
      "--max-steps",
      "50000",
      "-o",
      wasmOut,
      path.join(pkgDir, "lib.nk"),
    ]);
    const wasmBytes = fs.readFileSync(wasmOut);
    console.log(`    [OK] Compiled to ${wasmBytes.length} bytes of deterministic WASM`);

    const auditLog = [];
    const allowedOps = new Set(["upper", "rate_eur"]);
    let instanceRef = null;
    const decoder = new TextDecoder("utf-8");
    const encoder = new TextEncoder();

    function readRaw(ptr, len) {
      return decoder.decode(new Uint8Array(instanceRef.exports.memory.buffer, ptr, len));
    }

    function writeNokymaString(str) {
      const utf8 = encoder.encode(str);
      const ptr = instanceRef.exports.__nk_alloc(4 + utf8.length);
      const view = new DataView(instanceRef.exports.memory.buffer);
      view.setUint32(ptr, utf8.length, true);
      new Uint8Array(instanceRef.exports.memory.buffer, ptr + 4, utf8.length).set(utf8);
      return ptr;
    }

    const { instance } = await WebAssembly.instantiate(wasmBytes, {
      env: {
        nk_host_log(ptr, len) {
          const msg = readRaw(ptr, len);
          auditLog.push(`[ALLOW] host_log("${msg}")`);
        },
        nk_host_call(opPtr, opLen, argPtr, argLen) {
          const op = readRaw(opPtr, opLen);
          const arg = readRaw(argPtr, argLen);
          if (!allowedOps.has(op)) {
            auditLog.push(`[DENIED] host_call("${op}", "${arg}")`);
            return writeNokymaString(`DENIED:${op}`);
          }
          const result = op === "upper" ? arg.toUpperCase() : `${arg}:EUR 49.00`;
          auditLog.push(`[ALLOW] host_call("${op}", "${arg}") -> "${result}"`);
          return writeNokymaString(result);
        },
      },
    });
    instanceRef = instance;

    const strPtr = instance.exports.plugin_run();
    const quote = readNokymaString(instance.exports.memory, strPtr);
    const mainLen = Number(instance.exports.main());
    assert(
      quote === "NOKYMA-ENTERPRISE:EUR 49.00",
      `Unexpected quote from plugin_run(): ${quote}`
    );
    assert(mainLen === quote.length, `main() length mismatch: ${mainLen} != ${quote.length}`);
    console.log(`    [OK] plugin_run() -> "${quote}" (main() = ${mainLen})`);
    console.log("    [AUDIT LOG]");
    for (const entry of auditLog.slice(0, 5)) {
      console.log(`      ${entry}`);
    }

    console.log("\n==> 4. Adversarial Infinite Loop Fuel-Trap Proof (--max-steps 5000)");
    const rogueWasm = path.join(tmpDir, "rogue_loop.wasm");
    runNokymac([
      "build",
      "--target",
      "wasm",
      "--max-steps",
      "5000",
      "-o",
      rogueWasm,
      path.join(__dirname, "plugins", "rogue_infinite_loop.nk"),
    ]);
    const rogueBytes = fs.readFileSync(rogueWasm);
    const { instance: rogueInst } = await WebAssembly.instantiate(rogueBytes, {});
    let trapped = false;
    try {
      rogueInst.exports.main();
    } catch (err) {
      trapped = true;
      console.log(`    [OK] Infinite loop trapped deterministically: ${err.message}`);
    }
    assert(trapped, "Adversarial infinite loop MUST trap via WASM fuel budget");

    console.log("\nALL ZERO-TRUST AGENT WASM PLUGIN CHECKS PASSED!");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

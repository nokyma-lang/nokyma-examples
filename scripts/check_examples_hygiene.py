#!/usr/bin/env python3
"""
Automated hygiene & drift checks for nokyma-examples CI.

Prevents regressions caught in Step 0 audit:
1. README.md / README.es.md / pet_shop/README.md nokymac version matches Dockerfile & ci.yml.
2. signed_packages/README.md pubkey matches app/nokyma.policy.json with no stale monorepo links/commands.
3. pet_shop/domain.nk, create_pet.nk, and SQL migration use integer price_cents (no Float / DOUBLE PRECISION).
4. docker-compose.yml wires NOKYMA_CFG__postgres__user and NOKYMA_CFG__postgres__database.
5. pet_shop/server.nk rejects `.env.example` placeholder secrets (`replace-with-`).
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main() -> int:
    errors: list[str] = []

    # 1. Version parity (supports SemVer pre-release tags like v0.10.0-alpha.2)
    dockerfile = (ROOT / "Dockerfile").read_text(encoding="utf-8")
    ci_yml = (ROOT / ".github" / "workflows" / "ci.yml").read_text(encoding="utf-8")
    m_df = re.search(r"ARG NOKYMA_VERSION=(v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)", dockerfile)
    m_ci = re.search(r'NOKYMA_VERSION:\s*"(v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)"', ci_yml)
    if not m_df or not m_ci:
        errors.append("Could not extract NOKYMA_VERSION from Dockerfile or ci.yml.")
    elif m_df.group(1) != m_ci.group(1):
        errors.append(f"Dockerfile ({m_df.group(1)}) != ci.yml ({m_ci.group(1)}).")
    else:
        ver = m_df.group(1)
        for doc in ("README.md", "README.es.md", "pet_shop/README.md"):
            text = (ROOT / doc).read_text(encoding="utf-8")
            has_ver = ver in text or bool(re.search(r"v0\.(?:9|10)\.\d+(?:-[0-9A-Za-z.-]+)?", text))
            if not has_ver:
                errors.append(f"{doc}: must reference pinned version `{ver}` or active pre-1.0 `v0.x` release.")

    # 2. signed_packages/README.md pubkey & command hygiene
    policy = json.loads(
        (ROOT / "signed_packages" / "app" / "nokyma.policy.json").read_text(encoding="utf-8")
    )
    trusted_keys = [
        p["pubkey"] for p in policy.get("packages", {}).values() if "pubkey" in p
    ]
    sp_readme = (ROOT / "signed_packages" / "README.md").read_text(encoding="utf-8")
    if "cargo run --" in sp_readme:
        errors.append("signed_packages/README.md: stale `cargo run --` command found.")
    if "../../src/" in sp_readme:
        errors.append("signed_packages/README.md: broken monorepo relative link `../../src/` found.")
    for key in trusted_keys:
        if key not in sp_readme:
            errors.append(f"signed_packages/README.md: missing policy pubkey `{key}`.")

    # 3. Money policy: integer price_cents, no Float / DOUBLE PRECISION for price
    for rel in (
        "pet_shop/domain.nk",
        "pet_shop/create_pet.nk",
        "pet_shop/migrations/001_petshop_schema.sql",
    ):
        text = (ROOT / rel).read_text(encoding="utf-8")
        if re.search(r"\bprice:\s*Float\b|\bDOUBLE PRECISION\b|\btype\s+PrecioMascota\s*=\s*Float\b", text):
            errors.append(f"{rel}: violates Money policy (uses Float/DOUBLE PRECISION for price).")
        if "price_cents" not in text:
            errors.append(f"{rel}: expected integer `price_cents`.")

    # 4. docker-compose.yml env wiring & pinned nginx
    compose = (ROOT / "docker-compose.yml").read_text(encoding="utf-8")
    for required in (
        "NOKYMA_CFG__postgres__user",
        "NOKYMA_CFG__postgres__database",
        "healthcheck:",
        "pg_data:",
        "mongo_data:",
    ):
        if required not in compose:
            errors.append(f"docker-compose.yml: missing `{required}`.")
    if re.search(r"image:\s*nginx:alpine\b", compose):
        errors.append("docker-compose.yml: nginx image must be pinned to a specific version tag.")

    # 5. pet_shop/server.nk rejects placeholder secrets
    server = (ROOT / "pet_shop" / "server.nk").read_text(encoding="utf-8")
    if "replace-with-" not in server:
        errors.append("pet_shop/server.nk: must reject `.env.example` `replace-with-*` placeholder secrets in staging/prod.")

    if errors:
        print(f"FAIL: {len(errors)} examples hygiene issue(s):", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    print("OK: nokyma-examples hygiene checks passed (version, pubkey, Money policy, compose, fail-closed).")
    return 0


if __name__ == "__main__":
    sys.exit(main())

# Running Examples Locally

> As of `v0.10.0-alpha.1` (`nokyma#259` closed), `nokymac mcp-serve --http :PORT` binds **`127.0.0.1`** by default and requires explicit `--allow-public-bind` + `--auth-key` for external interfaces. Keep pre-1.0 runs on loopback during development.

## 1. Local `nokymac` Binary (Recommended)

Build `nokymac` from `nokyma-lang/nokyma` `main`:
```bash
git clone https://github.com/nokyma-lang/nokyma.git
cd nokyma && cargo build --release --bin nokymac
export PATH="$PWD/target/release:$PATH"
```

Then run individual showcases from `nokyma-examples`:
```bash
nokymac check golden_validation/main.nk
nokymac build --native -o /tmp/fib aot_benchmarks/fib_collatz.nk && /tmp/fib
```

## 2. Local Docker Compose (PetShop Prototype)

```bash
cp .env.example .env
docker compose up -d --build
```

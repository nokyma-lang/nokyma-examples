# Running Examples Locally

> Only run these examples on **local loopback (`127.0.0.1`)** during pre-1.0 development. Do not expose HTTP services publicly while [`nokyma#259`](https://github.com/nokyma-lang/nokyma/issues/259) is open.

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

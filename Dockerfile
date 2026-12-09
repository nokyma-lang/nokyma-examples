# ==============================================================================
# Nokyma PetShop CQRS API — architecture-aware external consumer image
# Installs a checksum-pinned nokymac release for the target Linux architecture.
# ==============================================================================
# syntax=docker/dockerfile:1
FROM debian:bookworm-slim

ARG TARGETARCH
ARG NOKYMA_VERSION=v1.1.2
ARG NOKYMA_SHA256_AMD64=6c8cf410e66b146820e217829f58fed26c1404eca752d5a668ad324f5407af87
ARG NOKYMA_SHA256_ARM64=e1b8787f3158faf1d23620c9e24962552d7bff662b7ba733f772e70616e09fbc

RUN apt-get update && \
    apt-get install -y --no-install-recommends ca-certificates curl && \
    rm -rf /var/lib/apt/lists/* && \
    case "$TARGETARCH" in \
      amd64) NOKYMA_ARCH="x86_64-unknown-linux-gnu"; NOKYMA_SHA256="$NOKYMA_SHA256_AMD64" ;; \
      arm64) NOKYMA_ARCH="aarch64-unknown-linux-gnu"; NOKYMA_SHA256="$NOKYMA_SHA256_ARM64" ;; \
      *) echo "Unsupported target architecture: $TARGETARCH" >&2; exit 1 ;; \
    esac && \
    test -n "$NOKYMA_SHA256" || (echo "Missing pinned SHA-256 for $TARGETARCH" >&2; exit 1) && \
    ARCHIVE="nokymac-${NOKYMA_VERSION}-${NOKYMA_ARCH}.tar.gz" && \
    URL="https://github.com/nokyma-lang/nokyma/releases/download/${NOKYMA_VERSION}/${ARCHIVE}" && \
    curl -fsSL "$URL" -o /tmp/nokymac.tar.gz && \
    echo "${NOKYMA_SHA256}  /tmp/nokymac.tar.gz" | sha256sum -c - && \
    mkdir -p /tmp/nokyma-pkg && \
    tar -xzf /tmp/nokymac.tar.gz -C /tmp/nokyma-pkg && \
    install -m 0755 /tmp/nokyma-pkg/nokymac /usr/local/bin/nokymac && \
    rm -rf /tmp/nokymac.tar.gz /tmp/nokyma-pkg && \
    groupadd --system nokyma && \
    useradd --system --gid nokyma --create-home --home-dir /home/nokyma nokyma

WORKDIR /app
COPY --chown=nokyma:nokyma pet_shop ./pet_shop

ENV NOKYMA_STAGE=prod
ENV NOKYMA_CONFIG_DIR=/app/pet_shop/config

USER nokyma
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/nokymac", "run", "pet_shop/server.nk"]

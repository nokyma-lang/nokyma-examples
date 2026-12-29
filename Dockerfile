# ==============================================================================
# Nokyma PetShop CQRS API — architecture-aware external consumer image
# Installs a checksum-pinned nokymac release for the target Linux architecture.
# ==============================================================================
# syntax=docker/dockerfile:1
FROM debian:bookworm-slim

ARG TARGETARCH
ARG NOKYMA_VERSION=v2.0.0
ARG NOKYMA_SHA256_AMD64=b1ed950e08ed65d8b6ae63b357d405beb9a5f329e7d047a76b0a6c80f3b28480
ARG NOKYMA_SHA256_ARM64=7980e68e76789b5d659a0d374de8ec2c4c7d2cefc5364e90125b65abc12b891e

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
    if [ -f /tmp/nokyma-pkg/libnokyma_rt_cabi.a ]; then install -m 0644 /tmp/nokyma-pkg/libnokyma_rt_cabi.a /usr/local/lib/libnokyma_rt_cabi.a; fi && \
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

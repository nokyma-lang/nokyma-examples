# ==============================================================================
# Nokyma PetShop CQRS API — External Consumer Image (Non-Root, SHA-256 Pinned)
# Installs pinned `nokymac` binary from https://github.com/nokyma-lang/nokyma
# ==============================================================================
FROM debian:bookworm-slim

ARG NOKYMA_VERSION=v1.0.3
ARG NOKYMA_SHA256=060bfc114e15b2cb6d8eb5f6983b1c6904e6d2ad2940dfb59a30f00c443651c6

RUN apt-get update && \
    apt-get install -y --no-install-recommends ca-certificates curl && \
    rm -rf /var/lib/apt/lists/* && \
    URL="https://github.com/nokyma-lang/nokyma/releases/download/${NOKYMA_VERSION}/nokymac-${NOKYMA_VERSION}-x86_64-unknown-linux-gnu.tar.gz" && \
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

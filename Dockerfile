# ==============================================================================
# Nokyma PetShop CQRS API — External Consumer Image
# Installs prebuilt `nokymac` binary from https://github.com/nokyma-lang/nokyma
# ==============================================================================
FROM debian:bookworm-slim

ARG NOKYMA_VERSION=latest
RUN apt-get update && \
    apt-get install -y --no-install-recommends ca-certificates curl && \
    rm -rf /var/lib/apt/lists/* && \
    if [ "${NOKYMA_VERSION}" = "latest" ]; then \
      URL="https://github.com/nokyma-lang/nokyma/releases/latest/download/nokymac-linux-x86_64.tar.gz"; \
    else \
      URL="https://github.com/nokyma-lang/nokyma/releases/download/${NOKYMA_VERSION}/nokymac-${NOKYMA_VERSION}-x86_64-unknown-linux-gnu.tar.gz"; \
    fi && \
    curl -fsSL "$URL" -o /tmp/nokymac.tar.gz && \
    mkdir -p /tmp/nokyma-pkg && \
    tar -xzf /tmp/nokymac.tar.gz -C /tmp/nokyma-pkg && \
    install -m 0755 /tmp/nokyma-pkg/nokymac /usr/local/bin/nokymac && \
    rm -rf /tmp/nokymac.tar.gz /tmp/nokyma-pkg

WORKDIR /app
COPY pet_shop ./pet_shop

ENV NOKYMA_STAGE=prod
ENV NOKYMA_CONFIG_DIR=/app/pet_shop/config
ENV HTTP_BIND=0.0.0.0:8080

EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/nokymac", "run", "pet_shop/server.nk"]

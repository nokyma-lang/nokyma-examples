# PetShop CQRS — Google Cloud Run Deployment Guide (`v0.10.0-beta.3`)

> **Experimental Pre-1.0 Prototype:** PetShop targets `nokymac v0.10.0-beta.3`. This guide documents how to package and run the single-container image (`pet_shop/Dockerfile.cloudrun`) on Google Cloud Run for staging or evaluation demos. Do **not** deploy to production until Gate 2 independent security audits complete in [`nokyma-lang/nokyma`](https://github.com/nokyma-lang/nokyma).

## External Prerequisites (Not Provisioned by This Repository)

The following managed services are external prerequisites that you provision and manage in your own cloud accounts. Check each provider's current pricing and free-tier quotas directly—this repository makes **no** cost or free-tier guarantees:

| Layer | Example External Service | Notes & Assumptions to Verify |
| :--- | :--- | :--- |
| **Compute (API + MCP + Metrics)** | **Google Cloud Run** (`us-central1` / `europe-west1`) | Single container built from [`pet_shop/Dockerfile.cloudrun`](Dockerfile.cloudrun), listens on `PORT=8080`, supports `--min-instances=0`. |
| **Write Model (PostgreSQL 16)** | Managed PostgreSQL (e.g., Cloud SQL, Neon) | Requires `PG_HOST:5432`, `PG_USER`, `PG_PASS`, `PG_DB`. Schema must be migrated via `nokymac migrate up pet_shop/migrations`. |
| **Read Model (MongoDB 7)** | Managed MongoDB (e.g., MongoDB Atlas) | Requires `MONGO_HOST:27017`, `MONGO_USER`, `MONGO_PASSWORD`, `MONGO_AUTH_DB`. |
| **Photo Storage** | Cloud Storage FUSE Volume Mount (or ephemeral `/tmp/petshop-photos`) | `/tmp/petshop-photos` is **ephemeral** across scale-to-zero / container restarts. For durable photos, mount a persistent Cloud Storage bucket at `/app/data/photos` and set `PHOTOS_DIR=/app/data/photos`. |
| **Observability (Optional)** | Prometheus / Grafana Cloud | Scrape `/metrics` (`O(1)` Prometheus v3) and import [`observability/grafana/dashboards/nokyma-petshop.json`](../observability/grafana/dashboards/nokyma-petshop.json). |

## Step 1 — Provision Databases & Apply Versioned SQL Migrations

PetShop uses **versioned SQL migrations as the sole schema source of truth** (`pet_shop/migrations/`) and fails fast on startup if migrations have not been applied.

1. Provision your external PostgreSQL 16 and MongoDB 7 instances and export their connection variables:
   ```bash
   export PG_HOST="your-pg-host"
   export PG_USER="nokyma"
   export PG_PASS="your-strong-postgres-password"
   export PG_DB="petshop"
   export MONGO_HOST="your-mongo-host"
   export MONGO_USER="nokyma"
   export MONGO_PASSWORD="your-strong-mongo-password"
   ```
2. Run and verify migrations before deploying:
   ```bash
   PG_ENDPOINT="${PG_HOST}:5432" nokymac migrate up pet_shop/migrations
   PG_ENDPOINT="${PG_HOST}:5432" nokymac migrate verify pet_shop/migrations
   ```

## Step 2 — Build & Deploy Single Container (`v0.10.0-beta.3`)

Run from the repository root (`nokyma-examples/`):

```bash
export PROJECT_ID="your-gcp-project-id"
export REGION="us-central1"
export IMAGE_TAG="v0.10.0-beta.3"

gcloud config set project "$PROJECT_ID"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com

# Build using the pinned single-container Cloud Run Dockerfile (v0.10.0-beta.3)
gcloud builds submit \
  --config - \
  --tag "gcr.io/${PROJECT_ID}/nokyma-petshop:${IMAGE_TAG}" . <<EOF
steps:
  - name: 'gcr.io/cloud-builders/docker'
    args: ['build', '-f', 'pet_shop/Dockerfile.cloudrun', '-t', 'gcr.io/${PROJECT_ID}/nokyma-petshop:${IMAGE_TAG}', '.']
images: ['gcr.io/${PROJECT_ID}/nokyma-petshop:${IMAGE_TAG}']
EOF

# Deploy on Cloud Run (port 8080, prod fail-closed secret validation, auto_relay=true)
# Recommendation: store PG_PASS, MONGO_PASSWORD, and API_SECRET in Secret Manager (--set-secrets)
gcloud run deploy nokyma-petshop \
  --image "gcr.io/${PROJECT_ID}/nokyma-petshop:${IMAGE_TAG}" \
  --region "$REGION" \
  --platform managed \
  --port 8080 \
  --allow-unauthenticated \
  --min-instances 0 \
  --max-instances 2 \
  --memory 256Mi \
  --cpu 1 \
  --set-env-vars "NOKYMA_STAGE=prod,NOKYMA_CONFIG_DIR=/app/pet_shop/config,NOKYMA_CFG__outbox__auto_relay=true,PHOTOS_DIR=/tmp/petshop-photos,NOKYMA_CFG__postgres__endpoint=${PG_HOST}:5432,NOKYMA_CFG__postgres__user=${PG_USER},NOKYMA_CFG__postgres__database=${PG_DB},NOKYMA_CFG__mongodb__endpoint=${MONGO_HOST}:27017,MONGO_USER=${MONGO_USER},MONGO_AUTH_DB=admin" \
  --set-env-vars "PG_PASS=${PG_PASS},MONGO_PASSWORD=${MONGO_PASSWORD},API_SECRET=$(openssl rand -hex 24)"
```

### Stage & Secret Requirements (`dev` / `staging` / `prod`)
- In `staging` and `prod`, `pet_shop/server.nk` enforces **fail-closed** startup: `PG_PASS` cannot be empty, default, or `replace-with-*`, and `API_SECRET` must be at least 16 characters and non-default.
- Demo login (`POST /auth/login`) and `POST /__shutdown` are disabled in `prod`.
- Verify liveness at `GET /health` and dependency readiness (PostgreSQL + MongoDB) at `GET /ready`.

### Persistent Photos Across Scale-to-Zero
If you leave `PHOTOS_DIR=/tmp/petshop-photos`, uploaded photos are lost on container restart or scale-to-zero. For persistent content-addressed photos, attach a Cloud Storage bucket using Cloud Run Gen2 GCS FUSE:
```bash
--execution-environment=gen2 \
--add-volume=name=photos,type=cloud-storage,bucket=${PROJECT_ID}-petshop-photos \
--add-volume-mount=volume=photos,mount-path=/app/data/photos
```
and set `PHOTOS_DIR=/app/data/photos`.

## Step 3 — Connect Observability (Optional)
1. Point your Prometheus scraper (or Grafana Alloy) to `https://<your-cloud-run-url>/metrics` (`O(1)` endpoint; does not scan MongoDB).
2. Import the checked-in Grafana dashboard [`observability/grafana/dashboards/nokyma-petshop.json`](../observability/grafana/dashboards/nokyma-petshop.json).

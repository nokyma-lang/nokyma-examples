# PetShop CQRS — 0 EUR/month Google Cloud Run Deployment Guide

Deploy the full **Nokyma PetShop CQRS** showcase (Web UI + REST API + Prometheus metrics + MCP + Photos) in a **single container** on Google Cloud Run's **Always Free Tier** with zero monthly cost.

## Architecture (0 EUR/month Free Stack)

| Layer | Managed Free Service | Free Tier Limit |
| :--- | :--- | :--- |
| **Compute (API + Web UI)** | **Google Cloud Run** (`us-central1` / `europe-west1`) | 2M requests/mo, 360k GB-s, scale-to-zero (`--min-instances=0`) |
| **Write Model (SQL)** | **Neon Postgres Free** | 0.5 GB storage, pooled TLS endpoint |
| **Read Model (CQRS)** | **MongoDB Atlas M0 Free** | 512 MB shared cluster |
| **Observability** | **Grafana Cloud Free** | 10k Prometheus metrics series + dashboards |
| **Photos Storage** | Cloud Run GCS Volume Mount (or `/tmp/petshop-photos` ephemeral) | 5 GB GCS Always Free (`us-central1`) |

## Step 1 — Provision Free Databases
1. Create a free PostgreSQL database at [neon.tech](https://neon.tech) and note `PG_HOST:5432`, `PG_USER`, `PG_PASS`, `PG_DB`.
2. Create a free M0 cluster at [cloud.mongodb.com](https://cloud.mongodb.com) (allow `0.0.0.0/0` or Cloud Run egress) and note `MONGO_HOST:27017`, `MONGO_USER`, `MONGO_PASSWORD`.

## Step 2 — Build & Deploy Single Container to Cloud Run

```bash
export PROJECT_ID="your-gcp-project-id"
export REGION="us-central1"

gcloud config set project "$PROJECT_ID"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com

# Build using the single-container Cloud Run Dockerfile
gcloud builds submit \
  --config - \
  --tag "gcr.io/${PROJECT_ID}/nokyma-petshop:v1.6.0" . <<'EOF'
steps:
  - name: 'gcr.io/cloud-builders/docker'
    args: ['build', '-f', 'pet_shop/Dockerfile.cloudrun', '-t', 'gcr.io/$PROJECT_ID/nokyma-petshop:v1.6.0', '.']
images: ['gcr.io/$PROJECT_ID/nokyma-petshop:v1.6.0']
EOF

# Deploy on Always Free Tier (scale-to-zero, single container with auto_relay=true)
gcloud run deploy nokyma-petshop \
  --image "gcr.io/${PROJECT_ID}/nokyma-petshop:v1.6.0" \
  --region "$REGION" \
  --platform managed \
  --allow-unauthenticated \
  --min-instances 0 \
  --max-instances 2 \
  --memory 256Mi \
  --cpu 1 \
  --set-env-vars "NOKYMA_STAGE=prod,NOKYMA_CFG__outbox__auto_relay=true,PHOTOS_DIR=/tmp/petshop-photos,NOKYMA_CFG__postgres__endpoint=${PG_HOST}:5432,NOKYMA_CFG__postgres__user=${PG_USER},NOKYMA_CFG__postgres__database=${PG_DB},NOKYMA_CFG__mongodb__endpoint=${MONGO_HOST}:27017,MONGO_USER=${MONGO_USER},MONGO_AUTH_DB=admin" \
  --set-env-vars "PG_PASS=${PG_PASS},MONGO_PASSWORD=${MONGO_PASSWORD},API_SECRET=$(openssl rand -hex 24)"
```

> **Persistent Photos across Scale-to-Zero**: To persist uploaded pet photos across cold starts, attach a free 5 GB Cloud Storage bucket using Cloud Run Gen2 GCS FUSE volume mount:
> `--execution-environment=gen2 --add-volume=name=photos,type=cloud-storage,bucket=${PROJECT_ID}-petshop-photos --add-volume-mount=volume=photos,mount-path=/app/data/photos` and set `PHOTOS_DIR=/app/data/photos`.

## Step 3 — Connect Grafana Cloud Free (Optional)
1. Point Grafana Cloud Prometheus scrape (or Alloy) to `https://<your-cloud-run-url>/metrics`.
2. Import [`observability/grafana/dashboards/petshop_overview.json`](../observability/grafana/dashboards/petshop_overview.json).

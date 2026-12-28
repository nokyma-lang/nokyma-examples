# PetShop CQRS — Guía de Despliegue a 0 €/mes en Google Cloud Run

Despliega el showcase completo de **Nokyma PetShop CQRS** (Web UI + API REST + métricas Prometheus + MCP + subida de fotos) en un **único contenedor** usando el **Always Free Tier de Google Cloud Run** sin coste mensual.

## Arquitectura (Stack 0 €/mes)

| Capa | Servicio Gratuito | Límite Free Tier |
| :--- | :--- | :--- |
| **Cómputo (API + Web UI)** | **Google Cloud Run** (`us-central1` / `europe-west1`) | 2M peticiones/mes, 360k GB-s, scale-to-zero (`--min-instances=0`) |
| **Write Model (SQL)** | **Neon Postgres Free** | 0,5 GB almacenamiento, endpoint TLS |
| **Read Model (CQRS)** | **MongoDB Atlas M0 Free** | Clúster compartido de 512 MB |
| **Observabilidad** | **Grafana Cloud Free** | 10k series Prometheus + dashboards |
| **Almacenamiento de Fotos** | Volumen GCS FUSE en Cloud Run (o `/tmp/petshop-photos`) | 5 GB gratis en GCS (`us-central1`) |

## Paso 1 — Crear bases de datos gratuitas
1. Crea una base de datos gratuita en [neon.tech](https://neon.tech) y anota `PG_HOST:5432`, `PG_USER`, `PG_PASS`, `PG_DB`.
2. Crea un clúster gratuito M0 en [cloud.mongodb.com](https://cloud.mongodb.com) y anota `MONGO_HOST:27017`, `MONGO_USER`, `MONGO_PASSWORD`.

## Paso 2 — Construir y desplegar el contenedor único

```bash
export PROJECT_ID="tu-proyecto-gcp"
export REGION="us-central1"

gcloud config set project "$PROJECT_ID"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com

gcloud builds submit \
  --config - \
  --tag "gcr.io/${PROJECT_ID}/nokyma-petshop:v1.6.0" . <<'EOF'
steps:
  - name: 'gcr.io/cloud-builders/docker'
    args: ['build', '-f', 'pet_shop/Dockerfile.cloudrun', '-t', 'gcr.io/$PROJECT_ID/nokyma-petshop:v1.6.0', '.']
images: ['gcr.io/$PROJECT_ID/nokyma-petshop:v1.6.0']
EOF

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

> **Fotos persistentes tras scale-to-zero**: Monta un bucket gratuito de 5 GB de Cloud Storage con Cloud Run Gen2:
> `--execution-environment=gen2 --add-volume=name=photos,type=cloud-storage,bucket=${PROJECT_ID}-petshop-photos --add-volume-mount=volume=photos,mount-path=/app/data/photos` y fija `PHOTOS_DIR=/app/data/photos`.

## Paso 3 — Conectar Grafana Cloud Free (Opcional)
1. Configura el scrape de Prometheus hacia `https://<tu-url-cloud-run>/metrics`.
2. Importa [`observability/grafana/dashboards/petshop_overview.json`](../observability/grafana/dashboards/petshop_overview.json).

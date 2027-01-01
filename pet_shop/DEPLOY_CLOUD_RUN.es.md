# PetShop CQRS — Guía de Despliegue en Google Cloud Run (`v0.10.0-beta.4`)

> **Prototipo Experimental Pre-1.0:** PetShop usa `nokymac v0.10.0-beta.4`. Esta guía documenta cómo empaquetar y ejecutar la imagen de contenedor único (`pet_shop/Dockerfile.cloudrun`) en Google Cloud Run para entornos de evaluación o *staging*. **No** despliegues en producción hasta completar las auditorías externas de seguridad de Puerta 2 en [`nokyma-lang/nokyma`](https://github.com/nokyma-lang/nokyma).

## Prerrequisitos Externos (No Aprovisionados por Este Repositorio)

Los siguientes servicios gestionados son prerrequisitos externos que debes aprovisionar en tus propias cuentas cloud. Verifica siempre las tarifas y cuotas actuales directamente con cada proveedor: este repositorio **no** ofrece garantías de coste ni de *free tier*:

| Capa | Ejemplo de Servicio Externo | Notas y Supuestos a Verificar |
| :--- | :--- | :--- |
| **Cómputo (API + MCP + Métricas)** | **Google Cloud Run** (`us-central1` / `europe-west1`) | Contenedor único construido desde [`pet_shop/Dockerfile.cloudrun`](Dockerfile.cloudrun), escucha en `PORT=8080`, soporta `--min-instances=0`. |
| **Write Model (PostgreSQL 16)** | PostgreSQL gestionado (p. ej. Cloud SQL, Neon) | Requiere `PG_HOST:5432`, `PG_USER`, `PG_PASS`, `PG_DB`. El esquema debe migrarse con `nokymac migrate up pet_shop/migrations`. |
| **Read Model (MongoDB 7)** | MongoDB gestionado (p. ej. MongoDB Atlas) | Requiere `MONGO_HOST:27017`, `MONGO_USER`, `MONGO_PASSWORD`, `MONGO_AUTH_DB`. |
| **Almacenamiento de Fotos** | Volumen GCS FUSE en Cloud Run (o `/tmp/petshop-photos` efímero) | `/tmp/petshop-photos` es **efímero** tras reinicios o *scale-to-zero*. Para persistencia real, monta un bucket de Cloud Storage en `/app/data/photos` y fija `PHOTOS_DIR=/app/data/photos`. |
| **Observabilidad (Opcional)** | Prometheus / Grafana Cloud | Configura el *scrape* hacia `/metrics` (`O(1)` Prometheus v3) e importa [`observability/grafana/dashboards/nokyma-petshop.json`](../observability/grafana/dashboards/nokyma-petshop.json). |

## Paso 1 — Aprovisionar Bases de Datos y Aplicar Migraciones SQL Versionadas

PetShop usa las **migraciones SQL versionadas como única fuente de verdad del esquema** (`pet_shop/migrations/`) y falla de inmediato en el arranque (*fail-fast*) si no se han aplicado.

1. Aprovisiona tus instancias externas de PostgreSQL 16 y MongoDB 7 y exporta sus credenciales:
   ```bash
   export PG_HOST="tu-host-pg"
   export PG_USER="nokyma"
   export PG_PASS="tu-password-fuerte-postgres"
   export PG_DB="petshop"
   export MONGO_HOST="tu-host-mongo"
   export MONGO_USER="nokyma"
   export MONGO_PASSWORD="tu-password-fuerte-mongo"
   ```
2. Aplica y verifica las migraciones antes de desplegar:
   ```bash
   PG_ENDPOINT="${PG_HOST}:5432" nokymac migrate up pet_shop/migrations
   PG_ENDPOINT="${PG_HOST}:5432" nokymac migrate verify pet_shop/migrations
   ```

## Paso 2 — Construir y Desplegar el Contenedor Único (`v0.10.0-beta.4`)

Ejecuta desde la raíz del repositorio (`nokyma-examples/`):

```bash
export PROJECT_ID="tu-proyecto-gcp"
export REGION="us-central1"
export IMAGE_TAG="v0.10.0-beta.4"

gcloud config set project "$PROJECT_ID"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com

# Construir usando el Dockerfile fijado de Cloud Run (v0.10.0-beta.4)
gcloud builds submit \
  --config - \
  --tag "gcr.io/${PROJECT_ID}/nokyma-petshop:${IMAGE_TAG}" . <<EOF
steps:
  - name: 'gcr.io/cloud-builders/docker'
    args: ['build', '-f', 'pet_shop/Dockerfile.cloudrun', '-t', 'gcr.io/${PROJECT_ID}/nokyma-petshop:${IMAGE_TAG}', '.']
images: ['gcr.io/${PROJECT_ID}/nokyma-petshop:${IMAGE_TAG}']
EOF

# Desplegar en Cloud Run (puerto 8080, validación fail-closed en prod, auto_relay=true)
# Recomendación: almacena PG_PASS, MONGO_PASSWORD y API_SECRET en Secret Manager (--set-secrets)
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

### Requisitos de Entorno y Secretos (`dev` / `staging` / `prod`)
- En `staging` y `prod`, `pet_shop/server.nk` exige validación **fail-closed**: `PG_PASS` no puede estar vacío, ser el valor de ejemplo ni empezar por `replace-with-*`, y `API_SECRET` debe tener al menos 16 caracteres y no ser el valor por defecto.
- El login demo (`POST /auth/login`) y `POST /__shutdown` están deshabilitados en `prod`.
- Verifica *liveness* en `GET /health` y *readiness* real (PostgreSQL + MongoDB) en `GET /ready`.

### Fotos Persistentes tras *Scale-to-Zero*
Si dejas `PHOTOS_DIR=/tmp/petshop-photos`, las fotos subidas se pierden al reiniciar el contenedor. Para fotos *content-addressed* persistentes, monta un bucket de Cloud Storage mediante Cloud Run Gen2 GCS FUSE:
```bash
--execution-environment=gen2 \
--add-volume=name=photos,type=cloud-storage,bucket=${PROJECT_ID}-petshop-photos \
--add-volume-mount=volume=photos,mount-path=/app/data/photos
```
y fija `PHOTOS_DIR=/app/data/photos`.

## Paso 3 — Conectar Observabilidad (Opcional)
1. Configura tu *scraper* Prometheus (o Grafana Alloy) hacia `https://<tu-url-cloud-run>/metrics` (endpoint `O(1)`; no escanea MongoDB).
2. Importa el dashboard incluido en el repositorio: [`observability/grafana/dashboards/nokyma-petshop.json`](../observability/grafana/dashboards/nokyma-petshop.json).

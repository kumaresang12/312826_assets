# MinIO Service

Local MinIO instance used as S3-compatible object storage. Requires Docker and Docker Compose.

## Setup

```bash
# Copy the example env file and adjust values if needed
cp .env.example .env
```

The defaults in `.env.example` work out of the box for local development.

| Variable | Default | Description |
|----------|---------|-------------|
| `MINIO_ACCESS_KEY` | `minioadmin` | Root username |
| `MINIO_SECRET_KEY` | `minioadmin` | Root password |
| `MINIO_BUCKET` | `rai-artifacts` | Bucket to auto-create on startup |
| `MINIO_ENDPOINT` | `localhost:9000` | S3 API endpoint (for clients) |
| `MINIO_USE_SSL` | `false` | Enable SSL |

## Run

> **macOS (Colima users):** start the Docker daemon first:
> ```bash
> colima start
> ```

```bash
docker-compose up -d
```

This starts two containers:
- **minio** — S3 API on port `9000`, web console on port `9001`
- **minio-init** — one-shot container that creates the configured bucket, then exits

## Web Console

Open [http://localhost:9001](http://localhost:9001) and log in with `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY`.

## Stop

```bash
docker compose down        # stop containers, keep data volume
docker compose down -v     # stop containers and delete data volume
```

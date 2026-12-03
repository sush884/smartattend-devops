# SmartAttend Docker & Docker Compose Guide

## 1. Container Architecture

SmartAttend uses three isolated containers connected via the `smartattend-net` bridge network:

1. **database (`postgres:16-alpine`)**: PostgreSQL 16 with persistent volume `smartattend_pgdata` and `pg_isready` health check.
2. **backend (`smartattend-backend`)**: Multi-stage `node:20-alpine` image running Express + Prisma as non-root user `appuser`. Automatically runs `npx prisma migrate deploy` on container startup.
3. **frontend (`smartattend-frontend`)**: Multi-stage build compiling React + Vite into static assets served by `nginxinc/nginx-unprivileged:1.27-alpine` on port `8080` (non-root), proxying `/api/*` to `http://backend:5000/api/`.

## 2. Environment Setup

Create a `.env` file from `.env.example` before starting containers:

```bash
cp .env.example .env
```

Update `POSTGRES_PASSWORD` and `JWT_SECRET` with strong random values. Never bake `.env` into Docker images (`.dockerignore` excludes `.env`).

## 3. Running with Docker Compose

Build and start the entire stack:

```bash
docker compose up --build
```

Run in detached background mode:

```bash
docker compose up --build -d
```

Seed clearly identified development demo accounts (optional, development only):

```bash
docker compose exec backend npx prisma db seed
```

Check container status and health:

```bash
docker compose ps
docker compose logs -f backend
```

## 4. Stopping and Restarting (Preserving Database Data)

Stop containers **without** deleting PostgreSQL data:

```bash
docker compose down
```

Restart the stack and confirm records remain intact in `smartattend_pgdata`:

```bash
docker compose up -d
```

> **Warning:** Only run `docker compose down -v` if you intentionally want to destroy the persistent PostgreSQL volume.

## 5. Pulling Pre-built Images from Docker Hub

```bash
docker pull <dockerhub_username>/smartattend-backend:latest
docker pull <dockerhub_username>/smartattend-frontend:latest
```

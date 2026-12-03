# SmartAttend Cloud Deployment Guide

## 1. Deployment Architecture

```
Internet (HTTPS :443)
        │
        ▼
Reverse Proxy / Load Balancer (TLS Termination — Caddy, Nginx, or Cloud LB)
        │
        ├──► Frontend Container (smartattend-frontend:latest on :8080)
        │
        └──► Backend Container (smartattend-backend:latest on :5000)
                    │
                    ▼
             PostgreSQL 16 (Managed DB or Persistent Volume)
```

## 2. Pre-Deployment Checklist

1. Provision a Docker-compatible cloud VM (e.g., AWS EC2, DigitalOcean Droplet, Azure VM, or Railway/Render/ECS) with Docker & Docker Compose installed.
2. Create a production `.env` file on the server with:
   - Strong `POSTGRES_PASSWORD`
   - Cryptographically random 64-char `JWT_SECRET` (`openssl rand -hex 32`)
   - `NODE_ENV=production`
   - `CORS_ORIGIN=https://your-domain.example`
   - `VITE_API_URL=/api` (when using Nginx reverse proxy) or `https://api.your-domain.example/api`
3. Ensure firewall allows ports `80`/`443` publicly while keeping `5432` (PostgreSQL) private inside the Docker network or VPC.

## 3. Deploying from Docker Hub Images

Create a production `docker-compose.prod.yml` (or pull the published images from Docker Hub):

```bash
export DOCKERHUB_USERNAME=<your-dockerhub-username>
docker pull $DOCKERHUB_USERNAME/smartattend-backend:latest
docker pull $DOCKERHUB_USERNAME/smartattend-frontend:latest
docker compose up -d
```

Database migrations run automatically on backend container startup via `npx prisma migrate deploy`.

## 4. Enabling HTTPS (TLS)

Place a TLS-terminating reverse proxy (such as Caddy or Nginx + Certbot) in front of the `frontend` container:

Example Caddyfile:
```text
attendance.yourdomain.com {
    reverse_proxy localhost:5173
}
```

Caddy automatically provisions and renews Let's Encrypt HTTPS certificates.

## 5. Verification Steps After Deployment

1. Verify API health endpoint:
   ```bash
   curl -f https://attendance.yourdomain.com/api/health
   ```
   Expected JSON: `{"success":true,"status":"healthy","database":"connected",...}`
2. Log in with your configured Admin account and verify dashboards load live PostgreSQL metrics.
3. Restart containers (`docker compose restart`) and verify data persists.

> Note: Do not consider a deployment complete until health checks, HTTPS, and database persistence have been verified against the live cloud host.

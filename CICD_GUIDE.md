# SmartAttend CI/CD Guide (GitHub Actions + Docker Hub)

## 1. Workflow Overview

The CI/CD pipeline is defined in `.github/workflows/ci-cd.yml` and triggers on:
- `push` to `main`
- `pull_request` targeting `main`

## 2. Pipeline Stages

### Stage 1: `lint-test-build`
1. Starts an ephemeral `postgres:16-alpine` service container with health checks.
2. Checks out the repository and configures Node.js 20.
3. Installs dependencies (`npm ci`) for both `backend/` and `frontend/`.
4. Generates Prisma Client and runs `npx prisma migrate deploy` against the CI PostgreSQL service.
5. Runs ESLint on backend and frontend (`npm run lint`).
6. Runs Jest + Supertest backend tests (`npm test`) and Vitest frontend tests (`npm test`).
7. Compiles TypeScript backend (`npm run build`) and Vite production bundle (`npm run build`).

### Stage 2: `docker-build-and-push` (`needs: lint-test-build`)
1. Sets up Docker Buildx.
2. Builds both `backend/Dockerfile` and `frontend/Dockerfile` on every run (including Pull Requests, without requiring Docker Hub secrets).
3. On pushes to `main` only, authenticates with Docker Hub using GitHub Secrets and pushes:
   - `<DOCKERHUB_USERNAME>/smartattend-backend:<git-sha>` and `:latest`
   - `<DOCKERHUB_USERNAME>/smartattend-frontend:<git-sha>` and `:latest`

## 3. Required GitHub Repository Secrets

Configure these under **Settings → Secrets and variables → Actions**:
- `DOCKERHUB_USERNAME`: Your Docker Hub username
- `DOCKERHUB_TOKEN`: A Docker Hub Personal Access Token (never your account password)

Secrets are masked automatically in GitHub Actions logs and are never committed to Git.

## 4. Recommended Git Branching Workflow

- `main`: Protected production-ready branch (triggers Docker Hub publish)
- `develop`: Integration branch for tested features
- `feature/authentication`, `feature/attendance`, `feature/docker`, `feature/cicd`: Short-lived feature branches merged via Pull Requests

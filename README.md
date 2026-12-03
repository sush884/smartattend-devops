# SmartAttend — Smart Attendance Management System (DevOps Edition)

## 1. Project Introduction

**SmartAttend** (`smartattend-devops`) is a full-stack, containerized Smart Attendance Management System engineered with modern DevOps workflows. It provides dedicated role-based portals for **Administrators**, **Faculty**, and **Students**, enabling secure QR-code attendance sessions, automated attendance percentage calculations, CSV reporting, and end-to-end Docker + GitHub Actions CI/CD delivery.

## 2. Problem Statement

Traditional paper-based or spreadsheet attendance workflows suffer from human calculation errors, slow reporting, fragmented records, and difficulty tracking attendance thresholds across subjects. SmartAttend centralizes attendance tracking in PostgreSQL, automates percentage calculations, logs administrative and manual corrections in an immutable audit trail, and packages the entire stack into reproducible Docker containers.

## 3. Features

- **Role-Based Portals**: Separate dashboards and workflows for `ADMIN`, `FACULTY`, and `STUDENT`.
- **Cryptographic QR Attendance**: Faculty launch timed sessions backed by 256-bit random tokens stored strictly as `SHA-256` hashes, with automatic expiry, enrollment validation, and database unique constraints preventing duplicate check-ins. *(Note: QR scanning proves token possession at scan time and should be paired with classroom oversight rather than treated alone as proof of physical presence.)*
- **Audited Manual Overrides**: Faculty can manually mark or correct attendance with mandatory remarks logged in `audit_logs`.
- **Real-Time Analytics & Reports**: Recharts visualizations connected directly to PostgreSQL aggregations plus daily, weekly, monthly, subject-wise, student-wise, and faculty-wise reports with CSV export.
- **Low-Attendance Notifications**: Automated warnings when attendance drops below the configurable threshold (`75%` default).
- **Modern SaaS UI**: Responsive sidebar, selective glassmorphism, dark/light mode toggle, mobile drawer, and camera/fallback QR scanner.

## 4. Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, React Router, Axios, Recharts, `html5-qrcode`, Lucide Icons
- **Backend**: Node.js 20, Express.js, TypeScript, Prisma ORM, PostgreSQL 16, Zod, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `express-rate-limit`, `qrcode`
- **Testing**: Jest, Supertest, Vitest, React Testing Library
- **DevOps**: Git, GitHub, Docker (multi-stage non-root Alpine images), Docker Compose, GitHub Actions, Docker Hub

## 5. Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the system architecture diagram, security flow, and module breakdown.

```
Browser ──► Frontend Container (Nginx :8080) ──► Backend Container (Express :5000) ──► PostgreSQL (:5432 + Volume)
```

## 6. Folder Structure

```text
smartattend-devops/
├── .github/workflows/ci-cd.yml
├── backend/
│   ├── prisma/
│   │   ├── migrations/0001_init/migration.sql
│   │   ├── schema.prisma
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/
│   ├── Dockerfile
│   ├── .dockerignore
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── test/
│   │   ├── types/
│   │   └── App.tsx
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── nginx.conf
│   └── package.json
├── docker-compose.yml
├── .env.example
├── .gitignore
├── ARCHITECTURE.md
├── DOCKER_GUIDE.md
├── CICD_GUIDE.md
├── DEPLOYMENT_GUIDE.md
└── spec.md
```

## 7. Installation Instructions

```bash
git clone <your-repo-url> smartattend-devops
cd smartattend-devops
cp .env.example .env
```

Install dependencies for local development:

```bash
cd backend && npm install
cd ../frontend && npm install
```

## 8. Environment Variable Configuration

See `.env.example` for all required variables:
- `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_PORT`
- `DATABASE_URL`
- `BACKEND_PORT`, `NODE_ENV`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN`, `LOW_ATTENDANCE_THRESHOLD`
- `FRONTEND_PORT`, `VITE_API_URL`

Never commit `.env` files to Git.

## 9. Database Setup

With PostgreSQL running and `DATABASE_URL` configured in `backend/.env` or root `.env`:

```bash
cd backend
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
```

### Development Demo Accounts (Created by `seed.ts`)
- **Admin**: `demo.admin@smartattend.edu` / `Admin@12345`
- **Faculty**: `demo.faculty@smartattend.edu` / `Faculty@12345`
- **Student**: `demo.student@smartattend.edu` / `Student@12345`

## 10. Local Development Instructions

Start the backend API (`http://localhost:5000`):
```bash
cd backend
npm run dev
```

Start the frontend dev server (`http://localhost:5173`):
```bash
cd frontend
npm run dev
```

## 11. Docker Instructions

Build individual images:
```bash
docker build -t smartattend-backend:local ./backend
docker build -t smartattend-frontend:local ./frontend
```

## 12. Docker Compose Instructions

Start all services (PostgreSQL + Backend + Frontend):
```bash
docker compose up --build
```

Stop containers while keeping database records persistent:
```bash
docker compose down
```

See [DOCKER_GUIDE.md](./DOCKER_GUIDE.md) for full details.

## 13. Git Commands

```bash
git init
git branch -M main
git checkout -b develop
git checkout -b feature/attendance
git add .
git commit -m "feat: implement SmartAttend full-stack application and DevOps pipeline"
```

## 14. GitHub Repository Setup

1. Create a new repository named `smartattend-devops` on GitHub.
2. Link remote and push:
   ```bash
   git remote add origin https://github.com/<your-username>/smartattend-devops.git
   git push -u origin main
   ```

## 15. Docker Hub Setup

1. Create two repositories on Docker Hub:
   - `<your-username>/smartattend-frontend`
   - `<your-username>/smartattend-backend`
2. Create a Docker Hub Access Token under **Account Settings → Security**.

## 16. GitHub Actions Configuration

Add the following secrets in your GitHub repository (**Settings → Secrets and variables → Actions**):
- `DOCKERHUB_USERNAME`
- `DOCKERHUB_TOKEN`

## 17. CI/CD Workflow Explanation

See [CICD_GUIDE.md](./CICD_GUIDE.md). Pull Requests validate Prisma migrations, linting, tests, builds, and Docker image builds without requiring Docker Hub credentials. Pushes to `main` automatically publish SHA-tagged and `latest` images to Docker Hub.

## 18. Cloud Deployment Instructions

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for production deployment, HTTPS setup with TLS termination, and verification commands.

## 19. Testing Instructions

Run backend unit & API integration tests (Jest + Supertest):
```bash
cd backend
npm test
npm run lint
npm run build
```

Run frontend component tests (Vitest + React Testing Library):
```bash
cd frontend
npm test
npm run lint
npm run build
```

## 20. Screenshots Section

Once running locally or via Docker Compose (`http://localhost:5173`), capture and place screenshots under `docs/screenshots/`:
- `landing-page.png` — Public SaaS Landing & Architecture overview
- `admin-dashboard.png` — Institution metrics, monthly trends, and audit activity
- `faculty-qr-session.png` — Live QR code display and real-time student check-in roster
- `student-qr-scanner.png` — Student QR scanner and subject-wise attendance progress

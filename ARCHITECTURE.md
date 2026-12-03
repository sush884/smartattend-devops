# SmartAttend System Architecture

## 1. Overview

SmartAttend is a three-tier, containerized Smart Attendance Management System designed for educational institutions with Role-Based Access Control (RBAC) across **Admin**, **Faculty**, and **Student** portals.

```
┌───────────────────────────┐
│   Browser / Mobile Client │
└─────────────┬─────────────┘
              │ HTTPS / HTTP
              ▼
┌───────────────────────────┐
│   Frontend Container      │
│   React + Vite + Nginx    │
│   (Port 80 / Configurable)│
└─────────────┬─────────────┘
              │ REST API (JSON + Bearer JWT)
              │ /api/*
              ▼
┌───────────────────────────┐
│   Backend Container       │
│   Node.js + Express + TS  │
│   Prisma ORM + Zod + JWT  │
│   (Port 5000)             │
└─────────────┬─────────────┘
              │ PostgreSQL Wire Protocol (5432)
              ▼
┌───────────────────────────┐
│   PostgreSQL Container    │
│   Persistent Named Volume │
│   (smartattend_pgdata)    │
└───────────────────────────┘
```

## 2. Application Modules

### Backend (`backend/src/`)
- **config/**: Environment validation (`zod`), Prisma client singleton, logger.
- **middleware/**: JWT authentication + token revocation check, RBAC guard (`ADMIN`, `FACULTY`, `STUDENT`), Zod request validation, global error handler, auth rate limiting, Helmet & CORS headers.
- **services & controllers**:
  - `auth`: Login, `/me`, logout (revokes JWT `jti`), password change.
  - `users`: Admin user account lifecycle and activation controls.
  - `students`: Student CRUD, roll number & semester tracking, department assignment.
  - `faculty`: Faculty CRUD, employee ID & designation tracking, assigned subjects.
  - `departments`: Department & Academic Year CRUD.
  - `subjects`: Subject CRUD, faculty assignment, credit/semester metadata.
  - `enrollments`: Student-to-subject enrollment management.
  - `attendance`: QR session creation (`crypto.randomBytes` + `SHA-256` token hash), QR attendance marking inside Prisma transactions, manual attendance marking/correction with audit logging, session closure, and attendance percentage calculation.
  - `reports`: Daily, weekly, monthly, subject-wise, student-wise, and faculty-wise reports with RFC-4180 CSV export.
  - `dashboard`: Role-specific real-time database aggregations (counts, today's attendance, monthly trends, subject-wise breakdown, recent activities).
  - `auditLogs`: Immutable audit trail for administrative, session, and manual attendance actions.
  - `notifications`: Low-attendance warnings (`< 75%` default) and session alerts.

### Frontend (`frontend/src/`)
- **layouts/**: Responsive SaaS dashboard shell with collapsible sidebar, role-aware navigation, dark/light theme toggle, notification indicator, and mobile drawer.
- **context/**: Auth context (session persistence, role routing) & Theme context.
- **services/**: Axios HTTP client with JWT bearer interceptor, unauthorized handling, and modular API clients.
- **pages/**:
  - Public: Landing, Login, Unauthorized.
  - Admin: Dashboard, Students, Faculty, Departments & Academic Years, Subjects & Enrollments, Reports, Activity Logs.
  - Faculty: Dashboard, My Subjects, Student List, Create Attendance Session, Live QR Code Display, Attendance History, Reports.
  - Student: Dashboard, QR Scanner (camera + token fallback), My Attendance, Subject-wise Attendance, Attendance History, Profile.

## 3. Database Schema (PostgreSQL + Prisma)

Normalized relational schema with foreign keys, unique constraints, and indexes:
- `users` 1—1 `students` / `faculty`
- `departments` 1—N `students`, `faculty`, `subjects`
- `academic_years` 1—N `subjects`, `attendance_sessions`
- `faculty` 1—N `subjects`, `attendance_sessions`
- `students` M—N `subjects` via `enrollments` (`unique(studentId, subjectId)`)
- `subjects` 1—N `attendance_sessions`
- `attendance_sessions` 1—N `attendance_records` (`unique(sessionId, studentId)`)
- `users` 1—N `audit_logs`, `notifications`
- `revoked_tokens` for server-side JWT invalidation on logout.

## 4. QR Attendance Security Flow

1. Faculty selects an assigned subject and duration, starting a session.
2. Backend generates a 256-bit cryptographically random token (`crypto.randomBytes(32).toString('hex')`).
3. Only the `SHA-256` hash of the token is stored in `attendance_sessions.tokenHash`.
4. The raw `{ sessionId, token }` payload is encoded into a QR code displayed on the faculty screen.
5. An authenticated student scans the QR code (or pastes the token if camera is unavailable).
6. Backend executes a Prisma `$transaction` validating:
   - Session exists and is `ACTIVE`
   - `now <= expiresAt` (otherwise marks/treats as expired)
   - `timingSafeEqual(SHA256(token), storedTokenHash)`
   - Student is enrolled in `session.subjectId`
   - No existing attendance record for `(sessionId, studentId)` (enforced in code + DB unique index)
7. Attendance is recorded with timestamp and `markedVia = QR`.
8. Note: QR tokens validate authenticated possession of an active session token; they do not independently prove physical classroom presence without complementary controls (e.g., short expiration, rotating display, in-room verification).

## 5. DevOps & CI/CD Pipeline

- **Docker**: Multi-stage builds with `node:20-alpine` (backend) and `node:20-alpine` -> `nginx:1.27-alpine` (frontend), running as non-root users with `.dockerignore` and container health checks.
- **Docker Compose**: Orchestrates `database` (PostgreSQL 16 with healthcheck & named volume), `backend` (`depends_on: database: condition: service_healthy`, runs Prisma migrations on startup), and `frontend` (Nginx serving SPA + proxying `/api` or configured `VITE_API_URL`).
- **GitHub Actions (`.github/workflows/ci-cd.yml`)**: Runs on push and PR to `main` — linting, backend Jest+Supertest suite (with PostgreSQL service), frontend Vitest suite, TypeScript/Vite builds, Docker image builds, and Docker Hub push (`smartattend-frontend`, `smartattend-backend`) only on `main` using GitHub Secrets (`DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`).

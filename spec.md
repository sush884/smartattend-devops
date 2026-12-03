# SMARTATTEND
## Smart Attendance Management System with Docker-Based DevOps and CI/CD Automation

**Project Type:** DevOps + Full Stack Web Development

**Project Level:** Intermediate

---

# 1. PROJECT OVERVIEW

SmartAttend is a web-based Smart Attendance Management System designed to simplify and automate student attendance management in educational institutions.

The system provides separate dashboards for administrators, faculty members and students.

Faculty members can create attendance sessions and mark attendance using dynamically generated QR codes. Students can scan QR codes to register their attendance.

The project integrates DevOps technologies such as Git, GitHub, Docker, Docker Compose and GitHub Actions to demonstrate version control, containerization, automated testing and CI/CD workflows.

The application will be containerized to ensure consistent execution across different environments.

# 2. PROBLEM STATEMENT

Traditional attendance management systems involve manual registers, time-consuming calculations and difficulties in maintaining accurate attendance records.

Manual attendance can result in:
- Proxy attendance.
- Human errors.
- Time-consuming record maintenance.
- Difficulty calculating attendance percentages.
- Delayed attendance reports.
- Lack of centralized data management.

SmartAttend addresses these problems through a centralized digital attendance platform with QR-based attendance and automated reporting.

# 3. PROJECT OBJECTIVES

1. Develop a centralized attendance management platform.
2. Provide separate portals for administrators, faculty and students.
3. Implement QR-code-based attendance.
4. Automate attendance percentage calculations.
5. Generate attendance reports.
6. Maintain attendance history.
7. Implement Git-based version control.
8. Containerize the application using Docker.
9. Manage application services using Docker Compose.
10. Implement automated CI/CD using GitHub Actions.
11. Build and publish Docker images.
12. Deploy the application to a cloud environment.

# 4. TECHNOLOGY STACK

## Frontend
- React.js
- TypeScript
- Vite
- Tailwind CSS
- Recharts
- React Router
- Axios

## Backend
- Node.js
- Express.js
- TypeScript
- Prisma ORM
- JWT Authentication
- Zod Validation

## Database
- PostgreSQL

## DevOps
- Git
- GitHub
- Docker
- Docker Compose
- GitHub Actions
- Docker Hub

## Testing
- Jest
- Supertest
- Postman

## Deployment
- AWS or another Docker-compatible cloud platform.

# 5. USER ROLES

## 5.1 Administrator

The administrator manages the entire attendance platform.

Features:
- Secure administrator login.
- Dashboard with institution statistics.
- Add, edit and delete students.
- Add, edit and manage faculty.
- Create departments.
- Manage academic years.
- Create and manage subjects.
- Assign faculty to subjects.
- View attendance records.
- Generate attendance reports.
- Export reports as CSV.
- Monitor overall attendance statistics.

## 5.2 Faculty

Faculty members manage attendance for their assigned subjects.

Features:
- Secure faculty login.
- Faculty dashboard.
- View assigned subjects.
- View enrolled students.
- Create attendance sessions.
- Generate dynamic QR codes.
- Set attendance session expiration.
- View students who marked attendance.
- Manually correct attendance with an audit record.
- View daily and monthly attendance.
- Generate subject-wise reports.

## 5.3 Student

Students can monitor their own attendance.

Features:
- Secure student login.
- Personal dashboard.
- View enrolled subjects.
- Scan attendance QR codes.
- View attendance history.
- View subject-wise attendance.
- Calculate attendance percentage.
- View monthly attendance.
- Receive low-attendance notifications.

# 6. SMART ATTENDANCE FEATURES

## 6.1 QR Code Attendance

Implement dynamic QR-code-based attendance.

Workflow:

1. Faculty selects a subject.
2. Faculty starts an attendance session.
3. Backend generates a unique, short-lived attendance token.
4. QR code is generated using the token.
5. Students scan the QR code after authentication.
6. Backend validates the token and session.
7. Attendance is recorded.
8. Faculty dashboard updates with the attendance count.

Security requirements:
- QR tokens must expire.
- Tokens must be generated securely.
- Students must be authenticated.
- Duplicate attendance must be prevented.
- Only enrolled students can mark attendance.
- Expired sessions must reject attendance requests.
- Attendance records must be protected against unauthorized modification.

Do not treat QR scanning alone as proof of physical presence.

## 6.2 Attendance Calculation

Formula:

Attendance Percentage = (Classes Attended / Total Conducted Classes) × 100

Display:
- Total classes.
- Present classes.
- Absent classes.
- Attendance percentage.
- Low-attendance warning.

## 6.3 Attendance Reports

Generate:
- Daily reports.
- Weekly reports.
- Monthly reports.
- Subject-wise reports.
- Student-wise reports.
- Faculty-wise reports.

Allow CSV export.

# 7. APPLICATION DASHBOARD

Create a modern dashboard with:

- Total students.
- Total faculty.
- Total subjects.
- Today's attendance.
- Overall attendance percentage.
- Attendance trends.
- Recent attendance activities.
- Subject-wise attendance charts.
- Monthly attendance graphs.

Use Recharts for visualizations.

# 8. DATABASE DESIGN

Create the following database entities:

1. Users
2. Students
3. Faculty
4. Departments
5. Subjects
6. Enrollments
7. AttendanceSessions
8. AttendanceRecords
9. AuditLogs
10. Notifications

## Relationships

- One department can have multiple students.
- One department can have multiple faculty members.
- One faculty member can teach multiple subjects.
- One subject can have multiple enrolled students.
- One subject can have multiple attendance sessions.
- One attendance session can have multiple attendance records.
- One student can have multiple attendance records.

Use PostgreSQL with Prisma ORM.

Implement proper foreign keys, unique constraints and indexes.

Use database transactions where necessary.

# 9. DEVOPS IMPLEMENTATION

This is the most important component of the project.

## 9.1 Git

Use Git for version control.

Required operations:

- Initialize Git repository.
- Create feature branches.
- Track file modifications.
- Commit changes.
- Merge branches.
- Maintain meaningful commit messages.

Example:

git init
git add .
git commit -m "Initial SmartAttend implementation"

## 9.2 GitHub

Create a GitHub repository named:

smartattend-devops

Repository should contain:
- Frontend source code.
- Backend source code.
- Docker configuration.
- GitHub Actions workflows.
- Database configuration.
- Documentation.
- README.

Use feature branches and pull requests.

## 9.3 Docker

Create separate Dockerfiles for:

- Frontend.
- Backend.

Requirements:

- Use official lightweight base images.
- Use multi-stage builds where appropriate.
- Use non-root users.
- Avoid copying unnecessary files.
- Use .dockerignore.
- Keep secrets outside Docker images.
- Use production-ready configurations.

## 9.4 Docker Compose

Create docker-compose.yml to manage:

1. Frontend container.
2. Backend container.
3. PostgreSQL container.

Requirements:

- Configure service networking.
- Configure environment variables.
- Add PostgreSQL health checks.
- Configure backend dependency on healthy database.
- Persist database data using Docker volumes.
- Configure restart policies.
- Use appropriate container ports.

Command:

docker compose up --build

Stop:

docker compose down

Stop without deleting database data:

docker compose down

## 9.5 GitHub Actions CI/CD

Create the workflow:

.github/workflows/ci-cd.yml

Pipeline stages:

1. Checkout source code.
2. Set up Node.js.
3. Install dependencies.
4. Run frontend tests.
5. Run backend tests.
6. Run linting.
7. Build frontend.
8. Build backend.
9. Build Docker images.
10. Push images to Docker Hub after successful checks.

Trigger:

- Push to main branch.
- Pull requests targeting main.

Use GitHub Secrets for:

- DOCKERHUB_USERNAME
- DOCKERHUB_TOKEN

Do not expose credentials in source code or logs.

Only publish images from the main branch after successful validation.

Use image tags based on commit SHA and latest for the main release.

## 9.6 Docker Hub

Create two repositories:

- smartattend-frontend
- smartattend-backend

Push successfully built Docker images to Docker Hub.

Document how to pull and run these images.

# 10. PROJECT DIRECTORY STRUCTURE

smartattend-devops/

frontend/
    src/
        components/
        pages/
        layouts/
        services/
        hooks/
        types/
    public/
    Dockerfile
    .dockerignore
    package.json

backend/
    src/
        controllers/
        routes/
        middleware/
        services/
        utils/
        config/
    prisma/
        schema.prisma
        migrations/
    tests/
    Dockerfile
    .dockerignore
    package.json

.github/
    workflows/
        ci-cd.yml

docker-compose.yml
.env.example
.gitignore
README.md
spec.md

# 11. SECURITY REQUIREMENTS

- Hash passwords using bcrypt or Argon2.
- Use JWT authentication with secure expiration.
- Implement role-based access control.
- Validate API inputs.
- Protect sensitive endpoints.
- Use parameterized database operations through Prisma.
- Apply rate limiting to authentication endpoints.
- Enable secure HTTP headers.
- Configure CORS correctly.
- Never commit .env files.
- Never expose database credentials.
- Protect attendance records from duplicate submissions.
- Maintain audit logs for administrative changes.

# 12. UI/UX REQUIREMENTS

Create a professional, modern and responsive interface.

Design style:
- Modern SaaS dashboard.
- Clean typography.
- Professional color palette.
- Responsive sidebar.
- Animated dashboard cards.
- Interactive charts.
- Smooth transitions.
- Attractive login pages.
- Dark and light mode.
- Mobile-friendly layouts.

Each role should have a separate dashboard.

Avoid unnecessary animations that affect performance.

# 13. TESTING

Implement:

- Authentication tests.
- Role authorization tests.
- Student management tests.
- Faculty management tests.
- Attendance session tests.
- QR token validation tests.
- Duplicate attendance tests.
- Attendance percentage tests.
- API integration tests.

CI/CD must fail when critical tests fail.

# 14. DEPLOYMENT

Prepare the application for cloud deployment.

Deployment requirements:

- Frontend accessible through a public URL.
- Backend accessible through a secure API URL.
- PostgreSQL database accessible to the backend.
- HTTPS enabled.
- Environment variables configured securely.
- Docker images available from Docker Hub.
- Deployment instructions documented.

The cloud platform must support Docker containers and persistent PostgreSQL storage.

# 15. EXPECTED PROJECT OUTPUT

The completed project must provide:

1. Fully functional SmartAttend web application.
2. Admin, Faculty and Student portals.
3. QR-based attendance.
4. PostgreSQL database.
5. GitHub repository.
6. Frontend Dockerfile.
7. Backend Dockerfile.
8. Docker Compose configuration.
9. GitHub Actions CI/CD pipeline.
10. Docker Hub image repositories.
11. Automated testing.
12. Deployment documentation.
13. Project architecture diagram.
14. Complete README.md.

# 16. ACCEPTANCE CRITERIA

The project is considered complete when:

- All three user roles can authenticate.
- Admin can manage students and faculty.
- Faculty can create attendance sessions.
- Students can mark attendance using valid QR codes.
- Duplicate attendance is prevented.
- Attendance percentages are calculated correctly.
- The application runs using Docker Compose.
- Database records persist after container restarts.
- GitHub Actions executes successfully.
- Docker images are built and published.
- The deployed application is accessible.
- No credentials are exposed in GitHub.

# 17. PROJECT CONCLUSION

SmartAttend demonstrates how a real-world web application can be developed and delivered using modern DevOps practices.

The project combines full-stack development with Git-based version control, Docker containerization, automated CI/CD pipelines and cloud deployment.

It demonstrates the practical application of DevOps principles in an educational attendance management system.
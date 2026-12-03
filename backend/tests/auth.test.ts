import request from "supertest";
import { createInMemoryDb, createMockPrisma, seedMinimalTestData } from "./mockPrisma";
import { hashPassword } from "../src/utils/crypto";

const db = createInMemoryDb();
const mockPrisma = createMockPrisma(db);

jest.mock("../src/config/prisma", () => ({
  prisma: mockPrisma
}));

import { app } from "../src/app";

describe("Authentication & Role-Based Authorization", () => {
  beforeEach(async () => {
    Object.values(db).forEach((arr) => (arr.length = 0));
    await seedMinimalTestData(db, hashPassword);
  });

  test("authenticates valid credentials and returns JWT + profile", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "admin@test.edu",
      password: "Admin@123"
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe("ADMIN");
  });

  test("rejects invalid password with 401", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "admin@test.edu",
      password: "WrongPassword123"
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test("prevents unauthenticated access to protected routes", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  test("prevents STUDENT from accessing ADMIN or FACULTY endpoints", async () => {
    const loginRes = await request(app).post("/api/auth/login").send({
      email: "student@test.edu",
      password: "Student@123"
    });
    const studentToken = loginRes.body.data.token;

    const adminDash = await request(app)
      .get("/api/admin/dashboard")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(adminDash.status).toBe(403);

    const studentsList = await request(app)
      .get("/api/students")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(studentsList.status).toBe(403);

    const createSession = await request(app)
      .post("/api/attendance/sessions")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ subjectId: db.subjects[0].id, title: "Illegal Session", durationMinutes: 10 });
    expect(createSession.status).toBe(403);
  });

  test("prevents FACULTY from accessing ADMIN-only endpoints", async () => {
    const loginRes = await request(app).post("/api/auth/login").send({
      email: "faculty@test.edu",
      password: "Faculty@123"
    });
    const facultyToken = loginRes.body.data.token;

    const adminLogs = await request(app)
      .get("/api/audit-logs")
      .set("Authorization", `Bearer ${facultyToken}`);
    expect(adminLogs.status).toBe(403);
  });

  test("revokes JWT on logout so subsequent /me fails with 401", async () => {
    const loginRes = await request(app).post("/api/auth/login").send({
      email: "student@test.edu",
      password: "Student@123"
    });
    const token = loginRes.body.data.token;

    const meBefore = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(meBefore.status).toBe(200);

    const logoutRes = await request(app)
      .post("/api/auth/logout")
      .set("Authorization", `Bearer ${token}`);
    expect(logoutRes.status).toBe(200);

    const meAfter = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(meAfter.status).toBe(401);
  });
});

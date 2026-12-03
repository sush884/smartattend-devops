import request from "supertest";
import { createInMemoryDb, createMockPrisma, seedMinimalTestData } from "./mockPrisma";
import { hashPassword } from "../src/utils/crypto";

const db = createInMemoryDb();
const mockPrisma = createMockPrisma(db);

jest.mock("../src/config/prisma", () => ({
  prisma: mockPrisma
}));

import { app } from "../src/app";

describe("QR Attendance Session & Submission Workflow", () => {
  let facultyToken: string;
  let studentToken: string;
  let unenrolledStudentToken: string;
  let subjectId: string;
  let studentId: string;

  beforeEach(async () => {
    Object.values(db).forEach((arr) => (arr.length = 0));
    const seeded = await seedMinimalTestData(db, hashPassword);
    subjectId = seeded.subjId;
    studentId = seeded.stuId;

    const facLogin = await request(app).post("/api/auth/login").send({
      email: "faculty@test.edu",
      password: "Faculty@123"
    });
    facultyToken = facLogin.body.data.token;

    const stuLogin = await request(app).post("/api/auth/login").send({
      email: "student@test.edu",
      password: "Student@123"
    });
    studentToken = stuLogin.body.data.token;

    const otherLogin = await request(app).post("/api/auth/login").send({
      email: "unenrolled@test.edu",
      password: "Student@123"
    });
    unenrolledStudentToken = otherLogin.body.data.token;
  });

  test("faculty creates QR session and stores hashed token (not raw token)", async () => {
    const res = await request(app)
      .post("/api/attendance/sessions")
      .set("Authorization", `Bearer ${facultyToken}`)
      .send({
        subjectId,
        title: "Docker Lab 01",
        durationMinutes: 15
      });

    expect(res.status).toBe(201);
    const { session, token, qrCodeDataUrl } = res.body.data;
    expect(session.id).toBeTruthy();
    expect(token).toHaveLength(64);
    expect(qrCodeDataUrl).toMatch(/^data:image\/png;base64,/);

    const storedSession = db.attendanceSessions.find((s) => s.id === session.id)!;
    expect(storedSession.tokenHash).toBeTruthy();
    expect(storedSession.tokenHash).not.toBe(token);
  });

  test("enrolled student marks attendance with valid QR token and duplicate is rejected", async () => {
    const createRes = await request(app)
      .post("/api/attendance/sessions")
      .set("Authorization", `Bearer ${facultyToken}`)
      .send({ subjectId, title: "CI/CD Lecture", durationMinutes: 10 });

    const { session, token } = createRes.body.data;

    const markRes = await request(app)
      .post("/api/attendance/mark")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ sessionId: session.id, token });

    expect(markRes.status).toBe(201);
    expect(markRes.body.data.status).toBe("PRESENT");
    expect(markRes.body.data.markedVia).toBe("QR");

    const duplicateRes = await request(app)
      .post("/api/attendance/mark")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ sessionId: session.id, token });

    expect(duplicateRes.status).toBe(409);
  });

  test("rejects invalid QR token, expired session, and unenrolled student", async () => {
    const createRes = await request(app)
      .post("/api/attendance/sessions")
      .set("Authorization", `Bearer ${facultyToken}`)
      .send({ subjectId, title: "Security Lecture", durationMinutes: 10 });

    const { session, token } = createRes.body.data;

    // 1. Invalid token
    const badTokenRes = await request(app)
      .post("/api/attendance/mark")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ sessionId: session.id, token: "0".repeat(64) });
    expect(badTokenRes.status).toBe(400);

    // 2. Unenrolled student
    const unenrolledRes = await request(app)
      .post("/api/attendance/mark")
      .set("Authorization", `Bearer ${unenrolledStudentToken}`)
      .send({ sessionId: session.id, token });
    expect(unenrolledRes.status).toBe(403);

    // 3. Expired session
    const stored = db.attendanceSessions.find((s) => s.id === session.id)!;
    stored.expiresAt = new Date(Date.now() - 60_000);

    const expiredRes = await request(app)
      .post("/api/attendance/mark")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ sessionId: session.id, token });
    expect(expiredRes.status).toBe(400);
    expect(expiredRes.body.error.code).toBe("TOKEN_EXPIRED");
  });

  test("faculty manual attendance correction logs an audit entry", async () => {
    const createRes = await request(app)
      .post("/api/attendance/sessions")
      .set("Authorization", `Bearer ${facultyToken}`)
      .send({ subjectId, title: "Manual Override Test", durationMinutes: 10 });

    const sessionId = createRes.body.data.session.id;

    const manualRes = await request(app)
      .post("/api/attendance/manual")
      .set("Authorization", `Bearer ${facultyToken}`)
      .send({
        sessionId,
        studentId,
        status: "LATE",
        remarks: "Arrived 10 minutes late with lab instructor note"
      });

    expect(manualRes.status).toBe(200);
    expect(manualRes.body.data.markedVia).toBe("MANUAL");
    expect(db.auditLogs.some((l) => l.action === "ATTENDANCE_MANUAL_UPDATE")).toBe(true);
  });
});

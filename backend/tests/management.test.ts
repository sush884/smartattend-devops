import request from "supertest";
import { createInMemoryDb, createMockPrisma, seedMinimalTestData } from "./mockPrisma";
import { hashPassword } from "../src/utils/crypto";

const db = createInMemoryDb();
const mockPrisma = createMockPrisma(db);

jest.mock("../src/config/prisma", () => ({
  prisma: mockPrisma
}));

import { app } from "../src/app";

describe("Student, Faculty, and Subject Management APIs", () => {
  let adminToken: string;
  let deptId: string;

  beforeEach(async () => {
    Object.values(db).forEach((arr) => (arr.length = 0));
    const seeded = await seedMinimalTestData(db, hashPassword);
    deptId = seeded.deptId;

    const res = await request(app).post("/api/auth/login").send({
      email: "admin@test.edu",
      password: "Admin@123"
    });
    adminToken = res.body.data.token;
  });

  test("admin can create, list, update, and delete a student", async () => {
    const createRes = await request(app)
      .post("/api/students")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        email: "new.student@test.edu",
        password: "Password@123",
        fullName: "New Student",
        rollNumber: "CSE999",
        departmentId: deptId,
        semester: 3,
        batchYear: 2025
      });

    expect(createRes.status).toBe(201);
    const createdId = createRes.body.data.id;
    expect(createRes.body.data.rollNumber).toBe("CSE999");

    const listRes = await request(app)
      .get("/api/students")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.some((s: any) => s.id === createdId)).toBe(true);

    const updateRes = await request(app)
      .put(`/api/students/${createdId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ semester: 4 });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.semester).toBe(4);

    const deleteRes = await request(app)
      .delete(`/api/students/${createdId}`)
      .set("Authorization", `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);
  });

  test("admin can create and list faculty members", async () => {
    const createRes = await request(app)
      .post("/api/faculty")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        email: "new.faculty@test.edu",
        password: "Password@123",
        fullName: "Dr. Ada Lovelace",
        employeeId: "FAC999",
        departmentId: deptId,
        designation: "Professor"
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.employeeId).toBe("FAC999");

    const listRes = await request(app)
      .get("/api/faculty")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBe(2);
  });

  test("admin can create and list subjects", async () => {
    const createRes = await request(app)
      .post("/api/subjects")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        code: "CS405",
        name: "Kubernetes Infrastructure",
        credits: 4,
        semester: 7,
        departmentId: deptId,
        facultyId: db.faculty[0].id
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.code).toBe("CS405");

    const listRes = await request(app)
      .get("/api/subjects")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.some((s: any) => s.code === "CS405")).toBe(true);
  });
});

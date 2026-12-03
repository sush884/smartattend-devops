import crypto from "crypto";
import { UserRole } from "@prisma/client";

export interface InMemoryDb {
  users: Array<Record<string, any>>;
  departments: Array<Record<string, any>>;
  academicYears: Array<Record<string, any>>;
  students: Array<Record<string, any>>;
  faculty: Array<Record<string, any>>;
  subjects: Array<Record<string, any>>;
  enrollments: Array<Record<string, any>>;
  attendanceSessions: Array<Record<string, any>>;
  attendanceRecords: Array<Record<string, any>>;
  auditLogs: Array<Record<string, any>>;
  notifications: Array<Record<string, any>>;
  revokedTokens: Array<Record<string, any>>;
}

export function createInMemoryDb(): InMemoryDb {
  return {
    users: [],
    departments: [],
    academicYears: [],
    students: [],
    faculty: [],
    subjects: [],
    enrollments: [],
    attendanceSessions: [],
    attendanceRecords: [],
    auditLogs: [],
    notifications: [],
    revokedTokens: []
  };
}

export function createMockPrisma(db: InMemoryDb) {
  const client: any = {
    $queryRaw: jest.fn(async () => [{ "?column?": 1 }]),
    $disconnect: jest.fn(async () => undefined),
    $transaction: jest.fn(async (fn: (tx: any) => Promise<any>) => fn(client)),

    user: {
      findUnique: jest.fn(async ({ where, include, select }: any) => {
        const user = db.users.find((u) =>
          where.id ? u.id === where.id : u.email === where.email
        );
        if (!user) return null;
        const copy: any = { ...user };
        if (include?.student || select?.student) {
          const st = db.students.find((s) => s.userId === user.id) ?? null;
          copy.student = st
            ? { ...st, department: db.departments.find((d) => d.id === st.departmentId) }
            : null;
        }
        if (include?.faculty || select?.faculty) {
          const fac = db.faculty.find((f) => f.userId === user.id) ?? null;
          copy.faculty = fac
            ? { ...fac, department: db.departments.find((d) => d.id === fac.departmentId) }
            : null;
        }
        return copy;
      }),
      findMany: jest.fn(async () => [...db.users]),
      create: jest.fn(async ({ data }: any) => {
        if (db.users.some((u) => u.email === data.email)) {
          const err: any = new Error("Unique constraint");
          err.code = "P2002";
          throw err;
        }
        const row = {
          id: data.id ?? crypto.randomUUID(),
          isActive: true,
          lastLoginAt: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data
        };
        db.users.push(row);
        return { ...row };
      }),
      update: jest.fn(async ({ where, data }: any) => {
        const idx = db.users.findIndex((u) => u.id === where.id);
        if (idx === -1) throw new Error("Not found");
        db.users[idx] = { ...db.users[idx], ...data, updatedAt: new Date() };
        return { ...db.users[idx] };
      }),
      delete: jest.fn(async ({ where }: any) => {
        const idx = db.users.findIndex((u) => u.id === where.id);
        if (idx === -1) throw new Error("Not found");
        const [removed] = db.users.splice(idx, 1);
        db.students = db.students.filter((s) => s.userId !== where.id);
        db.faculty = db.faculty.filter((f) => f.userId !== where.id);
        return removed;
      })
    },

    department: {
      findMany: jest.fn(async () =>
        db.departments.map((d) => ({
          ...d,
          _count: {
            students: db.students.filter((s) => s.departmentId === d.id).length,
            faculty: db.faculty.filter((f) => f.departmentId === d.id).length,
            subjects: db.subjects.filter((s) => s.departmentId === d.id).length
          }
        }))
      ),
      findUnique: jest.fn(async ({ where }: any) =>
        db.departments.find((d) => (where.id ? d.id === where.id : d.code === where.code)) ?? null
      ),
      create: jest.fn(async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), createdAt: new Date(), updatedAt: new Date(), ...data };
        db.departments.push(row);
        return row;
      }),
      update: jest.fn(async ({ where, data }: any) => {
        const idx = db.departments.findIndex((d) => d.id === where.id);
        db.departments[idx] = { ...db.departments[idx], ...data };
        return db.departments[idx];
      }),
      delete: jest.fn(async ({ where }: any) => {
        const idx = db.departments.findIndex((d) => d.id === where.id);
        const [removed] = db.departments.splice(idx, 1);
        return removed;
      })
    },

    academicYear: {
      findMany: jest.fn(async () => [...db.academicYears]),
      findUnique: jest.fn(async ({ where }: any) =>
        db.academicYears.find((y) => y.id === where.id) ?? null
      ),
      create: jest.fn(async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), createdAt: new Date(), updatedAt: new Date(), ...data };
        db.academicYears.push(row);
        return row;
      }),
      updateMany: jest.fn(async ({ data }: any) => {
        db.academicYears.forEach((y) => Object.assign(y, data));
        return { count: db.academicYears.length };
      })
    },

    student: {
      count: jest.fn(async () => db.students.length),
      findMany: jest.fn(async ({ where }: any = {}) => {
        let rows = [...db.students];
        if (where?.departmentId) rows = rows.filter((s) => s.departmentId === where.departmentId);
        return rows.map((s) => ({
          ...s,
          user: db.users.find((u) => u.id === s.userId),
          department: db.departments.find((d) => d.id === s.departmentId),
          enrollments: db.enrollments
            .filter((e) => e.studentId === s.id)
            .map((e) => ({ ...e, subject: db.subjects.find((sub) => sub.id === e.subjectId) }))
        }));
      }),
      findUnique: jest.fn(async ({ where }: any) => {
        const s = db.students.find((st) =>
          where.id ? st.id === where.id : st.userId === where.userId
        );
        if (!s) return null;
        return {
          ...s,
          user: db.users.find((u) => u.id === s.userId),
          department: db.departments.find((d) => d.id === s.departmentId),
          enrollments: db.enrollments
            .filter((e) => e.studentId === s.id)
            .map((e) => ({ ...e, subject: db.subjects.find((sub) => sub.id === e.subjectId) }))
        };
      }),
      create: jest.fn(async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), createdAt: new Date(), updatedAt: new Date(), ...data };
        db.students.push(row);
        return {
          ...row,
          user: db.users.find((u) => u.id === row.userId),
          department: db.departments.find((d) => d.id === row.departmentId)
        };
      }),
      update: jest.fn(async ({ where, data }: any) => {
        const idx = db.students.findIndex((s) => s.id === where.id);
        db.students[idx] = { ...db.students[idx], ...data, updatedAt: new Date() };
        const row = db.students[idx];
        return {
          ...row,
          user: db.users.find((u) => u.id === row.userId),
          department: db.departments.find((d) => d.id === row.departmentId)
        };
      })
    },

    faculty: {
      count: jest.fn(async () => db.faculty.length),
      findMany: jest.fn(async () =>
        db.faculty.map((f) => ({
          ...f,
          user: db.users.find((u) => u.id === f.userId),
          department: db.departments.find((d) => d.id === f.departmentId),
          subjects: db.subjects.filter((s) => s.facultyId === f.id)
        }))
      ),
      findUnique: jest.fn(async ({ where }: any) => {
        const f = db.faculty.find((fac) => fac.id === where.id);
        return f ?? null;
      }),
      create: jest.fn(async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), createdAt: new Date(), updatedAt: new Date(), ...data };
        db.faculty.push(row);
        return {
          ...row,
          user: db.users.find((u) => u.id === row.userId),
          department: db.departments.find((d) => d.id === row.departmentId)
        };
      }),
      update: jest.fn(async ({ where, data }: any) => {
        const idx = db.faculty.findIndex((f) => f.id === where.id);
        db.faculty[idx] = { ...db.faculty[idx], ...data, updatedAt: new Date() };
        const row = db.faculty[idx];
        return {
          ...row,
          user: db.users.find((u) => u.id === row.userId),
          department: db.departments.find((d) => d.id === row.departmentId)
        };
      })
    },

    subject: {
      count: jest.fn(async () => db.subjects.length),
      findMany: jest.fn(async ({ where }: any = {}) => {
        let rows = [...db.subjects];
        if (where?.facultyId) rows = rows.filter((s) => s.facultyId === where.facultyId);
        return rows.map((s) => ({
          ...s,
          department: db.departments.find((d) => d.id === s.departmentId),
          faculty: db.faculty.find((f) => f.id === s.facultyId) ?? null,
          _count: {
            enrollments: db.enrollments.filter((e) => e.subjectId === s.id).length,
            sessions: db.attendanceSessions.filter((ses) => ses.subjectId === s.id).length
          }
        }));
      }),
      findUnique: jest.fn(async ({ where }: any) => {
        const s = db.subjects.find((sub) => sub.id === where.id);
        if (!s) return null;
        return {
          ...s,
          faculty: db.faculty.find((f) => f.id === s.facultyId) ?? null,
          department: db.departments.find((d) => d.id === s.departmentId) ?? null
        };
      }),
      create: jest.fn(async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), createdAt: new Date(), updatedAt: new Date(), ...data };
        db.subjects.push(row);
        return row;
      }),
      update: jest.fn(async ({ where, data }: any) => {
        const idx = db.subjects.findIndex((s) => s.id === where.id);
        db.subjects[idx] = { ...db.subjects[idx], ...data, updatedAt: new Date() };
        return db.subjects[idx];
      }),
      delete: jest.fn(async ({ where }: any) => {
        const idx = db.subjects.findIndex((s) => s.id === where.id);
        const [removed] = db.subjects.splice(idx, 1);
        return removed;
      })
    },

    enrollment: {
      findMany: jest.fn(async ({ where }: any = {}) => {
        let rows = [...db.enrollments];
        if (where?.studentId) rows = rows.filter((e) => e.studentId === where.studentId);
        if (where?.subjectId) rows = rows.filter((e) => e.subjectId === where.subjectId);
        return rows.map((e) => ({
          ...e,
          subject: db.subjects.find((s) => s.id === e.subjectId)
        }));
      }),
      findUnique: jest.fn(async ({ where }: any) => {
        if (where.studentId_subjectId) {
          return (
            db.enrollments.find(
              (e) =>
                e.studentId === where.studentId_subjectId.studentId &&
                e.subjectId === where.studentId_subjectId.subjectId
            ) ?? null
          );
        }
        return db.enrollments.find((e) => e.id === where.id) ?? null;
      }),
      createMany: jest.fn(async ({ data }: any) => {
        let count = 0;
        for (const item of data) {
          const exists = db.enrollments.some(
            (e) => e.studentId === item.studentId && e.subjectId === item.subjectId
          );
          if (!exists) {
            db.enrollments.push({ id: crypto.randomUUID(), enrolledAt: new Date(), ...item });
            count++;
          }
        }
        return { count };
      })
    },

    attendanceSession: {
      count: jest.fn(async ({ where }: any = {}) => {
        if (where?.subjectId) {
          return db.attendanceSessions.filter((s) => s.subjectId === where.subjectId).length;
        }
        return db.attendanceSessions.length;
      }),
      findMany: jest.fn(async ({ where }: any = {}) => {
        let rows = [...db.attendanceSessions];
        if (where?.facultyId) rows = rows.filter((s) => s.facultyId === where.facultyId);
        if (where?.subjectId) rows = rows.filter((s) => s.subjectId === where.subjectId);
        return rows.map((s) => ({
          ...s,
          subject: {
            ...db.subjects.find((sub) => sub.id === s.subjectId),
            _count: { enrollments: db.enrollments.filter((e) => e.subjectId === s.subjectId).length }
          },
          faculty: {
            user: db.users.find(
              (u) => u.id === db.faculty.find((f) => f.id === s.facultyId)?.userId
            )
          },
          records: db.attendanceRecords.filter((r) => r.sessionId === s.id),
          _count: { records: db.attendanceRecords.filter((r) => r.sessionId === s.id).length }
        }));
      }),
      findUnique: jest.fn(async ({ where }: any) => {
        const s = db.attendanceSessions.find((ses) => ses.id === where.id);
        if (!s) return null;
        const subject = db.subjects.find((sub) => sub.id === s.subjectId);
        const faculty = db.faculty.find((f) => f.id === s.facultyId);
        return {
          ...s,
          subject: subject
            ? {
                ...subject,
                enrollments: db.enrollments
                  .filter((e) => e.subjectId === subject.id)
                  .map((e) => {
                    const st = db.students.find((x) => x.id === e.studentId);
                    return {
                      ...e,
                      student: { ...st, user: db.users.find((u) => u.id === st?.userId) }
                    };
                  })
              }
            : null,
          faculty: faculty
            ? { ...faculty, user: db.users.find((u) => u.id === faculty.userId) }
            : null,
          records: db.attendanceRecords.filter((r) => r.sessionId === s.id)
        };
      }),
      create: jest.fn(async ({ data }: any) => {
        const row = {
          id: crypto.randomUUID(),
          sessionDate: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data
        };
        db.attendanceSessions.push(row);
        const subject = db.subjects.find((sub) => sub.id === row.subjectId);
        const faculty = db.faculty.find((f) => f.id === row.facultyId);
        return {
          ...row,
          subject,
          faculty: faculty
            ? { ...faculty, user: db.users.find((u) => u.id === faculty.userId) }
            : null
        };
      }),
      update: jest.fn(async ({ where, data }: any) => {
        const idx = db.attendanceSessions.findIndex((s) => s.id === where.id);
        db.attendanceSessions[idx] = { ...db.attendanceSessions[idx], ...data };
        return db.attendanceSessions[idx];
      })
    },

    attendanceRecord: {
      count: jest.fn(async ({ where }: any = {}) => {
        let rows = [...db.attendanceRecords];
        if (where?.studentId) rows = rows.filter((r) => r.studentId === where.studentId);
        if (where?.subjectId) rows = rows.filter((r) => r.subjectId === where.subjectId);
        return rows.length;
      }),
      findMany: jest.fn(async ({ where }: any = {}) => {
        let rows = [...db.attendanceRecords];
        if (where?.studentId) rows = rows.filter((r) => r.studentId === where.studentId);
        return rows.map((r) => {
          const st = db.students.find((s) => s.id === r.studentId);
          return {
            ...r,
            student: st ? { ...st, user: db.users.find((u) => u.id === st.userId) } : null,
            subject: db.subjects.find((s) => s.id === r.subjectId),
            session: db.attendanceSessions.find((s) => s.id === r.sessionId)
          };
        });
      }),
      findUnique: jest.fn(async ({ where }: any) => {
        if (where.sessionId_studentId) {
          return (
            db.attendanceRecords.find(
              (r) =>
                r.sessionId === where.sessionId_studentId.sessionId &&
                r.studentId === where.sessionId_studentId.studentId
            ) ?? null
          );
        }
        return db.attendanceRecords.find((r) => r.id === where.id) ?? null;
      }),
      create: jest.fn(async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), markedAt: new Date(), ...data };
        db.attendanceRecords.push(row);
        return {
          ...row,
          subject: db.subjects.find((s) => s.id === row.subjectId),
          session: db.attendanceSessions.find((s) => s.id === row.sessionId)
        };
      }),
      upsert: jest.fn(async ({ where, update, create }: any) => {
        const idx = db.attendanceRecords.findIndex(
          (r) =>
            r.sessionId === where.sessionId_studentId.sessionId &&
            r.studentId === where.sessionId_studentId.studentId
        );
        if (idx >= 0) {
          db.attendanceRecords[idx] = { ...db.attendanceRecords[idx], ...update };
          return db.attendanceRecords[idx];
        }
        const row = { id: crypto.randomUUID(), markedAt: new Date(), ...create };
        db.attendanceRecords.push(row);
        return row;
      })
    },

    auditLog: {
      findMany: jest.fn(async () => [...db.auditLogs]),
      create: jest.fn(async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), createdAt: new Date(), ...data };
        db.auditLogs.push(row);
        return row;
      })
    },

    notification: {
      count: jest.fn(async ({ where }: any = {}) =>
        db.notifications.filter((n) => n.userId === where?.userId && !n.isRead).length
      ),
      findFirst: jest.fn(async () => null),
      findMany: jest.fn(async ({ where }: any = {}) =>
        db.notifications.filter((n) => n.userId === where?.userId)
      ),
      create: jest.fn(async ({ data }: any) => {
        const row = { id: crypto.randomUUID(), isRead: false, createdAt: new Date(), ...data };
        db.notifications.push(row);
        return row;
      })
    },

    revokedToken: {
      findUnique: jest.fn(async ({ where }: any) =>
        db.revokedTokens.find((t) => t.jti === where.jti) ?? null
      ),
      upsert: jest.fn(async ({ where, create }: any) => {
        const existing = db.revokedTokens.find((t) => t.jti === where.jti);
        if (existing) return existing;
        const row = { id: crypto.randomUUID(), revokedAt: new Date(), ...create };
        db.revokedTokens.push(row);
        return row;
      })
    }
  };

  return client;
}

export async function seedMinimalTestData(db: InMemoryDb, passwordHasher: (p: string) => Promise<string>) {
  const deptId = crypto.randomUUID();
  db.departments.push({ id: deptId, code: "CSE", name: "Computer Science", description: "CS" });

  const adminUserId = crypto.randomUUID();
  db.users.push({
    id: adminUserId,
    email: "admin@test.edu",
    passwordHash: await passwordHasher("Admin@123"),
    fullName: "Test Admin",
    role: UserRole.ADMIN,
    isActive: true
  });

  const facUserId = crypto.randomUUID();
  const facId = crypto.randomUUID();
  db.users.push({
    id: facUserId,
    email: "faculty@test.edu",
    passwordHash: await passwordHasher("Faculty@123"),
    fullName: "Test Faculty",
    role: UserRole.FACULTY,
    isActive: true
  });
  db.faculty.push({
    id: facId,
    userId: facUserId,
    employeeId: "FAC001",
    departmentId: deptId,
    designation: "Professor"
  });

  const stuUserId = crypto.randomUUID();
  const stuId = crypto.randomUUID();
  db.users.push({
    id: stuUserId,
    email: "student@test.edu",
    passwordHash: await passwordHasher("Student@123"),
    fullName: "Test Student",
    role: UserRole.STUDENT,
    isActive: true
  });
  db.students.push({
    id: stuId,
    userId: stuUserId,
    rollNumber: "CSE001",
    departmentId: deptId,
    semester: 5,
    batchYear: 2024
  });

  const otherStuUserId = crypto.randomUUID();
  const otherStuId = crypto.randomUUID();
  db.users.push({
    id: otherStuUserId,
    email: "unenrolled@test.edu",
    passwordHash: await passwordHasher("Student@123"),
    fullName: "Unenrolled Student",
    role: UserRole.STUDENT,
    isActive: true
  });
  db.students.push({
    id: otherStuId,
    userId: otherStuUserId,
    rollNumber: "CSE002",
    departmentId: deptId,
    semester: 5,
    batchYear: 2024
  });

  const subjId = crypto.randomUUID();
  db.subjects.push({
    id: subjId,
    code: "CS301",
    name: "DevOps Foundations",
    credits: 4,
    semester: 5,
    departmentId: deptId,
    facultyId: facId
  });

  db.enrollments.push({
    id: crypto.randomUUID(),
    studentId: stuId,
    subjectId: subjId,
    enrolledAt: new Date()
  });

  return { deptId, adminUserId, facUserId, facId, stuUserId, stuId, otherStuId, subjId };
}

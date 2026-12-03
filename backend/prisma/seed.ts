import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "true") {
    throw new Error(
      "Refusing to seed demo accounts in production without ALLOW_DEMO_SEED=true"
    );
  }

  console.log("Seeding SmartAttend development demo accounts and academic catalog...");

  const adminPasswordHash = await bcrypt.hash("Admin@12345", 10);
  const facultyPasswordHash = await bcrypt.hash("Faculty@12345", 10);
  const studentPasswordHash = await bcrypt.hash("Student@12345", 10);

  // 1. Academic Year
  const academicYear = await prisma.academicYear.upsert({
    where: { name: "2026-2027" },
    update: { isCurrent: true },
    create: {
      name: "2026-2027",
      startDate: new Date("2026-08-01T00:00:00Z"),
      endDate: new Date("2027-05-31T23:59:59Z"),
      isCurrent: true
    }
  });

  // 2. Departments
  const cse = await prisma.department.upsert({
    where: { code: "CSE" },
    update: {},
    create: {
      code: "CSE",
      name: "Computer Science & Engineering",
      description: "Core computing, algorithms, and DevOps engineering"
    }
  });

  const ece = await prisma.department.upsert({
    where: { code: "ECE" },
    update: {},
    create: {
      code: "ECE",
      name: "Electronics & Communication Engineering",
      description: "Embedded systems, signal processing, and VLSI"
    }
  });

  // 3. Demo Admin
  await prisma.user.upsert({
    where: { email: "demo.admin@smartattend.edu" },
    update: {},
    create: {
      email: "demo.admin@smartattend.edu",
      passwordHash: adminPasswordHash,
      fullName: "Demo Administrator",
      role: UserRole.ADMIN
    }
  });

  // 4. Demo Faculty
  const facultyUser1 = await prisma.user.upsert({
    where: { email: "demo.faculty@smartattend.edu" },
    update: {},
    create: {
      email: "demo.faculty@smartattend.edu",
      passwordHash: facultyPasswordHash,
      fullName: "Dr. Elena Vance [Demo Faculty]",
      role: UserRole.FACULTY
    }
  });

  const faculty1 = await prisma.faculty.upsert({
    where: { userId: facultyUser1.id },
    update: {},
    create: {
      userId: facultyUser1.id,
      employeeId: "DEMO-FAC-001",
      departmentId: cse.id,
      designation: "Associate Professor"
    }
  });

  const facultyUser2 = await prisma.user.upsert({
    where: { email: "demo.faculty2@smartattend.edu" },
    update: {},
    create: {
      email: "demo.faculty2@smartattend.edu",
      passwordHash: facultyPasswordHash,
      fullName: "Prof. Marcus Thorne [Demo Faculty]",
      role: UserRole.FACULTY
    }
  });

  const faculty2 = await prisma.faculty.upsert({
    where: { userId: facultyUser2.id },
    update: {},
    create: {
      userId: facultyUser2.id,
      employeeId: "DEMO-FAC-002",
      departmentId: ece.id,
      designation: "Assistant Professor"
    }
  });

  // 5. Demo Subjects
  const subjCloud = await prisma.subject.upsert({
    where: { code: "CS401" },
    update: {},
    create: {
      code: "CS401",
      name: "Cloud & DevOps Engineering",
      credits: 4,
      semester: 7,
      departmentId: cse.id,
      facultyId: faculty1.id,
      academicYearId: academicYear.id
    }
  });

  const subjSystems = await prisma.subject.upsert({
    where: { code: "CS402" },
    update: {},
    create: {
      code: "CS402",
      name: "Distributed Systems",
      credits: 4,
      semester: 7,
      departmentId: cse.id,
      facultyId: faculty1.id,
      academicYearId: academicYear.id
    }
  });

  const subjEmbedded = await prisma.subject.upsert({
    where: { code: "EC301" },
    update: {},
    create: {
      code: "EC301",
      name: "Embedded IoT Architectures",
      credits: 3,
      semester: 5,
      departmentId: ece.id,
      facultyId: faculty2.id,
      academicYearId: academicYear.id
    }
  });

  // 6. Demo Students & Enrollments
  const demoStudents = [
    {
      email: "demo.student@smartattend.edu",
      fullName: "Aarav Sharma [Demo Student]",
      rollNumber: "DEMO-CSE-001",
      departmentId: cse.id,
      semester: 7,
      batchYear: 2023,
      subjects: [subjCloud.id, subjSystems.id]
    },
    {
      email: "demo.student2@smartattend.edu",
      fullName: "Priya Nair [Demo Student]",
      rollNumber: "DEMO-CSE-002",
      departmentId: cse.id,
      semester: 7,
      batchYear: 2023,
      subjects: [subjCloud.id, subjSystems.id]
    },
    {
      email: "demo.student3@smartattend.edu",
      fullName: "Rohan Verma [Demo Student]",
      rollNumber: "DEMO-ECE-001",
      departmentId: ece.id,
      semester: 5,
      batchYear: 2024,
      subjects: [subjEmbedded.id, subjCloud.id]
    }
  ];

  for (const s of demoStudents) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: {
        email: s.email,
        passwordHash: studentPasswordHash,
        fullName: s.fullName,
        role: UserRole.STUDENT
      }
    });

    const student = await prisma.student.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        rollNumber: s.rollNumber,
        departmentId: s.departmentId,
        semester: s.semester,
        batchYear: s.batchYear
      }
    });

    for (const subjectId of s.subjects) {
      await prisma.enrollment.upsert({
        where: {
          studentId_subjectId: { studentId: student.id, subjectId }
        },
        update: {},
        create: { studentId: student.id, subjectId }
      });
    }
  }

  console.log("Demo seed completed (no fake production attendance records inserted).");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

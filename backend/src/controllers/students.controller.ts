import { Request, Response, NextFunction } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { hashPassword } from "../utils/crypto";
import { ForbiddenError, NotFoundError } from "../utils/errors";
import { recordAuditLog } from "../services/audit.service";

export const createStudentSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
  password: z.string().min(8).default("Student@123"),
  fullName: z.string().min(2).max(120).trim(),
  rollNumber: z.string().min(2).max(40).trim().toUpperCase(),
  departmentId: z.string().uuid(),
  semester: z.coerce.number().int().min(1).max(12),
  batchYear: z.coerce.number().int().min(2000).max(2100),
  phone: z.string().max(20).optional().nullable(),
  subjectIds: z.array(z.string().uuid()).optional()
});

export const updateStudentSchema = z.object({
  fullName: z.string().min(2).max(120).trim().optional(),
  email: z.string().email().transform((v) => v.toLowerCase().trim()).optional(),
  rollNumber: z.string().min(2).max(40).trim().toUpperCase().optional(),
  departmentId: z.string().uuid().optional(),
  semester: z.coerce.number().int().min(1).max(12).optional(),
  batchYear: z.coerce.number().int().min(2000).max(2100).optional(),
  phone: z.string().max(20).optional().nullable(),
  isActive: z.boolean().optional()
});

export async function listStudents(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const departmentId = req.query.departmentId as string | undefined;
    const subjectId = req.query.subjectId as string | undefined;
    const search = req.query.search as string | undefined;

    const where: Record<string, unknown> = {};
    if (departmentId) where.departmentId = departmentId;
    if (subjectId) {
      where.enrollments = { some: { subjectId } };
    } else if (req.user?.role === UserRole.FACULTY && req.user.facultyId) {
      where.enrollments = {
        some: { subject: { facultyId: req.user.facultyId } }
      };
    }

    if (search) {
      where.OR = [
        { rollNumber: { contains: search, mode: "insensitive" } },
        { user: { fullName: { contains: search, mode: "insensitive" } } },
        { user: { email: { contains: search, mode: "insensitive" } } }
      ];
    }

    const students = await prisma.student.findMany({
      where,
      orderBy: { rollNumber: "asc" },
      include: {
        user: {
          select: { id: true, email: true, fullName: true, isActive: true, lastLoginAt: true }
        },
        department: { select: { id: true, code: true, name: true } },
        enrollments: {
          include: {
            subject: { select: { id: true, code: true, name: true } }
          }
        }
      }
    });

    res.status(200).json({ success: true, data: students });
  } catch (err) {
    next(err);
  }
}

export async function getStudentById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    if (req.user?.role === UserRole.STUDENT && req.user.studentId !== id) {
      throw new ForbiddenError("Students can only view their own profile");
    }

    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, email: true, fullName: true, isActive: true, createdAt: true } },
        department: true,
        enrollments: { include: { subject: true } }
      }
    });

    if (!student) throw new NotFoundError("Student not found");
    res.status(200).json({ success: true, data: student });
  } catch (err) {
    next(err);
  }
}

export async function createStudent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = req.body as z.infer<typeof createStudentSchema>;
    const passwordHash = await hashPassword(data.password);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email,
          passwordHash,
          fullName: data.fullName,
          role: UserRole.STUDENT
        }
      });

      const student = await tx.student.create({
        data: {
          userId: user.id,
          rollNumber: data.rollNumber,
          departmentId: data.departmentId,
          semester: data.semester,
          batchYear: data.batchYear,
          phone: data.phone ?? null
        },
        include: {
          user: { select: { id: true, email: true, fullName: true, isActive: true } },
          department: true
        }
      });

      if (data.subjectIds && data.subjectIds.length > 0) {
        await tx.enrollment.createMany({
          data: data.subjectIds.map((subjectId) => ({
            studentId: student.id,
            subjectId
          })),
          skipDuplicates: true
        });
      }

      await recordAuditLog(
        {
          actorUserId: req.user?.id,
          action: "STUDENT_CREATED",
          entityType: "STUDENT",
          entityId: student.id,
          details: { rollNumber: student.rollNumber, email: data.email },
          ipAddress: req.ip
        },
        tx
      );

      return student;
    });

    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
}

export async function updateStudent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const data = req.body as z.infer<typeof updateStudentSchema>;

    const existing = await prisma.student.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("Student not found");

    const updated = await prisma.$transaction(async (tx) => {
      if (data.fullName !== undefined || data.email !== undefined || data.isActive !== undefined) {
        await tx.user.update({
          where: { id: existing.userId },
          data: {
            ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
            ...(data.email !== undefined ? { email: data.email } : {}),
            ...(data.isActive !== undefined ? { isActive: data.isActive } : {})
          }
        });
      }

      const student = await tx.student.update({
        where: { id },
        data: {
          ...(data.rollNumber !== undefined ? { rollNumber: data.rollNumber } : {}),
          ...(data.departmentId !== undefined ? { departmentId: data.departmentId } : {}),
          ...(data.semester !== undefined ? { semester: data.semester } : {}),
          ...(data.batchYear !== undefined ? { batchYear: data.batchYear } : {}),
          ...(data.phone !== undefined ? { phone: data.phone } : {})
        },
        include: {
          user: { select: { id: true, email: true, fullName: true, isActive: true } },
          department: true
        }
      });

      await recordAuditLog(
        {
          actorUserId: req.user?.id,
          action: "STUDENT_UPDATED",
          entityType: "STUDENT",
          entityId: id,
          details: data,
          ipAddress: req.ip
        },
        tx
      );

      return student;
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteStudent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const existing = await prisma.student.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("Student not found");

    await prisma.$transaction(async (tx) => {
      await tx.user.delete({ where: { id: existing.userId } });
      await recordAuditLog(
        {
          actorUserId: req.user?.id,
          action: "STUDENT_DELETED",
          entityType: "STUDENT",
          entityId: id,
          details: { rollNumber: existing.rollNumber },
          ipAddress: req.ip
        },
        tx
      );
    });

    res.status(200).json({ success: true, message: "Student deleted successfully" });
  } catch (err) {
    next(err);
  }
}

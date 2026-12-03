import { Request, Response, NextFunction } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { NotFoundError } from "../utils/errors";
import { recordAuditLog } from "../services/audit.service";

export const createSubjectSchema = z.object({
  code: z.string().min(2).max(20).trim().toUpperCase(),
  name: z.string().min(2).max(120).trim(),
  credits: z.coerce.number().int().min(1).max(10).default(3),
  semester: z.coerce.number().int().min(1).max(12),
  departmentId: z.string().uuid(),
  facultyId: z.string().uuid().optional().nullable(),
  academicYearId: z.string().uuid().optional().nullable()
});

export const updateSubjectSchema = createSubjectSchema.partial();

export async function listSubjects(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const departmentId = req.query.departmentId as string | undefined;
    const scope = req.query.scope as string | undefined;

    const where: Record<string, unknown> = {};
    if (departmentId) where.departmentId = departmentId;

    if (req.user?.role === UserRole.FACULTY && scope !== "all") {
      if (req.user.facultyId) {
        where.facultyId = req.user.facultyId;
      }
    } else if (req.user?.role === UserRole.STUDENT && req.user.studentId) {
      where.enrollments = { some: { studentId: req.user.studentId } };
    }

    const subjects = await prisma.subject.findMany({
      where,
      orderBy: { code: "asc" },
      include: {
        department: { select: { id: true, code: true, name: true } },
        faculty: {
          select: {
            id: true,
            employeeId: true,
            user: { select: { fullName: true, email: true } }
          }
        },
        academicYear: { select: { id: true, name: true, isCurrent: true } },
        _count: { select: { enrollments: true, sessions: true } }
      }
    });

    res.status(200).json({ success: true, data: subjects });
  } catch (err) {
    next(err);
  }
}

export async function getSubjectById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const subject = await prisma.subject.findUnique({
      where: { id },
      include: {
        department: true,
        faculty: { include: { user: { select: { fullName: true, email: true } } } },
        academicYear: true,
        enrollments: {
          include: {
            student: {
              include: {
                user: { select: { fullName: true, email: true } }
              }
            }
          }
        }
      }
    });

    if (!subject) throw new NotFoundError("Subject not found");
    res.status(200).json({ success: true, data: subject });
  } catch (err) {
    next(err);
  }
}

export async function createSubject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = req.body as z.infer<typeof createSubjectSchema>;
    const subject = await prisma.subject.create({
      data: {
        code: data.code,
        name: data.name,
        credits: data.credits,
        semester: data.semester,
        departmentId: data.departmentId,
        facultyId: data.facultyId ?? null,
        academicYearId: data.academicYearId ?? null
      },
      include: {
        department: true,
        faculty: { include: { user: { select: { fullName: true, email: true } } } },
        academicYear: true
      }
    });

    await recordAuditLog({
      actorUserId: req.user?.id,
      action: "SUBJECT_CREATED",
      entityType: "SUBJECT",
      entityId: subject.id,
      details: { code: subject.code, name: subject.name },
      ipAddress: req.ip
    });

    res.status(201).json({ success: true, data: subject });
  } catch (err) {
    next(err);
  }
}

export async function updateSubject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const data = req.body as z.infer<typeof updateSubjectSchema>;

    const existing = await prisma.subject.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("Subject not found");

    const updated = await prisma.subject.update({
      where: { id },
      data,
      include: {
        department: true,
        faculty: { include: { user: { select: { fullName: true, email: true } } } },
        academicYear: true
      }
    });

    await recordAuditLog({
      actorUserId: req.user?.id,
      action: "SUBJECT_UPDATED",
      entityType: "SUBJECT",
      entityId: updated.id,
      details: data,
      ipAddress: req.ip
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteSubject(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const existing = await prisma.subject.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("Subject not found");

    await prisma.subject.delete({ where: { id } });

    await recordAuditLog({
      actorUserId: req.user?.id,
      action: "SUBJECT_DELETED",
      entityType: "SUBJECT",
      entityId: id,
      details: { code: existing.code, name: existing.name },
      ipAddress: req.ip
    });

    res.status(200).json({ success: true, message: "Subject deleted successfully" });
  } catch (err) {
    next(err);
  }
}

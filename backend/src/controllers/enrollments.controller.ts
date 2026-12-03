import { Request, Response, NextFunction } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { ForbiddenError, NotFoundError } from "../utils/errors";
import { recordAuditLog } from "../services/audit.service";

export const createEnrollmentSchema = z.object({
  subjectId: z.string().uuid(),
  studentIds: z.array(z.string().uuid()).min(1)
});

export async function listEnrollments(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const subjectId = req.query.subjectId as string | undefined;
    const studentId = req.query.studentId as string | undefined;

    const where: Record<string, unknown> = {};
    if (subjectId) where.subjectId = subjectId;
    if (studentId) where.studentId = studentId;

    if (req.user?.role === UserRole.FACULTY && req.user.facultyId) {
      where.subject = { facultyId: req.user.facultyId };
    }

    const enrollments = await prisma.enrollment.findMany({
      where,
      orderBy: { enrolledAt: "desc" },
      include: {
        student: {
          include: {
            user: { select: { fullName: true, email: true } },
            department: { select: { code: true, name: true } }
          }
        },
        subject: { select: { id: true, code: true, name: true } }
      }
    });

    res.status(200).json({ success: true, data: enrollments });
  } catch (err) {
    next(err);
  }
}

export async function enrollStudents(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { subjectId, studentIds } = req.body as z.infer<typeof createEnrollmentSchema>;

    const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
    if (!subject) throw new NotFoundError("Subject not found");

    if (req.user?.role === UserRole.FACULTY && subject.facultyId !== req.user.facultyId) {
      throw new ForbiddenError("You can only manage enrollments for your assigned subjects");
    }

    const result = await prisma.enrollment.createMany({
      data: studentIds.map((studentId) => ({ studentId, subjectId })),
      skipDuplicates: true
    });

    await recordAuditLog({
      actorUserId: req.user?.id,
      action: "STUDENTS_ENROLLED",
      entityType: "ENROLLMENT",
      entityId: subjectId,
      details: { subjectId, studentIds, createdCount: result.count },
      ipAddress: req.ip
    });

    res.status(201).json({
      success: true,
      data: { enrolledCount: result.count }
    });
  } catch (err) {
    next(err);
  }
}

export async function removeEnrollment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const existing = await prisma.enrollment.findUnique({
      where: { id },
      include: { subject: true }
    });
    if (!existing) throw new NotFoundError("Enrollment not found");

    if (req.user?.role === UserRole.FACULTY && existing.subject.facultyId !== req.user.facultyId) {
      throw new ForbiddenError("You can only remove enrollments for your assigned subjects");
    }

    await prisma.enrollment.delete({ where: { id } });

    await recordAuditLog({
      actorUserId: req.user?.id,
      action: "ENROLLMENT_REMOVED",
      entityType: "ENROLLMENT",
      entityId: id,
      details: { studentId: existing.studentId, subjectId: existing.subjectId },
      ipAddress: req.ip
    });

    res.status(200).json({ success: true, message: "Enrollment removed" });
  } catch (err) {
    next(err);
  }
}

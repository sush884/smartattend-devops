import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { NotFoundError } from "../utils/errors";
import { recordAuditLog } from "../services/audit.service";

export const departmentSchema = z.object({
  code: z.string().min(2).max(16).trim().toUpperCase(),
  name: z.string().min(2).max(120).trim(),
  description: z.string().max(400).optional().nullable()
});

export const academicYearSchema = z.object({
  name: z.string().min(4).max(32).trim(),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  isCurrent: z.boolean().default(false)
});

export async function listDepartments(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const departments = await prisma.department.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { students: true, faculty: true, subjects: true }
        }
      }
    });
    res.status(200).json({ success: true, data: departments });
  } catch (err) {
    next(err);
  }
}

export async function createDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = req.body as z.infer<typeof departmentSchema>;
    const department = await prisma.department.create({ data });

    await recordAuditLog({
      actorUserId: req.user?.id,
      action: "DEPARTMENT_CREATED",
      entityType: "DEPARTMENT",
      entityId: department.id,
      details: { code: department.code, name: department.name },
      ipAddress: req.ip
    });

    res.status(201).json({ success: true, data: department });
  } catch (err) {
    next(err);
  }
}

export async function updateDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const data = req.body as z.infer<typeof departmentSchema>;

    const existing = await prisma.department.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("Department not found");

    const updated = await prisma.department.update({ where: { id }, data });

    await recordAuditLog({
      actorUserId: req.user?.id,
      action: "DEPARTMENT_UPDATED",
      entityType: "DEPARTMENT",
      entityId: updated.id,
      details: data,
      ipAddress: req.ip
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteDepartment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const existing = await prisma.department.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("Department not found");

    await prisma.department.delete({ where: { id } });

    await recordAuditLog({
      actorUserId: req.user?.id,
      action: "DEPARTMENT_DELETED",
      entityType: "DEPARTMENT",
      entityId: id,
      details: { code: existing.code, name: existing.name },
      ipAddress: req.ip
    });

    res.status(200).json({ success: true, message: "Department deleted" });
  } catch (err) {
    next(err);
  }
}

export async function listAcademicYears(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const years = await prisma.academicYear.findMany({
      orderBy: { startDate: "desc" },
      include: {
        _count: { select: { subjects: true, sessions: true } }
      }
    });
    res.status(200).json({ success: true, data: years });
  } catch (err) {
    next(err);
  }
}

export async function createAcademicYear(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = req.body as z.infer<typeof academicYearSchema>;
    const year = await prisma.$transaction(async (tx) => {
      if (data.isCurrent) {
        await tx.academicYear.updateMany({ data: { isCurrent: false } });
      }
      return tx.academicYear.create({ data });
    });

    await recordAuditLog({
      actorUserId: req.user?.id,
      action: "ACADEMIC_YEAR_CREATED",
      entityType: "ACADEMIC_YEAR",
      entityId: year.id,
      details: { name: year.name, isCurrent: year.isCurrent },
      ipAddress: req.ip
    });

    res.status(201).json({ success: true, data: year });
  } catch (err) {
    next(err);
  }
}

export async function updateAcademicYear(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const data = req.body as z.infer<typeof academicYearSchema>;

    const existing = await prisma.academicYear.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("Academic year not found");

    const updated = await prisma.$transaction(async (tx) => {
      if (data.isCurrent) {
        await tx.academicYear.updateMany({
          where: { id: { not: id } },
          data: { isCurrent: false }
        });
      }
      return tx.academicYear.update({ where: { id }, data });
    });

    await recordAuditLog({
      actorUserId: req.user?.id,
      action: "ACADEMIC_YEAR_UPDATED",
      entityType: "ACADEMIC_YEAR",
      entityId: updated.id,
      details: { name: updated.name, isCurrent: updated.isCurrent },
      ipAddress: req.ip
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

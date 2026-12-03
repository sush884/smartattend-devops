import { Request, Response, NextFunction } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { hashPassword } from "../utils/crypto";
import { NotFoundError } from "../utils/errors";
import { recordAuditLog } from "../services/audit.service";

export const createFacultySchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
  password: z.string().min(8).default("Faculty@123"),
  fullName: z.string().min(2).max(120).trim(),
  employeeId: z.string().min(2).max(40).trim().toUpperCase(),
  departmentId: z.string().uuid(),
  designation: z.string().min(2).max(80).trim(),
  phone: z.string().max(20).optional().nullable()
});

export const updateFacultySchema = z.object({
  fullName: z.string().min(2).max(120).trim().optional(),
  email: z.string().email().transform((v) => v.toLowerCase().trim()).optional(),
  employeeId: z.string().min(2).max(40).trim().toUpperCase().optional(),
  departmentId: z.string().uuid().optional(),
  designation: z.string().min(2).max(80).trim().optional(),
  phone: z.string().max(20).optional().nullable(),
  isActive: z.boolean().optional()
});

export async function listFaculty(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const departmentId = req.query.departmentId as string | undefined;
    const search = req.query.search as string | undefined;

    const where: Record<string, unknown> = {};
    if (departmentId) where.departmentId = departmentId;
    if (search) {
      where.OR = [
        { employeeId: { contains: search, mode: "insensitive" } },
        { user: { fullName: { contains: search, mode: "insensitive" } } },
        { user: { email: { contains: search, mode: "insensitive" } } }
      ];
    }

    const faculty = await prisma.faculty.findMany({
      where,
      orderBy: { employeeId: "asc" },
      include: {
        user: { select: { id: true, email: true, fullName: true, isActive: true, lastLoginAt: true } },
        department: { select: { id: true, code: true, name: true } },
        subjects: { select: { id: true, code: true, name: true } }
      }
    });

    res.status(200).json({ success: true, data: faculty });
  } catch (err) {
    next(err);
  }
}

export async function createFaculty(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = req.body as z.infer<typeof createFacultySchema>;
    const passwordHash = await hashPassword(data.password);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email,
          passwordHash,
          fullName: data.fullName,
          role: UserRole.FACULTY
        }
      });

      const faculty = await tx.faculty.create({
        data: {
          userId: user.id,
          employeeId: data.employeeId,
          departmentId: data.departmentId,
          designation: data.designation,
          phone: data.phone ?? null
        },
        include: {
          user: { select: { id: true, email: true, fullName: true, isActive: true } },
          department: true
        }
      });

      await recordAuditLog(
        {
          actorUserId: req.user?.id,
          action: "FACULTY_CREATED",
          entityType: "FACULTY",
          entityId: faculty.id,
          details: { employeeId: faculty.employeeId, email: data.email },
          ipAddress: req.ip
        },
        tx
      );

      return faculty;
    });

    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
}

export async function updateFaculty(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const data = req.body as z.infer<typeof updateFacultySchema>;

    const existing = await prisma.faculty.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("Faculty member not found");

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

      const faculty = await tx.faculty.update({
        where: { id },
        data: {
          ...(data.employeeId !== undefined ? { employeeId: data.employeeId } : {}),
          ...(data.departmentId !== undefined ? { departmentId: data.departmentId } : {}),
          ...(data.designation !== undefined ? { designation: data.designation } : {}),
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
          action: "FACULTY_UPDATED",
          entityType: "FACULTY",
          entityId: id,
          details: data,
          ipAddress: req.ip
        },
        tx
      );

      return faculty;
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteFaculty(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = req.params.id as string;
    const existing = await prisma.faculty.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("Faculty member not found");

    await prisma.$transaction(async (tx) => {
      await tx.user.delete({ where: { id: existing.userId } });
      await recordAuditLog(
        {
          actorUserId: req.user?.id,
          action: "FACULTY_DELETED",
          entityType: "FACULTY",
          entityId: id,
          details: { employeeId: existing.employeeId },
          ipAddress: req.ip
        },
        tx
      );
    });

    res.status(200).json({ success: true, message: "Faculty member deleted successfully" });
  } catch (err) {
    next(err);
  }
}

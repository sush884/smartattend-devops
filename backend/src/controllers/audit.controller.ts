import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/prisma";
import { NotFoundError } from "../utils/errors";
import { recordAuditLog } from "../services/audit.service";

export async function listAuditLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const action = req.query.action as string | undefined;
    const entityType = req.query.entityType as string | undefined;
    const limit = Math.min(Number(req.query.limit ?? 100), 250);

    const where: Record<string, unknown> = {};
    if (action) where.action = { contains: action, mode: "insensitive" };
    if (entityType) where.entityType = entityType;

    const logs = await prisma.auditLog.findMany({
      where,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        actorUser: {
          select: { id: true, fullName: true, email: true, role: true }
        }
      }
    });

    res.status(200).json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
}

export async function listMyNotifications(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 50
    });
    res.status(200).json({ success: true, data: notifications });
  } catch (err) {
    next(err);
  }
}

export async function markNotificationRead(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id as string;
    const existing = await prisma.notification.findFirst({
      where: { id, userId: req.user!.id }
    });
    if (!existing) throw new NotFoundError("Notification not found");

    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true }
    });
    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function markAllNotificationsRead(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, isRead: false },
      data: { isRead: true }
    });
    res.status(200).json({ success: true, message: "All notifications marked as read" });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true
      }
    });
    res.status(200).json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
}

export async function toggleUserStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id as string;
    const { isActive } = req.body as { isActive: boolean };
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError("User not found");

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: Boolean(isActive) },
      select: { id: true, email: true, fullName: true, role: true, isActive: true }
    });

    await recordAuditLog({
      actorUserId: req.user?.id,
      action: isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
      entityType: "USER",
      entityId: id,
      ipAddress: req.ip
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

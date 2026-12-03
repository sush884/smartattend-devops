import { Request, Response, NextFunction } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { hashPassword, verifyPassword } from "../utils/crypto";
import { signAuthToken } from "../utils/jwt";
import { ConflictError, UnauthorizedError } from "../utils/errors";
import { recordAuditLog } from "../services/audit.service";

export const loginSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
  password: z.string().min(6)
});

export const registerSchema = z.object({
  email: z.string().email().transform((v) => v.toLowerCase().trim()),
  password: z.string().min(8, "Password must be at least 8 characters"),
  fullName: z.string().min(2).max(120).trim(),
  role: z.nativeEnum(UserRole).default(UserRole.ADMIN)
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6),
  newPassword: z.string().min(8, "New password must be at least 8 characters")
});

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body as z.infer<typeof loginSchema>;

    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        student: { include: { department: true } },
        faculty: { include: { department: true } }
      }
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const { token } = signAuthToken({
      id: user.id,
      email: user.email,
      role: user.role
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() }
    });

    await recordAuditLog({
      actorUserId: user.id,
      action: "AUTH_LOGIN",
      entityType: "USER",
      entityId: user.id,
      ipAddress: req.ip
    });

    res.status(200).json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          isActive: user.isActive,
          student: user.student,
          faculty: user.faculty
        }
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password, fullName, role } = req.body as z.infer<typeof registerSchema>;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictError("An account with this email already exists");
    }

    const passwordHash = await hashPassword(password);
    const created = await prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName,
        role
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        createdAt: true
      }
    });

    await recordAuditLog({
      actorUserId: req.user?.id ?? created.id,
      action: "USER_REGISTERED",
      entityType: "USER",
      entityId: created.id,
      details: { role: created.role, email: created.email },
      ipAddress: req.ip
    });

    res.status(201).json({
      success: true,
      data: { user: created }
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError();
    }

    const [user, unreadNotifications] = await Promise.all([
      prisma.user.findUnique({
        where: { id: req.user.id },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          student: { include: { department: true } },
          faculty: { include: { department: true } }
        }
      }),
      prisma.notification.count({
        where: { userId: req.user.id, isRead: false }
      })
    ]);

    if (!user) {
      throw new UnauthorizedError("User not found");
    }

    res.status(200).json({
      success: true,
      data: {
        user,
        unreadNotifications
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError();
    }

    const expiresAt = req.user.exp
      ? new Date(req.user.exp * 1000)
      : new Date(Date.now() + 8 * 60 * 60 * 1000);

    await prisma.revokedToken.upsert({
      where: { jti: req.user.jti },
      update: {},
      create: {
        jti: req.user.jti,
        expiresAt
      }
    });

    await recordAuditLog({
      actorUserId: req.user.id,
      action: "AUTH_LOGOUT",
      entityType: "USER",
      entityId: req.user.id,
      ipAddress: req.ip
    });

    res.status(200).json({
      success: true,
      message: "Logged out successfully"
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new UnauthorizedError();
    }

    const { currentPassword, newPassword } = req.body as z.infer<typeof changePasswordSchema>;
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) {
      throw new UnauthorizedError();
    }

    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedError("Current password is incorrect");
    }

    const passwordHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash }
    });

    await recordAuditLog({
      actorUserId: user.id,
      action: "AUTH_PASSWORD_CHANGED",
      entityType: "USER",
      entityId: user.id,
      ipAddress: req.ip
    });

    res.status(200).json({
      success: true,
      message: "Password updated successfully"
    });
  } catch (err) {
    next(err);
  }
}

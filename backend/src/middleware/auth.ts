import { NextFunction, Request, Response } from "express";
import { UserRole } from "@prisma/client";
import { prisma } from "../config/prisma";
import { verifyAuthToken } from "../utils/jwt";
import { ForbiddenError, UnauthorizedError } from "../utils/errors";

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  jti: string;
  exp?: number;
  studentId?: string;
  facultyId?: string;
}

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthenticatedUser;
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new UnauthorizedError("Missing or invalid authorization header");
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedError("Authentication token is empty");
    }

    const payload = verifyAuthToken(token);

    const revoked = await prisma.revokedToken.findUnique({
      where: { jti: payload.jti }
    });
    if (revoked) {
      throw new UnauthorizedError("Session has been logged out");
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        student: { select: { id: true } },
        faculty: { select: { id: true } }
      }
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedError("Account is inactive or no longer exists");
    }

    req.user = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      jti: payload.jti,
      exp: payload.exp,
      studentId: user.student?.id,
      facultyId: user.faculty?.id
    };

    next();
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      next(err);
      return;
    }
    next(new UnauthorizedError("Invalid or expired authentication token"));
  }
}

export function authorize(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError("Authentication required"));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError(`Access restricted to: ${allowedRoles.join(", ")}`));
      return;
    }
    next();
  };
}

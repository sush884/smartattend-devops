import { Request, Response, NextFunction } from "express";
import { AttendanceStatus, MarkedVia, SessionStatus, UserRole } from "@prisma/client";
import QRCode from "qrcode";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { generateSecureToken, hashToken, verifyTokenHash } from "../utils/crypto";
import { calculateAttendanceSummary } from "../utils/attendanceMath";
import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError
} from "../utils/errors";
import { recordAuditLog } from "../services/audit.service";
import { evaluateLowAttendanceNotification } from "../services/notification.service";

export const createSessionSchema = z.object({
  subjectId: z.string().uuid(),
  title: z.string().min(2).max(150).trim(),
  durationMinutes: z.coerce.number().int().min(1).max(180).default(10)
});

export const markQrAttendanceSchema = z.object({
  sessionId: z.string().uuid(),
  token: z.string().min(16)
});

export const manualAttendanceSchema = z.object({
  sessionId: z.string().uuid(),
  studentId: z.string().uuid(),
  status: z.nativeEnum(AttendanceStatus),
  remarks: z.string().min(3, "Remarks are required for manual attendance updates").max(300).trim()
});

async function buildQrDataUrl(sessionId: string, token: string): Promise<string> {
  const qrPayload = JSON.stringify({ sessionId, token });
  return QRCode.toDataURL(qrPayload, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: "M"
  });
}

export async function createAttendanceSession(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { subjectId, title, durationMinutes } = req.body as z.infer<typeof createSessionSchema>;

    const subject = await prisma.subject.findUnique({
      where: { id: subjectId },
      include: { faculty: true }
    });
    if (!subject) throw new NotFoundError("Subject not found");

    let facultyId = subject.facultyId;
    if (req.user?.role === UserRole.FACULTY) {
      if (!req.user.facultyId || subject.facultyId !== req.user.facultyId) {
        throw new ForbiddenError("You can only create sessions for subjects assigned to you");
      }
      facultyId = req.user.facultyId;
    }

    if (!facultyId) {
      throw new AppError("Subject has no assigned faculty member", 400, "NO_FACULTY_ASSIGNED");
    }

    const rawToken = generateSecureToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000);

    const session = await prisma.attendanceSession.create({
      data: {
        subjectId: subject.id,
        facultyId,
        academicYearId: subject.academicYearId,
        title,
        tokenHash,
        expiresAt,
        status: SessionStatus.ACTIVE
      },
      include: {
        subject: { select: { id: true, code: true, name: true } },
        faculty: { include: { user: { select: { fullName: true } } } }
      }
    });

    await recordAuditLog({
      actorUserId: req.user?.id,
      action: "ATTENDANCE_SESSION_CREATED",
      entityType: "ATTENDANCE_SESSION",
      entityId: session.id,
      details: { subjectCode: subject.code, title, expiresAt: expiresAt.toISOString() },
      ipAddress: req.ip
    });

    const qrCodeDataUrl = await buildQrDataUrl(session.id, rawToken);

    res.status(201).json({
      success: true,
      data: {
        session: {
          id: session.id,
          subjectId: session.subjectId,
          facultyId: session.facultyId,
          title: session.title,
          sessionDate: session.sessionDate,
          expiresAt: session.expiresAt,
          status: session.status,
          subject: session.subject,
          faculty: session.faculty
        },
        qrPayload: JSON.stringify({ sessionId: session.id, token: rawToken }),
        token: rawToken,
        qrCodeDataUrl
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function refreshSessionQr(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id as string;
    const durationMinutes = Number(req.body?.durationMinutes ?? 10);

    const session = await prisma.attendanceSession.findUnique({ where: { id } });
    if (!session) throw new NotFoundError("Attendance session not found");

    if (req.user?.role === UserRole.FACULTY && session.facultyId !== req.user.facultyId) {
      throw new ForbiddenError("You can only refresh QR codes for your own sessions");
    }
    if (session.status === SessionStatus.CLOSED) {
      throw new AppError("Cannot refresh QR code for a closed session", 400, "SESSION_CLOSED");
    }

    const rawToken = generateSecureToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + Math.min(Math.max(durationMinutes, 1), 180) * 60 * 1000);

    const updated = await prisma.attendanceSession.update({
      where: { id },
      data: {
        tokenHash,
        expiresAt,
        status: SessionStatus.ACTIVE
      }
    });

    const qrCodeDataUrl = await buildQrDataUrl(updated.id, rawToken);

    await recordAuditLog({
      actorUserId: req.user?.id,
      action: "ATTENDANCE_QR_REFRESHED",
      entityType: "ATTENDANCE_SESSION",
      entityId: updated.id,
      ipAddress: req.ip
    });

    res.status(200).json({
      success: true,
      data: {
        sessionId: updated.id,
        expiresAt: updated.expiresAt,
        qrPayload: JSON.stringify({ sessionId: updated.id, token: rawToken }),
        token: rawToken,
        qrCodeDataUrl
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function closeAttendanceSession(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id as string;
    const session = await prisma.attendanceSession.findUnique({ where: { id } });
    if (!session) throw new NotFoundError("Attendance session not found");

    if (req.user?.role === UserRole.FACULTY && session.facultyId !== req.user.facultyId) {
      throw new ForbiddenError("You can only close your own attendance sessions");
    }

    const updated = await prisma.attendanceSession.update({
      where: { id },
      data: { status: SessionStatus.CLOSED }
    });

    await recordAuditLog({
      actorUserId: req.user?.id,
      action: "ATTENDANCE_SESSION_CLOSED",
      entityType: "ATTENDANCE_SESSION",
      entityId: updated.id,
      ipAddress: req.ip
    });

    res.status(200).json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function listAttendanceSessions(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const subjectId = req.query.subjectId as string | undefined;
    const where: Record<string, unknown> = {};
    if (subjectId) where.subjectId = subjectId;
    if (req.user?.role === UserRole.FACULTY && req.user.facultyId) {
      where.facultyId = req.user.facultyId;
    }

    const sessions = await prisma.attendanceSession.findMany({
      where,
      orderBy: { sessionDate: "desc" },
      select: {
        id: true,
        subjectId: true,
        facultyId: true,
        title: true,
        sessionDate: true,
        expiresAt: true,
        status: true,
        subject: {
          select: {
            id: true,
            code: true,
            name: true,
            _count: { select: { enrollments: true } }
          }
        },
        faculty: { include: { user: { select: { fullName: true } } } },
        _count: { select: { records: true } }
      }
    });

    const now = new Date();
    const normalized = sessions.map((s) => ({
      ...s,
      effectiveStatus:
        s.status === SessionStatus.ACTIVE && s.expiresAt < now ? SessionStatus.EXPIRED : s.status
    }));

    res.status(200).json({ success: true, data: normalized });
  } catch (err) {
    next(err);
  }
}

export async function getAttendanceSessionDetails(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = req.params.id as string;
    const session = await prisma.attendanceSession.findUnique({
      where: { id },
      select: {
        id: true,
        subjectId: true,
        facultyId: true,
        title: true,
        sessionDate: true,
        expiresAt: true,
        status: true,
        subject: {
          include: {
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
        },
        faculty: { include: { user: { select: { fullName: true } } } },
        records: {
          orderBy: { markedAt: "desc" },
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

    if (!session) throw new NotFoundError("Attendance session not found");

    if (req.user?.role === UserRole.FACULTY && session.facultyId !== req.user.facultyId) {
      throw new ForbiddenError("You can only view details of your own sessions");
    }

    const effectiveStatus =
      session.status === SessionStatus.ACTIVE && session.expiresAt < new Date()
        ? SessionStatus.EXPIRED
        : session.status;

    res.status(200).json({
      success: true,
      data: {
        ...session,
        effectiveStatus
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function markQrAttendance(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user?.studentId) {
      throw new ForbiddenError("Only authenticated students can mark QR attendance");
    }

    const { sessionId, token } = req.body as z.infer<typeof markQrAttendanceSchema>;
    const studentId = req.user.studentId;

    const record = await prisma.$transaction(async (tx) => {
      const session = await tx.attendanceSession.findUnique({
        where: { id: sessionId },
        include: { subject: { select: { id: true, code: true, name: true } } }
      });

      if (!session) {
        throw new NotFoundError("Attendance session not found");
      }

      if (session.status !== SessionStatus.ACTIVE) {
        throw new AppError("This attendance session is no longer active", 400, "SESSION_INACTIVE");
      }

      if (session.expiresAt.getTime() < Date.now()) {
        await tx.attendanceSession.update({
          where: { id: session.id },
          data: { status: SessionStatus.EXPIRED }
        });
        throw new AppError("QR token has expired", 400, "TOKEN_EXPIRED");
      }

      if (!verifyTokenHash(token, session.tokenHash)) {
        throw new AppError("Invalid QR attendance token", 400, "INVALID_QR_TOKEN");
      }

      const enrollment = await tx.enrollment.findUnique({
        where: {
          studentId_subjectId: {
            studentId,
            subjectId: session.subjectId
          }
        }
      });

      if (!enrollment) {
        throw new ForbiddenError("You are not enrolled in this subject");
      }

      const existingRecord = await tx.attendanceRecord.findUnique({
        where: {
          sessionId_studentId: {
            sessionId: session.id,
            studentId
          }
        }
      });

      if (existingRecord) {
        throw new ConflictError("Attendance has already been marked for this session");
      }

      const created = await tx.attendanceRecord.create({
        data: {
          sessionId: session.id,
          studentId,
          subjectId: session.subjectId,
          status: AttendanceStatus.PRESENT,
          markedVia: MarkedVia.QR,
          markedByUserId: req.user!.id
        },
        include: {
          subject: { select: { code: true, name: true } },
          session: { select: { id: true, title: true, sessionDate: true } }
        }
      });

      await recordAuditLog(
        {
          actorUserId: req.user!.id,
          action: "ATTENDANCE_MARKED_QR",
          entityType: "ATTENDANCE_RECORD",
          entityId: created.id,
          details: { sessionId: session.id, subjectCode: session.subject.code },
          ipAddress: req.ip
        },
        tx
      );

      return created;
    });

    await evaluateLowAttendanceNotification(studentId, record.subjectId);

    res.status(201).json({
      success: true,
      message: "Attendance marked successfully",
      data: record
    });
  } catch (err) {
    next(err);
  }
}

export async function markManualAttendance(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { sessionId, studentId, status, remarks } = req.body as z.infer<
      typeof manualAttendanceSchema
    >;

    const record = await prisma.$transaction(async (tx) => {
      const session = await tx.attendanceSession.findUnique({ where: { id: sessionId } });
      if (!session) throw new NotFoundError("Attendance session not found");

      if (req.user?.role === UserRole.FACULTY && session.facultyId !== req.user.facultyId) {
        throw new ForbiddenError("You can only manually mark attendance for your own sessions");
      }

      const enrollment = await tx.enrollment.findUnique({
        where: {
          studentId_subjectId: {
            studentId,
            subjectId: session.subjectId
          }
        }
      });

      if (!enrollment) {
        throw new AppError(
          "Student is not enrolled in this session's subject",
          400,
          "NOT_ENROLLED"
        );
      }

      const upserted = await tx.attendanceRecord.upsert({
        where: {
          sessionId_studentId: {
            sessionId: session.id,
            studentId
          }
        },
        update: {
          status,
          markedVia: MarkedVia.MANUAL,
          markedAt: new Date(),
          markedByUserId: req.user?.id,
          remarks
        },
        create: {
          sessionId: session.id,
          studentId,
          subjectId: session.subjectId,
          status,
          markedVia: MarkedVia.MANUAL,
          markedByUserId: req.user?.id,
          remarks
        },
        include: {
          student: { include: { user: { select: { fullName: true } } } },
          subject: { select: { code: true, name: true } }
        }
      });

      await recordAuditLog(
        {
          actorUserId: req.user?.id,
          action: "ATTENDANCE_MANUAL_UPDATE",
          entityType: "ATTENDANCE_RECORD",
          entityId: upserted.id,
          details: { sessionId, studentId, status, remarks },
          ipAddress: req.ip
        },
        tx
      );

      return upserted;
    });

    await evaluateLowAttendanceNotification(studentId, record.subjectId);

    res.status(200).json({
      success: true,
      message: "Manual attendance recorded with audit trail",
      data: record
    });
  } catch (err) {
    next(err);
  }
}

export async function getAttendanceHistory(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const subjectId = req.query.subjectId as string | undefined;
    const studentIdQuery = req.query.studentId as string | undefined;
    const status = req.query.status as AttendanceStatus | undefined;

    const where: Record<string, unknown> = {};
    if (subjectId) where.subjectId = subjectId;
    if (status) where.status = status;

    if (req.user?.role === UserRole.STUDENT) {
      where.studentId = req.user.studentId;
    } else if (req.user?.role === UserRole.FACULTY) {
      where.session = { facultyId: req.user.facultyId };
      if (studentIdQuery) where.studentId = studentIdQuery;
    } else if (studentIdQuery) {
      where.studentId = studentIdQuery;
    }

    const records = await prisma.attendanceRecord.findMany({
      where,
      orderBy: { markedAt: "desc" },
      take: 200,
      include: {
        student: {
          select: {
            id: true,
            rollNumber: true,
            user: { select: { fullName: true, email: true } }
          }
        },
        subject: { select: { id: true, code: true, name: true } },
        session: { select: { id: true, title: true, sessionDate: true } }
      }
    });

    res.status(200).json({ success: true, data: records });
  } catch (err) {
    next(err);
  }
}

export async function getMyAttendanceSummary(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user?.studentId) {
      throw new ForbiddenError("Only students have personal attendance summaries");
    }

    const studentId = req.user.studentId;
    const enrollments = await prisma.enrollment.findMany({
      where: { studentId },
      include: {
        subject: {
          include: {
            faculty: { include: { user: { select: { fullName: true } } } },
            _count: { select: { sessions: true } }
          }
        }
      }
    });

    const records = await prisma.attendanceRecord.findMany({
      where: { studentId }
    });

    let totalConducted = 0;
    let totalPresent = 0;
    let totalLate = 0;

    const subjects = enrollments.map((enrollment) => {
      const subject = enrollment.subject;
      const conducted = subject._count.sessions;
      const subjectRecords = records.filter((r) => r.subjectId === subject.id);
      const present = subjectRecords.filter((r) => r.status === AttendanceStatus.PRESENT).length;
      const late = subjectRecords.filter((r) => r.status === AttendanceStatus.LATE).length;

      totalConducted += conducted;
      totalPresent += present;
      totalLate += late;

      return {
        subjectId: subject.id,
        code: subject.code,
        name: subject.name,
        credits: subject.credits,
        facultyName: subject.faculty?.user.fullName ?? "Unassigned",
        ...calculateAttendanceSummary(conducted, present, late, env.LOW_ATTENDANCE_THRESHOLD)
      };
    });

    const overall = calculateAttendanceSummary(
      totalConducted,
      totalPresent,
      totalLate,
      env.LOW_ATTENDANCE_THRESHOLD
    );

    res.status(200).json({
      success: true,
      data: {
        threshold: env.LOW_ATTENDANCE_THRESHOLD,
        overall,
        subjects
      }
    });
  } catch (err) {
    next(err);
  }
}

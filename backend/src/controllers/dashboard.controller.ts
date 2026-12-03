import { Request, Response, NextFunction } from "express";
import { AttendanceStatus } from "@prisma/client";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { calculateAttendanceSummary } from "../utils/attendanceMath";
import { ForbiddenError } from "../utils/errors";

function buildMonthlyTrendBuckets(
  sessions: Array<{
    sessionDate: Date;
    expectedCount: number;
    attendedCount: number;
  }>
) {
  const now = new Date();
  const buckets = new Map<
    string,
    { month: string; sessions: number; expected: number; attended: number }
  >();

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleString("en-US", { month: "short", year: "2-digit" });
    buckets.set(key, { month: label, sessions: 0, expected: 0, attended: 0 });
  }

  for (const s of sessions) {
    const key = `${s.sessionDate.getFullYear()}-${String(s.sessionDate.getMonth() + 1).padStart(2, "0")}`;
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.sessions += 1;
      bucket.expected += s.expectedCount;
      bucket.attended += s.attendedCount;
    }
  }

  return Array.from(buckets.values()).map((b) => ({
    month: b.month,
    sessions: b.sessions,
    attended: b.attended,
    attendancePercentage:
      b.expected === 0 ? 0 : Number(((Math.min(b.attended, b.expected) / b.expected) * 100).toFixed(2))
  }));
}

export async function getAdminDashboard(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      totalStudents,
      totalFaculty,
      totalSubjects,
      totalDepartments,
      todayPresentCount,
      todaySessionsCount,
      subjects,
      sessions,
      recentRecords,
      recentAuditLogs
    ] = await Promise.all([
      prisma.student.count(),
      prisma.faculty.count(),
      prisma.subject.count(),
      prisma.department.count(),
      prisma.attendanceRecord.count({
        where: {
          markedAt: { gte: startOfToday },
          status: { in: [AttendanceStatus.PRESENT, AttendanceStatus.LATE] }
        }
      }),
      prisma.attendanceSession.count({
        where: { sessionDate: { gte: startOfToday } }
      }),
      prisma.subject.findMany({
        include: {
          _count: { select: { enrollments: true, sessions: true } },
          attendanceRecords: {
            where: { status: { in: [AttendanceStatus.PRESENT, AttendanceStatus.LATE] } },
            select: { id: true }
          }
        },
        orderBy: { code: "asc" }
      }),
      prisma.attendanceSession.findMany({
        include: {
          subject: { select: { _count: { select: { enrollments: true } } } },
          records: {
            where: { status: { in: [AttendanceStatus.PRESENT, AttendanceStatus.LATE] } },
            select: { id: true }
          }
        },
        orderBy: { sessionDate: "asc" }
      }),
      prisma.attendanceRecord.findMany({
        take: 8,
        orderBy: { markedAt: "desc" },
        include: {
          student: { select: { rollNumber: true, user: { select: { fullName: true } } } },
          subject: { select: { code: true, name: true } }
        }
      }),
      prisma.auditLog.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: { actorUser: { select: { fullName: true, role: true } } }
      })
    ]);

    let totalExpected = 0;
    let totalAttended = 0;
    const trendInputs = sessions.map((s) => {
      const expectedCount = s.subject._count.enrollments;
      const attendedCount = s.records.length;
      totalExpected += expectedCount;
      totalAttended += attendedCount;
      return { sessionDate: s.sessionDate, expectedCount, attendedCount };
    });

    const overall = calculateAttendanceSummary(
      totalExpected,
      totalAttended,
      0,
      env.LOW_ATTENDANCE_THRESHOLD
    );

    const subjectWiseAttendance = subjects.map((subj) => {
      const expected = subj._count.sessions * subj._count.enrollments;
      const attended = subj.attendanceRecords.length;
      const summary = calculateAttendanceSummary(
        expected,
        attended,
        0,
        env.LOW_ATTENDANCE_THRESHOLD
      );
      return {
        subjectId: subj.id,
        code: subj.code,
        name: subj.name,
        sessions: subj._count.sessions,
        enrolled: subj._count.enrollments,
        attendancePercentage: summary.attendancePercentage
      };
    });

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalStudents,
          totalFaculty,
          totalSubjects,
          totalDepartments,
          todayAttendance: todayPresentCount,
          todaySessions: todaySessionsCount,
          overallAttendancePercentage: overall.attendancePercentage
        },
        monthlyTrends: buildMonthlyTrendBuckets(trendInputs),
        subjectWiseAttendance,
        recentActivities: recentRecords.map((r) => ({
          id: r.id,
          type: "ATTENDANCE",
          studentName: r.student.user.fullName,
          rollNumber: r.student.rollNumber,
          subjectCode: r.subject.code,
          status: r.status,
          markedVia: r.markedVia,
          timestamp: r.markedAt
        })),
        recentAuditLogs
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function getFacultyDashboard(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user?.facultyId) {
      throw new ForbiddenError("Faculty profile required");
    }

    const facultyId = req.user.facultyId;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [subjects, sessions, recentRecords, todayAttendance] = await Promise.all([
      prisma.subject.findMany({
        where: { facultyId },
        include: {
          _count: { select: { enrollments: true, sessions: true } },
          attendanceRecords: {
            where: { status: { in: [AttendanceStatus.PRESENT, AttendanceStatus.LATE] } },
            select: { id: true }
          }
        },
        orderBy: { code: "asc" }
      }),
      prisma.attendanceSession.findMany({
        where: { facultyId },
        include: {
          subject: { select: { _count: { select: { enrollments: true } } } },
          records: {
            where: { status: { in: [AttendanceStatus.PRESENT, AttendanceStatus.LATE] } },
            select: { id: true }
          }
        },
        orderBy: { sessionDate: "asc" }
      }),
      prisma.attendanceRecord.findMany({
        where: { session: { facultyId } },
        take: 10,
        orderBy: { markedAt: "desc" },
        include: {
          student: { select: { rollNumber: true, user: { select: { fullName: true } } } },
          subject: { select: { code: true, name: true } }
        }
      }),
      prisma.attendanceRecord.count({
        where: {
          session: { facultyId },
          markedAt: { gte: startOfToday },
          status: { in: [AttendanceStatus.PRESENT, AttendanceStatus.LATE] }
        }
      })
    ]);

    const enrolledStudentsSet = new Set<string>();
    const enrollments = await prisma.enrollment.findMany({
      where: { subject: { facultyId } },
      select: { studentId: true }
    });
    enrollments.forEach((e) => enrolledStudentsSet.add(e.studentId));

    const now = new Date();
    const activeSessionsCount = sessions.filter(
      (s) => s.status === "ACTIVE" && s.expiresAt > now
    ).length;

    let totalExpected = 0;
    let totalAttended = 0;
    const trendInputs = sessions.map((s) => {
      const expectedCount = s.subject._count.enrollments;
      const attendedCount = s.records.length;
      totalExpected += expectedCount;
      totalAttended += attendedCount;
      return { sessionDate: s.sessionDate, expectedCount, attendedCount };
    });

    const overall = calculateAttendanceSummary(
      totalExpected,
      totalAttended,
      0,
      env.LOW_ATTENDANCE_THRESHOLD
    );

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalStudents: enrolledStudentsSet.size,
          assignedSubjects: subjects.length,
          activeSessions: activeSessionsCount,
          todayAttendance,
          totalSessions: sessions.length,
          overallAttendancePercentage: overall.attendancePercentage
        },
        monthlyTrends: buildMonthlyTrendBuckets(trendInputs),
        subjectWiseAttendance: subjects.map((subj) => {
          const expected = subj._count.sessions * subj._count.enrollments;
          const attended = subj.attendanceRecords.length;
          return {
            subjectId: subj.id,
            code: subj.code,
            name: subj.name,
            sessions: subj._count.sessions,
            enrolled: subj._count.enrollments,
            attendancePercentage: calculateAttendanceSummary(
              expected,
              attended,
              0,
              env.LOW_ATTENDANCE_THRESHOLD
            ).attendancePercentage
          };
        }),
        recentActivities: recentRecords.map((r) => ({
          id: r.id,
          studentName: r.student.user.fullName,
          rollNumber: r.student.rollNumber,
          subjectCode: r.subject.code,
          status: r.status,
          markedVia: r.markedVia,
          timestamp: r.markedAt
        }))
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function getStudentDashboard(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user?.studentId) {
      throw new ForbiddenError("Student profile required");
    }

    const studentId = req.user.studentId;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [enrollments, records, notifications] = await Promise.all([
      prisma.enrollment.findMany({
        where: { studentId },
        include: {
          subject: {
            include: {
              sessions: {
                select: { id: true, sessionDate: true }
              }
            }
          }
        }
      }),
      prisma.attendanceRecord.findMany({
        where: { studentId },
        orderBy: { markedAt: "desc" },
        include: {
          subject: { select: { code: true, name: true } },
          session: { select: { title: true, sessionDate: true } }
        }
      }),
      prisma.notification.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: "desc" },
        take: 10
      })
    ]);

    let totalConducted = 0;
    let totalPresent = 0;
    let totalLate = 0;
    const trendInputs: Array<{ sessionDate: Date; expectedCount: number; attendedCount: number }> = [];

    const subjectWiseAttendance = enrollments.map((e) => {
      const subj = e.subject;
      const conducted = subj.sessions.length;
      const subjRecords = records.filter((r) => r.subjectId === subj.id);
      const present = subjRecords.filter((r) => r.status === AttendanceStatus.PRESENT).length;
      const late = subjRecords.filter((r) => r.status === AttendanceStatus.LATE).length;

      totalConducted += conducted;
      totalPresent += present;
      totalLate += late;

      for (const s of subj.sessions) {
        const attended = subjRecords.some(
          (r) =>
            r.sessionId === s.id &&
            (r.status === AttendanceStatus.PRESENT || r.status === AttendanceStatus.LATE)
        )
          ? 1
          : 0;
        trendInputs.push({
          sessionDate: s.sessionDate,
          expectedCount: 1,
          attendedCount: attended
        });
      }

      const summary = calculateAttendanceSummary(
        conducted,
        present,
        late,
        env.LOW_ATTENDANCE_THRESHOLD
      );

      return {
        subjectId: subj.id,
        code: subj.code,
        name: subj.name,
        ...summary
      };
    });

    const overall = calculateAttendanceSummary(
      totalConducted,
      totalPresent,
      totalLate,
      env.LOW_ATTENDANCE_THRESHOLD
    );

    const todayAttendance = records.filter(
      (r) =>
        r.markedAt >= startOfToday &&
        (r.status === AttendanceStatus.PRESENT || r.status === AttendanceStatus.LATE)
    ).length;

    res.status(200).json({
      success: true,
      data: {
        stats: {
          enrolledSubjects: enrollments.length,
          totalClasses: overall.totalClasses,
          presentClasses: overall.presentClasses + overall.lateClasses,
          absentClasses: overall.absentClasses,
          todayAttendance,
          overallAttendancePercentage: overall.attendancePercentage,
          isLowAttendance: overall.isLowAttendance,
          threshold: env.LOW_ATTENDANCE_THRESHOLD
        },
        monthlyTrends: buildMonthlyTrendBuckets(trendInputs),
        subjectWiseAttendance,
        recentActivities: records.slice(0, 8).map((r) => ({
          id: r.id,
          subjectCode: r.subject.code,
          subjectName: r.subject.name,
          sessionTitle: r.session.title,
          status: r.status,
          markedVia: r.markedVia,
          timestamp: r.markedAt
        })),
        notifications
      }
    });
  } catch (err) {
    next(err);
  }
}

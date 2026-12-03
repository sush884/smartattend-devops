import { Request, Response, NextFunction } from "express";
import { AttendanceStatus, UserRole } from "@prisma/client";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { calculateAttendanceSummary } from "../utils/attendanceMath";
import { toCsv } from "../utils/csv";

export async function getAttendanceReports(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const type = (req.query.type as string) || "subject";
    const format = (req.query.format as string) || "json";
    const subjectId = req.query.subjectId as string | undefined;
    const departmentId = req.query.departmentId as string | undefined;
    const fromParam = req.query.from as string | undefined;
    const toParam = req.query.to as string | undefined;

    const now = new Date();
    let fromDate: Date | undefined = fromParam ? new Date(fromParam) : undefined;
    const toDate: Date | undefined = toParam ? new Date(toParam) : undefined;

    if (!fromDate && type === "daily") {
      fromDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    } else if (!fromDate && type === "weekly") {
      fromDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (!fromDate && type === "monthly") {
      fromDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    const sessionWhere: Record<string, unknown> = {};
    if (subjectId) sessionWhere.subjectId = subjectId;
    if (req.user?.role === UserRole.FACULTY && req.user.facultyId) {
      sessionWhere.facultyId = req.user.facultyId;
    }
    if (departmentId) {
      sessionWhere.subject = { departmentId };
    }
    if (fromDate || toDate) {
      sessionWhere.sessionDate = {
        ...(fromDate ? { gte: fromDate } : {}),
        ...(toDate ? { lte: toDate } : {})
      };
    }

    const sessions = await prisma.attendanceSession.findMany({
      where: sessionWhere,
      orderBy: { sessionDate: "desc" },
      include: {
        subject: {
          include: {
            department: { select: { code: true, name: true } },
            _count: { select: { enrollments: true } }
          }
        },
        faculty: { include: { user: { select: { fullName: true } } } },
        records: {
          include: {
            student: { include: { user: { select: { fullName: true, email: true } } } }
          }
        }
      }
    });

    type ReportRow = {
      key: string;
      label: string;
      secondaryLabel: string;
      totalSessions: number;
      expectedAttendances: number;
      presentCount: number;
      lateCount: number;
      absentCount: number;
      attendancePercentage: number;
    };

    let rows: ReportRow[] = [];

    if (type === "student") {
      const studentWhere: Record<string, unknown> = {};
      if (departmentId) studentWhere.departmentId = departmentId;
      if (req.user?.role === UserRole.FACULTY && req.user.facultyId) {
        studentWhere.enrollments = { some: { subject: { facultyId: req.user.facultyId } } };
      }

      const students = await prisma.student.findMany({
        where: studentWhere,
        include: {
          user: { select: { fullName: true } },
          department: { select: { code: true } },
          enrollments: { select: { subjectId: true } }
        }
      });

      rows = students.map((student) => {
        const enrolledSubjectIds = new Set(student.enrollments.map((e) => e.subjectId));
        const relevantSessions = sessions.filter((s) => enrolledSubjectIds.has(s.subjectId));
        let present = 0;
        let late = 0;
        for (const s of relevantSessions) {
          const rec = s.records.find((r) => r.studentId === student.id);
          if (rec?.status === AttendanceStatus.PRESENT) present++;
          if (rec?.status === AttendanceStatus.LATE) late++;
        }
        const summary = calculateAttendanceSummary(
          relevantSessions.length,
          present,
          late,
          env.LOW_ATTENDANCE_THRESHOLD
        );
        return {
          key: student.id,
          label: `${student.rollNumber} - ${student.user.fullName}`,
          secondaryLabel: student.department.code,
          totalSessions: relevantSessions.length,
          expectedAttendances: summary.totalClasses,
          presentCount: summary.presentClasses,
          lateCount: summary.lateClasses,
          absentCount: summary.absentClasses,
          attendancePercentage: summary.attendancePercentage
        };
      });
    } else if (type === "faculty") {
      const map = new Map<string, { label: string; secondary: string; sessions: typeof sessions }>();
      for (const s of sessions) {
        const existing = map.get(s.facultyId);
        if (existing) {
          existing.sessions.push(s);
        } else {
          map.set(s.facultyId, {
            label: s.faculty.user.fullName,
            secondary: s.subject.department.code,
            sessions: [s]
          });
        }
      }

      rows = Array.from(map.entries()).map(([key, item]) => {
        let expected = 0;
        let present = 0;
        let late = 0;
        for (const s of item.sessions) {
          expected += s.subject._count.enrollments;
          present += s.records.filter((r) => r.status === AttendanceStatus.PRESENT).length;
          late += s.records.filter((r) => r.status === AttendanceStatus.LATE).length;
        }
        const summary = calculateAttendanceSummary(
          expected,
          present,
          late,
          env.LOW_ATTENDANCE_THRESHOLD
        );
        return {
          key,
          label: item.label,
          secondaryLabel: item.secondary,
          totalSessions: item.sessions.length,
          expectedAttendances: summary.totalClasses,
          presentCount: summary.presentClasses,
          lateCount: summary.lateClasses,
          absentCount: summary.absentClasses,
          attendancePercentage: summary.attendancePercentage
        };
      });
    } else if (type === "daily" || type === "weekly" || type === "monthly") {
      const map = new Map<string, typeof sessions>();
      for (const s of sessions) {
        const d = s.sessionDate;
        const bucket =
          type === "monthly"
            ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
            : d.toISOString().slice(0, 10);
        const list = map.get(bucket) ?? [];
        list.push(s);
        map.set(bucket, list);
      }

      rows = Array.from(map.entries()).map(([bucket, list]) => {
        let expected = 0;
        let present = 0;
        let late = 0;
        for (const s of list) {
          expected += s.subject._count.enrollments;
          present += s.records.filter((r) => r.status === AttendanceStatus.PRESENT).length;
          late += s.records.filter((r) => r.status === AttendanceStatus.LATE).length;
        }
        const summary = calculateAttendanceSummary(
          expected,
          present,
          late,
          env.LOW_ATTENDANCE_THRESHOLD
        );
        return {
          key: bucket,
          label: bucket,
          secondaryLabel: `${list.length} session(s)`,
          totalSessions: list.length,
          expectedAttendances: summary.totalClasses,
          presentCount: summary.presentClasses,
          lateCount: summary.lateClasses,
          absentCount: summary.absentClasses,
          attendancePercentage: summary.attendancePercentage
        };
      });
    } else {
      // subject-wise report (default)
      const map = new Map<string, { label: string; secondary: string; sessions: typeof sessions }>();
      for (const s of sessions) {
        const existing = map.get(s.subjectId);
        if (existing) {
          existing.sessions.push(s);
        } else {
          map.set(s.subjectId, {
            label: `${s.subject.code} - ${s.subject.name}`,
            secondary: s.faculty.user.fullName,
            sessions: [s]
          });
        }
      }

      rows = Array.from(map.entries()).map(([key, item]) => {
        let expected = 0;
        let present = 0;
        let late = 0;
        for (const s of item.sessions) {
          expected += s.subject._count.enrollments;
          present += s.records.filter((r) => r.status === AttendanceStatus.PRESENT).length;
          late += s.records.filter((r) => r.status === AttendanceStatus.LATE).length;
        }
        const summary = calculateAttendanceSummary(
          expected,
          present,
          late,
          env.LOW_ATTENDANCE_THRESHOLD
        );
        return {
          key,
          label: item.label,
          secondaryLabel: item.secondary,
          totalSessions: item.sessions.length,
          expectedAttendances: summary.totalClasses,
          presentCount: summary.presentClasses,
          lateCount: summary.lateClasses,
          absentCount: summary.absentClasses,
          attendancePercentage: summary.attendancePercentage
        };
      });
    }

    if (format === "csv") {
      const csv = toCsv(
        [
          "Name",
          "Context",
          "Total Sessions",
          "Expected Attendances",
          "Present",
          "Late",
          "Absent",
          "Attendance %"
        ],
        rows.map((r) => [
          r.label,
          r.secondaryLabel,
          r.totalSessions,
          r.expectedAttendances,
          r.presentCount,
          r.lateCount,
          r.absentCount,
          r.attendancePercentage
        ])
      );

      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="smartattend-${type}-report.csv"`
      );
      res.status(200).send(csv);
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        type,
        rows
      }
    });
  } catch (err) {
    next(err);
  }
}

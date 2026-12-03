import { NotificationType, Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { calculateAttendanceSummary } from "../utils/attendanceMath";

export async function createNotification(
  params: {
    userId: string;
    title: string;
    message: string;
    type?: NotificationType;
  },
  tx?: Prisma.TransactionClient
): Promise<void> {
  const client = tx ?? prisma;
  await client.notification.create({
    data: {
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type ?? "SYSTEM"
    }
  });
}

export async function evaluateLowAttendanceNotification(
  studentId: string,
  subjectId: string
): Promise<void> {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    select: { userId: true }
  });
  const subject = await prisma.subject.findUnique({
    where: { id: subjectId },
    select: { code: true, name: true }
  });

  if (!student || !subject) return;

  const [totalSessions, attendedCount] = await Promise.all([
    prisma.attendanceSession.count({ where: { subjectId } }),
    prisma.attendanceRecord.count({
      where: {
        studentId,
        subjectId,
        status: { in: ["PRESENT", "LATE"] }
      }
    })
  ]);

  if (totalSessions < 3) return;

  const summary = calculateAttendanceSummary(
    totalSessions,
    attendedCount,
    0,
    env.LOW_ATTENDANCE_THRESHOLD
  );

  if (summary.isLowAttendance) {
    const recentWarning = await prisma.notification.findFirst({
      where: {
        userId: student.userId,
        type: "LOW_ATTENDANCE",
        title: { contains: subject.code },
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
      }
    });

    if (!recentWarning) {
      await createNotification({
        userId: student.userId,
        type: "LOW_ATTENDANCE",
        title: `Low Attendance Alert: ${subject.code}`,
        message: `Your attendance in ${subject.name} (${subject.code}) is ${summary.attendancePercentage}%, which is below the ${env.LOW_ATTENDANCE_THRESHOLD}% threshold.`
      });
    }
  }
}

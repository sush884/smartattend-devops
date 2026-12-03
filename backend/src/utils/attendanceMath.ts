export interface AttendanceSummary {
  totalClasses: number;
  presentClasses: number;
  lateClasses: number;
  absentClasses: number;
  attendancePercentage: number;
  isLowAttendance: boolean;
}

/**
 * Computes attendance metrics using the spec formula:
 * Attendance Percentage = (Classes Attended / Total Conducted Classes) * 100
 * Both PRESENT and LATE count as attended classes.
 */
export function calculateAttendanceSummary(
  totalConductedClasses: number,
  presentCount: number,
  lateCount = 0,
  lowThreshold = 75
): AttendanceSummary {
  const totalClasses = Math.max(0, totalConductedClasses);
  const attended = Math.max(0, presentCount + lateCount);
  const clampedAttended = Math.min(attended, totalClasses);
  const absentClasses = Math.max(0, totalClasses - clampedAttended);

  const attendancePercentage =
    totalClasses === 0 ? 0 : Number(((clampedAttended / totalClasses) * 100).toFixed(2));

  return {
    totalClasses,
    presentClasses: presentCount,
    lateClasses: lateCount,
    absentClasses,
    attendancePercentage,
    isLowAttendance: totalClasses > 0 && attendancePercentage < lowThreshold
  };
}

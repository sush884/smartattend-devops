import { calculateAttendanceSummary } from "../src/utils/attendanceMath";

describe("Attendance Percentage Calculation", () => {
  test("returns 0% and no low warning when 0 classes have been conducted", () => {
    const result = calculateAttendanceSummary(0, 0, 0, 75);
    expect(result.totalClasses).toBe(0);
    expect(result.presentClasses).toBe(0);
    expect(result.absentClasses).toBe(0);
    expect(result.attendancePercentage).toBe(0);
    expect(result.isLowAttendance).toBe(false);
  });

  test("calculates exact attendance percentage and absent count", () => {
    const result = calculateAttendanceSummary(20, 15, 0, 75);
    expect(result.totalClasses).toBe(20);
    expect(result.presentClasses).toBe(15);
    expect(result.absentClasses).toBe(5);
    expect(result.attendancePercentage).toBe(75);
    expect(result.isLowAttendance).toBe(false);
  });

  test("counts LATE status toward attended classes and flags low attendance below threshold", () => {
    const result = calculateAttendanceSummary(10, 5, 2, 75);
    expect(result.presentClasses).toBe(5);
    expect(result.lateClasses).toBe(2);
    expect(result.absentClasses).toBe(3);
    expect(result.attendancePercentage).toBe(70);
    expect(result.isLowAttendance).toBe(true);
  });

  test("rounds to 2 decimal places accurately", () => {
    const result = calculateAttendanceSummary(3, 2, 0, 75);
    expect(result.attendancePercentage).toBe(66.67);
    expect(result.isLowAttendance).toBe(true);
  });
});

import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Percent,
  ScanLine,
  XCircle
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatCard } from "../../components/StatCard";
import { AttendanceCharts } from "../../components/AttendanceCharts";
import { StatusBadge } from "../../components/StatusBadge";
import { api, getErrorMessage } from "../../services/api";
import { MonthlyTrendPoint, SubjectAttendanceMetric } from "../../types";

interface StudentDashboardData {
  stats: {
    enrolledSubjects: number;
    totalClasses: number;
    presentClasses: number;
    absentClasses: number;
    todayAttendance: number;
    overallAttendancePercentage: number;
    isLowAttendance: boolean;
    threshold: number;
  };
  monthlyTrends: MonthlyTrendPoint[];
  subjectWiseAttendance: SubjectAttendanceMetric[];
  recentActivities: Array<{
    id: string;
    subjectCode: string;
    subjectName: string;
    sessionTitle: string;
    status: string;
    markedVia: string;
    timestamp: string;
  }>;
}

export function StudentDashboard() {
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/student/dashboard")
      .then((res) => setData(res.data.data))
      .catch((err) => setError(getErrorMessage(err, "Failed to load student dashboard")))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Student Dashboard">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Track your enrolled courses, scan live QR codes, and monitor attendance thresholds.
        </p>
        <Link
          to="/student/scan"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-blue-500/20"
        >
          <ScanLine className="h-4 w-4" />
          <span>Scan Attendance QR</span>
        </Link>
      </div>

      {loading && <p className="text-sm text-slate-500">Loading your attendance data...</p>}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {error}
        </div>
      )}

      {data && (
        <>
          {data.stats.isLowAttendance && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center gap-3 text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <div className="text-sm">
                <span className="font-bold">Low Attendance Warning:</span> Your overall attendance is{" "}
                <span className="font-bold">{data.stats.overallAttendancePercentage}%</span>, below
                the required <span className="font-bold">{data.stats.threshold}%</span> threshold.
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
            <StatCard
              title="Enrolled Subjects"
              value={data.stats.enrolledSubjects}
              subtitle="Active courses"
              icon={<BookOpen className="h-5 w-5" />}
              accent="blue"
            />
            <StatCard
              title="Present Classes"
              value={data.stats.presentClasses}
              subtitle={`Out of ${data.stats.totalClasses} conducted`}
              icon={<CheckCircle2 className="h-5 w-5" />}
              accent="emerald"
            />
            <StatCard
              title="Absent Classes"
              value={data.stats.absentClasses}
              subtitle="Missed sessions"
              icon={<XCircle className="h-5 w-5" />}
              accent="rose"
            />
            <StatCard
              title="Today's Check-ins"
              value={data.stats.todayAttendance}
              subtitle="Marked today"
              icon={<CalendarCheck className="h-5 w-5" />}
              accent="amber"
            />
            <StatCard
              title="Overall Attendance"
              value={`${data.stats.overallAttendancePercentage}%`}
              subtitle={`Target >= ${data.stats.threshold}%`}
              icon={<Percent className="h-5 w-5" />}
              accent="violet"
            />
          </div>

          <AttendanceCharts
            monthlyTrends={data.monthlyTrends}
            subjectWiseAttendance={data.subjectWiseAttendance}
          />

          <div className="card-surface p-6">
            <h3 className="text-base font-semibold mb-4">Recent Attendance Activity</h3>
            {data.recentActivities.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No attendance records yet. Scan an active session QR code to mark attendance.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 pr-4">Subject</th>
                      <th className="py-3 pr-4">Session</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 pr-4">Via</th>
                      <th className="py-3">Marked At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.recentActivities.map((act) => (
                      <tr key={act.id}>
                        <td className="py-3 pr-4 font-semibold text-blue-600">
                          {act.subjectCode}
                        </td>
                        <td className="py-3 pr-4">{act.sessionTitle}</td>
                        <td className="py-3 pr-4">
                          <StatusBadge value={act.status} />
                        </td>
                        <td className="py-3 pr-4">
                          <StatusBadge value={act.markedVia} />
                        </td>
                        <td className="py-3 text-xs text-slate-500">
                          {new Date(act.timestamp).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </DashboardLayout>
  );
}

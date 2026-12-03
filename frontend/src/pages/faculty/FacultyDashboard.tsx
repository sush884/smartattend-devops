import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CalendarCheck, Percent, QrCode, Radio, Users } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatCard } from "../../components/StatCard";
import { AttendanceCharts } from "../../components/AttendanceCharts";
import { StatusBadge } from "../../components/StatusBadge";
import { api, getErrorMessage } from "../../services/api";
import { MonthlyTrendPoint, SubjectAttendanceMetric } from "../../types";

interface FacultyDashboardData {
  stats: {
    totalStudents: number;
    assignedSubjects: number;
    activeSessions: number;
    todayAttendance: number;
    totalSessions: number;
    overallAttendancePercentage: number;
  };
  monthlyTrends: MonthlyTrendPoint[];
  subjectWiseAttendance: SubjectAttendanceMetric[];
  recentActivities: Array<{
    id: string;
    studentName: string;
    rollNumber: string;
    subjectCode: string;
    status: string;
    markedVia: string;
    timestamp: string;
  }>;
}

export function FacultyDashboard() {
  const [data, setData] = useState<FacultyDashboardData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/faculty/dashboard")
      .then((res) => setData(res.data.data))
      .catch((err) => setError(getErrorMessage(err, "Failed to load faculty dashboard")))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Faculty Dashboard">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Manage assigned subjects, launch timed QR attendance sessions, and review student logs.
        </p>
        <Link
          to="/faculty/sessions/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-blue-500/20"
        >
          <QrCode className="h-4 w-4" />
          <span>Start QR Session</span>
        </Link>
      </div>

      {loading && <p className="text-sm text-slate-500">Loading faculty metrics...</p>}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {error}
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
            <StatCard
              title="Enrolled Students"
              value={data.stats.totalStudents}
              subtitle="Across your subjects"
              icon={<Users className="h-5 w-5" />}
              accent="blue"
            />
            <StatCard
              title="My Subjects"
              value={data.stats.assignedSubjects}
              subtitle="Assigned courses"
              icon={<BookOpen className="h-5 w-5" />}
              accent="violet"
            />
            <StatCard
              title="Active QR Sessions"
              value={data.stats.activeSessions}
              subtitle={`${data.stats.totalSessions} total conducted`}
              icon={<Radio className="h-5 w-5" />}
              accent="emerald"
            />
            <StatCard
              title="Today's Attendance"
              value={data.stats.todayAttendance}
              subtitle="Check-ins today"
              icon={<CalendarCheck className="h-5 w-5" />}
              accent="amber"
            />
            <StatCard
              title="Overall Attendance"
              value={`${data.stats.overallAttendancePercentage}%`}
              subtitle="Across conducted sessions"
              icon={<Percent className="h-5 w-5" />}
              accent="blue"
            />
          </div>

          <AttendanceCharts
            monthlyTrends={data.monthlyTrends}
            subjectWiseAttendance={data.subjectWiseAttendance}
          />

          <div className="card-surface p-6">
            <h3 className="text-base font-semibold mb-4">Recent Student Check-ins</h3>
            {data.recentActivities.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No check-ins recorded yet. Start an attendance session to generate a QR code.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 pr-4">Student</th>
                      <th className="py-3 pr-4">Roll No</th>
                      <th className="py-3 pr-4">Subject</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 pr-4">Method</th>
                      <th className="py-3">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {data.recentActivities.map((act) => (
                      <tr key={act.id}>
                        <td className="py-3 pr-4 font-medium">{act.studentName}</td>
                        <td className="py-3 pr-4 text-slate-500">{act.rollNumber}</td>
                        <td className="py-3 pr-4 font-semibold text-blue-600">{act.subjectCode}</td>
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

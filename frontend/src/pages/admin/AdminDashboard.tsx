import { useEffect, useState } from "react";
import {
  Activity,
  BookOpen,
  CalendarCheck,
  GraduationCap,
  Percent,
  Users
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatCard } from "../../components/StatCard";
import { AttendanceCharts } from "../../components/AttendanceCharts";
import { StatusBadge } from "../../components/StatusBadge";
import { api, getErrorMessage } from "../../services/api";
import { MonthlyTrendPoint, SubjectAttendanceMetric } from "../../types";

interface AdminDashboardData {
  stats: {
    totalStudents: number;
    totalFaculty: number;
    totalSubjects: number;
    totalDepartments: number;
    todayAttendance: number;
    todaySessions: number;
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

export function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/admin/dashboard")
      .then((res) => setData(res.data.data))
      .catch((err) => setError(getErrorMessage(err, "Failed to load admin dashboard")))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Admin Overview">
      {loading && <p className="text-sm text-slate-500">Loading institution metrics...</p>}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {error}
        </div>
      )}
      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
            <StatCard
              title="Total Students"
              value={data.stats.totalStudents}
              subtitle={`${data.stats.totalDepartments} departments`}
              icon={<GraduationCap className="h-5 w-5" />}
              accent="blue"
            />
            <StatCard
              title="Total Faculty"
              value={data.stats.totalFaculty}
              subtitle="Active instructors"
              icon={<Users className="h-5 w-5" />}
              accent="violet"
            />
            <StatCard
              title="Total Subjects"
              value={data.stats.totalSubjects}
              subtitle="Academic catalog"
              icon={<BookOpen className="h-5 w-5" />}
              accent="amber"
            />
            <StatCard
              title="Today's Attendance"
              value={data.stats.todayAttendance}
              subtitle={`${data.stats.todaySessions} sessions today`}
              icon={<CalendarCheck className="h-5 w-5" />}
              accent="emerald"
            />
            <StatCard
              title="Overall Attendance"
              value={`${data.stats.overallAttendancePercentage}%`}
              subtitle="Across all sessions"
              icon={<Percent className="h-5 w-5" />}
              accent="blue"
            />
          </div>

          <AttendanceCharts
            monthlyTrends={data.monthlyTrends}
            subjectWiseAttendance={data.subjectWiseAttendance}
          />

          <div className="card-surface p-6">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="h-5 w-5 text-blue-600" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent Attendance Activity
              </h3>
            </div>
            {data.recentActivities.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                No attendance submissions recorded yet.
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
                      <th className="py-3">Timestamp</th>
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

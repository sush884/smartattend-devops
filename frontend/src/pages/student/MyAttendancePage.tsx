import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { api, getErrorMessage } from "../../services/api";

interface SummaryResponse {
  threshold: number;
  overall: {
    totalClasses: number;
    presentClasses: number;
    lateClasses: number;
    absentClasses: number;
    attendancePercentage: number;
    isLowAttendance: boolean;
  };
  subjects: Array<{
    subjectId: string;
    code: string;
    name: string;
    credits: number;
    facultyName: string;
    totalClasses: number;
    presentClasses: number;
    lateClasses: number;
    absentClasses: number;
    attendancePercentage: number;
    isLowAttendance: boolean;
  }>;
}

export function MyAttendancePage() {
  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/attendance/my-summary")
      .then((res) => setSummary(res.data.data))
      .catch((err) => setError(getErrorMessage(err, "Failed to load attendance summary")))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="My Attendance Summary">
      {loading && <p className="text-sm text-slate-500">Loading attendance summary...</p>}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {error}
        </div>
      )}

      {summary && (
        <>
          <div className="card-surface p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Overall Attendance Rate
              </p>
              <div className="flex items-baseline gap-3">
                <span className="text-4xl font-extrabold text-slate-900 dark:text-white">
                  {summary.overall.attendancePercentage}%
                </span>
                <span className="text-sm text-slate-500">
                  ({summary.overall.presentClasses + summary.overall.lateClasses} /{" "}
                  {summary.overall.totalClasses} classes)
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {summary.overall.isLowAttendance ? (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Below {summary.threshold}% minimum</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Good Standing (&gt;= {summary.threshold}%)</span>
                </span>
              )}
            </div>
          </div>

          <div className="card-surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Subject</th>
                    <th className="px-5 py-3.5">Instructor</th>
                    <th className="px-5 py-3.5">Total</th>
                    <th className="px-5 py-3.5">Present</th>
                    <th className="px-5 py-3.5">Absent</th>
                    <th className="px-5 py-3.5">Percentage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {summary.subjects.map((s) => (
                    <tr key={s.subjectId}>
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-blue-600">{s.code}</div>
                        <div className="text-xs text-slate-500">{s.name}</div>
                      </td>
                      <td className="px-5 py-3.5">{s.facultyName}</td>
                      <td className="px-5 py-3.5">{s.totalClasses}</td>
                      <td className="px-5 py-3.5 text-emerald-600 font-semibold">
                        {s.presentClasses + s.lateClasses}
                      </td>
                      <td className="px-5 py-3.5 text-rose-600 font-semibold">
                        {s.absentClasses}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`font-bold ${
                            s.isLowAttendance ? "text-amber-600" : "text-emerald-600"
                          }`}
                        >
                          {s.attendancePercentage}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}

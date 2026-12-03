import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { api, getErrorMessage } from "../../services/api";
import { ReportRow, Subject } from "../../types";

const REPORT_TYPES = [
  { value: "subject", label: "Subject-wise" },
  { value: "student", label: "Student-wise" },
  { value: "faculty", label: "Faculty-wise" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" }
];

export function ReportsPage() {
  const [type, setType] = useState("subject");
  const [subjectId, setSubjectId] = useState("");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/subjects")
      .then((res) => setSubjects(res.data.data))
      .catch(() => setSubjects([]));
  }, []);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/attendance/reports", {
        params: { type, ...(subjectId ? { subjectId } : {}) }
      });
      setRows(res.data.data.rows ?? []);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load reports"));
    } finally {
      setLoading(false);
    }
  }, [type, subjectId]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleExportCsv = async () => {
    try {
      const res = await api.get("/attendance/reports", {
        params: { type, format: "csv", ...(subjectId ? { subjectId } : {}) },
        responseType: "blob"
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `smartattend-${type}-report.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err, "CSV export failed"));
    }
  };

  return (
    <DashboardLayout title="Attendance Reports & CSV Export">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium"
          >
            {REPORT_TYPES.map((rt) => (
              <option key={rt.value} value={rt.value}>
                {rt.label} Report
              </option>
            ))}
          </select>

          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-blue-500/20"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {error}
        </div>
      )}

      {rows.length > 0 && (
        <div className="card-surface p-6">
          <h3 className="text-sm font-semibold mb-4">Attendance Percentage Breakdown</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows.slice(0, 12)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip />
                <Bar
                  dataKey="attendancePercentage"
                  name="Attendance %"
                  fill="#2563eb"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="card-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Entity</th>
                <th className="px-5 py-3.5">Context</th>
                <th className="px-5 py-3.5">Sessions</th>
                <th className="px-5 py-3.5">Present</th>
                <th className="px-5 py-3.5">Late</th>
                <th className="px-5 py-3.5">Absent</th>
                <th className="px-5 py-3.5">Percentage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                    Generating report...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-500">
                    No attendance sessions match the selected filters yet.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.key}>
                    <td className="px-5 py-3.5 font-medium">{r.label}</td>
                    <td className="px-5 py-3.5 text-slate-500">{r.secondaryLabel}</td>
                    <td className="px-5 py-3.5">{r.totalSessions}</td>
                    <td className="px-5 py-3.5 text-emerald-600 font-semibold">{r.presentCount}</td>
                    <td className="px-5 py-3.5 text-amber-600 font-semibold">{r.lateCount}</td>
                    <td className="px-5 py-3.5 text-rose-600 font-semibold">{r.absentCount}</td>
                    <td className="px-5 py-3.5 font-bold">{r.attendancePercentage}%</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}

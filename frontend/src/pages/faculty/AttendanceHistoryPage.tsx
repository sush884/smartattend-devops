import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Eye } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { api, getErrorMessage } from "../../services/api";
import { AttendanceSessionItem } from "../../types";

export function AttendanceHistoryPage() {
  const [sessions, setSessions] = useState<AttendanceSessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/attendance/sessions")
      .then((res) => setSessions(res.data.data))
      .catch((err) => setError(getErrorMessage(err, "Failed to load sessions")))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Attendance Session History">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {error}
        </div>
      )}

      <div className="card-surface overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Date</th>
                <th className="px-5 py-3.5">Subject</th>
                <th className="px-5 py-3.5">Session Title</th>
                <th className="px-5 py-3.5">Marked</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    Loading session history...
                  </td>
                </tr>
              ) : sessions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    No attendance sessions created yet.
                  </td>
                </tr>
              ) : (
                sessions.map((s) => (
                  <tr key={s.id}>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {new Date(s.sessionDate).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-blue-600">{s.subject.code}</td>
                    <td className="px-5 py-3.5 font-medium">{s.title}</td>
                    <td className="px-5 py-3.5">
                      {s._count?.records ?? 0} / {s.subject._count?.enrollments ?? 0}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge value={s.effectiveStatus ?? s.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        to={`/faculty/sessions/${s.id}/qr`}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Manage</span>
                      </Link>
                    </td>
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

import { useEffect, useState } from "react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { api, getErrorMessage } from "../../services/api";
import { AttendanceRecordItem } from "../../types";

export function StudentHistoryPage() {
  const [records, setRecords] = useState<AttendanceRecordItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    api
      .get("/attendance/history", { params: statusFilter ? { status: statusFilter } : {} })
      .then((res) => setRecords(res.data.data))
      .catch((err) => setError(getErrorMessage(err, "Failed to load attendance history")))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  return (
    <DashboardLayout title="My Attendance History">
      <div className="flex justify-between items-center">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="PRESENT">Present</option>
          <option value="LATE">Late</option>
          <option value="ABSENT">Absent</option>
        </select>
        <span className="text-xs text-slate-500">{records.length} record(s)</span>
      </div>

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
                <th className="px-5 py-3.5">Date & Time</th>
                <th className="px-5 py-3.5">Subject</th>
                <th className="px-5 py-3.5">Session</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Method</th>
                <th className="px-5 py-3.5">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    Loading history...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    No attendance records found.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id}>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {new Date(r.markedAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-blue-600">{r.subject?.code}</td>
                    <td className="px-5 py-3.5">{r.session?.title}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge value={r.status} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge value={r.markedVia} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">{r.remarks || "—"}</td>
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

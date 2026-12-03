import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { CheckCircle2, Clock, Copy, Lock, RefreshCw, UserCheck } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatusBadge } from "../../components/StatusBadge";
import { Modal } from "../../components/Modal";
import { api, getErrorMessage } from "../../services/api";
import { AttendanceRecordItem, AttendanceStatus } from "../../types";

interface SessionDetail {
  id: string;
  title: string;
  sessionDate: string;
  expiresAt: string;
  status: string;
  effectiveStatus: string;
  subject: {
    id: string;
    code: string;
    name: string;
    enrollments: Array<{
      student: {
        id: string;
        rollNumber: string;
        user: { fullName: string; email: string };
      };
    }>;
  };
  records: AttendanceRecordItem[];
}

export function QrDisplayPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navState = (location.state ?? {}) as {
    qrCodeDataUrl?: string;
    qrPayload?: string;
    token?: string;
  };

  const [session, setSession] = useState<SessionDetail | null>(null);
  const [qrImage, setQrImage] = useState<string>(navState.qrCodeDataUrl ?? "");
  const [qrPayload, setQrPayload] = useState<string>(navState.qrPayload ?? "");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [nowMs, setNowMs] = useState(Date.now());

  const [manualStudentId, setManualStudentId] = useState<string | null>(null);
  const [manualStatus, setManualStatus] = useState<AttendanceStatus>("PRESENT");
  const [manualRemarks, setManualRemarks] = useState("");

  const fetchDetails = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.get(`/attendance/sessions/${id}`);
      setSession(res.data.data);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load session"));
    }
  }, [id]);

  useEffect(() => {
    void fetchDetails();
    const poll = setInterval(() => void fetchDetails(), 5000);
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [fetchDetails]);

  const handleRefreshQr = async () => {
    if (!id) return;
    try {
      const res = await api.post(`/attendance/sessions/${id}/refresh-qr`, {
        durationMinutes: 10
      });
      setQrImage(res.data.data.qrCodeDataUrl);
      setQrPayload(res.data.data.qrPayload);
      await fetchDetails();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to refresh QR code"));
    }
  };

  const handleCloseSession = async () => {
    if (!id) return;
    try {
      await api.patch(`/attendance/sessions/${id}/close`);
      await fetchDetails();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to close session"));
    }
  };

  const handleCopyPayload = async () => {
    if (!qrPayload) return;
    await navigator.clipboard.writeText(qrPayload);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !manualStudentId) return;
    try {
      await api.post("/attendance/manual", {
        sessionId: id,
        studentId: manualStudentId,
        status: manualStatus,
        remarks: manualRemarks
      });
      setManualStudentId(null);
      setManualRemarks("");
      await fetchDetails();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to record manual attendance"));
    }
  };

  const remainingSeconds = session
    ? Math.max(0, Math.floor((new Date(session.expiresAt).getTime() - nowMs) / 1000))
    : 0;

  const enrolledList = session?.subject.enrollments ?? [];
  const recordByStudent = new Map(session?.records.map((r) => [r.studentId, r]) ?? []);

  return (
    <DashboardLayout title="Live QR Attendance Session">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {error}
        </div>
      )}

      {session && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="card-surface p-6 space-y-5 text-center">
            <div className="space-y-1">
              <div className="flex items-center justify-center gap-2">
                <span className="text-xs font-bold text-blue-600">{session.subject.code}</span>
                <StatusBadge value={session.effectiveStatus} />
              </div>
              <h2 className="text-lg font-bold">{session.title}</h2>
              <p className="text-xs text-slate-500">{session.subject.name}</p>
            </div>

            {qrImage ? (
              <div className="bg-white p-4 rounded-2xl border border-slate-200 inline-block mx-auto shadow-sm">
                <img src={qrImage} alt="Attendance QR Code" className="w-56 h-56 mx-auto" />
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-500">
                Click "Rotate / Generate QR" to issue a fresh active QR code for this session.
              </div>
            )}

            <div className="flex items-center justify-center gap-2 text-sm font-semibold">
              <Clock className="h-4 w-4 text-blue-600" />
              <span>
                {session.effectiveStatus === "ACTIVE"
                  ? `Expires in ${Math.floor(remainingSeconds / 60)}m ${remainingSeconds % 60}s`
                  : "Session Closed / Expired"}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 justify-center">
              {session.effectiveStatus !== "CLOSED" && (
                <>
                  <button
                    type="button"
                    onClick={handleRefreshQr}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Rotate / Generate QR</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseSession}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Close Session</span>
                  </button>
                </>
              )}
              {qrPayload && (
                <button
                  type="button"
                  onClick={handleCopyPayload}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{copied ? "Copied Token!" : "Copy QR Payload"}</span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 card-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-emerald-600" />
                  <span>
                    Enrolled Students ({session.records.length}/{enrolledList.length} marked)
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  Live updates every 5 seconds • Manual overrides create an audit log
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 pr-4">Roll No</th>
                    <th className="py-3 pr-4">Student</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Via</th>
                    <th className="py-3 text-right">Manual Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {enrolledList.map(({ student }) => {
                    const rec = recordByStudent.get(student.id);
                    return (
                      <tr key={student.id}>
                        <td className="py-3 pr-4 font-semibold text-blue-600">
                          {student.rollNumber}
                        </td>
                        <td className="py-3 pr-4">
                          <div className="font-medium">{student.user.fullName}</div>
                          <div className="text-xs text-slate-500">{student.user.email}</div>
                        </td>
                        <td className="py-3 pr-4">
                          {rec ? (
                            <StatusBadge value={rec.status} />
                          ) : (
                            <span className="text-xs text-slate-400">Pending</span>
                          )}
                        </td>
                        <td className="py-3 pr-4">
                          {rec ? <StatusBadge value={rec.markedVia} /> : "—"}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setManualStudentId(student.id);
                              setManualStatus(rec?.status ?? "PRESENT");
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Mark / Correct</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(manualStudentId)}
        title="Manual Attendance Override (Audited)"
        onClose={() => setManualStudentId(null)}
      >
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Attendance Status</label>
            <select
              value={manualStatus}
              onChange={(e) => setManualStatus(e.target.value as AttendanceStatus)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="PRESENT">PRESENT</option>
              <option value="LATE">LATE</option>
              <option value="ABSENT">ABSENT</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Reason / Audit Note (Required)
            </label>
            <textarea
              required
              minLength={3}
              rows={3}
              value={manualRemarks}
              onChange={(e) => setManualRemarks(e.target.value)}
              placeholder="e.g. Student verified present in class; device camera malfunction."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setManualStudentId(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold"
            >
              Save Audited Update
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}

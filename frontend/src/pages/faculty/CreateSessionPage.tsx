import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { QrCode, ShieldAlert } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { api, getErrorMessage } from "../../services/api";
import { Subject } from "../../types";

export function CreateSessionPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState(searchParams.get("subjectId") ?? "");
  const [title, setTitle] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get("/subjects")
      .then((res) => {
        const list = res.data.data as Subject[];
        setSubjects(list);
        if (!subjectId && list.length > 0) {
          setSubjectId(list[0].id);
        }
      })
      .catch((err) => setError(getErrorMessage(err, "Failed to load assigned subjects")));
  }, [subjectId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.post("/attendance/sessions", {
        subjectId,
        title,
        durationMinutes: Number(durationMinutes)
      });
      const created = res.data.data;
      navigate(`/faculty/sessions/${created.session.id}/qr`, {
        state: {
          qrCodeDataUrl: created.qrCodeDataUrl,
          qrPayload: created.qrPayload,
          token: created.token
        }
      });
    } catch (err) {
      setError(getErrorMessage(err, "Could not start attendance session"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="Create Attendance Session">
      <div className="max-w-xl mx-auto card-surface p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center">
            <QrCode className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Launch QR Attendance Session</h2>
            <p className="text-xs text-slate-500">
              Generates a cryptographically random token stored as a SHA-256 hash
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
              Subject
            </label>
            <select
              required
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.name} ({s._count?.enrollments ?? 0} enrolled)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
              Session Title / Topic
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Lecture 12 - Container Orchestration"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5">
              QR Expiration Window (Minutes)
            </label>
            <input
              type="number"
              min={1}
              max={180}
              required
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              Security note: QR scanning confirms possession of an active session token. Use short
              expiration windows and classroom verification rather than relying on QR codes alone.
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting || subjects.length === 0}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-lg shadow-blue-500/20 disabled:opacity-50"
          >
            {submitting ? "Generating QR Session..." : "Generate Live QR Code"}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}

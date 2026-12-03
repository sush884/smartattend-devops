import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, QrCode, Users } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { api, getErrorMessage } from "../../services/api";
import { Subject } from "../../types";

export function MySubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/subjects")
      .then((res) => setSubjects(res.data.data))
      .catch((err) => setError(getErrorMessage(err, "Failed to load subjects")))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="My Assigned Subjects">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Loading subjects...</p>
      ) : subjects.length === 0 ? (
        <div className="card-surface p-8 text-center text-sm text-slate-500">
          No subjects are currently assigned to your faculty profile.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {subjects.map((subj) => (
            <div key={subj.id} className="card-surface p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-bold">
                    {subj.code}
                  </span>
                  <span className="text-xs text-slate-500">
                    Sem {subj.semester} • {subj.credits} Cr
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{subj.name}</h3>
                <p className="text-xs text-slate-500">{subj.department?.name}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {subj._count?.enrollments ?? 0} enrolled
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" />
                    {subj._count?.sessions ?? 0} sessions
                  </span>
                </div>

                <Link
                  to={`/faculty/sessions/new?subjectId=${subj.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  <span>New Session</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

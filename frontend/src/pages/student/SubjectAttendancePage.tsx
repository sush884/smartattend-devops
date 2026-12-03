import { useEffect, useState } from "react";
import { AlertTriangle, BookOpen } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { api, getErrorMessage } from "../../services/api";

interface SubjectCardData {
  subjectId: string;
  code: string;
  name: string;
  facultyName: string;
  totalClasses: number;
  presentClasses: number;
  lateClasses: number;
  absentClasses: number;
  attendancePercentage: number;
  isLowAttendance: boolean;
}

export function SubjectAttendancePage() {
  const [subjects, setSubjects] = useState<SubjectCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/attendance/my-summary")
      .then((res) => setSubjects(res.data.data.subjects ?? []))
      .catch((err) => setError(getErrorMessage(err, "Failed to load subject-wise attendance")))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Subject-wise Attendance">
      {loading && <p className="text-sm text-slate-500">Loading subject breakdown...</p>}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {subjects.map((s) => (
          <div key={s.subjectId} className="card-surface p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold text-blue-600">{s.code}</span>
                <h3 className="font-bold text-slate-900 dark:text-white">{s.name}</h3>
                <p className="text-xs text-slate-500">{s.facultyName}</p>
              </div>
              <BookOpen className="h-5 w-5 text-violet-600 shrink-0" />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span>Progress</span>
                <span>{s.attendancePercentage}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    s.isLowAttendance
                      ? "bg-amber-500"
                      : "bg-gradient-to-r from-blue-600 to-violet-600"
                  }`}
                  style={{ width: `${Math.min(100, s.attendancePercentage)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-slate-400">Total</p>
                <p className="font-bold">{s.totalClasses}</p>
              </div>
              <div>
                <p className="text-slate-400">Attended</p>
                <p className="font-bold text-emerald-600">{s.presentClasses + s.lateClasses}</p>
              </div>
              <div>
                <p className="text-slate-400">Absent</p>
                <p className="font-bold text-rose-600">{s.absentClasses}</p>
              </div>
            </div>

            {s.isLowAttendance && (
              <div className="flex items-center gap-1.5 text-xs text-amber-600 font-medium">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Low attendance warning</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}

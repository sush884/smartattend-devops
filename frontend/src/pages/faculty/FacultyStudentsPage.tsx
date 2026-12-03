import { useEffect, useState } from "react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { api, getErrorMessage } from "../../services/api";
import { StudentProfile, Subject } from "../../types";

export function FacultyStudentsPage() {
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/subjects")
      .then((res) => setSubjects(res.data.data))
      .catch(() => setSubjects([]));
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .get("/students", { params: subjectId ? { subjectId } : {} })
      .then((res) => setStudents(res.data.data))
      .catch((err) => setError(getErrorMessage(err, "Failed to load enrolled students")))
      .finally(() => setLoading(false));
  }, [subjectId]);

  return (
    <DashboardLayout title="Enrolled Students">
      <div className="flex items-center justify-between gap-4">
        <select
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        >
          <option value="">All My Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} — {s.name}
            </option>
          ))}
        </select>
        <span className="text-xs text-slate-500">{students.length} student(s)</span>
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
                <th className="px-5 py-3.5">Roll Number</th>
                <th className="px-5 py-3.5">Name</th>
                <th className="px-5 py-3.5">Email</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Semester</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    Loading enrolled students...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    No enrolled students found.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id}>
                    <td className="px-5 py-3.5 font-semibold text-blue-600">{s.rollNumber}</td>
                    <td className="px-5 py-3.5 font-medium">{s.user?.fullName}</td>
                    <td className="px-5 py-3.5 text-slate-500">{s.user?.email}</td>
                    <td className="px-5 py-3.5">{s.department?.code}</td>
                    <td className="px-5 py-3.5">Sem {s.semester}</td>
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

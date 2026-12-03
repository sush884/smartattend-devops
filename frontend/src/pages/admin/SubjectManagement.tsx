import React, { useEffect, useState } from "react";
import { Plus, Trash2, UserPlus } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { Modal } from "../../components/Modal";
import { api, getErrorMessage } from "../../services/api";
import { AcademicYear, Department, FacultyProfile, StudentProfile, Subject } from "../../types";

export function SubjectManagement() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [faculty, setFaculty] = useState<FacultyProfile[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [error, setError] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [enrollSubject, setEnrollSubject] = useState<Subject | null>(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  const [form, setForm] = useState({
    code: "",
    name: "",
    credits: 3,
    semester: 1,
    departmentId: "",
    facultyId: "",
    academicYearId: ""
  });

  const loadData = async () => {
    try {
      const [sRes, dRes, fRes, yRes, stRes] = await Promise.all([
        api.get("/subjects"),
        api.get("/departments"),
        api.get("/faculty"),
        api.get("/academic-years"),
        api.get("/students")
      ]);
      setSubjects(sRes.data.data);
      setDepartments(dRes.data.data);
      setFaculty(fRes.data.data);
      setYears(yRes.data.data);
      setStudents(stRes.data.data);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load subjects"));
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const openCreate = () => {
    setForm({
      code: "",
      name: "",
      credits: 3,
      semester: 1,
      departmentId: departments[0]?.id ?? "",
      facultyId: faculty[0]?.id ?? "",
      academicYearId: years[0]?.id ?? ""
    });
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/subjects", {
        ...form,
        credits: Number(form.credits),
        semester: Number(form.semester),
        facultyId: form.facultyId || null,
        academicYearId: form.academicYearId || null
      });
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create subject"));
    }
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollSubject || selectedStudentIds.length === 0) return;
    try {
      await api.post("/enrollments", {
        subjectId: enrollSubject.id,
        studentIds: selectedStudentIds
      });
      setEnrollSubject(null);
      setSelectedStudentIds([]);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to enroll students"));
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this subject and its sessions?")) return;
    try {
      await api.delete(`/subjects/${id}`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete subject"));
    }
  };

  return (
    <DashboardLayout title="Subject Management">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-blue-500/20"
        >
          <Plus className="h-4 w-4" />
          <span>Add Subject</span>
        </button>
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
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Subject Name</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Assigned Faculty</th>
                <th className="px-5 py-3.5">Enrolled</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {subjects.map((subj) => (
                <tr key={subj.id}>
                  <td className="px-5 py-3.5 font-semibold text-blue-600">{subj.code}</td>
                  <td className="px-5 py-3.5">
                    <div className="font-medium">{subj.name}</div>
                    <div className="text-xs text-slate-500">
                      Sem {subj.semester} • {subj.credits} Credits
                    </div>
                  </td>
                  <td className="px-5 py-3.5">{subj.department?.code}</td>
                  <td className="px-5 py-3.5">
                    {subj.faculty?.user.fullName ?? (
                      <span className="text-slate-400">Unassigned</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">{subj._count?.enrollments ?? 0} students</td>
                  <td className="px-5 py-3.5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEnrollSubject(subj);
                        setSelectedStudentIds([]);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 text-xs font-semibold"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>Enroll</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(subj.id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={createOpen} title="Create Subject" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Subject Code</label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Subject Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Department</label>
              <select
                required
                value={form.departmentId}
                onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Assign Faculty</label>
              <select
                value={form.facultyId}
                onChange={(e) => setForm({ ...form, facultyId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="">Unassigned</option>
                {faculty.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.user?.fullName} ({f.employeeId})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Semester</label>
              <input
                type="number"
                min={1}
                max={12}
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Credits</label>
              <input
                type="number"
                min={1}
                max={10}
                value={form.credits}
                onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Academic Year</label>
              <select
                value={form.academicYearId}
                onChange={(e) => setForm({ ...form, academicYearId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                {years.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold"
            >
              Create Subject
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(enrollSubject)}
        title={`Enroll Students in ${enrollSubject?.code ?? ""}`}
        onClose={() => setEnrollSubject(null)}
      >
        <form onSubmit={handleEnroll} className="space-y-4">
          <div className="max-h-64 overflow-y-auto space-y-2 border border-slate-200 dark:border-slate-800 rounded-xl p-3">
            {students.map((st) => {
              const checked = selectedStudentIds.includes(st.id);
              return (
                <label
                  key={st.id}
                  className="flex items-center gap-2.5 text-sm p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedStudentIds((prev) => [...prev, st.id]);
                      } else {
                        setSelectedStudentIds((prev) => prev.filter((id) => id !== st.id));
                      }
                    }}
                  />
                  <span className="font-medium">{st.rollNumber}</span>
                  <span className="text-slate-600 dark:text-slate-300">{st.user?.fullName}</span>
                </label>
              );
            })}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEnrollSubject(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={selectedStudentIds.length === 0}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold disabled:opacity-50"
            >
              Enroll Selected ({selectedStudentIds.length})
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}

import React, { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { Modal } from "../../components/Modal";
import { api, getErrorMessage } from "../../services/api";
import { Department, StudentProfile } from "../../types";

export function StudentManagement() {
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentProfile | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "Student@12345",
    rollNumber: "",
    departmentId: "",
    semester: 1,
    batchYear: new Date().getFullYear(),
    phone: ""
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [studRes, deptRes] = await Promise.all([
        api.get("/students", {
          params: {
            ...(search ? { search } : {}),
            ...(departmentFilter ? { departmentId: departmentFilter } : {})
          }
        }),
        api.get("/departments")
      ]);
      setStudents(studRes.data.data);
      setDepartments(deptRes.data.data);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load students"));
    } finally {
      setLoading(false);
    }
  }, [search, departmentFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      fullName: "",
      email: "",
      password: "Student@12345",
      rollNumber: "",
      departmentId: departments[0]?.id ?? "",
      semester: 1,
      batchYear: new Date().getFullYear(),
      phone: ""
    });
    setModalOpen(true);
  };

  const openEdit = (s: StudentProfile) => {
    setEditing(s);
    setForm({
      fullName: s.user?.fullName ?? "",
      email: s.user?.email ?? "",
      password: "",
      rollNumber: s.rollNumber,
      departmentId: s.departmentId,
      semester: s.semester,
      batchYear: s.batchYear,
      phone: s.phone ?? ""
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/students/${editing.id}`, {
          fullName: form.fullName,
          email: form.email,
          rollNumber: form.rollNumber,
          departmentId: form.departmentId,
          semester: Number(form.semester),
          batchYear: Number(form.batchYear),
          phone: form.phone || null
        });
      } else {
        await api.post("/students", {
          ...form,
          semester: Number(form.semester),
          batchYear: Number(form.batchYear),
          phone: form.phone || null
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save student"));
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this student account and all associated records?")) return;
    try {
      await api.delete(`/students/${id}`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete student"));
    }
  };

  return (
    <DashboardLayout title="Student Management">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search roll no, name, or email..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} — {d.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-blue-500/20"
        >
          <Plus className="h-4 w-4" />
          <span>Add Student</span>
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
                <th className="px-5 py-3.5">Roll Number</th>
                <th className="px-5 py-3.5">Name</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Semester / Batch</th>
                <th className="px-5 py-3.5">Enrolled Subjects</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    Loading students...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    No students found.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                    <td className="px-5 py-3.5 font-semibold text-blue-600">{s.rollNumber}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-medium">{s.user?.fullName}</div>
                      <div className="text-xs text-slate-500">{s.user?.email}</div>
                    </td>
                    <td className="px-5 py-3.5">{s.department?.code}</td>
                    <td className="px-5 py-3.5">
                      Sem {s.semester} • {s.batchYear}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {s.enrollments?.map((e) => e.subject.code).join(", ") || "None"}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => openEdit(s)}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(s.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? "Edit Student" : "Add New Student"}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Roll Number</label>
              <input
                required
                value={form.rollNumber}
                onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            {!editing && (
              <div>
                <label className="block text-xs font-semibold mb-1">Initial Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                    {d.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Semester</label>
              <input
                type="number"
                min={1}
                max={12}
                required
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Batch Year</label>
              <input
                type="number"
                min={2000}
                max={2100}
                required
                value={form.batchYear}
                onChange={(e) => setForm({ ...form, batchYear: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold"
            >
              {editing ? "Save Changes" : "Create Student"}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}

import React, { useEffect, useState } from "react";
import { Building2, Calendar, Plus, Trash2 } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { Modal } from "../../components/Modal";
import { api, getErrorMessage } from "../../services/api";
import { AcademicYear, Department } from "../../types";

export function DepartmentManagement() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [error, setError] = useState("");
  const [deptModal, setDeptModal] = useState(false);
  const [yearModal, setYearModal] = useState(false);

  const [deptForm, setDeptForm] = useState({ code: "", name: "", description: "" });
  const [yearForm, setYearForm] = useState({
    name: "2026-2027",
    startDate: "2026-08-01",
    endDate: "2027-05-31",
    isCurrent: true
  });

  const loadData = async () => {
    try {
      const [dRes, yRes] = await Promise.all([
        api.get("/departments"),
        api.get("/academic-years")
      ]);
      setDepartments(dRes.data.data);
      setYears(yRes.data.data);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load departments"));
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/departments", deptForm);
      setDeptModal(false);
      setDeptForm({ code: "", name: "", description: "" });
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create department"));
    }
  };

  const handleDeleteDept = async (id: string) => {
    if (!window.confirm("Delete this department?")) return;
    try {
      await api.delete(`/departments/${id}`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Cannot delete department while referenced"));
    }
  };

  const handleCreateYear = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/academic-years", yearForm);
      setYearModal(false);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create academic year"));
    }
  };

  return (
    <DashboardLayout title="Departments & Academic Years">
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Building2 className="h-5 w-5 text-blue-600" />
              <span>Departments</span>
            </h2>
            <button
              type="button"
              onClick={() => setDeptModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-semibold"
            >
              <Plus className="h-4 w-4" />
              <span>Add Department</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {departments.map((d) => (
              <div key={d.id} className="card-surface p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                      {d.code}
                    </span>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{d.name}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteDept(d.id)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                {d.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">{d.description}</p>
                )}
                <div className="flex gap-4 text-xs font-medium text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span>{d._count?.students ?? 0} Students</span>
                  <span>{d._count?.faculty ?? 0} Faculty</span>
                  <span>{d._count?.subjects ?? 0} Subjects</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold flex items-center gap-2">
              <Calendar className="h-5 w-5 text-violet-600" />
              <span>Academic Years</span>
            </h2>
            <button
              type="button"
              onClick={() => setYearModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Year</span>
            </button>
          </div>
          <div className="space-y-3">
            {years.map((y) => (
              <div key={y.id} className="card-surface p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-sm">{y.name}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(y.startDate).toLocaleDateString()} —{" "}
                    {new Date(y.endDate).toLocaleDateString()}
                  </p>
                </div>
                {y.isCurrent && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Current
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal open={deptModal} title="Create Department" onClose={() => setDeptModal(false)}>
        <form onSubmit={handleCreateDept} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Code (e.g. CSE)</label>
            <input
              required
              value={deptForm.code}
              onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Department Name</label>
            <input
              required
              value={deptForm.name}
              onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea
              rows={2}
              value={deptForm.description}
              onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeptModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold"
            >
              Create
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={yearModal} title="Add Academic Year" onClose={() => setYearModal(false)}>
        <form onSubmit={handleCreateYear} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Label (e.g. 2026-2027)</label>
            <input
              required
              value={yearForm.name}
              onChange={(e) => setYearForm({ ...yearForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Start Date</label>
              <input
                type="date"
                required
                value={yearForm.startDate}
                onChange={(e) => setYearForm({ ...yearForm, startDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">End Date</label>
              <input
                type="date"
                required
                value={yearForm.endDate}
                onChange={(e) => setYearForm({ ...yearForm, endDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={yearForm.isCurrent}
              onChange={(e) => setYearForm({ ...yearForm, isCurrent: e.target.checked })}
            />
            <span>Set as current academic year</span>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setYearModal(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold"
            >
              Save
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}

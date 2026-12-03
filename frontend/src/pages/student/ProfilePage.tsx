import React, { useState } from "react";
import { KeyRound, UserCircle } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { api, getErrorMessage } from "../../services/api";

export function ProfilePage() {
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      await api.post("/auth/change-password", { currentPassword, newPassword });
      setMessage("Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setError(getErrorMessage(err, "Could not update password"));
    }
  };

  return (
    <DashboardLayout title="My Profile">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-surface p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center">
              <UserCircle className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-lg font-bold">{user?.fullName}</h2>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Role</dt>
              <dd className="font-semibold">{user?.role}</dd>
            </div>
            {user?.student && (
              <>
                <div>
                  <dt className="text-xs text-slate-500">Roll Number</dt>
                  <dd className="font-semibold text-blue-600">{user.student.rollNumber}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Department</dt>
                  <dd className="font-semibold">{user.student.department?.name ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Semester / Batch</dt>
                  <dd className="font-semibold">
                    Sem {user.student.semester} ({user.student.batchYear})
                  </dd>
                </div>
              </>
            )}
          </dl>
        </div>

        <div className="card-surface p-6 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-violet-600" />
            <h3 className="text-base font-bold">Change Password</h3>
          </div>

          {message && (
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-sm">
              {message}
            </div>
          )}
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold"
            >
              Update Password
            </button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}

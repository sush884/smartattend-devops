import React, { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  ClipboardCheck,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  QrCode,
  ScanLine,
  Sun,
  UserCheck,
  UserCircle,
  Users,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { api } from "../services/api";
import { NotificationItem, UserRole } from "../types";

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  ADMIN: [
    { to: "/admin", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    { to: "/admin/students", label: "Students", icon: <GraduationCap className="h-4 w-4" /> },
    { to: "/admin/faculty", label: "Faculty", icon: <Users className="h-4 w-4" /> },
    { to: "/admin/departments", label: "Departments", icon: <Building2 className="h-4 w-4" /> },
    { to: "/admin/subjects", label: "Subjects", icon: <BookOpen className="h-4 w-4" /> },
    { to: "/admin/reports", label: "Reports", icon: <BarChart3 className="h-4 w-4" /> },
    { to: "/admin/logs", label: "Activity Logs", icon: <Activity className="h-4 w-4" /> }
  ],
  FACULTY: [
    { to: "/faculty", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    { to: "/faculty/subjects", label: "My Subjects", icon: <BookOpen className="h-4 w-4" /> },
    { to: "/faculty/students", label: "Student List", icon: <Users className="h-4 w-4" /> },
    { to: "/faculty/sessions/new", label: "Create Session", icon: <QrCode className="h-4 w-4" /> },
    { to: "/faculty/history", label: "Attendance History", icon: <History className="h-4 w-4" /> },
    { to: "/faculty/reports", label: "Reports", icon: <BarChart3 className="h-4 w-4" /> }
  ],
  STUDENT: [
    { to: "/student", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    { to: "/student/scan", label: "QR Scanner", icon: <ScanLine className="h-4 w-4" /> },
    { to: "/student/attendance", label: "My Attendance", icon: <ClipboardCheck className="h-4 w-4" /> },
    { to: "/student/subjects", label: "Subject-wise", icon: <BookOpen className="h-4 w-4" /> },
    { to: "/student/history", label: "History", icon: <History className="h-4 w-4" /> },
    { to: "/student/profile", label: "Profile", icon: <UserCircle className="h-4 w-4" /> }
  ]
};

export function DashboardLayout({
  title,
  children
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { user, logout, unreadNotifications, refreshMe } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!notifOpen) return;
    api
      .get("/notifications")
      .then((res) => setNotifications(res.data.data ?? []))
      .catch(() => setNotifications([]));
  }, [notifOpen]);

  const handleMarkAllRead = async () => {
    await api.patch("/notifications/read-all");
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await refreshMe();
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const navItems = user ? NAV_BY_ROLE[user.role] : [];

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } flex flex-col`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center shadow-md shadow-blue-500/25">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                SmartAttend
              </span>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                {user?.role} Portal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/admin" || item.to === "/faculty" || item.to === "/student"}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md shadow-blue-500/20"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80"
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="px-3 py-2.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/70">
            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
              {user?.fullName}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 glass-panel border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-2 relative">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifications"
              className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifications}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 card-surface p-4 shadow-xl z-50">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold">Notifications</span>
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-xs font-medium text-blue-600 hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No notifications yet.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className={`p-2.5 rounded-xl text-xs border ${
                          n.isRead
                            ? "border-slate-200 dark:border-slate-800 opacity-70"
                            : "border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/30"
                        }`}
                      >
                        <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                        <p className="text-slate-600 dark:text-slate-300 mt-0.5">{n.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}

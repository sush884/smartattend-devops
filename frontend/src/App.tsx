import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ProtectedRoute } from "./components/ProtectedRoute";

import { LandingPage } from "./pages/public/LandingPage";
import { LoginPage } from "./pages/public/LoginPage";
import { UnauthorizedPage } from "./pages/public/UnauthorizedPage";

import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { StudentManagement } from "./pages/admin/StudentManagement";
import { FacultyManagement } from "./pages/admin/FacultyManagement";
import { DepartmentManagement } from "./pages/admin/DepartmentManagement";
import { SubjectManagement } from "./pages/admin/SubjectManagement";
import { AuditLogsPage } from "./pages/admin/AuditLogsPage";

import { FacultyDashboard } from "./pages/faculty/FacultyDashboard";
import { MySubjectsPage } from "./pages/faculty/MySubjectsPage";
import { FacultyStudentsPage } from "./pages/faculty/FacultyStudentsPage";
import { CreateSessionPage } from "./pages/faculty/CreateSessionPage";
import { QrDisplayPage } from "./pages/faculty/QrDisplayPage";
import { AttendanceHistoryPage } from "./pages/faculty/AttendanceHistoryPage";

import { StudentDashboard } from "./pages/student/StudentDashboard";
import { QrScannerPage } from "./pages/student/QrScannerPage";
import { MyAttendancePage } from "./pages/student/MyAttendancePage";
import { SubjectAttendancePage } from "./pages/student/SubjectAttendancePage";
import { StudentHistoryPage } from "./pages/student/StudentHistoryPage";
import { ProfilePage } from "./pages/student/ProfilePage";

import { ReportsPage } from "./pages/shared/ReportsPage";

export function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* Admin */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/students"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <StudentManagement />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/faculty"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <FacultyManagement />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/departments"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <DepartmentManagement />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/subjects"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <SubjectManagement />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/logs"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <AuditLogsPage />
          </ProtectedRoute>
        }
      />

      {/* Faculty */}
      <Route
        path="/faculty"
        element={
          <ProtectedRoute allowedRoles={["FACULTY"]}>
            <FacultyDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/subjects"
        element={
          <ProtectedRoute allowedRoles={["FACULTY"]}>
            <MySubjectsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/students"
        element={
          <ProtectedRoute allowedRoles={["FACULTY"]}>
            <FacultyStudentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/sessions/new"
        element={
          <ProtectedRoute allowedRoles={["FACULTY", "ADMIN"]}>
            <CreateSessionPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/sessions/:id/qr"
        element={
          <ProtectedRoute allowedRoles={["FACULTY", "ADMIN"]}>
            <QrDisplayPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/history"
        element={
          <ProtectedRoute allowedRoles={["FACULTY", "ADMIN"]}>
            <AttendanceHistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/faculty/reports"
        element={
          <ProtectedRoute allowedRoles={["FACULTY", "ADMIN"]}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />

      {/* Student */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={["STUDENT"]}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/scan"
        element={
          <ProtectedRoute allowedRoles={["STUDENT"]}>
            <QrScannerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/attendance"
        element={
          <ProtectedRoute allowedRoles={["STUDENT"]}>
            <MyAttendancePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/subjects"
        element={
          <ProtectedRoute allowedRoles={["STUDENT"]}>
            <SubjectAttendancePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/history"
        element={
          <ProtectedRoute allowedRoles={["STUDENT"]}>
            <StudentHistoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/profile"
        element={
          <ProtectedRoute allowedRoles={["STUDENT"]}>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

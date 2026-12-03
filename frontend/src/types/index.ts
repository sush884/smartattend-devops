export type UserRole = "ADMIN" | "FACULTY" | "STUDENT";
export type SessionStatus = "ACTIVE" | "CLOSED" | "EXPIRED";
export type AttendanceStatus = "PRESENT" | "ABSENT" | "LATE";
export type MarkedVia = "QR" | "MANUAL";

export interface Department {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  _count?: {
    students: number;
    faculty: number;
    subjects: number;
  };
}

export interface AcademicYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  _count?: {
    subjects: number;
    sessions: number;
  };
}

export interface StudentProfile {
  id: string;
  userId: string;
  rollNumber: string;
  departmentId: string;
  semester: number;
  batchYear: number;
  phone?: string | null;
  department?: Department;
  user?: {
    id: string;
    email: string;
    fullName: string;
    isActive: boolean;
    lastLoginAt?: string | null;
  };
  enrollments?: Array<{
    id: string;
    subject: { id: string; code: string; name: string };
  }>;
}

export interface FacultyProfile {
  id: string;
  userId: string;
  employeeId: string;
  departmentId: string;
  designation: string;
  phone?: string | null;
  department?: Department;
  user?: {
    id: string;
    email: string;
    fullName: string;
    isActive: boolean;
    lastLoginAt?: string | null;
  };
  subjects?: Array<{ id: string; code: string; name: string }>;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt?: string | null;
  student?: StudentProfile | null;
  faculty?: FacultyProfile | null;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  credits: number;
  semester: number;
  departmentId: string;
  facultyId?: string | null;
  academicYearId?: string | null;
  department?: Department;
  faculty?: {
    id: string;
    employeeId: string;
    user: { fullName: string; email: string };
  } | null;
  academicYear?: AcademicYear | null;
  _count?: {
    enrollments: number;
    sessions: number;
  };
}

export interface MonthlyTrendPoint {
  month: string;
  sessions: number;
  attended: number;
  attendancePercentage: number;
}

export interface SubjectAttendanceMetric {
  subjectId: string;
  code: string;
  name: string;
  sessions?: number;
  enrolled?: number;
  totalClasses?: number;
  presentClasses?: number;
  lateClasses?: number;
  absentClasses?: number;
  attendancePercentage: number;
  isLowAttendance?: boolean;
}

export interface AttendanceSessionItem {
  id: string;
  subjectId: string;
  facultyId: string;
  title: string;
  sessionDate: string;
  expiresAt: string;
  status: SessionStatus;
  effectiveStatus?: SessionStatus;
  subject: {
    id: string;
    code: string;
    name: string;
    _count?: { enrollments: number };
  };
  faculty?: {
    user: { fullName: string };
  };
  _count?: { records: number };
}

export interface AttendanceRecordItem {
  id: string;
  sessionId: string;
  studentId: string;
  subjectId: string;
  status: AttendanceStatus;
  markedVia: MarkedVia;
  markedAt: string;
  remarks?: string | null;
  student?: {
    id: string;
    rollNumber: string;
    user: { fullName: string; email: string };
  };
  subject?: {
    id: string;
    code: string;
    name: string;
  };
  session?: {
    id: string;
    title: string;
    sessionDate: string;
  };
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: "LOW_ATTENDANCE" | "SESSION" | "SYSTEM";
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown> | null;
  ipAddress?: string | null;
  createdAt: string;
  actorUser?: {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
  } | null;
}

export interface ReportRow {
  key: string;
  label: string;
  secondaryLabel: string;
  totalSessions: number;
  expectedAttendances: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  attendancePercentage: number;
}

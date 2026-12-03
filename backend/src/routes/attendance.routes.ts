import { Router } from "express";
import { UserRole } from "@prisma/client";
import {
  closeAttendanceSession,
  createAttendanceSession,
  createSessionSchema,
  getAttendanceHistory,
  getAttendanceSessionDetails,
  getMyAttendanceSummary,
  listAttendanceSessions,
  manualAttendanceSchema,
  markManualAttendance,
  markQrAttendance,
  markQrAttendanceSchema,
  refreshSessionQr
} from "../controllers/attendance.controller";
import { getAttendanceReports } from "../controllers/reports.controller";
import { authenticate, authorize } from "../middleware/auth";
import { validateBody } from "../middleware/validate";

const router = Router();
router.use(authenticate);

router.post(
  "/sessions",
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  validateBody(createSessionSchema),
  createAttendanceSession
);
router.get("/sessions", authorize(UserRole.FACULTY, UserRole.ADMIN), listAttendanceSessions);
router.get("/sessions/:id", authorize(UserRole.FACULTY, UserRole.ADMIN), getAttendanceSessionDetails);
router.post(
  "/sessions/:id/refresh-qr",
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  refreshSessionQr
);
router.patch(
  "/sessions/:id/close",
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  closeAttendanceSession
);

router.post(
  "/mark",
  authorize(UserRole.STUDENT),
  validateBody(markQrAttendanceSchema),
  markQrAttendance
);
router.post(
  "/manual",
  authorize(UserRole.FACULTY, UserRole.ADMIN),
  validateBody(manualAttendanceSchema),
  markManualAttendance
);

router.get("/history", getAttendanceHistory);
router.get("/my-summary", authorize(UserRole.STUDENT), getMyAttendanceSummary);
router.get("/reports", authorize(UserRole.ADMIN, UserRole.FACULTY), getAttendanceReports);

export default router;

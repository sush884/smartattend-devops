import { Router } from "express";
import { UserRole } from "@prisma/client";
import {
  listAuditLogs,
  listMyNotifications,
  listUsers,
  markAllNotificationsRead,
  markNotificationRead,
  toggleUserStatus
} from "../controllers/audit.controller";
import { authenticate, authorize } from "../middleware/auth";

const router = Router();
router.use(authenticate);

router.get("/audit-logs", authorize(UserRole.ADMIN), listAuditLogs);
router.get("/users", authorize(UserRole.ADMIN), listUsers);
router.patch("/users/:id/status", authorize(UserRole.ADMIN), toggleUserStatus);

router.get("/notifications", listMyNotifications);
router.patch("/notifications/read-all", markAllNotificationsRead);
router.patch("/notifications/:id/read", markNotificationRead);

export default router;

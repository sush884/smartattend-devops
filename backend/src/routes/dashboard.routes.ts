import { Router } from "express";
import { UserRole } from "@prisma/client";
import {
  getAdminDashboard,
  getFacultyDashboard,
  getStudentDashboard
} from "../controllers/dashboard.controller";
import { authenticate, authorize } from "../middleware/auth";

const router = Router();
router.use(authenticate);

router.get("/admin/dashboard", authorize(UserRole.ADMIN), getAdminDashboard);
router.get("/faculty/dashboard", authorize(UserRole.FACULTY), getFacultyDashboard);
router.get("/student/dashboard", authorize(UserRole.STUDENT), getStudentDashboard);

export default router;

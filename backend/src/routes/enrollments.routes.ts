import { Router } from "express";
import { UserRole } from "@prisma/client";
import {
  createEnrollmentSchema,
  enrollStudents,
  listEnrollments,
  removeEnrollment
} from "../controllers/enrollments.controller";
import { authenticate, authorize } from "../middleware/auth";
import { validateBody } from "../middleware/validate";

const router = Router();
router.use(authenticate);
router.use(authorize(UserRole.ADMIN, UserRole.FACULTY));

router.get("/", listEnrollments);
router.post("/", validateBody(createEnrollmentSchema), enrollStudents);
router.delete("/:id", removeEnrollment);

export default router;

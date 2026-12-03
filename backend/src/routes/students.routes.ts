import { Router } from "express";
import { UserRole } from "@prisma/client";
import {
  createStudent,
  createStudentSchema,
  deleteStudent,
  getStudentById,
  listStudents,
  updateStudent,
  updateStudentSchema
} from "../controllers/students.controller";
import { authenticate, authorize } from "../middleware/auth";
import { validateBody } from "../middleware/validate";

const router = Router();
router.use(authenticate);

router.get("/", authorize(UserRole.ADMIN, UserRole.FACULTY), listStudents);
router.get("/:id", authorize(UserRole.ADMIN, UserRole.FACULTY, UserRole.STUDENT), getStudentById);
router.post("/", authorize(UserRole.ADMIN), validateBody(createStudentSchema), createStudent);
router.put("/:id", authorize(UserRole.ADMIN), validateBody(updateStudentSchema), updateStudent);
router.delete("/:id", authorize(UserRole.ADMIN), deleteStudent);

export default router;

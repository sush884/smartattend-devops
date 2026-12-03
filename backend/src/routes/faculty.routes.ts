import { Router } from "express";
import { UserRole } from "@prisma/client";
import {
  createFaculty,
  createFacultySchema,
  deleteFaculty,
  listFaculty,
  updateFaculty,
  updateFacultySchema
} from "../controllers/faculty.controller";
import { authenticate, authorize } from "../middleware/auth";
import { validateBody } from "../middleware/validate";

const router = Router();
router.use(authenticate);

router.get("/", authorize(UserRole.ADMIN, UserRole.FACULTY), listFaculty);
router.post("/", authorize(UserRole.ADMIN), validateBody(createFacultySchema), createFaculty);
router.put("/:id", authorize(UserRole.ADMIN), validateBody(updateFacultySchema), updateFaculty);
router.delete("/:id", authorize(UserRole.ADMIN), deleteFaculty);

export default router;

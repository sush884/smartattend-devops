import { Router } from "express";
import { UserRole } from "@prisma/client";
import {
  createSubject,
  createSubjectSchema,
  deleteSubject,
  getSubjectById,
  listSubjects,
  updateSubject,
  updateSubjectSchema
} from "../controllers/subjects.controller";
import { authenticate, authorize } from "../middleware/auth";
import { validateBody } from "../middleware/validate";

const router = Router();
router.use(authenticate);

router.get("/", listSubjects);
router.get("/:id", getSubjectById);
router.post("/", authorize(UserRole.ADMIN), validateBody(createSubjectSchema), createSubject);
router.put("/:id", authorize(UserRole.ADMIN), validateBody(updateSubjectSchema), updateSubject);
router.delete("/:id", authorize(UserRole.ADMIN), deleteSubject);

export default router;

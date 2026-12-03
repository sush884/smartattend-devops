import { Router } from "express";
import { UserRole } from "@prisma/client";
import {
  academicYearSchema,
  createAcademicYear,
  createDepartment,
  deleteDepartment,
  departmentSchema,
  listAcademicYears,
  listDepartments,
  updateAcademicYear,
  updateDepartment
} from "../controllers/departments.controller";
import { authenticate, authorize } from "../middleware/auth";
import { validateBody } from "../middleware/validate";

export const departmentRouter = Router();
departmentRouter.use(authenticate);
departmentRouter.get("/", listDepartments);
departmentRouter.post("/", authorize(UserRole.ADMIN), validateBody(departmentSchema), createDepartment);
departmentRouter.put("/:id", authorize(UserRole.ADMIN), validateBody(departmentSchema), updateDepartment);
departmentRouter.delete("/:id", authorize(UserRole.ADMIN), deleteDepartment);

export const academicYearRouter = Router();
academicYearRouter.use(authenticate);
academicYearRouter.get("/", listAcademicYears);
academicYearRouter.post("/", authorize(UserRole.ADMIN), validateBody(academicYearSchema), createAcademicYear);
academicYearRouter.put("/:id", authorize(UserRole.ADMIN), validateBody(academicYearSchema), updateAcademicYear);

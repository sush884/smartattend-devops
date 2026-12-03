import { Router } from "express";
import rateLimit from "express-rate-limit";
import { UserRole } from "@prisma/client";
import {
  changePassword,
  changePasswordSchema,
  getMe,
  login,
  loginSchema,
  logout,
  register,
  registerSchema
} from "../controllers/auth.controller";
import { authenticate, authorize } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { env } from "../config/env";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === "test" ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many authentication attempts. Please try again later."
    }
  }
});

router.post("/login", authLimiter, validateBody(loginSchema), login);
router.post(
  "/register",
  authenticate,
  authorize(UserRole.ADMIN),
  validateBody(registerSchema),
  register
);
router.get("/me", authenticate, getMe);
router.post("/logout", authenticate, logout);
router.post(
  "/change-password",
  authenticate,
  validateBody(changePasswordSchema),
  changePassword
);

export default router;

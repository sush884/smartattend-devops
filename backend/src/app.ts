import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env";
import { prisma } from "./config/prisma";
import authRoutes from "./routes/auth.routes";
import { academicYearRouter, departmentRouter } from "./routes/departments.routes";
import studentRoutes from "./routes/students.routes";
import facultyRoutes from "./routes/faculty.routes";
import subjectRoutes from "./routes/subjects.routes";
import enrollmentRoutes from "./routes/enrollments.routes";
import attendanceRoutes from "./routes/attendance.routes";
import dashboardRoutes from "./routes/dashboard.routes";
import systemRoutes from "./routes/system.routes";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" }
    })
  );

  const allowedOrigins = env.CORS_ORIGIN.split(",").map((o) => o.trim());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error("Origin not allowed by CORS"));
        }
      },
      credentials: true
    })
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));

  app.get("/api/health", async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.status(200).json({
        success: true,
        status: "healthy",
        database: "connected",
        timestamp: new Date().toISOString()
      });
    } catch {
      res.status(503).json({
        success: false,
        status: "unhealthy",
        database: "disconnected",
        timestamp: new Date().toISOString()
      });
    }
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/departments", departmentRouter);
  app.use("/api/academic-years", academicYearRouter);
  app.use("/api/students", studentRoutes);
  app.use("/api/faculty", facultyRoutes);
  app.use("/api/subjects", subjectRoutes);
  app.use("/api/enrollments", enrollmentRoutes);
  app.use("/api/attendance", attendanceRoutes);
  app.use("/api", dashboardRoutes);
  app.use("/api", systemRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();

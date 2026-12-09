
import "dotenv/config";
import express from "express";
import cors from "cors";

import { prisma } from "./lib/prisma.js";
import authRoutes from "./routes/auth.js";
import applicationsRoutes from "./routes/applications.js";
import jobsRoutes from "./routes/jobs.js";
import jobApplicationsRoutes from "./routes/jobApplications.js";
import profileRoutes from "./routes/profile.js";
import notificationsRoutes from "./routes/notifications.js";
const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);

app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));

// Register routes
app.use("/api/auth", authRoutes);
app.use("/api/applications", applicationsRoutes);
app.use("/api/jobs", jobsRoutes);
app.use(
  "/api/job-applications",
  jobApplicationsRoutes
);
app.use("/api/profile", profileRoutes);
app.use("/api/notifications", notificationsRoutes);
// Health check
app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({
      status: "ok",
      message: "JobHub API is running",
      database: "connected",
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);

    res.status(503).json({
      status: "error",
      message: "Database connection failed",
      database: "disconnected",
    });
  }
});

// Start server
const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`JobHub server running at http://localhost:${PORT}`);
});

// Graceful shutdown
async function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

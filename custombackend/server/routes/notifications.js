
import express from "express";

import { prisma } from "../lib/prisma.js";
import {
  requireAuth,
  requireRole,
} from "../middleware/auth.js";

const router = express.Router();

// ============================================
// GET /api/notifications
// Fetch notifications for logged-in job seeker
// ============================================

router.get(
  "/",
  requireAuth,
  requireRole("jobSeeker"),
  async (req, res) => {
    try {
      const notifications = await prisma.notification.findMany({
        where: {
          userId: req.userId,
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      const unreadCount = notifications.filter(
        (notification) => !notification.isRead
      ).length;

      return res.json({
        notifications,
        unreadCount,
      });
    } catch (error) {
      console.error("Fetch notifications error:", error);

      return res.status(500).json({
        message: "Unable to fetch notifications.",
      });
    }
  }
);

// ============================================
// PATCH /api/notifications/read-all
// Mark all notifications as read
// ============================================

router.patch(
  "/read-all",
  requireAuth,
  requireRole("jobSeeker"),
  async (req, res) => {
    try {
      await prisma.notification.updateMany({
        where: {
          userId: req.userId,
          isRead: false,
        },
        data: {
          isRead: true,
        },
      });

      return res.json({
        message: "All notifications marked as read.",
      });
    } catch (error) {
      console.error("Mark all notifications error:", error);

      return res.status(500).json({
        message: "Unable to update notifications.",
      });
    }
  }
);

// ============================================
// PATCH /api/notifications/:id/read
// Mark one notification as read
// ============================================

router.patch(
  "/:id/read",
  requireAuth,
  requireRole("jobSeeker"),
  async (req, res) => {
    try {
      const result = await prisma.notification.updateMany({
        where: {
          id: req.params.id,
          userId: req.userId,
        },
        data: {
          isRead: true,
        },
      });

      if (result.count === 0) {
        return res.status(404).json({
          message: "Notification not found.",
        });
      }

      return res.json({
        message: "Notification marked as read.",
      });
    } catch (error) {
      console.error("Mark notification error:", error);

      return res.status(500).json({
        message: "Unable to update notification.",
      });
    }
  }
);

export default router;

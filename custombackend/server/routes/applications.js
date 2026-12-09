
import express from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

const validStatuses = [
  "Applied",
  "Interview",
  "Offer",
  "Rejected",
];

// All application routes require authentication
router.use(requireAuth);

// GET /api/applications
// Get all applications belonging to the logged-in user
router.get("/", async (req, res) => {
  try {
    const status = req.query.status;

    if (
      status !== undefined &&
      (typeof status !== "string" || !validStatuses.includes(status))
    ) {
      return res.status(400).json({
        message: "Invalid application status",
      });
    }

    const applications = await prisma.application.findMany({
      where: {
        userId: req.userId,
        ...(status ? { status } : {}),
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.json({ applications });
  } catch (error) {
    console.error("Fetch applications error:", error);

    return res.status(500).json({
      message: "Unable to fetch applications",
    });
  }
});

// POST /api/applications
// Create a new job application
router.post("/", async (req, res) => {
  try {
    const {
      company,
      role,
      status,
      dateApplied,
      resumeUrl,
      notes,
    } = req.body;

    if (
      typeof company !== "string" ||
      typeof role !== "string" ||
      !company.trim() ||
      !role.trim()
    ) {
      return res.status(400).json({
        message: "Company and role are required",
      });
    }

    if (
      status !== undefined &&
      !validStatuses.includes(status)
    ) {
      return res.status(400).json({
        message: "Invalid application status",
      });
    }

    if (
      resumeUrl !== undefined &&
      typeof resumeUrl !== "string"
    ) {
      return res.status(400).json({
        message: "Resume URL must be a string",
      });
    }

    if (
      notes !== undefined &&
      typeof notes !== "string"
    ) {
      return res.status(400).json({
        message: "Notes must be a string",
      });
    }

    let appliedDate;

    if (dateApplied !== undefined) {
      if (typeof dateApplied !== "string") {
        return res.status(400).json({
          message: "Invalid application date",
        });
      }

      appliedDate = new Date(dateApplied);

      if (Number.isNaN(appliedDate.getTime())) {
        return res.status(400).json({
          message: "Invalid application date",
        });
      }
    }

    const application = await prisma.application.create({
      data: {
        userId: req.userId,
        company: company.trim(),
        role: role.trim(),
        ...(status !== undefined ? { status } : {}),
        ...(appliedDate ? { dateApplied: appliedDate } : {}),
        ...(resumeUrl !== undefined ? { resumeUrl } : {}),
        ...(notes !== undefined ? { notes } : {}),
      },
    });

    return res.status(201).json({
      message: "Application created successfully",
      application,
    });
  } catch (error) {
    console.error("Create application error:", error);

    return res.status(500).json({
      message: "Unable to create application",
    });
  }
});

// PATCH /api/applications/:id
// Update an application belonging to the logged-in user
router.patch("/:id", async (req, res) => {
  try {
    const {
      company,
      role,
      status,
      dateApplied,
      resumeUrl,
      notes,
    } = req.body;

    const updateData = {};

    if (company !== undefined) {
      if (typeof company !== "string" || !company.trim()) {
        return res.status(400).json({
          message: "Company cannot be empty",
        });
      }

      updateData.company = company.trim();
    }

    if (role !== undefined) {
      if (typeof role !== "string" || !role.trim()) {
        return res.status(400).json({
          message: "Role cannot be empty",
        });
      }

      updateData.role = role.trim();
    }

    if (status !== undefined) {
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          message: "Invalid application status",
        });
      }

      updateData.status = status;
    }

    if (dateApplied !== undefined) {
      if (typeof dateApplied !== "string") {
        return res.status(400).json({
          message: "Invalid application date",
        });
      }

      const appliedDate = new Date(dateApplied);

      if (Number.isNaN(appliedDate.getTime())) {
        return res.status(400).json({
          message: "Invalid application date",
        });
      }

      updateData.dateApplied = appliedDate;
    }

    if (resumeUrl !== undefined) {
      if (typeof resumeUrl !== "string") {
        return res.status(400).json({
          message: "Resume URL must be a string",
        });
      }

      updateData.resumeUrl = resumeUrl;
    }

    if (notes !== undefined) {
      if (typeof notes !== "string") {
        return res.status(400).json({
          message: "Notes must be a string",
        });
      }

      updateData.notes = notes;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: "Provide at least one field to update",
      });
    }

    // Ownership is checked as part of the update itself
    const result = await prisma.application.updateMany({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
      data: updateData,
    });

    if (result.count === 0) {
      return res.status(404).json({
        message: "Application not found",
      });
    }

    const application = await prisma.application.findFirst({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    return res.json({
      message: "Application updated successfully",
      application,
    });
  } catch (error) {
    console.error("Update application error:", error);

    return res.status(500).json({
      message: "Unable to update application",
    });
  }
});

// DELETE /api/applications/:id
// Delete an application belonging to the logged-in user
router.delete("/:id", async (req, res) => {
  try {
    const result = await prisma.application.deleteMany({
      where: {
        id: req.params.id,
        userId: req.userId,
      },
    });

    if (result.count === 0) {
      return res.status(404).json({
        message: "Application not found",
      });
    }

    return res.json({
      message: "Application deleted successfully",
    });
  } catch (error) {
    console.error("Delete application error:", error);

    return res.status(500).json({
      message: "Unable to delete application",
    });
  }
});

export default router;

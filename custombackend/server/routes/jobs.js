
import express from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = express.Router();

const validJobTypes = [
  "Full Time",
  "Part Time",
  "Internship",
  "Contract",
  "Remote",
];

const formatSalary = (min, max) =>
  `₹${min.toLocaleString("en-IN")} - ₹${max.toLocaleString("en-IN")}`;

// ============================================
// GET /api/jobs
// Browse active jobs. Public endpoint.
// ============================================

router.get("/", async (req, res) => {
  try {
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    const location =
      typeof req.query.location === "string"
        ? req.query.location.trim()
        : "";

    const where = {
      status: "active",
    };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { company: { contains: search, mode: "insensitive" } },
        { skills: { contains: search, mode: "insensitive" } },
        { location: { contains: search, mode: "insensitive" } },
      ];
    }

    if (location) {
      where.location = {
        contains: location,
        mode: "insensitive",
      };
    }

    if (typeof req.query.type === "string") {
      if (!validJobTypes.includes(req.query.type)) {
        return res.status(400).json({
          message: "Invalid job type",
        });
      }

      where.type = req.query.type;
    }

    const jobs = await prisma.job.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
    });

    return res.json({ jobs });
  } catch (error) {
    console.error("Fetch jobs error:", error);

    return res.status(500).json({
      message: "Unable to fetch jobs",
    });
  }
});

// ============================================
// GET /api/jobs/mine
// Employer's own job postings
// IMPORTANT: Keep this before /:id
// ============================================

router.get(
  "/mine",
  requireAuth,
  requireRole("employer"),
  async (req, res) => {
    try {
      const jobs = await prisma.job.findMany({
        where: {
          employerId: req.userId,
        },
        orderBy: {
          createdAt: "desc",
        },
        include: {
          _count: {
            select: {
              applications: true,
            },
          },
        },
      });

      return res.json({ jobs });
    } catch (error) {
      console.error("Fetch employer jobs error:", error);

      return res.status(500).json({
        message: "Unable to fetch your jobs",
      });
    }
  }
);

// ============================================
// POST /api/jobs
// Employer creates a job
// ============================================

router.post(
  "/",
  requireAuth,
  requireRole("employer"),
  async (req, res) => {
    try {
      const {
        title,
        company,
        city,
        state,
        type,
        salaryMin,
        salaryMax,
        skills,
        description,
      } = req.body;

      if (
        typeof title !== "string" ||
        typeof company !== "string" ||
        typeof city !== "string" ||
        typeof state !== "string" ||
        typeof skills !== "string" ||
        typeof description !== "string" ||
        !title.trim() ||
        !company.trim() ||
        !city.trim() ||
        !state.trim() ||
        !skills.trim() ||
        !description.trim()
      ) {
        return res.status(400).json({
          message: "Please provide all required job details",
        });
      }

      if (title.trim().length > 100 || company.trim().length > 100) {
        return res.status(400).json({
          message: "Title or company name is too long",
        });
      }

      if (description.trim().length < 20 || description.length > 3000) {
        return res.status(400).json({
          message: "Description must contain 20 to 3000 characters",
        });
      }

      if (!validJobTypes.includes(type)) {
        return res.status(400).json({
          message: "Invalid job type",
        });
      }

      const min = Number(salaryMin);
      const max = Number(salaryMax);

      if (
        !Number.isSafeInteger(min) ||
        !Number.isSafeInteger(max) ||
        min <= 0 ||
        max <= 0 ||
        min > max
      ) {
        return res.status(400).json({
          message: "Please provide a valid salary range",
        });
      }

      const cleanCity = city.trim();
      const cleanState = state.trim();

      const job = await prisma.job.create({
        data: {
          title: title.trim(),
          company: company.trim(),
          city: cleanCity,
          state: cleanState,
          country: "India",
          location: `${cleanCity}, ${cleanState}, India`,
          type,
          salaryMin: min,
          salaryMax: max,
          salary: formatSalary(min, max),
          skills: skills.trim(),
          description: description.trim(),
          employerId: req.userId,
        },
      });

      return res.status(201).json({
        message: "Job posted successfully",
        job,
      });
    } catch (error) {
      console.error("Create job error:", error);

      return res.status(500).json({
        message: "Unable to post job",
      });
    }
  }
);

// ============================================
// GET /api/jobs/:id
// View job details
// ============================================

router.get("/:id", async (req, res) => {
  try {
    const job = await prisma.job.findUnique({
      where: {
        id: req.params.id,
      },
    });

    if (!job) {
      return res.status(404).json({
        message: "Job not found",
      });
    }

    return res.json({ job });
  } catch (error) {
    console.error("Fetch job error:", error);

    return res.status(500).json({
      message: "Unable to fetch job",
    });
  }
});

// ============================================
// PATCH /api/jobs/:id
// Edit an employer's own job
// ============================================

router.patch(
  "/:id",
  requireAuth,
  requireRole("employer"),
  async (req, res) => {
    try {
      const existingJob = await prisma.job.findFirst({
        where: {
          id: req.params.id,
          employerId: req.userId,
        },
      });

      if (!existingJob) {
        return res.status(404).json({
          message: "Job not found",
        });
      }

      const fields = [
        "title",
        "company",
        "city",
        "state",
        "type",
        "skills",
        "description",
      ];

      const data = {};

      for (const field of fields) {
        if (req.body[field] !== undefined) {
          if (
            typeof req.body[field] !== "string" ||
            !req.body[field].trim()
          ) {
            return res.status(400).json({
              message: `${field} cannot be empty`,
            });
          }

          data[field] = req.body[field].trim();
        }
      }

      if (
        data.title &&
        data.title.length > 100
      ) {
        return res.status(400).json({
          message: "Job title is too long",
        });
      }

      if (
        data.company &&
        data.company.length > 100
      ) {
        return res.status(400).json({
          message: "Company name is too long",
        });
      }

      if (
        data.description &&
        (data.description.length < 20 ||
          data.description.length > 3000)
      ) {
        return res.status(400).json({
          message: "Description must contain 20 to 3000 characters",
        });
      }

      if (
        data.type &&
        !validJobTypes.includes(data.type)
      ) {
        return res.status(400).json({
          message: "Invalid job type",
        });
      }

      if (req.body.salaryMin !== undefined) {
        const value = Number(req.body.salaryMin);

        if (!Number.isSafeInteger(value) || value <= 0) {
          return res.status(400).json({
            message: "Invalid minimum salary",
          });
        }

        data.salaryMin = value;
      }

      if (req.body.salaryMax !== undefined) {
        const value = Number(req.body.salaryMax);

        if (!Number.isSafeInteger(value) || value <= 0) {
          return res.status(400).json({
            message: "Invalid maximum salary",
          });
        }

        data.salaryMax = value;
      }

      const min = data.salaryMin ?? existingJob.salaryMin;
      const max = data.salaryMax ?? existingJob.salaryMax;

      if (min > max) {
        return res.status(400).json({
          message: "Minimum salary cannot exceed maximum salary",
        });
      }

      if (data.salaryMin !== undefined || data.salaryMax !== undefined) {
        data.salary = formatSalary(min, max);
      }

      const city = data.city ?? existingJob.city;
      const state = data.state ?? existingJob.state;

      if (data.city !== undefined || data.state !== undefined) {
        data.location = `${city}, ${state}, India`;
      }

      if (Object.keys(data).length === 0) {
        return res.status(400).json({
          message: "Provide at least one field to update",
        });
      }

      const job = await prisma.job.update({
        where: {
          id: req.params.id,
        },
        data,
      });

      return res.json({
        message: "Job updated successfully",
        job,
      });
    } catch (error) {
      console.error("Update job error:", error);

      return res.status(500).json({
        message: "Unable to update job",
      });
    }
  }
);

// ============================================
// PATCH /api/jobs/:id/status
// Close or reopen a job
// ============================================

router.patch(
  "/:id/status",
  requireAuth,
  requireRole("employer"),
  async (req, res) => {
    try {
      const { status } = req.body;

      if (!["active", "closed"].includes(status)) {
        return res.status(400).json({
          message: "Status must be active or closed",
        });
      }

      const result = await prisma.job.updateMany({
        where: {
          id: req.params.id,
          employerId: req.userId,
        },
        data: { status },
      });

      if (result.count === 0) {
        return res.status(404).json({
          message: "Job not found",
        });
      }

      const job = await prisma.job.findUnique({
        where: { id: req.params.id },
      });

      return res.json({
        message: `Job ${status} successfully`,
        job,
      });
    } catch (error) {
      console.error("Update job status error:", error);

      return res.status(500).json({
        message: "Unable to update job status",
      });
    }
  }
);

// ============================================
// DELETE /api/jobs/:id
// Delete an employer's own job
// ============================================

router.delete(
  "/:id",
  requireAuth,
  requireRole("employer"),
  async (req, res) => {
    try {
      const result = await prisma.job.deleteMany({
        where: {
          id: req.params.id,
          employerId: req.userId,
        },
      });

      if (result.count === 0) {
        return res.status(404).json({
          message: "Job not found",
        });
      }

      return res.json({
        message: "Job deleted successfully",
      });
    } catch (error) {
      console.error("Delete job error:", error);

      return res.status(500).json({
        message: "Unable to delete job",
      });
    }
  }
);

export default router;

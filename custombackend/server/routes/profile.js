
import express from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = express.Router();

// ============================================
// GET PUBLIC CANDIDATES
// Employer-only candidate search
// ============================================

router.get(
  "/candidates",
  requireAuth,
  requireRole("employer"),
  async (req, res) => {
    try {
      const q = String(req.query.q || "").trim();
      const skill = String(req.query.skill || "").trim();
      const location = String(req.query.location || "").trim();

      if (q.length > 100 || skill.length > 100 || location.length > 100) {
        return res.status(400).json({
          message: "Search filters must not exceed 100 characters",
        });
      }

      const where = {
        role: "jobSeeker",
        profileVisibility: true,
      };

      // General search: name, headline, skills, education
      if (q) {
        where.OR = [
          { name: { contains: q, mode: "insensitive" } },
          { headline: { contains: q, mode: "insensitive" } },
          { skills: { contains: q, mode: "insensitive" } },
          { education: { contains: q, mode: "insensitive" } },
        ];
      }

      // Skill filter
      if (skill) {
        where.skills = {
          contains: skill,
          mode: "insensitive",
        };
      }

      // Location filter
      if (location) {
        where.location = {
          contains: location,
          mode: "insensitive",
        };
      }

      const candidates = await prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          photoURL: true,
          headline: true,
          location: true,
          bio: true,
          skills: true,
          education: true,
          graduationYear: true,
        },
        orderBy: {
          updatedAt: "desc",
        },
        take: 30,
      });

      return res.json({
        count: candidates.length,
        candidates,
      });
    } catch (error) {
      console.error("Candidate search error:", error);

      return res.status(500).json({
        message: "Unable to search candidates",
      });
    }
  }
);

// ============================================
// GET ONE PUBLIC CANDIDATE PROFILE
// ============================================

router.get(
  "/candidates/:id",
  requireAuth,
  requireRole("employer"),
  async (req, res) => {
    try {
      const candidate = await prisma.user.findFirst({
        where: {
          id: req.params.id,
          role: "jobSeeker",
          profileVisibility: true,
        },
        select: {
          id: true,
          name: true,
          photoURL: true,
          headline: true,
          location: true,
          bio: true,
          skills: true,
          education: true,
          graduationYear: true,
          experience: true,
          projects: true,
          certifications: true,
          resumeUrl: true,
          linkedinUrl: true,
          githubUrl: true,
          portfolioUrl: true,
          createdAt: true,
        },
      });

      if (!candidate) {
        return res.status(404).json({
          message: "Public candidate profile not found",
        });
      }

      return res.json({
        candidate,
      });
    } catch (error) {
      console.error("Public profile error:", error);

      return res.status(500).json({
        message: "Unable to fetch candidate profile",
      });
    }
  }
);

export default router;

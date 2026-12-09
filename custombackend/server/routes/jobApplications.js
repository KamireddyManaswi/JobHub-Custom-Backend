
import express from "express";
import multer from "multer";
import nodemailer from "nodemailer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";

import { prisma } from "../lib/prisma.js";
import {
  requireAuth,
  requireRole,
} from "../middleware/auth.js";

const router = express.Router();

// ============================================
// EMAIL CONFIGURATION
// Reuse existing Gmail SMTP settings
// ============================================

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 465),
  secure: process.env.SMTP_SECURE === "true",
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Prevent user-provided text from being interpreted as HTML
const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });

// ============================================
// SEND APPLICATION STATUS EMAIL
// ============================================

const sendApplicationStatusEmail = async (application) => {
  const email = application.applicantEmail;

  if (!email) {
    console.warn("Applicant email not available.");
    return false;
  }

  const status = application.status;
  const jobTitle = application.jobTitle || "the job";
  const company = application.company || "the company";
  const applicantName = application.applicantName || "Candidate";

  let subject;
  let heading;
  let message;
  let color;

  if (status === "selected") {
    subject = `Congratulations! You have been selected - ${jobTitle}`;
    heading = "Congratulations! 🎉";
    message =
      `You have been selected for the position of ${jobTitle} at ${company}. ` +
      "The employer has updated your application status. Please log in to JobHub for further details.";
    color = "#16a34a";
  } else if (status === "rejected") {
    subject = `Application Status Update - ${jobTitle}`;
    heading = "Application Update";
    message =
      `Thank you for applying for ${jobTitle} at ${company}. ` +
      "Unfortunately, the employer has decided not to move forward with your application at this time. " +
      "We encourage you to continue exploring other opportunities on JobHub.";
    color = "#dc2626";
  } else {
    return false;
  }

  const safeName = escapeHtml(applicantName);
  const safeMessage = escapeHtml(message);

  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: email,
    subject,

    text: `Hello ${applicantName},\n\n${message}\n\nRegards,\nTeam JobHub`,

    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 25px; border: 1px solid #e5e7eb; border-radius: 12px;">

        <h1 style="color: #2563eb; text-align: center;">
          JobHub
        </h1>

        <h2 style="color: ${color};">
          ${heading}
        </h2>

        <p>Hello ${safeName},</p>

        <p style="line-height: 1.7; color: #334155;">
          ${safeMessage}
        </p>

        <div style="background: #f1f5f9; padding: 15px; border-radius: 8px; margin-top: 20px;">
          <p><strong>Position:</strong> ${escapeHtml(jobTitle)}</p>
          <p><strong>Company:</strong> ${escapeHtml(company)}</p>
          <p><strong>Status:</strong> ${escapeHtml(status.toUpperCase())}</p>
        </div>

        <p style="margin-top: 25px;">
          Log in to your JobHub account to track your applications.
        </p>

        <p style="color: #64748b; margin-top: 30px;">
          Regards,<br />
          Team JobHub
        </p>

      </div>
    `,
  });

  return true;
};

// ============================================
// RESUME STORAGE CONFIGURATION
// ============================================

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const resumeDirectory = path.resolve(
  __dirname,
  "../uploads/resumes"
);

fs.mkdirSync(resumeDirectory, { recursive: true });

const allowedMimeTypes = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const allowedExtensions = [".pdf", ".doc", ".docx"];

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, resumeDirectory);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${crypto.randomUUID()}${extension}`;

    cb(null, uniqueName);
  },
});

const multerUpload = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (
      !allowedMimeTypes.includes(file.mimetype) ||
      !allowedExtensions.includes(extension)
    ) {
      return cb(
        new Error("Only PDF, DOC and DOCX resumes are allowed.")
      );
    }

    cb(null, true);
  },
});

// Return upload errors as JSON
const uploadResume = (req, res, next) => {
  multerUpload.single("resume")(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          message: "Resume must be 5 MB or smaller.",
        });
      }

      return res.status(400).json({
        message: err.message || "Resume upload failed.",
      });
    }

    return res.status(400).json({
      message: err.message || "Invalid resume file.",
    });
  });
};

const deleteUploadedResume = (file) => {
  if (file?.path && fs.existsSync(file.path)) {
    fs.unlinkSync(file.path);
  }
};

// ============================================
// POST /api/job-applications
// Job seeker applies for a job
// ============================================

router.post(
  "/",
  requireAuth,
  requireRole("jobSeeker"),
  uploadResume,
  async (req, res) => {
    try {
      const {
        jobId,
        fullName,
        phone,
        education,
        experience = "",
        skills,
        coverLetter = "",
      } = req.body;

      const resumeFile = req.file;

      if (
        typeof jobId !== "string" ||
        typeof fullName !== "string" ||
        typeof phone !== "string" ||
        typeof education !== "string" ||
        typeof experience !== "string" ||
        typeof skills !== "string" ||
        typeof coverLetter !== "string"
      ) {
        deleteUploadedResume(resumeFile);

        return res.status(400).json({
          message: "Please provide all required application details.",
        });
      }

      if (!resumeFile) {
        return res.status(400).json({
          message: "Please upload your resume.",
        });
      }

      const cleanName = fullName.trim();
      const cleanPhone = phone.replace(/\D/g, "");
      const cleanEducation = education.trim();
      const cleanSkills = skills.trim();
      const cleanExperience = experience.trim();
      const cleanCoverLetter = coverLetter.trim();

      if (
        cleanName.length < 3 ||
        cleanName.length > 60 ||
        !/^[A-Za-z\s.'-]+$/.test(cleanName)
      ) {
        deleteUploadedResume(resumeFile);

        return res.status(400).json({
          message: "Please enter a valid name.",
        });
      }

      if (!/^\d{10}$/.test(cleanPhone)) {
        deleteUploadedResume(resumeFile);

        return res.status(400).json({
          message: "Enter a valid 10-digit phone number.",
        });
      }

      if (
        cleanEducation.length < 2 ||
        cleanEducation.length > 200
      ) {
        deleteUploadedResume(resumeFile);

        return res.status(400).json({
          message: "Education must contain 2 to 200 characters.",
        });
      }

      if (
        cleanSkills.length < 2 ||
        cleanSkills.length > 500
      ) {
        deleteUploadedResume(resumeFile);

        return res.status(400).json({
          message: "Skills must contain 2 to 500 characters.",
        });
      }

      if (cleanExperience.length > 1000) {
        deleteUploadedResume(resumeFile);

        return res.status(400).json({
          message: "Experience cannot exceed 1000 characters.",
        });
      }

      if (cleanCoverLetter.length > 2000) {
        deleteUploadedResume(resumeFile);

        return res.status(400).json({
          message: "Cover letter cannot exceed 2000 characters.",
        });
      }

      // Find job
      const job = await prisma.job.findUnique({
        where: {
          id: jobId,
        },
      });

      if (!job) {
        deleteUploadedResume(resumeFile);

        return res.status(404).json({
          message: "Job not found.",
        });
      }

      if (job.status !== "active") {
        deleteUploadedResume(resumeFile);

        return res.status(400).json({
          message: "This job is no longer accepting applications.",
        });
      }

      if (job.employerId === req.userId) {
        deleteUploadedResume(resumeFile);

        return res.status(403).json({
          message: "You cannot apply to your own job.",
        });
      }

      // Get authenticated applicant
      const applicant = await prisma.user.findUnique({
        where: {
          id: req.userId,
        },
        select: {
          id: true,
          name: true,
          email: true,
        },
      });

      if (!applicant) {
        deleteUploadedResume(resumeFile);

        return res.status(404).json({
          message: "Applicant account not found.",
        });
      }

      // Save application
      const application = await prisma.jobApplication.create({
        data: {
          jobId: job.id,
          applicantId: applicant.id,
          employerId: job.employerId,

          jobTitle: job.title,
          company: job.company,
          location: job.location,

          applicantName: cleanName,
          applicantEmail: applicant.email,

          phone: cleanPhone,
          education: cleanEducation,
          experience: cleanExperience,
          skills: cleanSkills,

          resumeLink: resumeFile.filename,
          resumeName: path.basename(resumeFile.originalname),
          resumeType: resumeFile.mimetype,
          resumeSize: resumeFile.size,

          coverLetter: cleanCoverLetter,
        },
      });

      return res.status(201).json({
        message: "Application submitted successfully.",
        application: {
          ...application,
          resumeDownloadUrl: `/api/job-applications/${application.id}/resume`,
        },
      });
    } catch (error) {
      deleteUploadedResume(req.file);

      if (error.code === "P2002") {
        return res.status(409).json({
          message: "You have already applied for this job.",
        });
      }

      console.error("Application submission error:", error);

      return res.status(500).json({
        message: "Unable to submit application.",
      });
    }
  }
);

// ============================================
// GET /api/job-applications/mine
// Job seeker views their applications
// ============================================

router.get(
  "/mine",
  requireAuth,
  requireRole("jobSeeker"),
  async (req, res) => {
    try {
      const applications = await prisma.jobApplication.findMany({
        where: {
          applicantId: req.userId,
        },

        include: {
          job: {
            select: {
              id: true,
              title: true,
              company: true,
              location: true,
              type: true,
              salary: true,
              status: true,
            },
          },
        },

        orderBy: {
          appliedAt: "desc",
        },
      });

      const formattedApplications = applications.map((application) => ({
        ...application,
        resumeDownloadUrl: `/api/job-applications/${application.id}/resume`,
      }));

      return res.json({
        applications: formattedApplications,
      });
    } catch (error) {
      console.error("Fetch applications error:", error);

      return res.status(500).json({
        message: "Unable to fetch your applications.",
      });
    }
  }
);

// ============================================
// GET /api/job-applications/job/:jobId
// Employer views applications for a job
// ============================================

router.get(
  "/job/:jobId",
  requireAuth,
  requireRole("employer"),
  async (req, res) => {
    try {
      const job = await prisma.job.findFirst({
        where: {
          id: req.params.jobId,
          employerId: req.userId,
        },
      });

      if (!job) {
        return res.status(404).json({
          message: "Job not found or access denied.",
        });
      }

      const applications = await prisma.jobApplication.findMany({
        where: {
          jobId: job.id,
          employerId: req.userId,
        },
        orderBy: {
          appliedAt: "desc",
        },
      });

      const formattedApplications = applications.map((application) => ({
        ...application,
        resumeDownloadUrl: `/api/job-applications/${application.id}/resume`,
      }));

      return res.json({
        job: {
          id: job.id,
          title: job.title,
          company: job.company,
        },
        totalApplications: formattedApplications.length,
        applications: formattedApplications,
      });
    } catch (error) {
      console.error("Employer applications error:", error);

      return res.status(500).json({
        message: "Unable to fetch applications.",
      });
    }
  }
);

// ============================================
// GET /api/job-applications/:id/resume
// Applicant or job employer views resume
// ============================================

router.get(
  "/:id/resume",
  requireAuth,
  async (req, res) => {
    try {
      const application = await prisma.jobApplication.findUnique({
        where: {
          id: req.params.id,
        },
        select: {
          id: true,
          applicantId: true,
          employerId: true,
          resumeLink: true,
          resumeName: true,
        },
      });

      if (!application) {
        return res.status(404).json({
          message: "Application not found.",
        });
      }

      const isApplicant = application.applicantId === req.userId;
      const isEmployer = application.employerId === req.userId;

      if (!isApplicant && !isEmployer) {
        return res.status(403).json({
          message: "You are not allowed to access this resume.",
        });
      }

      const safeFileName = path.basename(application.resumeLink);
      const filePath = path.join(resumeDirectory, safeFileName);

      if (!fs.existsSync(filePath)) {
        return res.status(404).json({
          message: "Resume file not found on the server.",
        });
      }

      return res.download(
        filePath,
        application.resumeName || "resume"
      );
    } catch (error) {
      console.error("Resume download error:", error);

      return res.status(500).json({
        message: "Unable to download resume.",
      });
    }
  }
);

// ============================================
// PATCH /api/job-applications/:id/status
// Employer changes status + email notification
// ============================================



router.patch(
  "/:id/status",
  requireAuth,
  requireRole("employer"),
  async (req, res) => {
    try {
      const { status } = req.body;

      const validStatuses = [
        "pending",
        "selected",
        "rejected",
      ];

      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          message: "Invalid application status.",
        });
      }

      // 1. Verify application ownership
      const existingApplication = await prisma.jobApplication.findFirst({
        where: {
          id: req.params.id,
          employerId: req.userId,
        },
      });

      if (!existingApplication) {
        return res.status(404).json({
          message: "Application not found.",
        });
      }

      // 2. Update application status
      const application = await prisma.jobApplication.update({
        where: {
          id: existingApplication.id,
        },
        data: {
          status,
        },
      });

      let notificationCreated = false;
      let notificationSent = false;

      // 3. Create notification only if status actually changed
      if (
        existingApplication.status !== status &&
        (status === "selected" || status === "rejected")
      ) {
        const title =
          status === "selected"
            ? "Congratulations! You have been selected"
            : "Application Status Updated";

        const message =
          status === "selected"
            ? `You have been selected for ${application.jobTitle} at ${application.company}. Check your applications for further details.`
            : `Your application for ${application.jobTitle} at ${application.company} was not selected. Keep exploring other opportunities!`;

        try {
          await prisma.notification.create({
            data: {
              userId: application.applicantId,
              title,
              message,
              type: "application_status",
              link: "/my-applications",
            },
          });

          notificationCreated = true;

          console.log(
            `In-app notification created for ${application.applicantId}`
          );
        } catch (notificationError) {
          console.error(
            "Notification creation failed:",
            notificationError.message
          );
        }

        // 4. Send email notification
        try {
          notificationSent =
            await sendApplicationStatusEmail(application);

          if (notificationSent) {
            console.log(
              `Status email sent to ${application.applicantEmail}`
            );
          }
        } catch (emailError) {
          console.error(
            "Application email notification failed:",
            emailError.message
          );
        }
      }

      // 5. Return response
      return res.json({
        message: "Application status updated successfully.",
        notificationCreated,
        notificationSent,
        application,
      });

    } catch (error) {
      console.error("Status update error:", error);

      return res.status(500).json({
        message: "Unable to update application status.",
      });
    }
  }
);


export default router;

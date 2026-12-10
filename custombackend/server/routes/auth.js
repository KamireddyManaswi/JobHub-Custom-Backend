
import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { rateLimit } from "express-rate-limit";
import { OAuth2Client } from "google-auth-library";

import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

// ============================================
// GENERATE JWT TOKEN
// ============================================

function generateToken(userId) {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// ============================================
// PASSWORD VALIDATION
// ============================================

function validatePassword(password) {
  if (typeof password !== "string" || password.length < 8) {
    return "Password must contain at least 8 characters";
  }

  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter";
  }

  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter";
  }

  if (!/[0-9]/.test(password)) {
    return "Password must contain at least one number";
  }

  if (!/[^A-Za-z0-9\s]/.test(password)) {
    return "Password must contain at least one special character";
  }

  return null;
}

// ============================================
// EMAIL TRANSPORTER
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

// ============================================
// HASH OTP / RESET TOKEN
// ============================================

function hashResetToken(value) {
  return crypto
    .createHmac("sha256", process.env.JWT_SECRET)
    .update(value)
    .digest("hex");
}

// ============================================
// PASSWORD RESET RATE LIMITERS
// ============================================

// Maximum 10 password-reset requests per IP in 15 minutes.
const forgotPasswordIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message:
      "Too many password reset requests. Please try again after 15 minutes.",
  },
});

// Maximum 3 password-reset requests for the same email in 15 minutes.
const forgotPasswordEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  keyGenerator: (req) => {
    const email = req.body?.email;

    return typeof email === "string"
      ? email.trim().toLowerCase()
      : "invalid-email";
  },
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message:
      "Too many OTP requests for this email. Please try again after 15 minutes.",
  },
});

// ============================================
// REGISTRATION OTP RATE LIMITERS
// ============================================

// Maximum 10 registration OTP requests per IP in 15 minutes.
const registrationOtpIpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message:
      "Too many verification requests. Please try again after 15 minutes.",
  },
});

// Maximum 3 registration OTP requests for the same email in 15 minutes.
const registrationOtpEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  keyGenerator: (req) => {
    const email = req.body?.email;

    return typeof email === "string"
      ? email.trim().toLowerCase()
      : "invalid-email";
  },
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message:
      "Too many OTP requests for this email. Please try again after 15 minutes.",
  },
});

// ============================================
// POST /api/auth/forgot-password
// Generate and email a six-digit OTP
// ============================================

router.post(
  "/forgot-password",
  forgotPasswordIpLimiter,
  forgotPasswordEmailLimiter,
  async (req, res) => {
    try {
      const { email } = req.body;

      if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
          message: "Please provide your email address",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      const user = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });

      const genericMessage =
        "If an account exists with this email, a verification code has been sent.";

      if (!user) {
        return res.json({ message: genericMessage });
      }

      const otp = crypto.randomInt(100000, 1000000).toString();
      const tokenHash = hashResetToken(otp);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await prisma.passwordResetToken.deleteMany({
        where: { userId: user.id },
      });

      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
          attempts: 0,
          verifiedAt: null,
        },
      });

      try {
        await transporter.sendMail({
          from: process.env.EMAIL_FROM,
          to: user.email,
          subject: "Your JobHub Password Reset Code",

          text: `Hello ${user.name},

Your JobHub password reset verification code is:

${otp}

This code expires in 10 minutes.

If you did not request a password reset, please ignore this email.

Thanks,
JobHub Team`,

          html: `
            <div style="
              font-family: Arial, sans-serif;
              max-width: 550px;
              margin: auto;
              padding: 25px;
              border: 1px solid #e5e7eb;
              border-radius: 10px;
            ">
              <h2 style="color: #2563eb;">
                JobHub Password Reset
              </h2>

              <p>Hello ${user.name},</p>

              <p>
                We received a request to reset your JobHub password.
                Use the verification code below:
              </p>

              <div style="
                background: #eff6ff;
                padding: 18px;
                text-align: center;
                border-radius: 8px;
                margin: 20px 0;
              ">
                <h1 style="
                  color: #2563eb;
                  letter-spacing: 8px;
                  margin: 0;
                ">
                  ${otp}
                </h1>
              </div>

              <p>
                This code expires in
                <strong>10 minutes</strong>.
              </p>

              <p>
                If you did not request this, you can safely ignore
                this email.
              </p>

              <p>Thanks,<br />JobHub Team</p>
            </div>
          `,
        });
      } catch (emailError) {
        await prisma.passwordResetToken.deleteMany({
          where: { userId: user.id },
        });

        throw emailError;
      }

      return res.json({
        message: genericMessage,
      });
    } catch (error) {
      console.error("Forgot password error:", error);

      return res.status(500).json({
        message: "Unable to process password reset request",
      });
    }
  }
);

// ============================================
// POST /api/auth/verify-reset-otp
// Verify the six-digit OTP
// ============================================

router.post("/verify-reset-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (
      typeof email !== "string" ||
      typeof otp !== "string" ||
      !email.trim() ||
      !/^\d{6}$/.test(otp)
    ) {
      return res.status(400).json({
        message: "Please provide a valid email and six-digit OTP",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired verification code",
      });
    }

    const resetRecord = await prisma.passwordResetToken.findUnique({
      where: { userId: user.id },
    });

    if (!resetRecord) {
      return res.status(400).json({
        message: "Invalid or expired verification code",
      });
    }

    if (resetRecord.expiresAt <= new Date()) {
      await prisma.passwordResetToken.deleteMany({
        where: { userId: user.id },
      });

      return res.status(400).json({
        message: "Verification code has expired. Request a new code.",
      });
    }

    if (resetRecord.verifiedAt) {
      return res.status(400).json({
        message: "This verification code has already been used",
      });
    }

    if (resetRecord.attempts >= 5) {
      await prisma.passwordResetToken.deleteMany({
        where: { userId: user.id },
      });

      return res.status(429).json({
        message: "Too many incorrect attempts. Request a new code.",
      });
    }

    const submittedHash = hashResetToken(otp);

    if (submittedHash !== resetRecord.tokenHash) {
      const updatedRecord = await prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: {
          attempts: { increment: 1 },
        },
      });

      if (updatedRecord.attempts >= 5) {
        await prisma.passwordResetToken.deleteMany({
          where: { userId: user.id },
        });

        return res.status(429).json({
          message: "Too many incorrect attempts. Request a new code.",
        });
      }

      return res.status(400).json({
        message: "Incorrect verification code",
        attemptsRemaining: 5 - updatedRecord.attempts,
      });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    await prisma.passwordResetToken.update({
      where: { id: resetRecord.id },
      data: {
        tokenHash: hashResetToken(resetToken),
        verifiedAt: new Date(),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    return res.json({
      message: "OTP verified successfully",
      resetToken,
    });
  } catch (error) {
    console.error("Verify OTP error:", error);

    return res.status(500).json({
      message: "Unable to verify OTP",
    });
  }
});

// ============================================
// POST /api/auth/reset-password
// Set new password after OTP verification
// ============================================

router.post("/reset-password", async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (
      typeof resetToken !== "string" ||
      typeof newPassword !== "string" ||
      !resetToken ||
      !newPassword
    ) {
      return res.status(400).json({
        message: "Reset authorization and new password are required",
      });
    }

    const passwordError = validatePassword(newPassword);

    if (passwordError) {
      return res.status(400).json({
        message: passwordError,
      });
    }

    const tokenHash = hashResetToken(resetToken);

    const resetRecord = await prisma.passwordResetToken.findFirst({
      where: {
        tokenHash,
        verifiedAt: {
          not: null,
        },
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (!resetRecord) {
      return res.status(400).json({
        message: "Reset authorization is invalid or has expired",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetRecord.userId },
        data: {
          password: hashedPassword,
        },
      }),

      prisma.passwordResetToken.delete({
        where: { id: resetRecord.id },
      }),
    ]);

    return res.json({
      message:
        "Password reset successfully. Please login with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      message: "Unable to reset password",
    });
  }
});

// ============================================
// POST /api/auth/google
// Google Sign-In
// ============================================

router.post("/google", async (req, res) => {
  try {
    const { credential } = req.body;

    if (!process.env.GOOGLE_CLIENT_ID) {
      console.error("GOOGLE_CLIENT_ID is missing from backend .env");

      return res.status(500).json({
        message: "Google authentication is not configured",
      });
    }

    if (typeof credential !== "string" || !credential) {
      return res.status(400).json({
        message: "Google credential is required",
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (
      !payload ||
      !payload.email ||
      payload.email_verified !== true
    ) {
      return res.status(401).json({
        message: "Google account email is not verified",
      });
    }

    const normalizedEmail = payload.email.trim().toLowerCase();

    let user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      const randomPassword = crypto.randomBytes(32).toString("hex");
      const hashedPassword = await bcrypt.hash(randomPassword, 12);

      try {
        user = await prisma.user.create({
          data: {
            name: payload.name || normalizedEmail.split("@")[0],
            email: normalizedEmail,
            password: hashedPassword,
            role: "jobSeeker",
          },
        });
      } catch (createError) {
        if (createError.code === "P2002") {
          user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
          });
        } else {
          throw createError;
        }
      }
    }

    if (!user) {
      return res.status(500).json({
        message: "Unable to create or retrieve your account",
      });
    }

    const token = generateToken(user.id);

    return res.json({
      message: "Google login successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    console.error("Google login error:", error);

    return res.status(401).json({
      message: "Google authentication failed. Please try again.",
    });
  }
});

// ============================================
// POST /api/auth/signup
// Send registration verification OTP
// ============================================

router.post(
  "/signup",
  async (req, res) => {
    try {
      const {
        name,
        email,
        password,
        role = "jobSeeker",
      } = req.body;

      if (!["jobSeeker", "employer"].includes(role)) {
        return res.status(400).json({
          message: "Invalid user role",
        });
      }

      if (
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string"
      ) {
        return res.status(400).json({
          message: "Name, email and password are required",
        });
      }

      const normalizedName = name.trim();
      const normalizedEmail = email.trim().toLowerCase();

      if (
        normalizedName.length < 2 ||
        normalizedName.length > 80
      ) {
        return res.status(400).json({
          message: "Name must contain 2 to 80 characters",
        });
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({
          message: "Please provide a valid email address",
        });
      }

      const passwordError = validatePassword(password);

      if (passwordError) {
        return res.status(400).json({
          message: passwordError,
        });
      }

      const existingUser = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (existingUser) {
        return res.status(409).json({
          message: "Email is already registered",
        });
      }

      const hashedPassword = await bcrypt.hash(password, 12);
      const otp = crypto.randomInt(100000, 1000000).toString();
      const otpHash = hashResetToken(otp);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await prisma.registrationVerification.upsert({
        where: { email: normalizedEmail },
        update: {
          name: normalizedName,
          passwordHash: hashedPassword,
          role,
          otpHash,
          expiresAt,
          attempts: 0,
        },
        create: {
          name: normalizedName,
          email: normalizedEmail,
          passwordHash: hashedPassword,
          role,
          otpHash,
          expiresAt,
          attempts: 0,
        },
      });

      try {
        await transporter.sendMail({
          from: process.env.EMAIL_FROM,
          to: normalizedEmail,
          subject: "Verify Your JobHub Account",

          text: `Hello ${normalizedName},

Welcome to JobHub!

Your email verification code is:

${otp}

This code expires in 10 minutes.

If you did not request this email, please ignore it.

Thanks,
JobHub Team`,

          html: `
            <div style="
              font-family: Arial, sans-serif;
              max-width: 550px;
              margin: auto;
              padding: 25px;
              border: 1px solid #e5e7eb;
              border-radius: 10px;
            ">
              <h2 style="color: #2563eb;">
                Welcome to JobHub!
              </h2>

              <p>Hello ${normalizedName},</p>

              <p>
                Please verify your email address using this
                six-digit verification code:
              </p>

              <div style="
                background: #eff6ff;
                padding: 18px;
                text-align: center;
                border-radius: 8px;
                margin: 20px 0;
              ">
                <h1 style="
                  color: #2563eb;
                  letter-spacing: 8px;
                  margin: 0;
                ">
                  ${otp}
                </h1>
              </div>

              <p>
                This code expires in
                <strong>10 minutes</strong>.
              </p>

              <p>Thanks,<br />JobHub Team</p>
            </div>
          `,
        });
      } catch (emailError) {
        await prisma.registrationVerification.deleteMany({
          where: { email: normalizedEmail },
        });

        throw emailError;
      }

      return res.status(200).json({
        message: "Verification code sent to your email.",
        email: normalizedEmail,
      });
    } catch (error) {
      console.error("Signup OTP error:", error);

      return res.status(500).json({
        message: "Unable to send verification code. Please try again.",
      });
    }
  }
);

// ============================================
// POST /api/auth/resend-registration-otp
// Resend registration verification OTP
// ============================================

router.post(
  "/resend-registration-otp",
  registrationOtpIpLimiter,
  registrationOtpEmailLimiter,
  async (req, res) => {
    try {
      const { email } = req.body;

      if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
          message: "Please provide a valid email address.",
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      const verification =
        await prisma.registrationVerification.findUnique({
          where: { email: normalizedEmail },
        });

      // Do not reveal whether a pending registration exists.
      if (!verification) {
        return res.json({
          message:
            "If a pending registration exists, a new verification code has been sent.",
        });
      }

      const otp = crypto.randomInt(100000, 1000000).toString();
      const otpHash = hashResetToken(otp);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await prisma.registrationVerification.update({
        where: { email: normalizedEmail },
        data: {
          otpHash,
          expiresAt,
          attempts: 0,
        },
      });

      await transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to: normalizedEmail,
        subject: "Your New JobHub Verification Code",

        text: `Hello ${verification.name},

Your new JobHub email verification code is:

${otp}

This code expires in 10 minutes.

If you did not request this code, please ignore this email.

Thanks,
JobHub Team`,

        html: `
          <div style="
            font-family: Arial, sans-serif;
            max-width: 550px;
            margin: auto;
            padding: 25px;
            border: 1px solid #e5e7eb;
            border-radius: 10px;
          ">
            <h2 style="color: #2563eb;">
              JobHub Email Verification
            </h2>

            <p>Hello ${verification.name},</p>

            <p>
              Here is your new six-digit email verification code:
            </p>

            <div style="
              background: #eff6ff;
              padding: 18px;
              text-align: center;
              border-radius: 8px;
              margin: 20px 0;
            ">
              <h1 style="
                color: #2563eb;
                letter-spacing: 8px;
                margin: 0;
              ">
                ${otp}
              </h1>
            </div>

            <p>This code expires in <strong>10 minutes</strong>.</p>

            <p>Thanks,<br />JobHub Team</p>
          </div>
        `,
      });

      return res.json({
        message: "A new verification code has been sent to your email.",
      });
    } catch (error) {
      console.error("Resend registration OTP error:", error);

      return res.status(500).json({
        message: "Unable to resend verification code. Please try again.",
      });
    }
  }
);

// ============================================
// POST /api/auth/verify-registration-otp
// Verify OTP and create the actual user account
// ============================================

router.post("/verify-registration-otp", async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (
      typeof email !== "string" ||
      typeof otp !== "string" ||
      !email.trim() ||
      !/^\d{6}$/.test(otp)
    ) {
      return res.status(400).json({
        message: "Please provide a valid email and six-digit OTP",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const verification = await prisma.registrationVerification.findUnique({
      where: { email: normalizedEmail },
    });

    if (!verification) {
      return res.status(400).json({
        message: "No pending registration found. Please register again.",
      });
    }

    if (verification.expiresAt <= new Date()) {
      await prisma.registrationVerification.deleteMany({
        where: { email: normalizedEmail },
      });

      return res.status(400).json({
        message: "Verification code expired. Please register again.",
      });
    }

    if (verification.attempts >= 5) {
      await prisma.registrationVerification.deleteMany({
        where: { email: normalizedEmail },
      });

      return res.status(429).json({
        message: "Too many incorrect attempts. Please register again.",
      });
    }

    const submittedHash = hashResetToken(otp);

    if (submittedHash !== verification.otpHash) {
      const updated = await prisma.registrationVerification.update({
        where: { id: verification.id },
        data: {
          attempts: { increment: 1 },
        },
      });

      if (updated.attempts >= 5) {
        await prisma.registrationVerification.deleteMany({
          where: { email: normalizedEmail },
        });

        return res.status(429).json({
          message: "Too many incorrect attempts. Please register again.",
        });
      }

      return res.status(400).json({
        message: "Incorrect verification code",
        attemptsRemaining: 5 - updated.attempts,
      });
    }

    const user = await prisma.$transaction(async (tx) => {
      const existingUser = await tx.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (existingUser) {
        throw new Error("EMAIL_ALREADY_REGISTERED");
      }

      const createdUser = await tx.user.create({
        data: {
          name: verification.name,
          email: verification.email,
          password: verification.passwordHash,
          role: verification.role,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          createdAt: true,
        },
      });

      await tx.registrationVerification.delete({
        where: { id: verification.id },
      });

      return createdUser;
    });

    const token = generateToken(user.id);

    return res.status(201).json({
      message: "Email verified and account created successfully!",
      user,
      token,
    });
  } catch (error) {
    if (
      error.message === "EMAIL_ALREADY_REGISTERED" ||
      error.code === "P2002"
    ) {
      return res.status(409).json({
        message: "Email is already registered",
      });
    }

    console.error("Registration OTP verification error:", error);

    return res.status(500).json({
      message: "Unable to verify email. Please try again.",
    });
  }
});

// ============================================
// POST /api/auth/login
// Login existing user
// ============================================

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const token = generateToken(user.id);

    return res.json({
      message: "Login successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token,
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Unable to login",
    });
  }
});

// ============================================
// DELETE /api/auth/delete-account
// Permanently delete the logged-in user's account
// ============================================

router.delete("/delete-account", requireAuth, async (req, res) => {
  try {
    const { confirmation, email } = req.body;

    if (confirmation !== "DELETE") {
      return res.status(400).json({
        message: 'Please type "DELETE" to confirm account deletion.',
      });
    }

    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({
        message: "Please enter your registered email address.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        email: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "Account not found.",
      });
    }

    if (user.email.toLowerCase() !== normalizedEmail) {
      return res.status(400).json({
        message: "The email address does not match your account.",
      });
    }

    await prisma.$transaction(async (tx) => {
      // Delete any pending registration verification for this email.
      await tx.registrationVerification.deleteMany({
        where: { email: normalizedEmail },
      });

      // Related records are deleted through database cascade rules.
      await tx.user.delete({
        where: { id: user.id },
      });
    });

    return res.json({
      message: "Your JobHub account has been permanently deleted.",
    });
  } catch (error) {
    console.error("Delete account error:", error);

    return res.status(500).json({
      message: "Unable to delete your account. Please try again.",
    });
  }
});

// ============================================
// GET /api/auth/me
// Fetch logged-in user's complete profile
// ============================================

router.get("/me", requireAuth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        location: true,
        bio: true,
        skills: true,
        education: true,
        resumeUrl: true,
        photoURL: true,
        headline: true,
        experience: true,
        projects: true,
        certifications: true,
        linkedinUrl: true,
        githubUrl: true,
        portfolioUrl: true,
        graduationYear: true,
        profileVisibility: true,
        industry: true,
        companyLocation: true,
        companyName: true,
        companyWebsite: true,
        companyDescription: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.json({ user });
  } catch (error) {
    console.error("Fetch user error:", error);

    return res.status(500).json({
      message: "Unable to fetch user",
    });
  }
});

// ============================================
// PATCH /api/auth/me
// Update logged-in user's profile
// ============================================

router.patch("/me", requireAuth, async (req, res) => {
  try {
    const currentUser = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { role: true },
    });

    if (!currentUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Fields shared by both roles.
    const commonFields = [
      "name",
      "phone",
      "location",
      "bio",
      "photoURL",
    ];

    // Fields only job seekers can update.
    const jobSeekerFields = [
      "headline",
      "experience",
      "projects",
      "certifications",
      "skills",
      "education",
      "resumeUrl",
      "linkedinUrl",
      "githubUrl",
      "portfolioUrl",
      "graduationYear",
      "profileVisibility",
    ];

    // Fields only employers can update.
    const employerFields = [
      "companyName",
      "companyWebsite",
      "companyDescription",
      "industry",
      "companyLocation",
    ];

    const allowedFields = [
      ...commonFields,
      ...(currentUser.role === "jobSeeker"
        ? jobSeekerFields
        : employerFields),
    ];

    const updateData = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        const value = req.body[field];

        if (field === "profileVisibility") {
          if (typeof value !== "boolean") {
            return res.status(400).json({
              message: "Profile visibility must be true or false",
            });
          }

          updateData[field] = value;
        } else if (field === "graduationYear") {
          if (value === null || value === "") {
            updateData[field] = null;
          } else {
            const year = Number(value);

            if (
              !Number.isInteger(year) ||
              year < 1900 ||
              year > new Date().getFullYear() + 10
            ) {
              return res.status(400).json({
                message: "Enter a valid graduation year",
              });
            }

            updateData[field] = year;
          }
        } else {
          if (typeof value !== "string") {
            return res.status(400).json({
              message: `${field} must be a string`,
            });
          }

          updateData[field] = value.trim();
        }
      }
    }

    if (
      updateData.name !== undefined &&
      (updateData.name.length < 2 ||
        updateData.name.length > 80)
    ) {
      return res.status(400).json({
        message: "Name must contain 2 to 80 characters",
      });
    }

    if (
      updateData.phone &&
      !/^[6-9][0-9]{9}$/.test(updateData.phone)
    ) {
      return res.status(400).json({
        message: "Enter a valid 10-digit Indian phone number",
      });
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        message: "No valid profile fields provided",
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        phone: true,
        location: true,
        bio: true,
        skills: true,
        education: true,
        resumeUrl: true,
        photoURL: true,

        // Job seeker profile.
        headline: true,
        experience: true,
        projects: true,
        certifications: true,
        linkedinUrl: true,
        githubUrl: true,
        portfolioUrl: true,
        graduationYear: true,
        profileVisibility: true,

        // Employer profile.
        companyName: true,
        companyWebsite: true,
        companyDescription: true,
        industry: true,
        companyLocation: true,

        createdAt: true,
      },
    });

    return res.json({
      message: "Profile updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return res.status(500).json({
      message: "Unable to update profile",
    });
  }
});

export default router;

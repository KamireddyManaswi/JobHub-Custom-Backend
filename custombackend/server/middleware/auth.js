
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication token is required",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
}

// Checks the role stored in PostgreSQL
export function requireRole(...allowedRoles) {
  return async (req, res, next) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.userId },
        select: {
          id: true,
          role: true,
        },
      });

      if (!user) {
        return res.status(401).json({
          message: "User account not found",
        });
      }

      if (!allowedRoles.includes(user.role)) {
        return res.status(403).json({
          message: "You are not authorized to perform this action",
        });
      }

      req.user = user;
      next();
    } catch (error) {
      console.error("Role verification error:", error);

      return res.status(500).json({
        message: "Unable to verify user permissions",
      });
    }
  };
}

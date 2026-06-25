import rateLimit from "express-rate-limit";
import { sendError } from "../utils/response.js";

// Auth routes — very tight: 5 attempts per 15 minutes
export const authLimiter = rateLimit({
  windowMs:         15 * 60 * 1000,
  max:              5,
  standardHeaders:  true,
  legacyHeaders:    false,
  handler: (_req, res) => {
    sendError(res, "Too many attempts. Try again in 15 minutes.", 429);
  },
});

// General API — 100 requests per 15 minutes
export const apiLimiter = rateLimit({
  windowMs:         15 * 60 * 1000,
  max:              100,
  standardHeaders:  true,
  legacyHeaders:    false,
  handler: (_req, res) => {
    sendError(res, "Too many requests. Slow down.", 429);
  },
});

// Export routes — 20 per minute (PDF/Excel generation is expensive)
export const exportLimiter = rateLimit({
  windowMs:         60 * 1000,
  max:              20,
  standardHeaders:  true,
  legacyHeaders:    false,
  handler: (_req, res) => {
    sendError(res, "Export rate limit reached. Wait a moment.", 429);
  },
});

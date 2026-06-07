import rateLimit from 'express-rate-limit';
import { config } from '../config';

export const rateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: {
    success: false,
    error: 'Too Many Requests',
    message: `Rate limit exceeded. You are allowed a maximum of ${config.rateLimit.max} requests per ${config.rateLimit.windowMs / 60000} minutes.`,
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false,  // Disable the legacy headers
});

export default rateLimiter;

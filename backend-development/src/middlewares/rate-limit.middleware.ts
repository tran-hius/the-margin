import rateLimit from 'express-rate-limit';
import { appConfig } from '../config/app.config.js';

export const generalRateLimiter = rateLimit({
  windowMs: appConfig.rateLimit.generalWindowMs,
  max: appConfig.rateLimit.generalMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'TOO_MANY_REQUESTS',
    message: 'Too many requests from this IP, please try again later.',
  },
});

export const authRateLimiter = rateLimit({
  windowMs: appConfig.rateLimit.authWindowMs,
  max: appConfig.rateLimit.authMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'TOO_MANY_AUTH_REQUESTS',
    message: 'Too many authentication attempts, please try again later.',
  },
});

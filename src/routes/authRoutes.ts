import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { login, refresh, register } from '../controllers/authController.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { loginSchema, refreshTokenSchema, registerSchema } from '../validation/schemas.js';

export const authRoutes = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again later.' }
});

authRoutes.post('/register', authLimiter, validate({ body: registerSchema }), asyncHandler(register));
authRoutes.post('/login', authLimiter, validate({ body: loginSchema }), asyncHandler(login));
authRoutes.post('/refresh', validate({ body: refreshTokenSchema }), asyncHandler(refresh));

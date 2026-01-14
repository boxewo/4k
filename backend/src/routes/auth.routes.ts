/**
 * Authentication Routes
 * Register, login, logout, refresh token
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler, ApiError } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import * as authService from '../services/auth.service.js';

export const authRouter = Router();

// Validation schemas
const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

/**
 * POST /api/auth/register
 * Register a new user
 */
authRouter.post('/register', asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = registerSchema.parse(req.body);

  const result = await authService.registerUser(email, password);

  res.status(201).json({
    message: 'Registration successful',
    user: result.user,
    tokens: result.tokens,
  });
}));

/**
 * POST /api/auth/login
 * Login with email and password
 */
authRouter.post('/login', asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = loginSchema.parse(req.body);

  const result = await authService.loginUser(email, password);

  res.json({
    message: 'Login successful',
    user: result.user,
    tokens: result.tokens,
  });
}));

/**
 * POST /api/auth/refresh
 * Refresh access token
 */
authRouter.post('/refresh', asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = refreshSchema.parse(req.body);

  const tokens = await authService.refreshAccessToken(refreshToken);

  res.json({
    message: 'Token refreshed',
    tokens,
  });
}));

/**
 * POST /api/auth/logout
 * Logout and invalidate refresh token
 */
authRouter.post('/logout', asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  if (refreshToken) {
    await authService.logoutUser(refreshToken);
  }

  res.json({ message: 'Logged out successfully' });
}));

/**
 * POST /api/auth/change-password
 * Change user password
 */
authRouter.post(
  '/change-password',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new ApiError(401, 'Not authenticated');
    }

    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);

    await authService.changePassword(req.user.id, currentPassword, newPassword);

    res.json({ message: 'Password changed successfully' });
  })
);

/**
 * GET /api/auth/me
 * Get current user info
 */
authRouter.get('/me', authenticate, asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Not authenticated');
  }

  res.json({ user: req.user });
}));

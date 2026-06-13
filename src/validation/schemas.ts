import { z } from 'zod';
import { TASK_STATUSES } from '../models/Task.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'A valid id is required');

const optionalSearch = z
  .string()
  .trim()
  .max(80, 'Search must be 80 characters or fewer')
  .optional()
  .transform((value) => value || undefined);

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: optionalSearch
});

export const taskListQuerySchema = paginationQuerySchema.extend({
  status: z.enum(TASK_STATUSES).optional()
});

export const idParamSchema = z.object({
  id: objectId
});

export const registerSchema = z.object({
  username: z.string().trim().min(3, 'Username must be 3-40 characters').max(40, 'Username must be 3-40 characters'),
  email: z.string().trim().toLowerCase().email('A valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters')
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('A valid email is required'),
  password: z.string().min(1, 'Password is required')
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required')
});

export const createTaskSchema = z.object({
  title: z.string().trim().min(3, 'Title must be 3-120 characters').max(120, 'Title must be 3-120 characters'),
  description: z.string().trim().max(1000, 'Description is too long').optional().default(''),
  status: z.enum(TASK_STATUSES).optional(),
  assignedTo: objectId.optional()
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be 3-120 characters').max(120, 'Title must be 3-120 characters').optional(),
    description: z.string().trim().max(1000, 'Description is too long').optional(),
    status: z.enum(TASK_STATUSES).optional(),
    assignedTo: objectId.optional()
  })
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required');

export const assignTeamLeadSchema = z.object({
  teamLeadId: objectId
});

import { Router } from 'express';
import { getUsers, updateTeamLead } from '../controllers/userController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assignTeamLeadSchema, idParamSchema, paginationQuerySchema } from '../validation/schemas.js';

export const userRoutes = Router();

userRoutes.use(requireAuth);
userRoutes.get('/', validate({ query: paginationQuerySchema }), asyncHandler(getUsers));
userRoutes.patch('/:id/team-lead', validate({ params: idParamSchema, body: assignTeamLeadSchema }), asyncHandler(updateTeamLead));

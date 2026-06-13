import { Router } from 'express';
import { createTask, deleteTask, getTask, getTasks, updateTask } from '../controllers/taskController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createTaskSchema, idParamSchema, taskListQuerySchema, updateTaskSchema } from '../validation/schemas.js';

export const taskRoutes = Router();

taskRoutes.use(requireAuth);

taskRoutes.get('/', validate({ query: taskListQuerySchema }), asyncHandler(getTasks));
taskRoutes.get('/:id', validate({ params: idParamSchema }), asyncHandler(getTask));
taskRoutes.post('/', validate({ body: createTaskSchema }), asyncHandler(createTask));
taskRoutes.patch('/:id', validate({ params: idParamSchema, body: updateTaskSchema }), asyncHandler(updateTask));
taskRoutes.delete('/:id', validate({ params: idParamSchema }), asyncHandler(deleteTask));

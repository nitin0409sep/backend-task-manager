import type { Response } from 'express';
import { Types } from 'mongoose';
import type { AuthRequest } from '../middleware/auth.js';
import { Task } from '../models/Task.js';
import { HttpError } from '../utils/httpError.js';
import { assertAssignable, assertTaskDeletable, assertTaskModifiable, assertTaskVisible, getTaskPermissionScope, getVisibleUserIds } from '../utils/permissions.js';
import { escapeRegex, paginationMeta } from '../utils/query.js';

const populateUsers = [
  { path: 'createdBy', select: 'username email role teamLead' },
  { path: 'assignedTo', select: 'username email role teamLead' }
];

export async function createTask(req: AuthRequest, res: Response) {
  const user = req.user!;
  const assignedTo = await assertAssignable(
    user,
    user.role === 'Employee' ? user._id : req.body.assignedTo || user._id
  );

  const task = await Task.create({
    title: req.body.title,
    description: req.body.description || '',
    status: req.body.status || 'pending',
    createdBy: user._id,
    assignedTo
  });

  const populated = await task.populate(populateUsers);
  res.status(201).json(populated);
}

export async function getTasks(req: AuthRequest, res: Response) {
  const user = req.user!;
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 10);
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const conditions: Record<string, unknown>[] = [];

  if (status) {
    conditions.push({ status });
  }

  if (user.role !== 'Manager') {
    const visibleUserIds = await getVisibleUserIds(user);
    conditions.push({ $or: [{ assignedTo: { $in: visibleUserIds } }, { createdBy: { $in: visibleUserIds } }] });
  }

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    conditions.push({ $or: [{ title: pattern }, { description: pattern }] });
  }

  const query = conditions.length ? { $and: conditions } : {};
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Task.find(query).populate(populateUsers).sort({ updatedAt: -1 }).skip(skip).limit(limit),
    Task.countDocuments(query)
  ]);

  res.json({ items, ...paginationMeta(page, limit, total) });
}

export async function getTask(req: AuthRequest, res: Response) {
  const user = req.user!;
  const task = await Task.findById(req.params.id);

  if (!task) {
    throw new HttpError(404, 'Task not found');
  }

  const permissionScope = await getTaskPermissionScope(user);
  await assertTaskVisible(user, task, permissionScope);
  const populated = await task.populate(populateUsers);
  res.json(populated);
}

export async function updateTask(req: AuthRequest, res: Response) {
  const user = req.user!;
  const task = await Task.findById(req.params.id);

  if (!task) {
    throw new HttpError(404, 'Task not found');
  }

  const permissionScope = await getTaskPermissionScope(user);
  await assertTaskVisible(user, task, permissionScope);

  const updatesTaskDetails = ['title', 'description', 'assignedTo'].some((field) => req.body[field] !== undefined);
  if (updatesTaskDetails) {
    await assertTaskModifiable(user, task, permissionScope);
  }

  if (req.body.title !== undefined) {
    task.title = req.body.title;
  }

  if (req.body.description !== undefined) {
    task.description = req.body.description;
  }

  if (req.body.status !== undefined) {
    task.status = req.body.status;
  }

  if (req.body.assignedTo !== undefined) {
    task.assignedTo = await assertAssignable(user, new Types.ObjectId(req.body.assignedTo));
  }

  await task.save();
  const populated = await task.populate(populateUsers);
  res.json(populated);
}

export async function deleteTask(req: AuthRequest, res: Response) {
  const user = req.user!;
  const task = await Task.findById(req.params.id);

  if (!task) {
    throw new HttpError(404, 'Task not found');
  }

  const permissionScope = await getTaskPermissionScope(user);
  await assertTaskVisible(user, task, permissionScope);
  await assertTaskDeletable(user, task, permissionScope);
  await task.deleteOne();

  res.status(204).send();
}

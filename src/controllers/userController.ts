import type { Response } from 'express';
import { Types } from 'mongoose';
import type { AuthRequest } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { HttpError } from '../utils/httpError.js';
import { escapeRegex, paginationMeta } from '../utils/query.js';

export async function getUsers(req: AuthRequest, res: Response) {
  const user = req.user!;
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 10);
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const conditions: Record<string, unknown>[] = [];

  if (user.role === 'Team Lead') {
    conditions.push({ $or: [{ _id: user._id }, { teamLead: user._id }] });
  } else if (user.role === 'Employee') {
    conditions.push({ _id: user._id });
  }

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    conditions.push({ $or: [{ username: pattern }, { email: pattern }] });
  }

  const query = conditions.length ? { $and: conditions } : {};
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    User.find(query).select('-password').sort({ role: 1, username: 1 }).skip(skip).limit(limit),
    User.countDocuments(query)
  ]);

  res.json({ items, ...paginationMeta(page, limit, total) });
}

export async function updateTeamLead(req: AuthRequest, res: Response) {
  const manager = req.user!;

  if (manager.role !== 'Manager') {
    throw new HttpError(403, 'Only Managers can assign team leads');
  }

  const employee = await User.findById(req.params.id);
  if (!employee || employee.role !== 'Employee') {
    throw new HttpError(404, 'Employee not found');
  }

  const { teamLeadId } = req.body;
  const teamLead = await User.findOne({
    _id: new Types.ObjectId(teamLeadId),
    role: 'Team Lead'
  });

  if (!teamLead) {
    throw new HttpError(404, 'Team Lead not found');
  }

  employee.teamLead = teamLead._id;
  await employee.save();

  res.json(employee);
}

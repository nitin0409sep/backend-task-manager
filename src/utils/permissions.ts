import { Types } from 'mongoose';
import { User, type IUser } from '../models/User.js';
import type { ITask } from '../models/Task.js';
import { HttpError } from './httpError.js';

type AuthUser = IUser & { _id: Types.ObjectId };

export type TaskPermissionScope = {
  visibleUserIds: Types.ObjectId[];
  teamEmployeeIds: Types.ObjectId[];
};

export function objectId(value: unknown) {
  return new Types.ObjectId(String(value));
}

function idValue(value: unknown) {
  if (value && typeof value === 'object' && '_id' in value) {
    return String((value as { _id: unknown })._id);
  }

  return String(value);
}

export function sameId(a: unknown, b: unknown) {
  return idValue(a) === idValue(b);
}

export async function getTaskPermissionScope(user: AuthUser): Promise<TaskPermissionScope> {
  if (user.role === 'Manager') {
    return { visibleUserIds: [], teamEmployeeIds: [] };
  }

  if (user.role === 'Team Lead') {
    const employees = await User.find({ teamLead: user._id }).select('_id');
    const teamEmployeeIds = employees.map((employee) => employee._id);

    return {
      visibleUserIds: [user._id, ...teamEmployeeIds],
      teamEmployeeIds
    };
  }

  return { visibleUserIds: [user._id], teamEmployeeIds: [] };
}

export async function getVisibleUserIds(user: AuthUser) {
  if (user.role === 'Manager') {
    const users = await User.find().select('_id');
    return users.map((item) => item._id);
  }

  const scope = await getTaskPermissionScope(user);
  return scope.visibleUserIds;
}

export async function assertAssignable(user: AuthUser, assigneeId: unknown) {
  const requestedId = objectId(assigneeId);

  if (user.role === 'Manager') {
    const assignee = await User.findById(requestedId);
    if (!assignee) {
      throw new HttpError(404, 'Assigned user not found');
    }
    return requestedId;
  }

  if (user.role === 'Team Lead') {
    if (sameId(user._id, requestedId)) {
      return requestedId;
    }

    const employee = await User.findOne({
      _id: requestedId,
      role: 'Employee',
      teamLead: user._id
    });

    if (!employee) {
      throw new HttpError(403, 'Team Leads can assign tasks only to themselves or their team members');
    }

    return requestedId;
  }

  if (!sameId(user._id, requestedId)) {
    throw new HttpError(403, 'Employees can assign tasks only to themselves');
  }

  return user._id;
}

export async function assertTaskVisible(user: AuthUser, task: ITask, scope?: TaskPermissionScope) {
  if (user.role === 'Manager') {
    return;
  }

  const permissionScope = scope || await getTaskPermissionScope(user);
  const canSee = permissionScope.visibleUserIds.some((id) => sameId(id, task.assignedTo) || sameId(id, task.createdBy));

  if (!canSee) {
    throw new HttpError(403, 'You do not have permission to access this task');
  }
}

export async function assertTaskDeletable(user: AuthUser, task: ITask, scope?: TaskPermissionScope) {
  if (user.role === 'Manager') {
    return;
  }

  if (user.role === 'Employee') {
    if (sameId(task.createdBy, user._id)) {
      return;
    }

    throw new HttpError(403, 'Employees can delete only tasks they created');
  }

  const permissionScope = scope || await getTaskPermissionScope(user);
  const createdByTeamLead = sameId(task.createdBy, user._id);
  const createdByTeamEmployee = permissionScope.teamEmployeeIds.some((id) => sameId(id, task.createdBy));

  if (createdByTeamLead || createdByTeamEmployee) {
    return;
  }

  throw new HttpError(403, 'Team Leads can delete only tasks they created or tasks created by their team members');
}

export async function assertTaskModifiable(user: AuthUser, task: ITask, scope?: TaskPermissionScope) {
  if (user.role === 'Manager') {
    return;
  }

  if (user.role === 'Employee') {
    if (sameId(task.createdBy, user._id)) {
      return;
    }

    throw new HttpError(403, 'Employees can modify only tasks they created');
  }

  const permissionScope = scope || await getTaskPermissionScope(user);
  const createdByTeamLead = sameId(task.createdBy, user._id);
  const createdByTeamEmployee = permissionScope.teamEmployeeIds.some((id) => sameId(id, task.createdBy));

  if (createdByTeamLead || createdByTeamEmployee) {
    return;
  }

  throw new HttpError(403, 'Team Leads can modify only tasks they created or tasks created by their team members');
}

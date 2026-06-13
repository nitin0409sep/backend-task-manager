import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { Types } from 'mongoose';
import { env } from '../config/env.js';
import { User, type IUser } from '../models/User.js';
import { HttpError } from '../utils/httpError.js';

export interface AuthRequest extends Request {
  user?: IUser & { _id: Types.ObjectId };
}

type JwtPayload = {
  userId: string;
  tokenType?: 'access' | 'refresh';
};

export async function requireAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      throw new HttpError(401, 'Authentication token is required');
    }

    const payload = jwt.verify(token, env.jwtSecret) as JwtPayload;
    if (payload.tokenType && payload.tokenType !== 'access') {
      throw new HttpError(401, 'Access token is required');
    }

    const user = await User.findById(payload.userId).select('+password');

    if (!user) {
      throw new HttpError(401, 'Authenticated user no longer exists');
    }

    req.user = user as AuthRequest['user'];
    next();
  } catch (error) {
    next(error instanceof HttpError ? error : new HttpError(401, 'Invalid or expired token'));
  }
}

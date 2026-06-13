import type { Request, Response } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { HydratedDocument, Types } from 'mongoose';
import { env } from '../config/env.js';
import { User, type IUser } from '../models/User.js';
import { HttpError } from '../utils/httpError.js';

type TokenType = 'access' | 'refresh';

type TokenPayload = {
  userId: string;
  tokenType: TokenType;
};

function signToken(userId: Types.ObjectId, tokenType: TokenType, expiresIn: string) {
  const options: SignOptions = {
    expiresIn: expiresIn as SignOptions['expiresIn']
  };

  return jwt.sign({ userId: String(userId), tokenType }, env.jwtSecret, options);
}

function buildAuthResponse(user: HydratedDocument<IUser>) {
  const accessToken = signToken(user._id, 'access', env.jwtExpiresIn);
  const refreshToken = signToken(user._id, 'refresh', env.jwtRefreshExpiresIn);

  return {
    user,
    token: accessToken,
    accessToken,
    refreshToken
  };
}

export async function register(req: Request, res: Response) {
  const { username, email, password } = req.body;
  const existing = await User.findOne({ email });

  if (existing) {
    throw new HttpError(409, 'Email is already registered');
  }

  const user = await User.create({
    username,
    email,
    password,
    role: 'Employee'
  });

  res.status(201).json(buildAuthResponse(user));
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  const user = await User.findOne({ email });

  if (!user || !(await user.comparePassword(password))) {
    throw new HttpError(401, 'Invalid email or password');
  }

  res.json(buildAuthResponse(user));
}

export async function refresh(req: Request, res: Response) {
  try {
    const payload = jwt.verify(req.body.refreshToken, env.jwtSecret) as TokenPayload;

    if (payload.tokenType !== 'refresh') {
      throw new HttpError(401, 'Invalid refresh token');
    }

    const user = await User.findById(payload.userId);
    if (!user) {
      throw new HttpError(401, 'Authenticated user no longer exists');
    }

    res.json(buildAuthResponse(user));
  } catch (error) {
    throw error instanceof HttpError ? error : new HttpError(401, 'Invalid or expired refresh token');
  }
}

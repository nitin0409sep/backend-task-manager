import bcrypt from 'bcryptjs';
import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

export const ROLES = ['Manager', 'Team Lead', 'Employee'] as const;
export type Role = (typeof ROLES)[number];

export interface IUser {
  username: string;
  email: string;
  password: string;
  role: Role;
  teamLead?: Types.ObjectId | null;
  comparePassword(candidate: string): Promise<boolean>;
}

type UserDocument = HydratedDocument<IUser>;

const userSchema = new Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 40
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: true,
      minlength: 8
    },
    role: {
      type: String,
      enum: ROLES,
      default: 'Employee'
    },
    teamLead: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  { timestamps: true }
);

userSchema.index({ teamLead: 1 });
userSchema.index({ role: 1, username: 1 });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) {
    next();
    return;
  }

  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = function comparePassword(
  this: UserDocument,
  candidate: string
) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.set('toJSON', {
  transform(_doc, ret) {
    const { password, __v, ...user } = ret;
    return user;
  }
});

export const User = model<IUser>('User', userSchema);

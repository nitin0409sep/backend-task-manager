import { Schema, model, type Types } from 'mongoose';

export const TASK_STATUSES = ['pending', 'completed'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export interface ITask {
  title: string;
  description?: string;
  status: TaskStatus;
  createdBy: Types.ObjectId;
  assignedTo: Types.ObjectId;
}

const taskSchema = new Schema<ITask>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    status: {
      type: String,
      enum: TASK_STATUSES,
      default: 'pending'
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { timestamps: true }
);

taskSchema.index({ assignedTo: 1, updatedAt: -1 });
taskSchema.index({ createdBy: 1, updatedAt: -1 });
taskSchema.index({ status: 1, updatedAt: -1 });
taskSchema.index({ title: 'text', description: 'text' });

taskSchema.set('toJSON', {
  transform(_doc, ret) {
    const { __v, ...task } = ret;
    return task;
  }
});

export const Task = model<ITask>('Task', taskSchema);

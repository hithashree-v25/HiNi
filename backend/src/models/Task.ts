import mongoose, { Document, Schema } from 'mongoose';
import { TaskStatus, TaskPriority } from '@hini/shared';

export interface ITask extends Document {
  eventId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  assignedToUserId?: mongoose.Types.ObjectId;
  dueDate?: Date;
  priority: TaskPriority;
  status: TaskStatus;
  dependencies: mongoose.Types.ObjectId[];
  linkedRequirementId?: mongoose.Types.ObjectId;
  linkedBookingId?: mongoose.Types.ObjectId;
  completedAt?: Date;
  reminderSentAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<ITask>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    assignedToUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    dueDate: {
      type: Date
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium'
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'blocked', 'overdue'],
      default: 'pending',
      index: true
    },
    dependencies: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Task'
      }
    ],
    linkedRequirementId: {
      type: Schema.Types.ObjectId,
      ref: 'EventRequirement'
    },
    linkedBookingId: {
      type: Schema.Types.ObjectId,
      ref: 'Booking'
    },
    completedAt: {
      type: Date
    },
    reminderSentAt: {
      type: Date
    }
  },
  { timestamps: true }
);

taskSchema.index({ eventId: 1, dueDate: 1 });

export const Task = mongoose.model<ITask>('Task', taskSchema);

import mongoose, { Document, Schema } from 'mongoose';
import { CollaboratorRole } from '@hini/shared';

export interface IEventCollaborator extends Document {
  eventId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  role: CollaboratorRole;
  permissions: string[];
  invitedByUserId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const eventCollaboratorSchema = new Schema<IEventCollaborator>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    role: {
      type: String,
      enum: ['co_organizer', 'coordinator', 'viewer'],
      default: 'coordinator'
    },
    permissions: {
      type: [String],
      default: ['view', 'comment']
    },
    invitedByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { timestamps: true }
);

eventCollaboratorSchema.index({ eventId: 1, userId: 1 }, { unique: true });

export const EventCollaborator = mongoose.model<IEventCollaborator>(
  'EventCollaborator',
  eventCollaboratorSchema
);

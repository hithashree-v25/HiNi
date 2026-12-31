import mongoose, { Document, Schema } from 'mongoose';
import { RsvpStatus } from '@hini/shared';

export interface IRSVP extends Document {
  eventId: mongoose.Types.ObjectId;
  guestId: mongoose.Types.ObjectId;
  status: RsvpStatus;
  guestCount: number;
  dietaryRequirements?: string;
  accessibilityNeeds?: string;
  notes?: string;
  ipAddress?: string;
  submittedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const rsvpSchema = new Schema<IRSVP>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true
    },
    guestId: {
      type: Schema.Types.ObjectId,
      ref: 'Guest',
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: ['pending', 'attending', 'declined', 'tentative'],
      required: true
    },
    guestCount: {
      type: Number,
      required: true,
      default: 1
    },
    dietaryRequirements: {
      type: String,
      default: ''
    },
    accessibilityNeeds: {
      type: String,
      default: ''
    },
    notes: {
      type: String,
      default: ''
    },
    ipAddress: {
      type: String,
      default: ''
    },
    submittedAt: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

export const RSVP = mongoose.model<IRSVP>('RSVP', rsvpSchema);

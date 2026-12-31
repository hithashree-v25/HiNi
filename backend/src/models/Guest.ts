import mongoose, { Document, Schema } from 'mongoose';
import { RsvpStatus } from '@hini/shared';

export interface IGuest extends Document {
  eventId: mongoose.Types.ObjectId;
  name: string;
  email?: string;
  phone?: string;
  invitationToken: string;
  rsvpStatus: RsvpStatus;
  attendeeCount: number;
  dietaryRequirements?: string;
  accessibilityNeeds?: string;
  tableNumber?: string;
  checkedIn: boolean;
  checkedInAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const guestSchema = new Schema<IGuest>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Guest name is required'],
      trim: true
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: ''
    },
    phone: {
      type: String,
      default: ''
    },
    invitationToken: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    rsvpStatus: {
      type: String,
      enum: ['pending', 'attending', 'declined', 'tentative'],
      default: 'pending',
      index: true
    },
    attendeeCount: {
      type: Number,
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
    tableNumber: {
      type: String,
      default: ''
    },
    checkedIn: {
      type: Boolean,
      default: false,
      index: true
    },
    checkedInAt: {
      type: Date
    },
    notes: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

guestSchema.index({ eventId: 1, name: 1 });

export const Guest = mongoose.model<IGuest>('Guest', guestSchema);

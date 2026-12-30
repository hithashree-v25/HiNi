import mongoose, { Document, Schema } from 'mongoose';

export interface IGuestInvitation extends Document {
  eventId: mongoose.Types.ObjectId;
  guestId: mongoose.Types.ObjectId;
  token: string;
  sentVia: 'email' | 'sms' | 'whatsapp' | 'direct_link';
  sentAt: Date;
  expiresAt?: Date;
  openedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const guestInvitationSchema = new Schema<IGuestInvitation>(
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
    token: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    sentVia: {
      type: String,
      enum: ['email', 'sms', 'whatsapp', 'direct_link'],
      default: 'direct_link'
    },
    sentAt: {
      type: Date,
      default: Date.now
    },
    expiresAt: {
      type: Date
    },
    openedAt: {
      type: Date
    }
  },
  { timestamps: true }
);

export const GuestInvitation = mongoose.model<IGuestInvitation>(
  'GuestInvitation',
  guestInvitationSchema
);

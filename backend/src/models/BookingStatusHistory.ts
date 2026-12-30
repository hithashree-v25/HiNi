import mongoose, { Document, Schema } from 'mongoose';
import { BookingStatus, UserRole } from '@nihi/shared';

export interface IBookingStatusHistory extends Document {
  bookingId: mongoose.Types.ObjectId;
  previousStatus: BookingStatus;
  newStatus: BookingStatus;
  actorId: mongoose.Types.ObjectId;
  actorRole: UserRole | 'admin' | 'system';
  reason?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

const bookingStatusHistorySchema = new Schema<IBookingStatusHistory>(
  {
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true
    },
    previousStatus: {
      type: String,
      required: true
    },
    newStatus: {
      type: String,
      required: true
    },
    actorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    actorRole: {
      type: String,
      required: true
    },
    reason: {
      type: String,
      default: ''
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {}
    }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const BookingStatusHistory = mongoose.model<IBookingStatusHistory>(
  'BookingStatusHistory',
  bookingStatusHistorySchema
);

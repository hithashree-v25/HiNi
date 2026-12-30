import mongoose, { Document, Schema } from 'mongoose';

export interface ICheckIn extends Document {
  eventId: mongoose.Types.ObjectId;
  guestId: mongoose.Types.ObjectId;
  checkedInByUserId: mongoose.Types.ObjectId;
  checkInTimestamp: Date;
  method: 'qr_scan' | 'manual';
  notes?: string;
  createdAt: Date;
}

const checkInSchema = new Schema<ICheckIn>(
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
    checkedInByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    checkInTimestamp: {
      type: Date,
      default: Date.now
    },
    method: {
      type: String,
      enum: ['qr_scan', 'manual'],
      default: 'qr_scan'
    },
    notes: {
      type: String,
      default: ''
    }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Prevent duplicate check-in entries
checkInSchema.index({ eventId: 1, guestId: 1 }, { unique: true });

export const CheckIn = mongoose.model<ICheckIn>('CheckIn', checkInSchema);

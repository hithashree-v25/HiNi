import mongoose, { Document, Schema } from 'mongoose';

export interface IRefund extends Document {
  bookingId: mongoose.Types.ObjectId;
  paymentId?: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  amountMinor: number;
  reason: string;
  status: 'pending' | 'completed' | 'failed';
  processedAt?: Date;
  refundRef: string;
  createdAt: Date;
  updatedAt: Date;
}

const refundSchema = new Schema<IRefund>(
  {
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true
    },
    paymentId: {
      type: Schema.Types.ObjectId,
      ref: 'Payment'
    },
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true
    },
    amountMinor: {
      type: Number,
      required: true
    },
    reason: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'completed'
    },
    processedAt: {
      type: Date
    },
    refundRef: {
      type: String,
      required: true,
      unique: true,
      index: true
    }
  },
  { timestamps: true }
);

export const Refund = mongoose.model<IRefund>('Refund', refundSchema);

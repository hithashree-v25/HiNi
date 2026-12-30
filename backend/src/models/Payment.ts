import mongoose, { Document, Schema } from 'mongoose';

export interface IPayment extends Document {
  bookingId: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  amountMinor: number;
  currency: string;
  method: 'card' | 'upi' | 'net_banking' | 'bank_transfer' | 'cash' | 'simulated';
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  transactionRef: string;
  gatewayResponse?: Record<string, any>;
  receiptUrl?: string;
  simulated: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true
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
    currency: {
      type: String,
      default: 'INR'
    },
    method: {
      type: String,
      enum: ['card', 'upi', 'net_banking', 'bank_transfer', 'cash', 'simulated'],
      default: 'simulated'
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'completed',
      index: true
    },
    transactionRef: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    gatewayResponse: {
      type: Schema.Types.Mixed,
      default: {}
    },
    receiptUrl: {
      type: String,
      default: ''
    },
    simulated: {
      type: Boolean,
      default: true
    },
    notes: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

export const Payment = mongoose.model<IPayment>('Payment', paymentSchema);

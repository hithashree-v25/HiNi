import mongoose, { Document, Schema } from 'mongoose';
import { LedgerEntryType } from '@hini/shared';

export interface IBudgetLedgerEntry extends Document {
  eventId: mongoose.Types.ObjectId;
  entryType: LedgerEntryType;
  amountMinor: number;
  bookingId?: mongoose.Types.ObjectId;
  requirementId?: mongoose.Types.ObjectId;
  category: string;
  description: string;
  actorId: mongoose.Types.ObjectId;
  idempotencyKey: string;
  createdAt: Date;
}

const budgetLedgerEntrySchema = new Schema<IBudgetLedgerEntry>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true
    },
    entryType: {
      type: String,
      enum: [
        'commitment_created',
        'commitment_adjusted',
        'payment_recorded',
        'refund_recorded',
        'cancellation_fee_recorded',
        'booking_cancelled',
        'budget_allocation_changed'
      ],
      required: true,
      index: true
    },
    amountMinor: {
      type: Number,
      required: true
    },
    bookingId: {
      type: Schema.Types.ObjectId,
      ref: 'Booking',
      index: true
    },
    requirementId: {
      type: Schema.Types.ObjectId,
      ref: 'EventRequirement'
    },
    category: {
      type: String,
      required: true
    },
    description: {
      type: String,
      required: true
    },
    actorId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      index: true
    }
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const BudgetLedgerEntry = mongoose.model<IBudgetLedgerEntry>(
  'BudgetLedgerEntry',
  budgetLedgerEntrySchema
);

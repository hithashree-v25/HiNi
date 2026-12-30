import mongoose, { Document, Schema } from 'mongoose';
import { ServiceCategory } from '@nihi/shared';

export interface IBudgetAllocation extends Document {
  eventId: mongoose.Types.ObjectId;
  category: ServiceCategory;
  allocatedAmountMinor: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const budgetAllocationSchema = new Schema<IBudgetAllocation>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true
    },
    category: {
      type: String,
      required: true,
      index: true
    },
    allocatedAmountMinor: {
      type: Number,
      required: true,
      default: 0
    },
    notes: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

budgetAllocationSchema.index({ eventId: 1, category: 1 }, { unique: true });

export const BudgetAllocation = mongoose.model<IBudgetAllocation>(
  'BudgetAllocation',
  budgetAllocationSchema
);

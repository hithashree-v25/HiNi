import mongoose, { Document, Schema } from 'mongoose';
import { ServiceCategory, RequirementPriority, RequirementStatus } from '@hini/shared';

export interface IEventRequirement extends Document {
  eventId: mongoose.Types.ObjectId;
  serviceCategory: ServiceCategory;
  title: string;
  description: string;
  priority: RequirementPriority;
  isEssential: boolean;
  minBudgetMinor: number;
  maxBudgetMinor: number;
  estimatedCostMinor: number;
  requiredCapacity?: number;
  requiredDate?: Date;
  deadline?: Date;
  status: RequirementStatus;
  assignedBookingId?: mongoose.Types.ObjectId;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const eventRequirementSchema = new Schema<IEventRequirement>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true
    },
    serviceCategory: {
      type: String,
      required: true,
      enum: [
        'venue',
        'catering',
        'photography',
        'videography',
        'decoration',
        'dj_music',
        'makeup_styling',
        'transportation',
        'lighting',
        'invitations',
        'security',
        'equipment_rental',
        'other'
      ],
      index: true
    },
    title: {
      type: String,
      required: [true, 'Requirement title is required'],
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    priority: {
      type: String,
      enum: ['must_have', 'high', 'medium', 'low', 'optional'],
      default: 'high'
    },
    isEssential: {
      type: Boolean,
      default: true
    },
    minBudgetMinor: {
      type: Number,
      default: 0
    },
    maxBudgetMinor: {
      type: Number,
      required: [true, 'Maximum budget minor is required']
    },
    estimatedCostMinor: {
      type: Number,
      default: 0
    },
    requiredCapacity: {
      type: Number
    },
    requiredDate: {
      type: Date
    },
    deadline: {
      type: Date
    },
    status: {
      type: String,
      enum: ['draft', 'open', 'matched', 'shortlisted', 'quoted', 'booked', 'cancelled'],
      default: 'open',
      index: true
    },
    assignedBookingId: {
      type: Schema.Types.ObjectId,
      ref: 'Booking'
    },
    notes: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

eventRequirementSchema.index({ eventId: 1, serviceCategory: 1 });

export const EventRequirement = mongoose.model<IEventRequirement>(
  'EventRequirement',
  eventRequirementSchema
);

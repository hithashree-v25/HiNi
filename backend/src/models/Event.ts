import mongoose, { Document, Schema } from 'mongoose';
import { EventCategory, EventStatus, LocationInfo } from '@nihi/shared';

export interface IEvent extends Document {
  title: string;
  category: EventCategory;
  description: string;
  date: Date;
  endDate?: Date;
  timezone: string;
  location: LocationInfo;
  budgetMinor: number;
  currency: string;
  guestCount: number;
  status: EventStatus;
  coverImage?: string;
  ownerId: mongoose.Types.ObjectId;
  organizationId?: mongoose.Types.ObjectId;
  clientId?: mongoose.Types.ObjectId;
  isTemplate?: boolean;
  templateName?: string;
  createdAt: Date;
  updatedAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: 120
    },
    category: {
      type: String,
      required: true,
      enum: [
        'wedding',
        'birthday',
        'corporate',
        'anniversary',
        'festival',
        'engagement',
        'baby_shower',
        'workshop',
        'other'
      ],
      index: true
    },
    description: {
      type: String,
      default: ''
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
      index: true
    },
    endDate: {
      type: Date
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata'
    },
    location: {
      venue: { type: String, default: '' },
      address: { type: String, default: '' },
      city: { type: String, required: true, index: true },
      state: { type: String, default: '' },
      postalCode: { type: String, default: '' },
      country: { type: String, default: 'India' }
    },
    budgetMinor: {
      type: Number,
      required: true,
      default: 0
    },
    currency: {
      type: String,
      default: 'INR'
    },
    guestCount: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ['planning', 'active', 'in_progress', 'completed', 'cancelled', 'archived'],
      default: 'planning',
      index: true
    },
    coverImage: {
      type: String,
      default: ''
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      index: true
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: 'Client'
    },
    isTemplate: {
      type: Boolean,
      default: false
    },
    templateName: {
      type: String
    }
  },
  { timestamps: true }
);

eventSchema.index({ ownerId: 1, date: -1 });
eventSchema.index({ organizationId: 1, status: 1 });

export const Event = mongoose.model<IEvent>('Event', eventSchema);

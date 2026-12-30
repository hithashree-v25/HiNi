import mongoose, { Document, Schema } from 'mongoose';
import { AvailabilitySlot, AvailabilityStatus } from '@nihi/shared';

export interface IVendorAvailability extends Document {
  vendorId: mongoose.Types.ObjectId;
  date: Date;
  slot: AvailabilitySlot;
  status: AvailabilityStatus;
  holdExpiresAt?: Date;
  heldForBookingId?: mongoose.Types.ObjectId;
  lockedByBookingId?: mongoose.Types.ObjectId;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const vendorAvailabilitySchema = new Schema<IVendorAvailability>(
  {
    vendorId: {
      type: Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true
    },
    date: {
      type: Date,
      required: true,
      index: true
    },
    slot: {
      type: String,
      enum: ['full_day', 'morning', 'evening'],
      default: 'full_day'
    },
    status: {
      type: String,
      enum: ['unknown', 'available', 'temporarily_held', 'confirmed_unavailable'],
      default: 'available',
      index: true
    },
    holdExpiresAt: {
      type: Date
    },
    heldForBookingId: {
      type: Schema.Types.ObjectId,
      ref: 'Booking'
    },
    lockedByBookingId: {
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

// Concurrency-safe unique constraint on vendor slot per date
vendorAvailabilitySchema.index({ vendorId: 1, date: 1, slot: 1 }, { unique: true });

export const VendorAvailability = mongoose.model<IVendorAvailability>(
  'VendorAvailability',
  vendorAvailabilitySchema
);

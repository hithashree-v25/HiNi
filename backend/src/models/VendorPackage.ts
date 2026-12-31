import mongoose, { Document, Schema } from 'mongoose';
import { ServiceCategory } from '@hini/shared';

export interface IVendorPackage extends Document {
  vendorId: mongoose.Types.ObjectId;
  serviceCategory: ServiceCategory;
  name: string;
  description: string;
  priceMinor: number;
  taxRateBps: number;
  inclusions: string[];
  exclusions: string[];
  maxCapacity?: number;
  travelChargesMinor: number;
  terms?: string;
  cancellationPolicy: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const vendorPackageSchema = new Schema<IVendorPackage>(
  {
    vendorId: {
      type: Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true
    },
    serviceCategory: {
      type: String,
      required: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Package name is required'],
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    priceMinor: {
      type: Number,
      required: [true, 'Package price minor is required']
    },
    taxRateBps: {
      type: Number,
      default: 1800 // 18%
    },
    inclusions: {
      type: [String],
      default: []
    },
    exclusions: {
      type: [String],
      default: []
    },
    maxCapacity: {
      type: Number
    },
    travelChargesMinor: {
      type: Number,
      default: 0
    },
    terms: {
      type: String,
      default: ''
    },
    cancellationPolicy: {
      type: String,
      default: 'Full refund up to 14 days before event, 50% thereafter.'
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

vendorPackageSchema.index({ vendorId: 1, serviceCategory: 1, priceMinor: 1 });

export const VendorPackage = mongoose.model<IVendorPackage>('VendorPackage', vendorPackageSchema);

import mongoose, { Document, Schema } from 'mongoose';
import { ServiceCategory } from '@nihi/shared';

export interface IVendorService extends Document {
  vendorId: mongoose.Types.ObjectId;
  category: ServiceCategory;
  name: string;
  description: string;
  startingPriceMinor: number;
  baseCapacity?: number;
  createdAt: Date;
  updatedAt: Date;
}

const vendorServiceSchema = new Schema<IVendorService>(
  {
    vendorId: {
      type: Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true
    },
    category: {
      type: String,
      required: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    startingPriceMinor: {
      type: Number,
      default: 0
    },
    baseCapacity: {
      type: Number
    }
  },
  { timestamps: true }
);

export const VendorService = mongoose.model<IVendorService>('VendorService', vendorServiceSchema);

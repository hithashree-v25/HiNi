import mongoose, { Document, Schema } from 'mongoose';
import { ServiceCategory, VendorStatus } from '@hini/shared';

export interface IVendor extends Document {
  userId: mongoose.Types.ObjectId;
  businessName: string;
  slug: string;
  contactName: string;
  phone: string;
  email: string;
  description: string;
  serviceCategories: ServiceCategory[];
  cities: string[];
  serviceRadiusKm: number;
  rating: number;
  reviewCount: number;
  isVerified: boolean;
  minPriceMinor: number;
  status: VendorStatus;
  logoUrl?: string;
  coverImageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const vendorSchema = new Schema<IVendor>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
      index: true
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    contactName: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    description: {
      type: String,
      default: ''
    },
    serviceCategories: {
      type: [String],
      required: true,
      index: true
    },
    cities: {
      type: [String],
      required: true,
      index: true
    },
    serviceRadiusKm: {
      type: Number,
      default: 50
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    reviewCount: {
      type: Number,
      default: 0
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    minPriceMinor: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ['pending', 'active', 'suspended'],
      default: 'active',
      index: true
    },
    logoUrl: {
      type: String,
      default: ''
    },
    coverImageUrl: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

vendorSchema.index({ status: 1, serviceCategories: 1 });
vendorSchema.index({ status: 1, cities: 1 });

export const Vendor = mongoose.model<IVendor>('Vendor', vendorSchema);

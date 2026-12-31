import mongoose, { Document, Schema } from 'mongoose';
import { BookingStatus, AvailabilitySlot, PaymentStatus } from '@hini/shared';

export interface IQuotationItem {
  label: string;
  amountMinor: number;
}

export interface IQuotationDetails {
  totalAmountMinor: number;
  depositAmountMinor: number;
  taxRateBps: number;
  breakdown: IQuotationItem[];
  validUntil: Date;
  vendorNotes?: string;
}

export interface IBooking extends Document {
  eventId: mongoose.Types.ObjectId;
  requirementId: mongoose.Types.ObjectId;
  vendorId: mongoose.Types.ObjectId;
  packageId: mongoose.Types.ObjectId;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  quotationDetails?: IQuotationDetails;
  totalAmountMinor: number;
  depositAmountMinor: number;
  paidAmountMinor: number;
  balanceAmountMinor: number;
  currency: string;
  eventDate: Date;
  slot: AvailabilitySlot;
  cancellationTerms: string;
  heldUntil?: Date;
  clientNotes?: string;
  confirmedAt?: Date;
  cancelledAt?: Date;
  cancellationReason?: string;
  cancellationFeeMinor?: number;
  refundAmountMinor?: number;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true
    },
    requirementId: {
      type: Schema.Types.ObjectId,
      ref: 'EventRequirement',
      required: true,
      index: true
    },
    vendorId: {
      type: Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true
    },
    packageId: {
      type: Schema.Types.ObjectId,
      ref: 'VendorPackage',
      required: true
    },
    status: {
      type: String,
      enum: [
        'draft',
        'request_submitted',
        'vendor_reviewing',
        'quotation_received',
        'negotiation',
        'accepted_awaiting_conditions',
        'temporarily_held',
        'confirmed',
        'in_progress',
        'completed',
        'declined',
        'expired',
        'cancellation_requested',
        'cancelled',
        'disputed',
        'refund_pending',
        'refunded'
      ],
      default: 'request_submitted',
      index: true
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'partially_paid', 'paid', 'refunded', 'partially_refunded'],
      default: 'unpaid',
      index: true
    },
    quotationDetails: {
      totalAmountMinor: Number,
      depositAmountMinor: Number,
      taxRateBps: { type: Number, default: 1800 },
      breakdown: [
        {
          label: String,
          amountMinor: Number
        }
      ],
      validUntil: Date,
      vendorNotes: String
    },
    totalAmountMinor: {
      type: Number,
      required: true,
      default: 0
    },
    depositAmountMinor: {
      type: Number,
      default: 0
    },
    paidAmountMinor: {
      type: Number,
      default: 0
    },
    balanceAmountMinor: {
      type: Number,
      default: 0
    },
    currency: {
      type: String,
      default: 'INR'
    },
    eventDate: {
      type: Date,
      required: true,
      index: true
    },
    slot: {
      type: String,
      enum: ['full_day', 'morning', 'evening'],
      default: 'full_day'
    },
    cancellationTerms: {
      type: String,
      default: 'Standard cancellation terms apply.'
    },
    heldUntil: {
      type: Date
    },
    clientNotes: {
      type: String,
      default: ''
    },
    confirmedAt: {
      type: Date
    },
    cancelledAt: {
      type: Date
    },
    cancellationReason: {
      type: String
    },
    cancellationFeeMinor: {
      type: Number,
      default: 0
    },
    refundAmountMinor: {
      type: Number,
      default: 0
    },
    completedAt: {
      type: Date
    }
  },
  { timestamps: true }
);

bookingSchema.index({ vendorId: 1, eventDate: 1, status: 1 });
bookingSchema.index({ eventId: 1, status: 1 });

export const Booking = mongoose.model<IBooking>('Booking', bookingSchema);

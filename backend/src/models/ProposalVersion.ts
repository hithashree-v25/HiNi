import mongoose, { Document, Schema } from 'mongoose';

export interface IProposalItem {
  serviceCategory: string;
  vendorId?: mongoose.Types.ObjectId;
  packageId?: mongoose.Types.ObjectId;
  title: string;
  description: string;
  costMinor: number;
  isOptional: boolean;
}

export interface IProposalVersion extends Document {
  proposalId: mongoose.Types.ObjectId;
  versionNumber: number;
  summary: string;
  items: IProposalItem[];
  totalEstimatedCostMinor: number;
  clientNotes?: string;
  createdByUserId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const proposalVersionSchema = new Schema<IProposalVersion>(
  {
    proposalId: {
      type: Schema.Types.ObjectId,
      ref: 'Proposal',
      required: true,
      index: true
    },
    versionNumber: {
      type: Number,
      required: true
    },
    summary: {
      type: String,
      default: ''
    },
    items: [
      {
        serviceCategory: { type: String, required: true },
        vendorId: { type: Schema.Types.ObjectId, ref: 'Vendor' },
        packageId: { type: Schema.Types.ObjectId, ref: 'VendorPackage' },
        title: { type: String, required: true },
        description: { type: String, default: '' },
        costMinor: { type: Number, required: true },
        isOptional: { type: Boolean, default: false }
      }
    ],
    totalEstimatedCostMinor: {
      type: Number,
      required: true
    },
    clientNotes: {
      type: String,
      default: ''
    },
    createdByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  { timestamps: true }
);

proposalVersionSchema.index({ proposalId: 1, versionNumber: 1 }, { unique: true });

export const ProposalVersion = mongoose.model<IProposalVersion>(
  'ProposalVersion',
  proposalVersionSchema
);

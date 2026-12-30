import mongoose, { Document, Schema } from 'mongoose';
import { ClientApprovalStatus } from '@nihi/shared';

export interface IClientApproval extends Document {
  proposalId: mongoose.Types.ObjectId;
  proposalVersionId: mongoose.Types.ObjectId;
  clientId: mongoose.Types.ObjectId;
  status: ClientApprovalStatus;
  feedback?: string;
  ipAddress?: string;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const clientApprovalSchema = new Schema<IClientApproval>(
  {
    proposalId: {
      type: Schema.Types.ObjectId,
      ref: 'Proposal',
      required: true,
      index: true
    },
    proposalVersionId: {
      type: Schema.Types.ObjectId,
      ref: 'ProposalVersion',
      required: true,
      index: true
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: 'Client',
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: ['approved', 'rejected', 'revision_requested'],
      required: true
    },
    feedback: {
      type: String,
      default: ''
    },
    ipAddress: {
      type: String,
      default: ''
    },
    approvedAt: {
      type: Date
    }
  },
  { timestamps: true }
);

export const ClientApproval = mongoose.model<IClientApproval>(
  'ClientApproval',
  clientApprovalSchema
);

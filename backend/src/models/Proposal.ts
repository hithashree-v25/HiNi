import mongoose, { Document, Schema } from 'mongoose';
import { ProposalStatus } from '@nihi/shared';

export interface IProposal extends Document {
  organizationId: mongoose.Types.ObjectId;
  eventId: mongoose.Types.ObjectId;
  clientId: mongoose.Types.ObjectId;
  title: string;
  currentVersion: number;
  status: ProposalStatus;
  createdAt: Date;
  updatedAt: Date;
}

const proposalSchema = new Schema<IProposal>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true
    },
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true
    },
    clientId: {
      type: Schema.Types.ObjectId,
      ref: 'Client',
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    currentVersion: {
      type: Number,
      default: 1
    },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'under_review', 'approved', 'revision_requested', 'rejected'],
      default: 'draft'
    }
  },
  { timestamps: true }
);

export const Proposal = mongoose.model<IProposal>('Proposal', proposalSchema);

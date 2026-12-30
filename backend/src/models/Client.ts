import mongoose, { Document, Schema } from 'mongoose';

export interface IClient extends Document {
  organizationId: mongoose.Types.ObjectId;
  name: string;
  email: string;
  phone?: string;
  notes?: string;
  address?: string;
  createdAt: Date;
  updatedAt: Date;
}

const clientSchema = new Schema<IClient>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: [true, 'Client name is required'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Client email is required'],
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      default: ''
    },
    notes: {
      type: String,
      default: ''
    },
    address: {
      type: String,
      default: ''
    }
  },
  { timestamps: true }
);

clientSchema.index({ organizationId: 1, email: 1 });

export const Client = mongoose.model<IClient>('Client', clientSchema);

import mongoose, { Document, Schema } from 'mongoose';

export interface IMediaAsset extends Document {
  eventId: mongoose.Types.ObjectId;
  uploadedByGuestId?: mongoose.Types.ObjectId;
  uploadedByUserId?: mongoose.Types.ObjectId;
  fileUrl: string;
  storageType: 'local' | 's3';
  mimeType: string;
  sizeBytes: number;
  caption?: string;
  isApproved: boolean;
  status: 'active' | 'archived' | 'flagged';
  createdAt: Date;
  updatedAt: Date;
}

const mediaAssetSchema = new Schema<IMediaAsset>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true
    },
    uploadedByGuestId: {
      type: Schema.Types.ObjectId,
      ref: 'Guest'
    },
    uploadedByUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User'
    },
    fileUrl: {
      type: String,
      required: true
    },
    storageType: {
      type: String,
      enum: ['local', 's3'],
      default: 'local'
    },
    mimeType: {
      type: String,
      required: true
    },
    sizeBytes: {
      type: Number,
      required: true
    },
    caption: {
      type: String,
      default: ''
    },
    isApproved: {
      type: Boolean,
      default: true
    },
    status: {
      type: String,
      enum: ['active', 'archived', 'flagged'],
      default: 'active'
    }
  },
  { timestamps: true }
);

export const MediaAsset = mongoose.model<IMediaAsset>('MediaAsset', mediaAssetSchema);

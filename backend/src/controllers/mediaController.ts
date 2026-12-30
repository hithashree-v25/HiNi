import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { canUserAccessEvent } from '../middleware/rbac.js';
import { MediaAsset } from '../models/MediaAsset.js';
import { storageAdapter } from '../adapters/storageAdapter.js';

export const uploadMedia = async (req: AuthRequest, res: Response) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { eventId, caption, uploadedByGuestId } = req.body;
    if (!eventId) {
      return res.status(400).json({ message: 'Event ID is required' });
    }

    const uploadResult = await storageAdapter.saveFile(
      file.buffer,
      file.originalname,
      file.mimetype
    );

    const asset = new MediaAsset({
      eventId,
      uploadedByGuestId: uploadedByGuestId || undefined,
      uploadedByUserId: req.user ? req.user._id : undefined,
      fileUrl: uploadResult.fileUrl,
      storageType: uploadResult.storageType,
      mimeType: uploadResult.mimeType,
      sizeBytes: uploadResult.sizeBytes,
      caption: caption || '',
      isApproved: true,
      status: 'active'
    });

    await asset.save();
    return res.status(201).json(asset);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to upload media', error: error.message });
  }
};

export const getEventMedia = async (req: Request, res: Response) => {
  try {
    const assets = await MediaAsset.find({
      eventId: req.params.eventId,
      status: 'active'
    }).sort({ createdAt: -1 });

    return res.json(assets);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get media', error: error.message });
  }
};

export const deleteMedia = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const asset = await MediaAsset.findById(req.params.id);
    if (!asset) return res.status(404).json({ message: 'Media asset not found' });

    const isUploader = asset.uploadedByUserId?.toString() === req.user._id.toString();
    const hasEventAccess = await canUserAccessEvent(req.user, asset.eventId.toString(), 'edit');
    if (!isUploader && !hasEventAccess) {
      return res.status(403).json({ message: 'Forbidden: You do not have permission to delete this media' });
    }

    await storageAdapter.deleteFile(asset.fileUrl);
    await MediaAsset.findByIdAndDelete(req.params.id);

    return res.json({ message: 'Media asset deleted successfully' });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to delete media', error: error.message });
  }
};

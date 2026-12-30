import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { canUserAccessEvent } from '../middleware/rbac.js';
import { EventRequirement } from '../models/EventRequirement.js';

export const createRequirement = async (req: AuthRequest, res: Response) => {
  try {
    const requirement = new EventRequirement(req.body);
    await requirement.save();
    return res.status(201).json(requirement);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to create requirement', error: error.message });
  }
};

export const getEventRequirements = async (req: AuthRequest, res: Response) => {
  try {
    const requirements = await EventRequirement.find({
      eventId: req.params.eventId
    })
      .populate('assignedBookingId')
      .sort({ priority: 1, createdAt: 1 });

    return res.json(requirements);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get requirements', error: error.message });
  }
};

export const updateRequirement = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const existing = await EventRequirement.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Requirement not found' });

    const allowed = await canUserAccessEvent(req.user, existing.eventId.toString(), 'edit');
    if (!allowed) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this event requirement' });
    }

    const requirement = await EventRequirement.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    return res.json(requirement);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to update requirement', error: error.message });
  }
};

export const deleteRequirement = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const requirement = await EventRequirement.findById(req.params.id);
    if (!requirement) return res.status(404).json({ message: 'Requirement not found' });

    const allowed = await canUserAccessEvent(req.user, requirement.eventId.toString(), 'edit');
    if (!allowed) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this event requirement' });
    }

    if (requirement.status === 'booked') {
      return res.status(400).json({
        message: 'Cannot delete a requirement with an active confirmed booking. Cancel the booking first.'
      });
    }

    await EventRequirement.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Requirement deleted successfully' });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to delete requirement', error: error.message });
  }
};

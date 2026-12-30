import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { canUserAccessEvent } from '../middleware/rbac.js';
import { vendorMatchingService } from '../services/vendorMatchingService.js';
import { Event } from '../models/Event.js';
import { EventRequirement } from '../models/EventRequirement.js';

export const matchVendors = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { requirementId, eventId } = req.body;
    if (!requirementId) {
      return res.status(400).json({ message: 'requirementId is required' });
    }

    const requirement = await EventRequirement.findById(requirementId);
    if (!requirement) {
      return res.status(404).json({ message: 'Requirement not found' });
    }

    const targetEventId = eventId || requirement.eventId.toString();
    const event = await Event.findById(targetEventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const allowed = await canUserAccessEvent(req.user, event._id.toString(), 'view');
    if (!allowed) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this event' });
    }

    const matches = await vendorMatchingService.matchVendorsForRequirement(
      requirement._id,
      event.location.city,
      event.date
    );

    return res.json({
      requirement,
      eventCity: event.location.city,
      eventDate: event.date,
      matches
    });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to match vendors', error: error.message });
  }
};

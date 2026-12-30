import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from './auth.js';
import { UserRole } from '@nihi/shared';
import { IUser } from '../models/User.js';
import { Event } from '../models/Event.js';
import { EventCollaborator } from '../models/EventCollaborator.js';
import { OrganizationMembership } from '../models/OrganizationMembership.js';
import { Vendor } from '../models/Vendor.js';
import { Booking } from '../models/Booking.js';

/**
 * Ensures user has one of the specified roles
 */
export const requireRole = (...roles: UserRole[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: Access requires one of [${roles.join(', ')}] roles`
      });
    }
    next();
  };
};

/**
 * Reusable resource-level authorization check for an Event.
 */
export async function canUserAccessEvent(
  user: IUser,
  eventId: string,
  requiredLevel: 'view' | 'edit' = 'view'
): Promise<boolean> {
  const event = await Event.findById(eventId);
  if (!event) return false;

  // 1. Direct owner
  if (event.ownerId.toString() === user._id.toString()) {
    return true;
  }

  // 2. Organization member (for planner orgs)
  if (event.organizationId) {
    const membership = await OrganizationMembership.findOne({
      organizationId: event.organizationId,
      userId: user._id
    });
    if (membership) {
      if (requiredLevel === 'edit' && membership.role === 'assistant') {
        return false;
      }
      return true;
    }
  }

  // 3. Explicit collaborator
  const collaborator = await EventCollaborator.findOne({
    eventId: event._id,
    userId: user._id
  });
  if (collaborator) {
    if (requiredLevel === 'edit' && collaborator.role === 'viewer') {
      return false;
    }
    return true;
  }

  // 4. Booked vendor may view the event room (read-only)
  if (requiredLevel === 'view' && user.role === 'vendor') {
    const vendor = await Vendor.findOne({ userId: user._id });
    if (vendor) {
      const booking = await Booking.findOne({ eventId: event._id, vendorId: vendor._id });
      if (booking) return true;
    }
  }

  return false;
}

/**
 * Validates resource-level authorization for an Event (prevents IDOR)
 */
export const requireEventAccess = (requiredLevel: 'view' | 'edit' = 'view') => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const eventId = req.params.eventId || req.params.id || req.body.eventId;
      if (!eventId) {
        return res.status(400).json({ message: 'Event ID is required' });
      }
      if (!mongoose.Types.ObjectId.isValid(String(eventId))) {
        return res.status(400).json({ message: 'Invalid Event ID format' });
      }

      if (!req.user) {
        return res.status(401).json({ message: 'Authentication required' });
      }

      const event = await Event.findById(eventId);
      if (!event) {
        return res.status(404).json({ message: 'Event not found' });
      }

      const allowed = await canUserAccessEvent(req.user, String(eventId), requiredLevel);
      if (!allowed) {
        return res.status(403).json({ message: 'Forbidden: You do not have access to this event' });
      }

      return next();
    } catch (error: any) {
      return res.status(500).json({ message: 'Authorization error', error: error.message });
    }
  };
};

/**
 * Validates resource-level authorization for Vendor profiles
 */
export const requireVendorOwnership = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const vendor = await Vendor.findOne({ userId: req.user._id });
    if (!vendor) {
      return res.status(403).json({ message: 'Forbidden: No vendor profile associated with this user' });
    }

    // Attach vendor to request
    (req as any).vendor = vendor;
    next();
  } catch (error: any) {
    return res.status(500).json({ message: 'Vendor authorization error', error: error.message });
  }
};

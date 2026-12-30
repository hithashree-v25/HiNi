import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { canUserAccessEvent } from '../middleware/rbac.js';
import { Guest } from '../models/Guest.js';
import { Event } from '../models/Event.js';
import { guestService } from '../services/guestService.js';

export const getEventGuests = async (req: AuthRequest, res: Response) => {
  try {
    const guests = await Guest.find({ eventId: req.params.eventId }).sort({ name: 1 });
    return res.json(guests);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get guests', error: error.message });
  }
};

export const createGuest = async (req: AuthRequest, res: Response) => {
  try {
    const guest = await guestService.createGuest(req.body);
    const qrCode = await guestService.getGuestQRCodeDataUrl(guest);
    return res.status(201).json({ guest, qrCode });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to create guest', error: error.message });
  }
};

export const updateGuest = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const existing = await Guest.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Guest not found' });

    const allowed = await canUserAccessEvent(req.user, existing.eventId.toString(), 'edit');
    if (!allowed) return res.status(403).json({ message: 'Forbidden: No edit access to this guest' });

    const guest = await Guest.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    return res.json(guest);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to update guest', error: error.message });
  }
};

export const deleteGuest = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const existing = await Guest.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Guest not found' });

    const allowed = await canUserAccessEvent(req.user, existing.eventId.toString(), 'edit');
    if (!allowed) return res.status(403).json({ message: 'Forbidden: No edit access to this guest' });

    await Guest.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Guest deleted successfully' });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to delete guest', error: error.message });
  }
};

export const checkInGuest = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const result = await guestService.checkInGuest({
      eventId: req.body.eventId,
      guestId: req.body.guestId,
      token: req.body.token,
      checkedInByUserId: req.user._id,
      method: req.body.method || 'qr_scan'
    });

    return res.json(result);
  } catch (error: any) {
    return res.status(400).json({ message: error.message });
  }
};

export const getGuestMetrics = async (req: AuthRequest, res: Response) => {
  try {
    const metrics = await guestService.getEventGuestMetrics(req.params.eventId);
    return res.json(metrics);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get guest metrics', error: error.message });
  }
};

export const getGuestQrCode = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const guest = await Guest.findById(req.params.id);
    if (!guest) return res.status(404).json({ message: 'Guest not found' });

    const allowed = await canUserAccessEvent(req.user, guest.eventId.toString(), 'view');
    if (!allowed) return res.status(403).json({ message: 'Forbidden: No access to this guest QR code' });

    const qrCode = await guestService.getGuestQRCodeDataUrl(guest);
    return res.json({ qrCode, guest });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to generate QR code', error: error.message });
  }
};

// --- PUBLIC UNPROTECTED ENDPOINTS FOR GUESTS ---

export const getPublicInvitation = async (req: Request, res: Response) => {
  try {
    const guest = await Guest.findOne({ invitationToken: req.params.token });
    if (!guest) {
      return res.status(404).json({ message: 'Invitation not found or invalid' });
    }

    const event = await Event.findById(guest.eventId).select('title category date location description');
    const qrCode = await guestService.getGuestQRCodeDataUrl(guest);

    return res.json({
      guest: {
        id: guest._id,
        name: guest.name,
        rsvpStatus: guest.rsvpStatus,
        attendeeCount: guest.attendeeCount,
        dietaryRequirements: guest.dietaryRequirements,
        accessibilityNeeds: guest.accessibilityNeeds,
        tableNumber: guest.tableNumber,
        checkedIn: guest.checkedIn,
        notes: guest.notes
      },
      event,
      qrCode
    });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get invitation', error: error.message });
  }
};

export const submitPublicRsvp = async (req: Request, res: Response) => {
  try {
    const { token, rsvpStatus, attendeeCount, dietaryRequirements, accessibilityNeeds, notes } = req.body;
    if (!token) {
      return res.status(400).json({ message: 'Invitation token is required' });
    }

    const updatedGuest = await guestService.submitPublicRsvp({
      token,
      rsvpStatus,
      attendeeCount: attendeeCount || 1,
      dietaryRequirements,
      accessibilityNeeds,
      notes,
      ipAddress: req.ip
    });

    return res.json({
      message: 'RSVP submitted successfully',
      guest: updatedGuest
    });
  } catch (error: any) {
    const status = error.message?.includes('already been submitted') ? 409 : 400;
    return res.status(status).json({ message: error.message });
  }
};

import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { canUserAccessEvent } from '../middleware/rbac.js';
import { Booking } from '../models/Booking.js';
import { BookingStatusHistory } from '../models/BookingStatusHistory.js';
import { VendorPackage } from '../models/VendorPackage.js';
import { Vendor } from '../models/Vendor.js';
import { VendorAvailability } from '../models/VendorAvailability.js';
import { Event } from '../models/Event.js';
import { EventRequirement } from '../models/EventRequirement.js';
import { Proposal } from '../models/Proposal.js';
import { eventDependencyService } from '../services/eventDependencyService.js';
import { notificationAdapter } from '../adapters/notificationAdapter.js';
import { validateBookingTransition, BookingStatus } from '@hini/shared';

async function checkAndExpireQuotation(booking: any): Promise<boolean> {
  if (
    booking.quotationDetails?.validUntil &&
    new Date(booking.quotationDetails.validUntil).getTime() < Date.now() &&
    ['quotation_received', 'negotiation', 'accepted_awaiting_conditions'].includes(booking.status)
  ) {
    const previousStatus = booking.status;
    booking.status = 'expired';
    await booking.save();

    await BookingStatusHistory.create({
      bookingId: booking._id,
      previousStatus,
      newStatus: 'expired',
      actorId: booking.vendorId,
      actorRole: 'system',
      reason: 'Quotation validity period expired'
    });
    return true;
  }
  return false;
}

export const submitBookingRequest = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const { eventId, requirementId, vendorId, packageId, eventDate, clientNotes } = req.body;

    const hasAccess = await canUserAccessEvent(req.user, eventId, 'edit');
    if (!hasAccess) {
      return res.status(403).json({ message: 'Forbidden: You cannot submit bookings for this event' });
    }

    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    if (event.status === 'cancelled' || event.status === 'archived') {
      return res.status(400).json({ message: 'Cannot submit bookings for a cancelled or archived event' });
    }

    const requirement = await EventRequirement.findById(requirementId);
    if (!requirement || requirement.eventId.toString() !== eventId) {
      return res.status(404).json({ message: 'Requirement not found for this event' });
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor || vendor.status !== 'active') {
      return res.status(404).json({ message: 'Active vendor not found' });
    }

    const pkg = await VendorPackage.findById(packageId);
    if (!pkg || pkg.vendorId.toString() !== vendor._id.toString()) {
      return res.status(404).json({ message: 'Selected package not found for this vendor' });
    }

    // Check date availability / overlapping confirmed or held bookings
    const dateStart = new Date(eventDate);
    dateStart.setHours(0, 0, 0, 0);
    const dateEnd = new Date(dateStart);
    dateEnd.setDate(dateEnd.getDate() + 1);

    const [slotRecord, overlapping] = await Promise.all([
      VendorAvailability.findOne({ vendorId: vendor._id, date: dateStart, slot: 'full_day' }),
      Booking.findOne({
        vendorId: vendor._id,
        eventDate: { $gte: dateStart, $lt: dateEnd },
        status: { $in: ['confirmed', 'in_progress', 'temporarily_held'] }
      })
    ]);

    if (slotRecord?.status === 'confirmed_unavailable' || overlapping) {
      return res.status(409).json({
        message: 'Vendor already has a confirmed or held booking on the selected date'
      });
    }

    const booking = new Booking({
      eventId,
      requirementId,
      vendorId,
      packageId,
      status: 'request_submitted',
      paymentStatus: 'unpaid',
      totalAmountMinor: pkg.priceMinor,
      depositAmountMinor: Math.round(pkg.priceMinor * 0.3),
      balanceAmountMinor: pkg.priceMinor,
      currency: event.currency || 'INR',
      eventDate: new Date(eventDate),
      clientNotes: clientNotes || '',
      cancellationTerms: pkg.cancellationPolicy
    });

    await booking.save();

    await BookingStatusHistory.create({
      bookingId: booking._id,
      previousStatus: 'draft',
      newStatus: 'request_submitted',
      actorId: req.user._id,
      actorRole: req.user.role,
      reason: 'Client requested booking quotation'
    });

    await notificationAdapter.send({
      recipientUserId: vendor.userId,
      title: 'New Booking Request',
      message: `You have received a booking request for "${pkg.name}" (${event.title}).`,
      type: 'booking_request',
      link: `/vendor/bookings`
    });

    return res.status(201).json(booking);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to submit booking request', error: error.message });
  }
};

export const submitQuotation = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const vendor = await Vendor.findOne({ userId: req.user._id });
    if (!vendor) return res.status(403).json({ message: 'Forbidden: Vendor profile required' });

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (booking.vendorId.toString() !== vendor._id.toString()) {
      return res.status(403).json({ message: 'Forbidden: You can only quote your own bookings' });
    }

    const { totalAmountMinor, depositAmountMinor, taxRateBps, breakdown, validUntil, vendorNotes } = req.body;

    if (new Date(validUntil).getTime() <= Date.now()) {
      return res.status(400).json({ message: 'Quotation validUntil must be a future date' });
    }

    const transitionCheck = validateBookingTransition(booking.status, 'quotation_received', req.user.role);
    if (!transitionCheck.allowed) {
      return res.status(400).json({ message: transitionCheck.reason });
    }

    const previousStatus = booking.status;
    booking.status = 'quotation_received';
    booking.totalAmountMinor = totalAmountMinor;
    booking.depositAmountMinor = depositAmountMinor ?? Math.round(totalAmountMinor * 0.3);
    booking.balanceAmountMinor = Math.max(0, totalAmountMinor - booking.paidAmountMinor);
    booking.quotationDetails = {
      totalAmountMinor,
      depositAmountMinor: booking.depositAmountMinor,
      taxRateBps: taxRateBps ?? 1800,
      breakdown: breakdown || [],
      validUntil: new Date(validUntil),
      vendorNotes: vendorNotes || ''
    };

    await booking.save();

    await BookingStatusHistory.create({
      bookingId: booking._id,
      previousStatus,
      newStatus: 'quotation_received',
      actorId: req.user._id,
      actorRole: req.user.role,
      reason: 'Vendor provided formal quotation breakdown'
    });

    const event = await Event.findById(booking.eventId);
    if (event) {
      await notificationAdapter.send({
        recipientUserId: event.ownerId,
        title: 'Quotation Received',
        message: `${vendor.businessName} issued a quotation of ₹${(totalAmountMinor / 100).toLocaleString('en-IN')} for "${event.title}".`,
        type: 'quotation_received',
        link: `/events/${event._id}/vendors`
      });
    }

    return res.json(booking);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to submit quotation', error: error.message });
  }
};

export const acceptTerms = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const hasAccess = await canUserAccessEvent(req.user, booking.eventId.toString(), 'edit');
    if (!hasAccess) {
      return res.status(403).json({ message: 'Forbidden: You do not have edit access to this event booking' });
    }

    if (await checkAndExpireQuotation(booking)) {
      return res.status(400).json({ message: 'Quotation has expired. Please request an updated quotation.' });
    }

    const transitionCheck = validateBookingTransition(
      booking.status,
      'accepted_awaiting_conditions',
      req.user.role
    );
    if (!transitionCheck.allowed) {
      return res.status(400).json({ message: transitionCheck.reason });
    }

    const previousStatus = booking.status;
    booking.status = 'accepted_awaiting_conditions';
    await booking.save();

    await BookingStatusHistory.create({
      bookingId: booking._id,
      previousStatus,
      newStatus: 'accepted_awaiting_conditions',
      actorId: req.user._id,
      actorRole: req.user.role,
      reason: 'Organizer accepted terms, pending final reservation confirmation'
    });

    return res.json(booking);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to accept terms', error: error.message });
  }
};

export const confirmBooking = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const hasAccess = await canUserAccessEvent(req.user, booking.eventId.toString(), 'edit');
    if (!hasAccess) {
      return res.status(403).json({ message: 'Forbidden: You do not have permission to confirm this booking' });
    }

    if (await checkAndExpireQuotation(booking)) {
      return res.status(400).json({ message: 'Quotation has expired and cannot be confirmed.' });
    }

    // Require client approval where applicable (client-linked planner events with proposals)
    const event = await Event.findById(booking.eventId);
    if (event?.clientId) {
      const proposals = await Proposal.find({ eventId: event._id });
      if (proposals.length > 0 && !proposals.some(p => p.status === 'approved')) {
        return res.status(400).json({
          message: 'Client approval on the event proposal is required before confirming vendor bookings.'
        });
      }
    }

    const confirmed = await eventDependencyService.confirmBooking({
      bookingId: req.params.id,
      actorId: req.user._id,
      actorRole: req.user.role
    });

    return res.json(confirmed);
  } catch (error: any) {
    return res.status(400).json({ message: error.message });
  }
};

export const transitionBookingStatus = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const { targetStatus, reason } = req.body as { targetStatus: BookingStatus; reason?: string };

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const vendor = req.user.role === 'vendor' ? await Vendor.findOne({ userId: req.user._id }) : null;
    const isBookingVendor = Boolean(vendor && booking.vendorId.toString() === vendor._id.toString());
    const isEventEditor = await canUserAccessEvent(req.user, booking.eventId.toString(), 'edit');

    if (!isBookingVendor && !isEventEditor) {
      return res.status(403).json({ message: 'Forbidden: You are not authorized for this booking' });
    }

    const check = validateBookingTransition(booking.status, targetStatus, req.user.role);
    if (!check.allowed) {
      return res.status(400).json({ message: check.reason });
    }

    const previousStatus = booking.status;
    booking.status = targetStatus;
    if (targetStatus === 'completed') {
      booking.completedAt = new Date();
    }
    await booking.save();

    await BookingStatusHistory.create({
      bookingId: booking._id,
      previousStatus,
      newStatus: targetStatus,
      actorId: req.user._id,
      actorRole: req.user.role,
      reason: reason || `Status updated to ${targetStatus}`
    });

    return res.json(booking);
  } catch (error: any) {
    return res.status(400).json({ message: error.message });
  }
};

export const cancelBooking = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const vendor = req.user.role === 'vendor' ? await Vendor.findOne({ userId: req.user._id }) : null;
    const isBookingVendor = Boolean(vendor && booking.vendorId.toString() === vendor._id.toString());
    const isEventEditor = await canUserAccessEvent(req.user, booking.eventId.toString(), 'edit');

    if (!isBookingVendor && !isEventEditor) {
      return res.status(403).json({ message: 'Forbidden: You cannot cancel this booking' });
    }

    const { reason, cancellationFeeMinor } = req.body;
    const cancelled = await eventDependencyService.cancelBooking({
      bookingId: req.params.id,
      actorId: req.user._id,
      actorRole: req.user.role,
      reason: reason || 'Cancellation requested',
      cancellationFeeMinor: cancellationFeeMinor || 0
    });

    return res.json(cancelled);
  } catch (error: any) {
    return res.status(400).json({ message: error.message });
  }
};

export const getEventBookings = async (req: AuthRequest, res: Response) => {
  try {
    const bookings = await Booking.find({ eventId: req.params.eventId })
      .populate('vendorId', 'businessName rating isVerified phone email')
      .populate('packageId', 'name priceMinor inclusions description')
      .populate('requirementId', 'title serviceCategory maxBudgetMinor')
      .sort({ createdAt: -1 });

    return res.json(bookings);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get event bookings', error: error.message });
  }
};

export const getVendorBookings = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const vendor = await Vendor.findOne({ userId: req.user._id });
    if (!vendor) return res.status(403).json({ message: 'Vendor profile not found' });

    const bookings = await Booking.find({ vendorId: vendor._id })
      .populate('eventId', 'title date location guestCount status')
      .populate('packageId', 'name priceMinor inclusions')
      .populate('requirementId', 'title notes maxBudgetMinor')
      .sort({ createdAt: -1 });

    return res.json(bookings);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get vendor bookings', error: error.message });
  }
};

export const getBookingById = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const booking = await Booking.findById(req.params.id)
      .populate('vendorId')
      .populate('packageId')
      .populate('eventId')
      .populate('requirementId');

    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const vendor = req.user.role === 'vendor' ? await Vendor.findOne({ userId: req.user._id }) : null;
    const isBookingVendor = Boolean(vendor && (booking.vendorId as any)._id?.toString() === vendor._id.toString());
    const hasEventAccess = await canUserAccessEvent(req.user, (booking.eventId as any)._id?.toString() || booking.eventId.toString(), 'view');

    if (!isBookingVendor && !hasEventAccess) {
      return res.status(403).json({ message: 'Forbidden: You do not have access to this booking' });
    }

    const history = await BookingStatusHistory.find({ bookingId: booking._id }).sort({ createdAt: 1 });

    return res.json({ booking, history });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get booking details', error: error.message });
  }
};

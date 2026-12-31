import mongoose from 'mongoose';
import { Booking } from '../models/Booking.js';
import { BookingStatusHistory } from '../models/BookingStatusHistory.js';
import { EventRequirement } from '../models/EventRequirement.js';
import { VendorAvailability } from '../models/VendorAvailability.js';
import { Vendor } from '../models/Vendor.js';
import { Event } from '../models/Event.js';
import { Task } from '../models/Task.js';
import { AuditLog } from '../models/AuditLog.js';
import { financialService } from './financialService.js';
import { notificationAdapter } from '../adapters/notificationAdapter.js';
import { validateBookingTransition, UserRole } from '@hini/shared';

export class EventDependencyService {
  /**
   * Concurrency-safe booking confirmation with complete cascading updates across:
   * Vendor slot, Booking state, Financial ledger, Requirement, Tasks, and Notifications.
   */
  public async confirmBooking(params: {
    bookingId: string | mongoose.Types.ObjectId;
    actorId: string | mongoose.Types.ObjectId;
    actorRole: UserRole | 'admin' | 'system';
  }) {
    const booking = await Booking.findById(params.bookingId);
    if (!booking) {
      throw new Error('Booking not found');
    }

    // 1. State machine validation
    const transitionCheck = validateBookingTransition(booking.status, 'confirmed', params.actorRole);
    if (!transitionCheck.allowed) {
      throw new Error(transitionCheck.reason || 'Transition to confirmed is not permitted');
    }

    const eventDate = new Date(booking.eventDate);
    eventDate.setHours(0, 0, 0, 0);

    // 2. Concurrency-safe slot lock: ensure slot isn't locked by another booking
    const existingSlot = await VendorAvailability.findOne({
      vendorId: booking.vendorId,
      date: eventDate,
      slot: booking.slot
    });

    if (
      existingSlot &&
      existingSlot.status === 'confirmed_unavailable' &&
      existingSlot.lockedByBookingId?.toString() !== booking._id.toString()
    ) {
      throw new Error('Vendor is already confirmed and booked by another client on this date/slot.');
    }

    // Lock the slot atomically
    await VendorAvailability.findOneAndUpdate(
      {
        vendorId: booking.vendorId,
        date: eventDate,
        slot: booking.slot
      },
      {
        $set: {
          status: 'confirmed_unavailable',
          lockedByBookingId: booking._id,
          heldForBookingId: null,
          holdExpiresAt: null
        }
      },
      { upsert: true, new: true }
    );

    // 3. Update booking status
    const previousStatus = booking.status;
    booking.status = 'confirmed';
    booking.confirmedAt = new Date();
    booking.balanceAmountMinor = Math.max(0, booking.totalAmountMinor - booking.paidAmountMinor);
    await booking.save();

    // 4. Record status history
    await BookingStatusHistory.create({
      bookingId: booking._id,
      previousStatus,
      newStatus: 'confirmed',
      actorId: params.actorId,
      actorRole: params.actorRole,
      reason: 'Booking conditions satisfied and confirmed'
    });

    // 5. Authoritative financial ledger entry (idempotent)
    const idempotencyKey = `commit_${booking._id}_${booking.totalAmountMinor}`;
    await financialService.recordLedgerEntry({
      eventId: booking.eventId,
      entryType: 'commitment_created',
      amountMinor: booking.totalAmountMinor,
      category: 'Vendor Booking',
      description: `Confirmed booking commitment for ${booking._id}`,
      actorId: params.actorId,
      idempotencyKey,
      bookingId: booking._id,
      requirementId: booking.requirementId
    });

    // 6. Update linked EventRequirement
    await EventRequirement.findByIdAndUpdate(booking.requirementId, {
      $set: {
        status: 'booked',
        assignedBookingId: booking._id
      }
    });

    // 7. Auto-create milestone tasks
    const vendor = await Vendor.findById(booking.vendorId);
    const vendorName = vendor ? vendor.businessName : 'Vendor';

    await Task.create({
      eventId: booking.eventId,
      title: `Finalize execution briefing with ${vendorName}`,
      description: `Coordinate arrival time, setup location, and technical requirements with ${vendorName}.`,
      dueDate: new Date(booking.eventDate.getTime() - 2 * 24 * 60 * 60 * 1000), // 2 days before
      priority: 'high',
      status: 'pending',
      linkedBookingId: booking._id,
      linkedRequirementId: booking.requirementId
    });

    // 8. Notifications
    const event = await Event.findById(booking.eventId);
    if (event) {
      await notificationAdapter.send({
        recipientUserId: event.ownerId,
        title: 'Booking Confirmed!',
        message: `Your booking with ${vendorName} for "${event.title}" has been confirmed.`,
        type: 'booking_confirmed',
        link: `/events/${event._id}/vendors`
      });
    }

    if (vendor) {
      await notificationAdapter.send({
        recipientUserId: vendor.userId,
        title: 'New Confirmed Booking',
        message: `Booking for ${event ? event.title : 'Event'} has been confirmed.`,
        type: 'booking_confirmed',
        link: '/vendor/bookings'
      });
    }

    // 9. Audit log
    await AuditLog.create({
      userId: params.actorId,
      eventId: booking.eventId,
      action: 'BOOKING_CONFIRMED',
      entityType: 'Booking',
      entityId: booking._id.toString(),
      changes: { previousStatus, newStatus: 'confirmed', totalAmountMinor: booking.totalAmountMinor }
    });

    return booking;
  }

  /**
   * Safe cancellation workflow applying refund policies and releasing vendor slot
   */
  public async cancelBooking(params: {
    bookingId: string | mongoose.Types.ObjectId;
    actorId: string | mongoose.Types.ObjectId;
    actorRole: UserRole | 'admin' | 'system';
    reason: string;
    cancellationFeeMinor?: number;
  }) {
    const booking = await Booking.findById(params.bookingId);
    if (!booking) {
      throw new Error('Booking not found');
    }

    const transitionCheck = validateBookingTransition(booking.status, 'cancelled', params.actorRole);
    if (!transitionCheck.allowed) {
      throw new Error(transitionCheck.reason || 'Transition to cancelled is not permitted');
    }

    const previousStatus = booking.status;
    const feeMinor = params.cancellationFeeMinor || 0;
    const refundMinor = Math.max(0, booking.paidAmountMinor - feeMinor);

    booking.status = 'cancelled';
    booking.cancelledAt = new Date();
    booking.cancellationReason = params.reason;
    booking.cancellationFeeMinor = feeMinor;
    booking.refundAmountMinor = refundMinor;
    if (booking.paidAmountMinor > 0 && refundMinor > 0) {
      booking.paymentStatus = feeMinor > 0 ? 'partially_refunded' : 'refunded';
    }
    await booking.save();

    // Release vendor slot
    const eventDate = new Date(booking.eventDate);
    eventDate.setHours(0, 0, 0, 0);

    await VendorAvailability.findOneAndUpdate(
      {
        vendorId: booking.vendorId,
        date: eventDate,
        slot: booking.slot
      },
      {
        $set: {
          status: 'available',
          lockedByBookingId: null,
          heldForBookingId: null,
          holdExpiresAt: null
        }
      }
    );

    // Record status history
    await BookingStatusHistory.create({
      bookingId: booking._id,
      previousStatus,
      newStatus: 'cancelled',
      actorId: params.actorId,
      actorRole: params.actorRole,
      reason: params.reason
    });

    // Financial ledger entries
    const idempotencyKeyCancel = `cancel_${booking._id}_${Date.now()}`;
    await financialService.recordLedgerEntry({
      eventId: booking.eventId,
      entryType: 'booking_cancelled',
      amountMinor: booking.totalAmountMinor,
      category: 'Vendor Booking Cancellation',
      description: `Cancelled booking ${booking._id}. Released commitment of ${booking.totalAmountMinor}`,
      actorId: params.actorId,
      idempotencyKey: idempotencyKeyCancel,
      bookingId: booking._id,
      requirementId: booking.requirementId
    });

    if (feeMinor > 0) {
      await financialService.recordLedgerEntry({
        eventId: booking.eventId,
        entryType: 'cancellation_fee_recorded',
        amountMinor: feeMinor,
        category: 'Cancellation Fee',
        description: `Cancellation penalty fee retained for booking ${booking._id}`,
        actorId: params.actorId,
        idempotencyKey: `fee_${booking._id}_${Date.now()}`,
        bookingId: booking._id
      });
    }

    // Reopen requirement
    await EventRequirement.findByIdAndUpdate(booking.requirementId, {
      $set: {
        status: 'open',
        assignedBookingId: null
      }
    });

    return booking;
  }

  /**
   * Cancels an entire event and cascades cancellation to all active/pending bookings.
   */
  public async cancelEvent(params: {
    eventId: string | mongoose.Types.ObjectId;
    actorId: string | mongoose.Types.ObjectId;
    actorRole: UserRole | 'admin' | 'system';
    reason?: string;
  }) {
    const event = await Event.findById(params.eventId);
    if (!event) {
      throw new Error('Event not found');
    }
    if (event.status === 'cancelled') {
      return { event, cancelledBookingsCount: 0 };
    }

    const activeStatuses = [
      'draft',
      'request_submitted',
      'vendor_reviewing',
      'quotation_received',
      'negotiation',
      'accepted_awaiting_conditions',
      'temporarily_held',
      'confirmed',
      'in_progress'
    ];

    const bookings = await Booking.find({
      eventId: event._id,
      status: { $in: activeStatuses }
    });

    let cancelledBookingsCount = 0;
    for (const booking of bookings) {
      if (booking.status === 'in_progress') {
        booking.status = 'cancelled';
        booking.cancelledAt = new Date();
        booking.cancellationReason = params.reason || 'Parent event cancelled';
        await booking.save();
        cancelledBookingsCount++;
      } else {
        await this.cancelBooking({
          bookingId: booking._id,
          actorId: params.actorId,
          actorRole: params.actorRole,
          reason: params.reason || 'Parent event cancelled',
          cancellationFeeMinor: 0
        });
        cancelledBookingsCount++;
      }

      const vendor = await Vendor.findById(booking.vendorId);
      if (vendor) {
        await notificationAdapter.send({
          recipientUserId: vendor.userId,
          title: 'Event Cancelled',
          message: `The event "${event.title}" has been cancelled. Associated booking ${booking._id} was cancelled.`,
          type: 'event_cancelled',
          link: '/vendor/bookings'
        });
      }
    }

    event.status = 'cancelled';
    await event.save();

    await AuditLog.create({
      userId: params.actorId,
      eventId: event._id,
      action: 'EVENT_CANCELLED',
      entityType: 'Event',
      entityId: event._id.toString(),
      changes: {
        status: 'cancelled',
        reason: params.reason || 'Cancelled by organizer',
        cancelledBookingsCount
      }
    });

    return { event, cancelledBookingsCount };
  }

  /**
   * Cascading check when event date changes
   */
  public async handleEventDateChanged(eventId: string | mongoose.Types.ObjectId, newDate: Date) {
    const bookings = await Booking.find({
      eventId,
      status: { $in: ['confirmed', 'temporarily_held'] }
    });

    for (const booking of bookings) {
      const vendor = await Vendor.findById(booking.vendorId);
      if (vendor) {
        await notificationAdapter.send({
          recipientUserId: vendor.userId,
          title: 'Event Date Changed — Reconfirmation Required',
          message: `The event date has been moved to ${newDate.toDateString()}. Please reconfirm your availability.`,
          type: 'event_date_changed',
          link: `/vendor/bookings/${booking._id}`
        });
      }
    }
  }

  /**
   * Cascading check when guest count changes
   */
  public async handleGuestCountChanged(eventId: string | mongoose.Types.ObjectId, newGuestCount: number) {
    const bookings = await Booking.find({
      eventId,
      status: 'confirmed'
    }).populate('packageId');

    for (const booking of bookings) {
      const pkg = booking.packageId as any;
      if (pkg && pkg.maxCapacity && pkg.maxCapacity < newGuestCount) {
        const event = await Event.findById(eventId);
        if (event) {
          await notificationAdapter.send({
            recipientUserId: event.ownerId,
            title: 'Guest Count Exceeds Vendor Capacity',
            message: `New guest count (${newGuestCount}) exceeds the capacity limit (${pkg.maxCapacity}) of booked package "${pkg.name}".`,
            type: 'capacity_warning',
            link: `/events/${eventId}/vendors`
          });
        }
      }
    }
  }
}

export const eventDependencyService = new EventDependencyService();

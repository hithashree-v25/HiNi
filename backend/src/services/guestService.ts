import crypto from 'crypto';
import QRCode from 'qrcode';
import mongoose from 'mongoose';
import { Guest, IGuest } from '../models/Guest.js';
import { RSVP } from '../models/RSVP.js';
import { CheckIn } from '../models/CheckIn.js';
import { Event } from '../models/Event.js';
import { RsvpStatus } from '@nihi/shared';

export class GuestService {
  /**
   * Generates a cryptographically secure, unguessable invitation token
   */
  public generateInvitationToken(): string {
    return crypto.randomBytes(24).toString('hex');
  }

  /**
   * Creates a guest and attaches their unique QR code
   */
  public async createGuest(params: {
    eventId: string | mongoose.Types.ObjectId;
    name: string;
    email?: string;
    phone?: string;
    attendeeCount?: number;
    dietaryRequirements?: string;
    tableNumber?: string;
  }): Promise<IGuest> {
    const token = this.generateInvitationToken();
    const guest = new Guest({
      ...params,
      invitationToken: token
    });
    await guest.save();
    return guest;
  }

  /**
   * Generates QR Code data URL for the guest
   */
  public async getGuestQRCodeDataUrl(guest: IGuest): Promise<string> {
    const qrData = JSON.stringify({
      token: guest.invitationToken,
      guestId: guest._id.toString(),
      eventId: guest.eventId.toString()
    });
    return await QRCode.toDataURL(qrData, {
      errorCorrectionLevel: 'H',
      margin: 2,
      color: {
        dark: '#182234',
        light: '#FFFFFF'
      }
    });
  }

  /**
   * Public, account-free RSVP submission using secure token.
   * Prevents duplicate RSVP submissions once a guest has already responded.
   */
  public async submitPublicRsvp(params: {
    token: string;
    rsvpStatus: RsvpStatus;
    attendeeCount: number;
    dietaryRequirements?: string;
    accessibilityNeeds?: string;
    notes?: string;
    ipAddress?: string;
  }) {
    const guest = await Guest.findOne({ invitationToken: params.token });
    if (!guest) {
      throw new Error('Invalid or expired invitation link');
    }

    const existingRsvp = await RSVP.findOne({ guestId: guest._id });
    if (existingRsvp || guest.rsvpStatus !== 'pending') {
      throw new Error('RSVP has already been submitted for this invitation link.');
    }

    guest.rsvpStatus = params.rsvpStatus;
    guest.attendeeCount = params.rsvpStatus === 'declined' ? 0 : params.attendeeCount;
    if (params.dietaryRequirements !== undefined) guest.dietaryRequirements = params.dietaryRequirements;
    if (params.accessibilityNeeds !== undefined) guest.accessibilityNeeds = params.accessibilityNeeds;
    if (params.notes !== undefined) guest.notes = params.notes;

    await guest.save();

    // Record RSVP response log
    await RSVP.create({
      eventId: guest.eventId,
      guestId: guest._id,
      status: params.rsvpStatus,
      guestCount: guest.attendeeCount,
      dietaryRequirements: params.dietaryRequirements,
      accessibilityNeeds: params.accessibilityNeeds,
      notes: params.notes,
      ipAddress: params.ipAddress
    });

    return guest;
  }

  /**
   * Live event check-in with duplicate detection
   */
  public async checkInGuest(params: {
    eventId: string | mongoose.Types.ObjectId;
    guestId?: string;
    token?: string;
    checkedInByUserId: string | mongoose.Types.ObjectId;
    method?: 'qr_scan' | 'manual';
  }) {
    let query: any = { eventId: params.eventId };
    if (params.token) {
      query.invitationToken = params.token;
    } else if (params.guestId) {
      query._id = params.guestId;
    } else {
      throw new Error('Either guestId or token is required for check-in');
    }

    const guest = await Guest.findOne(query);
    if (!guest) {
      throw new Error('Guest not found for this event');
    }

    if (guest.checkedIn) {
      return {
        success: false,
        alreadyCheckedIn: true,
        guest,
        message: `Guest ${guest.name} was already checked in at ${guest.checkedInAt?.toLocaleTimeString()}`
      };
    }

    guest.checkedIn = true;
    guest.checkedInAt = new Date();
    await guest.save();

    await CheckIn.create({
      eventId: guest.eventId,
      guestId: guest._id,
      checkedInByUserId: params.checkedInByUserId,
      checkInTimestamp: guest.checkedInAt,
      method: params.method || 'qr_scan'
    });

    return {
      success: true,
      alreadyCheckedIn: false,
      guest,
      message: `Checked in ${guest.name} (${guest.attendeeCount} guests)`
    };
  }

  /**
   * Attendance metrics
   */
  public async getEventGuestMetrics(eventId: string | mongoose.Types.ObjectId) {
    const guests = await Guest.find({ eventId });
    const totalInvited = guests.length;
    const attendingCount = guests
      .filter(g => g.rsvpStatus === 'attending')
      .reduce((sum, g) => sum + g.attendeeCount, 0);
    const declinedCount = guests.filter(g => g.rsvpStatus === 'declined').length;
    const pendingCount = guests.filter(g => g.rsvpStatus === 'pending').length;
    const checkedInGuests = guests.filter(g => g.checkedIn);
    const checkedInCount = checkedInGuests.reduce((sum, g) => sum + g.attendeeCount, 0);

    return {
      totalInvited,
      attendingCount,
      declinedCount,
      pendingCount,
      checkedInCount,
      checkInRate: attendingCount > 0 ? Math.round((checkedInCount / attendingCount) * 100) : 0
    };
  }
}

export const guestService = new GuestService();

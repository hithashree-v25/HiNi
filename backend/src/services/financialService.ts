import mongoose from 'mongoose';
import { Event } from '../models/Event.js';
import { BudgetAllocation } from '../models/BudgetAllocation.js';
import { BudgetLedgerEntry } from '../models/BudgetLedgerEntry.js';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { Refund } from '../models/Refund.js';
import { calculateBudgetSummary, BudgetSummary, LedgerEntryType } from '@hini/shared';

export class FinancialService {
  /**
   * Computes authoritative event budget summary with exact integer arithmetic
   */
  public async getEventBudgetSummary(eventId: string | mongoose.Types.ObjectId): Promise<BudgetSummary> {
    const event = await Event.findById(eventId);
    if (!event) {
      throw new Error('Event not found');
    }

    // 1. Total planned category allocations
    const allocations = await BudgetAllocation.find({ eventId });
    const plannedAllocationsMinor = allocations.reduce((sum, a) => sum + a.allocatedAmountMinor, 0);

    // 2. Confirmed commitments from active confirmed bookings
    const confirmedBookings = await Booking.find({
      eventId,
      status: { $in: ['confirmed', 'in_progress', 'completed'] }
    });
    const confirmedCommitmentsMinor = confirmedBookings.reduce(
      (sum, b) => sum + (b.totalAmountMinor || 0),
      0
    );

    // 3. Protected pending exposure from quotations & awaiting condition bookings
    const pendingBookings = await Booking.find({
      eventId,
      status: { $in: ['request_submitted', 'vendor_reviewing', 'quotation_received', 'negotiation', 'accepted_awaiting_conditions', 'temporarily_held'] }
    });
    const pendingExposureMinor = pendingBookings.reduce(
      (sum, b) => sum + (b.totalAmountMinor || b.quotationDetails?.totalAmountMinor || 0),
      0
    );

    // 4. Actual completed payments
    const payments = await Payment.find({ eventId, status: 'completed' });
    const amountPaidMinor = payments.reduce((sum, p) => sum + p.amountMinor, 0);

    // 5. Refunds & cancellation fees
    const refunds = await Refund.find({ eventId, status: 'completed' });
    const refundsMinor = refunds.reduce((sum, r) => sum + r.amountMinor, 0);

    // Cancellation fees from bookings cancelled with penalty
    const cancelledBookings = await Booking.find({ eventId, status: 'cancelled' });
    const cancellationFeesMinor = cancelledBookings.reduce(
      (sum, b) => sum + (b.cancellationFeeMinor || 0),
      0
    );

    return calculateBudgetSummary({
      totalBudgetMinor: event.budgetMinor,
      plannedAllocationsMinor,
      confirmedCommitmentsMinor,
      pendingExposureMinor,
      amountPaidMinor,
      refundsMinor,
      cancellationFeesMinor,
      contingencyReserveMinor: 0,
      currency: event.currency
    });
  }

  /**
   * Records an auditable ledger entry with idempotency protection
   */
  public async recordLedgerEntry(params: {
    eventId: mongoose.Types.ObjectId | string;
    entryType: LedgerEntryType;
    amountMinor: number;
    category: string;
    description: string;
    actorId: mongoose.Types.ObjectId | string;
    idempotencyKey: string;
    bookingId?: mongoose.Types.ObjectId | string;
    requirementId?: mongoose.Types.ObjectId | string;
  }) {
    // Check if idempotency key already exists
    const existing = await BudgetLedgerEntry.findOne({ idempotencyKey: params.idempotencyKey });
    if (existing) {
      return existing;
    }

    const entry = new BudgetLedgerEntry(params);
    await entry.save();
    return entry;
  }
}

export const financialService = new FinancialService();

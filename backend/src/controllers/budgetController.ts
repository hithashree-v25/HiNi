import { Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { BudgetAllocation } from '../models/BudgetAllocation.js';
import { BudgetLedgerEntry } from '../models/BudgetLedgerEntry.js';
import { Booking } from '../models/Booking.js';
import { financialService } from '../services/financialService.js';
import { paymentAdapter } from '../adapters/paymentAdapter.js';

export const getBudgetSummary = async (req: AuthRequest, res: Response) => {
  try {
    const summary = await financialService.getEventBudgetSummary(req.params.eventId);
    return res.json(summary);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to compute budget summary', error: error.message });
  }
};

export const getBudgetAllocations = async (req: AuthRequest, res: Response) => {
  try {
    const allocations = await BudgetAllocation.find({ eventId: req.params.eventId });
    return res.json(allocations);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get allocations', error: error.message });
  }
};

export const setBudgetAllocation = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const { eventId, category, allocatedAmountMinor, notes } = req.body;

    const allocation = await BudgetAllocation.findOneAndUpdate(
      { eventId, category },
      { $set: { allocatedAmountMinor, notes } },
      { upsert: true, new: true }
    );

    await financialService.recordLedgerEntry({
      eventId,
      entryType: 'budget_allocation_changed',
      amountMinor: allocatedAmountMinor,
      category,
      description: `Updated budget allocation for ${category} to ₹${allocatedAmountMinor / 100}`,
      actorId: req.user._id,
      idempotencyKey: `alloc_${eventId}_${category}_${Date.now()}`
    });

    return res.json(allocation);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to set allocation', error: error.message });
  }
};

export const getBudgetLedger = async (req: AuthRequest, res: Response) => {
  try {
    const entries = await BudgetLedgerEntry.find({ eventId: req.params.eventId })
      .populate('actorId', 'name email')
      .sort({ createdAt: -1 });

    return res.json(entries);
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to get ledger entries', error: error.message });
  }
};

export const recordPayment = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const { bookingId, eventId, amountMinor, method } = req.body;

    if (!amountMinor || Number(amountMinor) <= 0) {
      return res.status(400).json({ message: 'Payment amount must be greater than zero' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.eventId.toString() !== String(eventId)) {
      return res.status(400).json({ message: 'Booking does not belong to the specified event' });
    }
    if (['cancelled', 'declined', 'expired', 'refunded'].includes(booking.status)) {
      return res.status(400).json({ message: `Cannot record payment for a booking in '${booking.status}' status` });
    }

    // Execute payment via payment adapter
    const paymentResult = await paymentAdapter.executePayment({
      bookingId,
      eventId,
      amountMinor,
      currency: booking.currency,
      method: method || 'simulated'
    });

    // Update booking paid, balance, and paymentStatus separately from booking status
    booking.paidAmountMinor += amountMinor;
    booking.balanceAmountMinor = Math.max(0, booking.totalAmountMinor - booking.paidAmountMinor);
    booking.paymentStatus = booking.paidAmountMinor >= booking.totalAmountMinor ? 'paid' : 'partially_paid';
    await booking.save();

    // Record ledger entry
    const idempotencyKey = `pay_${paymentResult.transactionRef}`;
    await financialService.recordLedgerEntry({
      eventId,
      entryType: 'payment_recorded',
      amountMinor,
      category: 'Vendor Payment',
      description: `Payment recorded via ${method || 'simulated'} (Ref: ${paymentResult.transactionRef})`,
      actorId: req.user._id,
      idempotencyKey,
      bookingId: booking._id
    });

    return res.json({
      success: true,
      paymentResult,
      booking: {
        paidAmountMinor: booking.paidAmountMinor,
        balanceAmountMinor: booking.balanceAmountMinor,
        paymentStatus: booking.paymentStatus
      }
    });
  } catch (error: any) {
    return res.status(500).json({ message: 'Failed to record payment', error: error.message });
  }
};

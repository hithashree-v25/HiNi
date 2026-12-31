import React, { useState } from 'react';
import { CreditCard, ShieldCheck } from 'lucide-react';
import { SERVICE_CATEGORIES, formatCurrency, toMinorUnits } from '@hini/shared';
import toast from 'react-hot-toast';
import { budgetApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import type { BookingRecord, BudgetSummary, LedgerEntryRecord } from '../../types/api';
import { StatusBadge } from '../ui/States';

interface BudgetTabProps {
  eventId: string;
  summary: BudgetSummary;
  bookings: BookingRecord[];
  ledger: LedgerEntryRecord[];
  onRefresh: () => Promise<void>;
}

export const BudgetTab: React.FC<BudgetTabProps> = ({
  eventId,
  summary,
  bookings,
  ledger,
  onRefresh,
}) => {
  const [allocCategory, setAllocCategory] = useState('catering');
  const [allocAmountInr, setAllocAmountInr] = useState('150000');
  const [payBookingId, setPayBookingId] = useState('');
  const [payAmountInr, setPayAmountInr] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const payableBookings = bookings.filter(
    b =>
      !['cancelled', 'declined', 'expired', 'refunded'].includes(b.status) &&
      b.balanceAmountMinor > 0
  );

  const handleSetAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await budgetApi.setAllocation({
        eventId,
        category: allocCategory,
        allocatedAmountMinor: toMinorUnits(Number(allocAmountInr) || 0),
      });
      toast.success('Budget allocation updated');
      await onRefresh();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payBookingId) return;
    setSubmitting(true);
    try {
      const res = await budgetApi.recordPayment({
        eventId,
        bookingId: payBookingId,
        amountMinor: toMinorUnits(Number(payAmountInr) || 0),
        method: 'simulated',
      });
      toast.success(
        res.data.paymentResult?.simulated
          ? 'Simulated sandbox payment recorded (no real money moved)'
          : 'Payment recorded'
      );
      setPayBookingId('');
      setPayAmountInr('');
      await onRefresh();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Authoritative Summary Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-surface">
          <p className="text-xs text-slate-500">Total Event Budget</p>
          <p className="mt-1 font-serif text-2xl font-bold text-navy-950">
            {formatCurrency(summary.totalBudgetMinor, summary.currency)}
          </p>
        </div>
        <div className="card-surface">
          <p className="text-xs text-slate-500">Confirmed Commitments</p>
          <p className="mt-1 font-serif text-2xl font-bold text-navy-950">
            {formatCurrency(summary.confirmedCommitmentsMinor, summary.currency)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Pending Exposure: {formatCurrency(summary.pendingExposureMinor, summary.currency)}
          </p>
        </div>
        <div className="card-surface">
          <p className="text-xs text-slate-500">Paid / Outstanding</p>
          <p className="mt-1 font-serif text-2xl font-bold text-emerald-700">
            {formatCurrency(summary.amountPaidMinor, summary.currency)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Remaining Due: {formatCurrency(summary.outstandingCommittedBalanceMinor, summary.currency)}
          </p>
        </div>
        <div className={`card-surface ${summary.isOverBudget ? 'border-rose-300 bg-rose-50/40' : ''}`}>
          <p className="text-xs text-slate-500">Available Budget</p>
          <p
            className={`mt-1 font-serif text-2xl font-bold ${
              summary.availableBudgetMinor < 0 ? 'text-rose-700' : 'text-gold-700'
            }`}
          >
            {formatCurrency(summary.availableBudgetMinor, summary.currency)}
          </p>
          {summary.isOverBudget && (
            <p className="mt-1 text-[11px] font-semibold text-rose-700">Over budget limit</p>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category Allocation */}
        <form onSubmit={handleSetAllocation} className="card-surface space-y-4">
          <h3 className="font-serif text-xl font-bold text-navy-950">Set Category Allocation</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={allocCategory}
              onChange={e => setAllocCategory(e.target.value)}
              className="input-field"
            >
              {SERVICE_CATEGORIES.map(c => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              value={allocAmountInr}
              onChange={e => setAllocAmountInr(e.target.value)}
              placeholder="Amount (INR ₹)"
              className="input-field"
              required
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-secondary text-xs">
            Save Category Allocation
          </button>
        </form>

        {/* Simulated Payment Form */}
        <form onSubmit={handleRecordPayment} className="card-surface space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl font-bold text-navy-950">Record Vendor Payment</h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
              <ShieldCheck className="h-3 w-3" /> Sandbox Mode
            </span>
          </div>

          {payableBookings.length === 0 ? (
            <p className="text-xs text-slate-500">No bookings with an outstanding balance.</p>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={payBookingId}
                  onChange={e => {
                    const id = e.target.value;
                    setPayBookingId(id);
                    const found = payableBookings.find(b => b._id === id);
                    if (found) setPayAmountInr(String(Math.round(found.balanceAmountMinor / 100)));
                  }}
                  className="input-field"
                  required
                >
                  <option value="">Select Booking...</option>
                  {payableBookings.map(b => {
                    const vendor = typeof b.vendorId === 'object' ? b.vendorId.businessName : 'Vendor';
                    return (
                      <option key={b._id} value={b._id}>
                        {vendor} (Due {formatCurrency(b.balanceAmountMinor, b.currency)})
                      </option>
                    );
                  })}
                </select>
                <input
                  type="number"
                  min="1"
                  value={payAmountInr}
                  onChange={e => setPayAmountInr(e.target.value)}
                  placeholder="Amount (INR ₹)"
                  className="input-field"
                  required
                />
              </div>
              <button type="submit" disabled={submitting || !payBookingId} className="btn-primary text-xs">
                <CreditCard className="h-3.5 w-3.5" /> Record Simulated Payment
              </button>
            </>
          )}
        </form>
      </div>

      {/* Immutable Ledger */}
      <div className="card-surface space-y-3">
        <h3 className="font-serif text-xl font-bold text-navy-950">Financial Audit Ledger</h3>
        {ledger.length === 0 ? (
          <p className="text-xs text-slate-500">No financial ledger entries recorded yet.</p>
        ) : (
          <div className="divide-y divide-surface-100">
            {ledger.map(entry => (
              <div key={entry._id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={entry.entryType} />
                    <span className="font-semibold text-navy-950">{entry.category}</span>
                  </div>
                  <p className="mt-1 text-slate-600">{entry.description}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-navy-950">{formatCurrency(entry.amountMinor, summary.currency)}</p>
                  <p className="text-[11px] text-slate-400">
                    {new Date(entry.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, FileText, XCircle } from 'lucide-react';
import { formatCurrency, quotationSubmitSchema, toMinorUnits } from '@hini/shared';
import toast from 'react-hot-toast';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState, ErrorState, LoadingState, Modal, StatusBadge } from '../../components/ui/States';
import { bookingsApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import type { BookingRecord } from '../../types/api';

export const VendorBookingsPage: React.FC = () => {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quoteTarget, setQuoteTarget] = useState<BookingRecord | null>(null);

  const [totalInr, setTotalInr] = useState('');
  const [depositInr, setDepositInr] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [vendorNotes, setVendorNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await bookingsApi.listForVendor();
      setBookings(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load vendor bookings'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const openQuoteModal = (b: BookingRecord) => {
    setQuoteTarget(b);
    setTotalInr(String(Math.round(b.totalAmountMinor / 100)));
    setDepositInr(String(Math.round((b.depositAmountMinor || b.totalAmountMinor * 0.3) / 100)));
    const defaultExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    setValidUntil(defaultExpiry);
    setVendorNotes('');
  };

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteTarget) return;

    const totalMinor = toMinorUnits(Number(totalInr) || 0);
    const depositMinor = toMinorUnits(Number(depositInr) || 0);
    const payload = {
      totalAmountMinor: totalMinor,
      depositAmountMinor: depositMinor,
      taxRateBps: 1800,
      breakdown: [{ label: 'Primary Service Package', amountMinor: totalMinor }],
      validUntil: new Date(validUntil).toISOString(),
      vendorNotes,
    };

    const parsed = quotationSubmitSchema.safeParse(payload);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0]?.message || 'Invalid quotation details');
      return;
    }

    setSubmitting(true);
    try {
      await bookingsApi.submitQuote(quoteTarget._id, parsed.data);
      toast.success('Formal quotation sent to organizer');
      setQuoteTarget(null);
      await loadBookings();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransition = async (bookingId: string, targetStatus: string) => {
    try {
      await bookingsApi.transition(bookingId, targetStatus);
      toast.success(`Booking marked ${targetStatus.replace(/_/g, ' ')}`);
      await loadBookings();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Bookings & Quotations"
      subtitle="Respond to incoming event requests, issue itemized quotations, and track payment settlements"
    >
      {loading ? (
        <LoadingState label="Loading bookings..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadBookings} />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No booking requests yet"
          description="When organizers match with your packages, their quotation requests appear here."
        />
      ) : (
        <div className="space-y-4">
          {bookings.map(b => {
            const event = typeof b.eventId === 'object' ? b.eventId : null;
            const pkg = typeof b.packageId === 'object' ? b.packageId : null;
            return (
              <div key={b._id} className="card-surface flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-navy-950">{event?.title || 'Event Booking'}</h3>
                    <StatusBadge status={b.status} />
                    <StatusBadge status={b.paymentStatus || 'unpaid'} />
                  </div>
                  <p className="text-xs text-slate-600">
                    Package: <strong>{pkg?.name || 'Custom'}</strong> • Date:{' '}
                    {new Date(b.eventDate).toLocaleDateString('en-IN')} • City: {event?.location?.city || 'TBD'}
                  </p>
                  <p className="text-xs text-slate-600">
                    Quote Total: <strong>{formatCurrency(b.totalAmountMinor, b.currency)}</strong> • Paid:{' '}
                    <strong className="text-emerald-700">{formatCurrency(b.paidAmountMinor, b.currency)}</strong> • Balance:{' '}
                    <strong>{formatCurrency(b.balanceAmountMinor, b.currency)}</strong>
                  </p>
                  {b.clientNotes && <p className="text-xs italic text-slate-500">Client note: “{b.clientNotes}”</p>}
                </div>

                <div className="flex flex-wrap gap-2">
                  {['request_submitted', 'vendor_reviewing', 'negotiation'].includes(b.status) && (
                    <>
                      <button onClick={() => openQuoteModal(b)} className="btn-primary py-1.5 text-xs">
                        <FileText className="h-3.5 w-3.5" /> Issue Quotation
                      </button>
                      <button
                        onClick={() => handleTransition(b._id, 'declined')}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Decline
                      </button>
                    </>
                  )}
                  {b.status === 'confirmed' && (
                    <button
                      onClick={() => handleTransition(b._id, 'completed')}
                      className="btn-gold py-1.5 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Completed
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(quoteTarget)} onClose={() => setQuoteTarget(null)} title="Issue Formal Quotation">
        <form onSubmit={handleSubmitQuote} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Total Quote (INR ₹)</label>
              <input
                type="number"
                min="1"
                value={totalInr}
                onChange={e => setTotalInr(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Deposit Required (INR ₹)</label>
              <input
                type="number"
                min="0"
                value={depositInr}
                onChange={e => setDepositInr(e.target.value)}
                className="input-field"
                required
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Quotation Valid Until</label>
            <input
              type="date"
              value={validUntil}
              onChange={e => setValidUntil(e.target.value)}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Notes & Terms</label>
            <textarea
              rows={3}
              value={vendorNotes}
              onChange={e => setVendorNotes(e.target.value)}
              placeholder="Inclusions, setup schedule, tax breakdown..."
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setQuoteTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Sending...' : 'Send Quotation'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

import React, { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  SERVICE_CATEGORIES,
  REQUIREMENT_PRIORITIES,
  formatCurrency,
  toMinorUnits,
  requirementSchema,
} from '@nihi/shared';
import toast from 'react-hot-toast';
import { bookingsApi, matchingApi, requirementsApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import { EmptyState, Modal, StatusBadge } from '../ui/States';
import type {
  BookingRecord,
  EventRecord,
  RequirementRecord,
  VendorMatchScore,
} from '../../types/api';

interface VendorsAndBookingsTabProps {
  event: EventRecord;
  requirements: RequirementRecord[];
  bookings: BookingRecord[];
  onRefresh: () => Promise<void>;
}

export const VendorsAndBookingsTab: React.FC<VendorsAndBookingsTabProps> = ({
  event,
  requirements,
  bookings,
  onRefresh,
}) => {
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [serviceCategory, setServiceCategory] = useState('catering');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('must_have');
  const [maxBudgetInr, setMaxBudgetInr] = useState('150000');
  const [requiredCapacity, setRequiredCapacity] = useState(String(event.guestCount || 100));
  const [activeMatchReq, setActiveMatchReq] = useState<RequirementRecord | null>(null);
  const [matches, setMatches] = useState<VendorMatchScore[]>([]);
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const isEventCancelled = event.status === 'cancelled' || event.status === 'archived';

  const handleCreateRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      eventId: event._id,
      serviceCategory,
      title,
      priority,
      isEssential: priority === 'must_have' || priority === 'high',
      maxBudgetMinor: toMinorUnits(Number(maxBudgetInr) || 0),
      requiredCapacity: Number(requiredCapacity) || undefined,
    };

    const parsed = requirementSchema.safeParse(payload);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0]?.message || 'Invalid requirement fields');
      return;
    }

    try {
      await requirementsApi.create(parsed.data);
      toast.success('Service requirement added');
      setTitle('');
      setReqModalOpen(false);
      await onRefresh();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteRequirement = async (id: string) => {
    try {
      await requirementsApi.remove(id);
      toast.success('Requirement removed');
      await onRefresh();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const runMatch = async (req: RequirementRecord) => {
    setActiveMatchReq(req);
    setMatchingLoading(true);
    try {
      const res = await matchingApi.match(req._id, event._id);
      setMatches(res.data.matches);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setMatchingLoading(false);
    }
  };

  const handleRequestQuote = async (match: VendorMatchScore) => {
    if (!activeMatchReq || !match.packageId) return;
    setBusyId(match.vendorId);
    try {
      await bookingsApi.request({
        eventId: event._id,
        requirementId: activeMatchReq._id,
        vendorId: match.vendorId,
        packageId: match.packageId,
        eventDate: event.date,
        clientNotes: `Matched for ${activeMatchReq.title}`,
      });
      toast.success(`Quotation requested from ${match.vendorName}`);
      setActiveMatchReq(null);
      await onRefresh();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleBookingAction = async (
    bookingId: string,
    action: 'accept' | 'confirm' | 'cancel' | 'complete'
  ) => {
    setBusyId(bookingId);
    try {
      if (action === 'accept') await bookingsApi.acceptTerms(bookingId);
      if (action === 'confirm') await bookingsApi.confirm(bookingId);
      if (action === 'cancel') await bookingsApi.cancel(bookingId, 'Cancelled by organizer');
      if (action === 'complete') await bookingsApi.transition(bookingId, 'completed', 'Service completed');
      toast.success('Booking updated');
      await onRefresh();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const quotedBookings = bookings.filter(b => b.status === 'quotation_received' || b.status === 'negotiation');

  return (
    <div className="space-y-8">
      {/* Requirements Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-bold text-navy-950">Service Requirements</h2>
            <p className="text-xs text-slate-500">
              Declare what your event needs with budget caps, then run smart vendor matching.
            </p>
          </div>
          {!isEventCancelled && (
            <button onClick={() => setReqModalOpen(true)} className="btn-primary text-xs">
              <Plus className="h-4 w-4" /> Add Requirement
            </button>
          )}
        </div>

        {requirements.length === 0 ? (
          <EmptyState
            title="No service requirements defined"
            description="Add categories like Venue, Catering, or Photography to match with eligible NiHi vendors."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {requirements.map(req => (
              <div key={req._id} className="card-surface flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                        {req.serviceCategory.replace(/_/g, ' ')}
                      </span>
                      <h3 className="text-base font-semibold text-navy-950">{req.title}</h3>
                    </div>
                    <StatusBadge status={req.status} />
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    Budget Cap: <strong>{formatCurrency(req.maxBudgetMinor)}</strong>
                    {req.requiredCapacity ? ` • Capacity: ${req.requiredCapacity} guests` : ''}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-surface-100 pt-3">
                  <button
                    onClick={() => runMatch(req)}
                    disabled={isEventCancelled || req.status === 'booked'}
                    className="btn-gold py-1.5 text-xs"
                  >
                    <Compass className="h-3.5 w-3.5" /> Match Vendors
                  </button>
                  {req.status !== 'booked' && (
                    <button
                      onClick={() => handleDeleteRequirement(req._id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete requirement"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Side-by-side Quotation Comparison */}
      {quotedBookings.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-bold text-navy-950">Quotation Comparison</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {quotedBookings.map(b => {
              const vendor = typeof b.vendorId === 'object' ? b.vendorId : null;
              const req = typeof b.requirementId === 'object' ? b.requirementId : null;
              const isExpired =
                b.quotationDetails?.validUntil &&
                new Date(b.quotationDetails.validUntil).getTime() < Date.now();
              return (
                <div key={b._id} className="card-surface border-sky-200 bg-sky-50/30">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-sky-800">{req?.title || 'Service Quote'}</p>
                      <h3 className="text-base font-bold text-navy-950">{vendor?.businessName || 'Vendor'}</h3>
                    </div>
                    <span className="font-serif text-2xl font-bold text-navy-950">
                      {formatCurrency(b.totalAmountMinor, b.currency)}
                    </span>
                  </div>
                  {b.quotationDetails && (
                    <div className="mt-3 space-y-1.5 rounded-lg bg-white p-3 text-xs">
                      <p>
                        <strong>Deposit Required:</strong> {formatCurrency(b.depositAmountMinor, b.currency)}
                      </p>
                      <p className={isExpired ? 'font-semibold text-rose-600' : 'text-slate-600'}>
                        <strong>Valid Until:</strong>{' '}
                        {new Date(b.quotationDetails.validUntil).toLocaleDateString('en-IN')}
                        {isExpired ? ' (Expired)' : ''}
                      </p>
                      {b.quotationDetails.breakdown.map((item, idx) => (
                        <div key={idx} className="flex justify-between text-slate-600">
                          <span>{item.label}</span>
                          <span>{formatCurrency(item.amountMinor, b.currency)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => handleBookingAction(b._id, 'accept')}
                      disabled={busyId === b._id || Boolean(isExpired)}
                      className="btn-primary flex-1 text-xs"
                    >
                      Accept Terms
                    </button>
                    <button
                      onClick={() => handleBookingAction(b._id, 'cancel')}
                      disabled={busyId === b._id}
                      className="btn-secondary text-xs"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Bookings Lifecycle Table */}
      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-bold text-navy-950">Vendor Bookings</h2>
        {bookings.length === 0 ? (
          <EmptyState
            title="No booking requests yet"
            description="Run Vendor Matching on a requirement above to request itemized quotations."
          />
        ) : (
          <div className="space-y-3">
            {bookings.map(b => {
              const vendor = typeof b.vendorId === 'object' ? b.vendorId : null;
              const pkg = typeof b.packageId === 'object' ? b.packageId : null;
              const req = typeof b.requirementId === 'object' ? b.requirementId : null;
              return (
                <div
                  key={b._id}
                  className="card-surface flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-navy-950">
                        {vendor?.businessName || 'Vendor'} — {pkg?.name || 'Package'}
                      </h3>
                      <StatusBadge status={b.status} />
                      <StatusBadge status={b.paymentStatus || 'unpaid'} />
                    </div>
                    <p className="text-xs text-slate-500">
                      Requirement: {req?.title || 'Service'} • Total:{' '}
                      <strong>{formatCurrency(b.totalAmountMinor, b.currency)}</strong> • Paid:{' '}
                      <strong>{formatCurrency(b.paidAmountMinor, b.currency)}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {b.status === 'accepted_awaiting_conditions' && (
                      <button
                        onClick={() => handleBookingAction(b._id, 'confirm')}
                        disabled={busyId === b._id}
                        className="btn-gold py-1.5 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Booking
                      </button>
                    )}
                    {b.status === 'confirmed' && (
                      <button
                        onClick={() => handleBookingAction(b._id, 'complete')}
                        disabled={busyId === b._id}
                        className="btn-secondary py-1.5 text-xs"
                      >
                        Mark Completed
                      </button>
                    )}
                    {!['cancelled', 'declined', 'completed', 'expired'].includes(b.status) && (
                      <button
                        onClick={() => handleBookingAction(b._id, 'cancel')}
                        disabled={busyId === b._id}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Add Requirement Modal */}
      <Modal open={reqModalOpen} onClose={() => setReqModalOpen(false)} title="Add Service Requirement">
        <form onSubmit={handleCreateRequirement} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Service Category</label>
            <select
              value={serviceCategory}
              onChange={e => setServiceCategory(e.target.value)}
              className="input-field"
            >
              {SERVICE_CATEGORIES.map(c => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Requirement Title</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Royal Buffet Catering"
              className="input-field"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Max Budget (INR ₹)</label>
              <input
                type="number"
                value={maxBudgetInr}
                onChange={e => setMaxBudgetInr(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Priority</label>
              <select value={priority} onChange={e => setPriority(e.target.value)} className="input-field">
                {REQUIREMENT_PRIORITIES.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Required Capacity (Guests)</label>
            <input
              type="number"
              value={requiredCapacity}
              onChange={e => setRequiredCapacity(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setReqModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Requirement
            </button>
          </div>
        </form>
      </Modal>

      {/* Vendor Matching Results Modal */}
      <Modal
        open={Boolean(activeMatchReq)}
        onClose={() => setActiveMatchReq(null)}
        title={`Matched Vendors — ${activeMatchReq?.title || ''}`}
      >
        {matchingLoading ? (
          <p className="py-8 text-center text-sm text-slate-500">Scoring eligible vendors...</p>
        ) : matches.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No active vendors found in this category yet.
          </p>
        ) : (
          <div className="space-y-3">
            {matches.map(m => (
              <div
                key={m.vendorId}
                className={`rounded-xl border p-4 ${
                  m.eligibilityPassed ? 'border-surface-200 bg-white' : 'border-rose-200/80 bg-rose-50/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-navy-950">{m.vendorName}</h4>
                    <p className="text-xs text-slate-500">
                      {m.packageName || 'No package'} • {formatCurrency(m.priceMinor)}
                    </p>
                  </div>
                  {m.eligibilityPassed ? (
                    <span className="rounded-full bg-gold-100 px-2.5 py-1 text-xs font-bold text-gold-700">
                      {m.totalScore}/100 Match
                    </span>
                  ) : (
                    <span className="rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-semibold text-rose-700">
                      Ineligible
                    </span>
                  )}
                </div>

                {m.eligibilityPassed ? (
                  <>
                    <ul className="mt-2 space-y-0.5 text-[11px] text-slate-600">
                      {m.reasons.slice(0, 3).map(r => (
                        <li key={r}>• {r}</li>
                      ))}
                    </ul>
                    <div className="mt-3 flex items-center justify-between">
                      <StatusBadge status={m.availabilityStatus} />
                      <button
                        onClick={() => handleRequestQuote(m)}
                        disabled={busyId === m.vendorId}
                        className="btn-primary py-1.5 text-xs"
                      >
                        <Send className="h-3.5 w-3.5" /> Request Quotation
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-rose-700">
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                    {m.disqualificationReason}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};

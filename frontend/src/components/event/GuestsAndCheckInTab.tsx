import React, { useState } from 'react';
import { CheckCircle2, Copy, QrCode, ScanLine, Trash2, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { guestsApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import type { GuestMetrics, GuestRecord } from '../../types/api';
import { EmptyState, Modal, StatusBadge } from '../ui/States';

interface GuestsAndCheckInTabProps {
  eventId: string;
  guests: GuestRecord[];
  metrics: GuestMetrics | null;
  onRefresh: () => Promise<void>;
}

export const GuestsAndCheckInTab: React.FC<GuestsAndCheckInTabProps> = ({
  eventId,
  guests,
  metrics,
  onRefresh,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [attendeeCount, setAttendeeCount] = useState('1');
  const [scanToken, setScanToken] = useState('');
  const [qrModal, setQrModal] = useState<{ guest: GuestRecord; qrCode: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleAddGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await guestsApi.create({
        eventId,
        name,
        email,
        attendeeCount: Number(attendeeCount) || 1,
      });
      toast.success('Guest invited & QR generated');
      setName('');
      setEmail('');
      setAttendeeCount('1');
      await onRefresh();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const copyInviteLink = (token: string) => {
    const url = `${window.location.origin}/invitation/${token}`;
    navigator.clipboard.writeText(url);
    toast.success('Private RSVP link copied');
  };

  const openQr = async (guestId: string) => {
    try {
      const res = await guestsApi.qrCode(guestId);
      setQrModal({ guest: res.data.guest, qrCode: res.data.qrCode });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleCheckIn = async (payload: { guestId?: string; token?: string; method: 'qr_scan' | 'manual' }) => {
    try {
      const res = await guestsApi.checkIn({ eventId, ...payload });
      if (res.data.alreadyCheckedIn) {
        toast.error(res.data.message);
      } else {
        toast.success(res.data.message);
      }
      setScanToken('');
      await onRefresh();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDeleteGuest = async (id: string) => {
    try {
      await guestsApi.remove(id);
      toast.success('Guest removed');
      await onRefresh();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      {metrics && (
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="card-surface">
            <p className="text-xs text-slate-500">Invited</p>
            <p className="mt-1 font-serif text-2xl font-bold">{metrics.totalInvited}</p>
          </div>
          <div className="card-surface">
            <p className="text-xs text-slate-500">Attending Headcount</p>
            <p className="mt-1 font-serif text-2xl font-bold text-emerald-700">{metrics.attendingCount}</p>
          </div>
          <div className="card-surface">
            <p className="text-xs text-slate-500">Pending / Declined</p>
            <p className="mt-1 font-serif text-2xl font-bold text-amber-700">
              {metrics.pendingCount} / {metrics.declinedCount}
            </p>
          </div>
          <div className="card-surface">
            <p className="text-xs text-slate-500">Checked In</p>
            <p className="mt-1 font-serif text-2xl font-bold text-navy-950">
              {metrics.checkedInCount} ({metrics.checkInRate}%)
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleAddGuest} className="card-surface space-y-3">
          <h3 className="font-serif text-xl font-bold text-navy-950">Invite Guest</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Guest name"
              className="input-field"
              required
            />
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Email (optional)"
              className="input-field"
            />
            <input
              type="number"
              min="1"
              max="20"
              value={attendeeCount}
              onChange={e => setAttendeeCount(e.target.value)}
              placeholder="Seats"
              className="input-field"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary text-xs">
            <UserPlus className="h-3.5 w-3.5" /> Add Guest & Generate Private RSVP Link
          </button>
        </form>

        <form
          onSubmit={e => {
            e.preventDefault();
            if (scanToken.trim()) {
              let token = scanToken.trim();
              try {
                const parsed = JSON.parse(token);
                if (parsed.token) token = parsed.token;
              } catch {
                // raw token string
              }
              handleCheckIn({ token, method: 'qr_scan' });
            }
          }}
          className="card-surface space-y-3"
        >
          <h3 className="font-serif text-xl font-bold text-navy-950">Live Gate QR Check-In</h3>
          <div className="flex gap-2">
            <input
              value={scanToken}
              onChange={e => setScanToken(e.target.value)}
              placeholder="Paste QR payload or invitation token..."
              className="input-field flex-1"
            />
            <button type="submit" className="btn-gold text-xs">
              <ScanLine className="h-4 w-4" /> Verify & Check In
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Duplicate scans are automatically detected and prevented.
          </p>
        </form>
      </div>

      {guests.length === 0 ? (
        <EmptyState
          title="No guests invited yet"
          description="Add guests above to generate unguessable RSVP links (no account required for guests)."
        />
      ) : (
        <div className="card-surface divide-y divide-surface-100 p-0">
          {guests.map(g => (
            <div key={g._id} className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-navy-950">{g.name}</p>
                  <StatusBadge status={g.rsvpStatus} />
                  {g.checkedIn && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" /> Checked In
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {g.email || 'No email'} • Party of {g.attendeeCount}
                  {g.dietaryRequirements ? ` • Dietary: ${g.dietaryRequirements}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => copyInviteLink(g.invitationToken)}
                  className="btn-secondary py-1.5 text-xs"
                >
                  <Copy className="h-3.5 w-3.5" /> RSVP Link
                </button>
                <button onClick={() => openQr(g._id)} className="btn-secondary py-1.5 text-xs">
                  <QrCode className="h-3.5 w-3.5" /> QR
                </button>
                {!g.checkedIn && (
                  <button
                    onClick={() => handleCheckIn({ guestId: g._id, method: 'manual' })}
                    className="btn-primary py-1.5 text-xs"
                  >
                    Check In
                  </button>
                )}
                <button
                  onClick={() => handleDeleteGuest(g._id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(qrModal)} onClose={() => setQrModal(null)} title={qrModal?.guest.name || 'Guest QR Pass'}>
        {qrModal && (
          <div className="flex flex-col items-center space-y-4 text-center">
            <img src={qrModal.qrCode} alt="Guest QR Code" className="h-52 w-52 rounded-xl border border-surface-200 p-2" />
            <p className="text-xs text-slate-600">
              Token: <code className="rounded bg-surface-100 px-2 py-0.5">{qrModal.guest.invitationToken}</code>
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
};

import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Calendar, CheckCircle2, ImagePlus, MapPin, QrCode } from 'lucide-react';
import { guestRsvpSchema } from '@hini/shared';
import toast from 'react-hot-toast';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { ErrorState, LoadingState, StatusBadge } from '../../components/ui/States';
import { guestsApi, mediaApi } from '../../api/endpoints';
import { extractErrorMessage, resolveMediaUrl } from '../../api/client';
import type { EventRecord, GuestRecord, MediaAssetRecord } from '../../types/api';

export const GuestInvitationPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [guest, setGuest] = useState<GuestRecord | null>(null);
  const [event, setEvent] = useState<EventRecord | null>(null);
  const [qrCode, setQrCode] = useState('');
  const [memories, setMemories] = useState<MediaAssetRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rsvpStatus, setRsvpStatus] = useState<'attending' | 'declined' | 'tentative'>('attending');
  const [attendeeCount, setAttendeeCount] = useState('1');
  const [dietaryRequirements, setDietaryRequirements] = useState('');
  const [accessibilityNeeds, setAccessibilityNeeds] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoCaption, setPhotoCaption] = useState('');
  const [uploading, setUploading] = useState(false);

  const loadInvitation = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const res = await guestsApi.getPublicInvitation(token);
      setGuest(res.data.guest);
      setEvent(res.data.event);
      setQrCode(res.data.qrCode);
      setAttendeeCount(String(res.data.guest.attendeeCount || 1));

      if (res.data.event?._id) {
        const mediaRes = await mediaApi.listForEvent(res.data.event._id);
        setMemories(mediaRes.data);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid or expired invitation link'));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadInvitation();
  }, [loadInvitation]);

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    const parsed = guestRsvpSchema.safeParse({
      rsvpStatus,
      attendeeCount: Number(attendeeCount) || 1,
      dietaryRequirements,
      accessibilityNeeds,
      notes,
    });
    if (!parsed.success) {
      toast.error(parsed.error.errors[0]?.message || 'Please review your RSVP');
      return;
    }

    setSubmitting(true);
    try {
      await guestsApi.submitPublicRsvp({ token, ...parsed.data });
      toast.success('Thank you! Your RSVP has been recorded.');
      await loadInvitation();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoFile || !event || !guest) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', photoFile);
      fd.append('eventId', event._id);
      fd.append('uploadedByGuestId', (guest as any).id || guest._id);
      fd.append('caption', photoCaption);
      await mediaApi.upload(fd);
      toast.success('Photo shared to event gallery!');
      setPhotoFile(null);
      setPhotoCaption('');
      await loadInvitation();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-2xl px-4 py-12">
        {loading ? (
          <LoadingState label="Opening your invitation..." />
        ) : error || !guest || !event ? (
          <ErrorState message={error || 'Invitation not found'} onRetry={loadInvitation} />
        ) : (
          <div className="space-y-6">
            {/* Invitation Header */}
            <div className="rounded-2xl border border-ivory-200 bg-white p-8 shadow-soft">
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-full bg-ivory-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-700">
                  Personal Invitation
                </span>
                <StatusBadge status={guest.rsvpStatus} />
              </div>

              <h1 className="mt-4 font-serif text-4xl font-bold text-navy-950">{event.title}</h1>
              <p className="mt-2 text-sm text-slate-600">
                Dear <strong>{guest.name}</strong>, you are warmly invited to join us.
              </p>

              <div className="mt-5 grid gap-3 rounded-xl border border-ivory-200 bg-ivory-50 p-4 text-xs text-navy-900 sm:grid-cols-2">
                <p className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-gold-600" />
                  {new Date(event.date).toLocaleString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-gold-600" />
                  {[event.location?.venue, event.location?.city].filter(Boolean).join(', ')}
                </p>
              </div>

              {event.description && <p className="mt-4 text-sm leading-relaxed text-slate-600">{event.description}</p>}
            </div>

            {/* RSVP Form or Confirmed Pass */}
            {guest.rsvpStatus === 'pending' ? (
              <form onSubmit={handleRsvpSubmit} className="rounded-2xl border border-ivory-200 bg-white p-8 shadow-soft space-y-4">
                <h2 className="font-serif text-2xl font-bold text-navy-950">RSVP Without Creating an Account</h2>
                <div className="grid grid-cols-3 gap-2">
                  {(['attending', 'tentative', 'declined'] as const).map(status => (
                    <button
                      type="button"
                      key={status}
                      onClick={() => setRsvpStatus(status)}
                      className={`rounded-lg border py-2.5 text-xs font-semibold capitalize transition ${
                        rsvpStatus === status
                          ? 'border-gold-500 bg-gold-50 text-gold-800'
                          : 'border-surface-200 text-slate-600 hover:bg-surface-50'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                {rsvpStatus !== 'declined' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Number of Attendees</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={attendeeCount}
                      onChange={e => setAttendeeCount(e.target.value)}
                      className="input-field"
                      required
                    />
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Dietary Preferences</label>
                    <input
                      value={dietaryRequirements}
                      onChange={e => setDietaryRequirements(e.target.value)}
                      placeholder="Vegetarian, Jain, Nut allergy..."
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Accessibility Needs</label>
                    <input
                      value={accessibilityNeeds}
                      onChange={e => setAccessibilityNeeds(e.target.value)}
                      placeholder="Wheelchair access, seating..."
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">Message for Host</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={e => setNotes(e.target.value)}
                    className="input-field"
                  />
                </div>

                <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                  {submitting ? 'Submitting RSVP...' : 'Confirm RSVP'}
                </button>
              </form>
            ) : (
              <div className="rounded-2xl border border-emerald-200 bg-white p-8 shadow-soft">
                <div className="flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" />
                  <h2 className="font-serif text-2xl font-bold text-navy-950">Your RSVP is Confirmed</h2>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  Status: <strong className="capitalize">{guest.rsvpStatus}</strong> • Party size:{' '}
                  <strong>{guest.attendeeCount}</strong>
                  {guest.dietaryRequirements ? ` • Dietary: ${guest.dietaryRequirements}` : ''}
                </p>

                {guest.rsvpStatus !== 'declined' && qrCode && (
                  <div className="mt-6 flex flex-col items-center rounded-xl border border-ivory-200 bg-ivory-50 p-6 text-center">
                    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold-700">
                      <QrCode className="h-4 w-4" /> Event Entry QR Pass
                    </div>
                    <img src={qrCode} alt="Event Entry QR Ticket" className="mt-3 h-44 w-44 rounded-xl bg-white p-2 shadow-sm" />
                    <p className="mt-2 text-[11px] text-slate-500">Present this pass at the venue check-in desk.</p>
                  </div>
                )}
              </div>
            )}

            {/* Guest Photo Upload */}
            <div className="rounded-2xl border border-ivory-200 bg-white p-6 shadow-card space-y-4">
              <h3 className="font-serif text-xl font-bold text-navy-950">Share Event Photos</h3>
              <form onSubmit={handleUploadMemory} className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  type="file"
                  accept="image/*"
                  onChange={e => setPhotoFile(e.target.files?.[0] || null)}
                  className="text-xs text-slate-600"
                  required
                />
                <input
                  value={photoCaption}
                  onChange={e => setPhotoCaption(e.target.value)}
                  placeholder="Add a caption..."
                  className="input-field flex-1"
                />
                <button type="submit" disabled={uploading || !photoFile} className="btn-gold text-xs">
                  <ImagePlus className="h-4 w-4" /> {uploading ? 'Uploading...' : 'Share Photo'}
                </button>
              </form>

              {memories.length > 0 && (
                <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
                  {memories.map(m => (
                    <img
                      key={m._id}
                      src={resolveMediaUrl(m.fileUrl)}
                      alt={m.caption || 'Memory'}
                      className="h-28 w-full rounded-lg object-cover"
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
};

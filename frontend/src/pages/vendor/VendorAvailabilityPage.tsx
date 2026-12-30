import React, { useEffect, useState, useCallback } from 'react';
import { Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../components/ui/States';
import { vendorsApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import type { VendorAvailabilityRecord } from '../../types/api';

export const VendorAvailabilityPage: React.FC = () => {
  const [slots, setSlots] = useState<VendorAvailabilityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState<'available' | 'confirmed_unavailable'>('available');
  const [notes, setNotes] = useState('');

  const loadAvailability = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await vendorsApi.getMyProfile();
      setSlots(res.data.availability || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load availability'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAvailability();
  }, [loadAvailability]);

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await vendorsApi.setAvailability({
        date: new Date(date).toISOString(),
        slot: 'full_day',
        status,
        notes,
      });
      toast.success('Date availability updated');
      setDate('');
      setNotes('');
      await loadAvailability();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Availability Calendar"
      subtitle="Mark open or blocked dates so organizers see honest real-time availability"
    >
      <div className="space-y-6">
        <form onSubmit={handleSaveSlot} className="card-surface grid gap-3 sm:grid-cols-4">
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="input-field"
            required
          />
          <select
            value={status}
            onChange={e => setStatus(e.target.value as typeof status)}
            className="input-field"
          >
            <option value="available">Available</option>
            <option value="confirmed_unavailable">Blocked / Unavailable</option>
          </select>
          <input
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Optional note..."
            className="input-field"
          />
          <button type="submit" className="btn-primary text-xs">
            <Calendar className="h-4 w-4" /> Set Date Status
          </button>
        </form>

        {loading ? (
          <LoadingState label="Loading calendar slots..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadAvailability} />
        ) : slots.length === 0 ? (
          <EmptyState
            title="No explicit dates configured"
            description="Dates without explicit entries appear as 'Availability pending vendor confirmation'."
          />
        ) : (
          <div className="card-surface divide-y divide-surface-100 p-0">
            {slots.map(s => (
              <div key={s._id} className="flex items-center justify-between px-5 py-3.5 text-sm">
                <div>
                  <p className="font-semibold text-navy-950">
                    {new Date(s.date).toLocaleDateString('en-IN', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                  {s.notes && <p className="text-xs text-slate-500">{s.notes}</p>}
                </div>
                <StatusBadge status={s.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

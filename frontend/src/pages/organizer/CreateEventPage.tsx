import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { eventSchema, toMinorUnits } from '@hini/shared';
import toast from 'react-hot-toast';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { eventsApi, organizationsApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { ClientRecord } from '../../types/api';

const CATEGORIES = [
  'wedding',
  'birthday',
  'corporate',
  'anniversary',
  'festival',
  'engagement',
  'baby_shower',
  'workshop',
  'other',
] as const;

export const CreateEventPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('wedding');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [venue, setVenue] = useState('');
  const [budgetInr, setBudgetInr] = useState('500000');
  const [guestCount, setGuestCount] = useState('150');
  const [clientId, setClientId] = useState('');
  const [isTemplate, setIsTemplate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.role === 'professional_planner') {
      organizationsApi
        .clients()
        .then(res => setClients(res.data))
        .catch(() => {});
    }
  }, [user?.role]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const payload = {
      title,
      category,
      description,
      date: date ? new Date(date).toISOString() : '',
      endDate: endDate ? new Date(endDate).toISOString() : undefined,
      location: { city, venue },
      budgetMinor: toMinorUnits(Number(budgetInr) || 0),
      currency: 'INR',
      guestCount: Number(guestCount) || 0,
      clientId: clientId || undefined,
      isTemplate,
    };

    const parsed = eventSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message || 'Please review event fields');
      return;
    }

    setSubmitting(true);
    try {
      const res = await eventsApi.create(parsed.data);
      toast.success(isTemplate ? 'Event template saved!' : 'Event created!');
      navigate(`/events/${res.data._id}`);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to create event'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout title="Create Event" subtitle="Define your event parameters, city, budget, and guest estimate">
      <div className="mx-auto max-w-2xl">
        <form onSubmit={handleSubmit} className="card-surface space-y-5">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">{error}</div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy-900">Event Title</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Aarav & Meera's Reception"
              className="input-field"
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-900">Category</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as (typeof CATEGORIES)[number])}
                className="input-field capitalize"
              >
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>
                    {c.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-900">City</label>
              <input value={city} onChange={e => setCity(e.target.value)} className="input-field" required />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-900">Start Date & Time</label>
              <input
                type="datetime-local"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-900">End Date (Optional)</label>
              <input
                type="datetime-local"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-900">Total Budget (INR ₹)</label>
              <input
                type="number"
                min="0"
                value={budgetInr}
                onChange={e => setBudgetInr(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-900">Estimated Guests</label>
              <input
                type="number"
                min="1"
                value={guestCount}
                onChange={e => setGuestCount(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-900">Preferred Venue</label>
              <input
                value={venue}
                onChange={e => setVenue(e.target.value)}
                placeholder="Optional venue name"
                className="input-field"
              />
            </div>
          </div>

          {user?.role === 'professional_planner' && (
            <div className="grid gap-4 rounded-xl border border-surface-200 bg-surface-50 p-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-navy-900">Assign Client (Optional)</label>
                <select value={clientId} onChange={e => setClientId(e.target.value)} className="input-field">
                  <option value="">Internal / No client linked</option>
                  {clients.map(c => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2.5 pt-5">
                <input
                  id="isTemplate"
                  type="checkbox"
                  checked={isTemplate}
                  onChange={e => setIsTemplate(e.target.checked)}
                  className="h-4 w-4 rounded border-surface-300 text-gold-600 focus:ring-gold-500"
                />
                <label htmlFor="isTemplate" className="text-xs font-medium text-navy-900">
                  Save as reusable planner template
                </label>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy-900">Description & Vision</label>
            <textarea
              rows={3}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Theme, traditions, schedule overview..."
              className="input-field"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => navigate(-1)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Creating...' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

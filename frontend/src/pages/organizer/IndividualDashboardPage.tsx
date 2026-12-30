import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Plus, Users, ArrowRight } from 'lucide-react';
import { formatCurrency } from '@nihi/shared';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState, ErrorState, LoadingState, StatusBadge } from '../../components/ui/States';
import { AiAssistantDrawer } from '../../components/ui/AiAssistantDrawer';
import { eventsApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import type { EventRecord } from '../../types/api';

export const IndividualDashboardPage: React.FC = () => {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await eventsApi.list({ isTemplate: false });
      setEvents(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load your events'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const activeEvents = events.filter(e => e.status !== 'cancelled' && e.status !== 'archived');
  const totalBudgetMinor = activeEvents.reduce((sum, e) => sum + (e.budgetMinor || 0), 0);

  return (
    <DashboardLayout
      title="My Events"
      subtitle="Manage requirements, vendor quotations, budgets, and guests from one connected console"
      actions={
        <Link to="/events/create" className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> New Event
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Clean summary strip */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="card-surface">
            <p className="text-xs font-medium text-slate-500">Active Events</p>
            <p className="mt-1 font-serif text-3xl font-bold text-navy-950">{activeEvents.length}</p>
          </div>
          <div className="card-surface">
            <p className="text-xs font-medium text-slate-500">Combined Planned Budget</p>
            <p className="mt-1 font-serif text-3xl font-bold text-navy-950">{formatCurrency(totalBudgetMinor)}</p>
          </div>
          <div className="card-surface">
            <p className="text-xs font-medium text-slate-500">Expected Guests</p>
            <p className="mt-1 font-serif text-3xl font-bold text-navy-950">
              {activeEvents.reduce((sum, e) => sum + (e.guestCount || 0), 0)}
            </p>
          </div>
        </div>

        {loading ? (
          <LoadingState label="Loading your events..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadEvents} />
        ) : events.length === 0 ? (
          <EmptyState
            title="No events yet"
            description="Create your first event to define requirements, match verified vendors, and track budgets."
            action={
              <Link to="/events/create" className="btn-primary">
                <Plus className="h-4 w-4" /> Create Your First Event
              </Link>
            }
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {events.map(ev => (
              <Link
                key={ev._id}
                to={`/events/${ev._id}`}
                className="card-surface group flex flex-col justify-between transition hover:border-gold-400"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-md bg-ivory-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                      {ev.category.replace(/_/g, ' ')}
                    </span>
                    <StatusBadge status={ev.status} />
                  </div>
                  <h2 className="mt-3 font-serif text-2xl font-bold text-navy-950 group-hover:text-gold-700">
                    {ev.title}
                  </h2>
                  <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-gold-600" />
                      {new Date(ev.date).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-gold-600" />
                      {[ev.location?.venue, ev.location?.city].filter(Boolean).join(', ')}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-gold-600" />
                      {ev.guestCount} guests • {formatCurrency(ev.budgetMinor, ev.currency)}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-surface-100 pt-3 text-xs font-semibold text-navy-900">
                  <span>Open Event Workspace</span>
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
      <AiAssistantDrawer />
    </DashboardLayout>
  );
};

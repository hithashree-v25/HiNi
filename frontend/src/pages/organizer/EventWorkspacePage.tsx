import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, Edit3, MapPin, Users, XCircle } from 'lucide-react';
import { formatCurrency, toMinorUnits } from '@nihi/shared';
import toast from 'react-hot-toast';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { ErrorState, LoadingState, Modal, StatusBadge } from '../../components/ui/States';
import { AiAssistantDrawer } from '../../components/ui/AiAssistantDrawer';
import { VendorsAndBookingsTab } from '../../components/event/VendorsAndBookingsTab';
import { BudgetTab } from '../../components/event/BudgetTab';
import { TasksTab } from '../../components/event/TasksTab';
import { GuestsAndCheckInTab } from '../../components/event/GuestsAndCheckInTab';
import { MemoriesTab } from '../../components/event/MemoriesTab';
import {
  bookingsApi,
  budgetApi,
  eventsApi,
  guestsApi,
  mediaApi,
  requirementsApi,
  tasksApi,
} from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import { getSocket } from '../../api/socket';
import type {
  BookingRecord,
  BudgetSummary,
  EventRecord,
  GuestMetrics,
  GuestRecord,
  LedgerEntryRecord,
  MediaAssetRecord,
  RequirementRecord,
  TaskRecord,
} from '../../types/api';

type TabKey = 'overview' | 'vendors' | 'budget' | 'tasks' | 'guests' | 'memories';

const VALID_TABS: TabKey[] = ['overview', 'vendors', 'budget', 'tasks', 'guests', 'memories'];

export const EventWorkspacePage: React.FC = () => {
  const { id, tab: urlTab } = useParams<{ id: string; tab?: string }>();
  const navigate = useNavigate();
  const initialTab: TabKey = VALID_TABS.includes(urlTab as TabKey) ? (urlTab as TabKey) : 'overview';
  const [tab, setTab] = useState<TabKey>(initialTab);

  useEffect(() => {
    if (urlTab && VALID_TABS.includes(urlTab as TabKey)) {
      setTab(urlTab as TabKey);
    }
  }, [urlTab]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [event, setEvent] = useState<EventRecord | null>(null);
  const [summary, setSummary] = useState<BudgetSummary | null>(null);
  const [requirements, setRequirements] = useState<RequirementRecord[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [ledger, setLedger] = useState<LedgerEntryRecord[]>([]);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [taskAlerts, setTaskAlerts] = useState<{ overdue: TaskRecord[]; blocked: TaskRecord[] }>({
    overdue: [],
    blocked: [],
  });
  const [guests, setGuests] = useState<GuestRecord[]>([]);
  const [guestMetrics, setGuestMetrics] = useState<GuestMetrics | null>(null);
  const [assets, setAssets] = useState<MediaAssetRecord[]>([]);

  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editGuests, setEditGuests] = useState('');
  const [editBudgetInr, setEditBudgetInr] = useState('');
  const [editDate, setEditDate] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const loadWorkspace = useCallback(async () => {
    if (!id) return;
    setError('');
    try {
      const [evRes, reqRes, bookRes, ledRes, taskRes, alertRes, guestRes, gmRes, mediaRes] =
        await Promise.all([
          eventsApi.get(id),
          requirementsApi.listForEvent(id),
          bookingsApi.listForEvent(id),
          budgetApi.ledger(id),
          tasksApi.listForEvent(id),
          tasksApi.alerts(id),
          guestsApi.listForEvent(id),
          guestsApi.metrics(id),
          mediaApi.listForEvent(id),
        ]);

      setEvent(evRes.data.event);
      setSummary(evRes.data.budgetSummary);
      setRequirements(reqRes.data);
      setBookings(bookRes.data);
      setLedger(ledRes.data);
      setTasks(taskRes.data);
      setTaskAlerts(alertRes.data);
      setGuests(guestRes.data);
      setGuestMetrics(gmRes.data);
      setAssets(mediaRes.data);

      setEditTitle(evRes.data.event.title);
      setEditGuests(String(evRes.data.event.guestCount));
      setEditBudgetInr(String(Math.round(evRes.data.event.budgetMinor / 100)));
      setEditDate(new Date(evRes.data.event.date).toISOString().slice(0, 16));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load event workspace'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    if (!id) return;
    const socket = getSocket();
    if (!socket) return;
    socket.emit('join-event', id);
    return () => {
      socket.emit('leave-event', id);
    };
  }, [id]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await eventsApi.update(id, {
        title: editTitle,
        guestCount: Number(editGuests),
        budgetMinor: toMinorUnits(Number(editBudgetInr) || 0),
        date: new Date(editDate).toISOString(),
      });
      toast.success('Event updated');
      setEditOpen(false);
      await loadWorkspace();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleCancelEvent = async () => {
    if (!id) return;
    try {
      const res = await eventsApi.cancel(id, cancelReason || 'Cancelled by organizer');
      toast.success(`Event cancelled (${res.data.cancelledBookingsCount} active bookings updated)`);
      setCancelOpen(false);
      await loadWorkspace();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleCompleteEvent = async () => {
    if (!id) return;
    try {
      await eventsApi.update(id, { status: 'completed' });
      toast.success('Event marked as completed');
      await loadWorkspace();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Event Workspace">
        <LoadingState label="Loading connected event workspace..." />
      </DashboardLayout>
    );
  }

  if (error || !event || !summary) {
    return (
      <DashboardLayout title="Event Workspace">
        <ErrorState message={error || 'Event not found'} onRetry={loadWorkspace} />
      </DashboardLayout>
    );
  }

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'vendors', label: `Vendors & Bookings (${bookings.length})` },
    { key: 'budget', label: 'Budget & Ledger' },
    { key: 'tasks', label: `Tasks (${tasks.length})` },
    { key: 'guests', label: `Guests & QR (${guests.length})` },
    { key: 'memories', label: `Memories (${assets.length})` },
  ];

  return (
    <DashboardLayout
      title={event.title}
      subtitle={`${event.category.replace(/_/g, ' ')} • ${event.location.city}`}
      actions={
        <div className="flex items-center gap-2">
          <StatusBadge status={event.status} />
          {event.status !== 'cancelled' && event.status !== 'completed' && (
            <>
              <button onClick={() => setEditOpen(true)} className="btn-secondary py-1.5 text-xs">
                <Edit3 className="h-3.5 w-3.5" /> Edit
              </button>
              <button onClick={handleCompleteEvent} className="btn-gold py-1.5 text-xs">
                <CheckCircle2 className="h-3.5 w-3.5" /> Complete
              </button>
            </>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        {/* Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-surface-200 pb-2">
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                tab === t.key
                  ? 'bg-navy-900 text-ivory-50'
                  : 'text-slate-600 hover:bg-surface-100 hover:text-navy-950'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="card-surface space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">Schedule & Venue</p>
                <p className="flex items-center gap-2 text-sm font-medium text-navy-950">
                  <Calendar className="h-4 w-4 text-gold-600" />
                  {new Date(event.date).toLocaleString('en-IN')}
                </p>
                <p className="flex items-center gap-2 text-xs text-slate-600">
                  <MapPin className="h-4 w-4 text-gold-600" />
                  {[event.location.venue, event.location.address, event.location.city].filter(Boolean).join(', ')}
                </p>
                <p className="flex items-center gap-2 text-xs text-slate-600">
                  <Users className="h-4 w-4 text-gold-600" />
                  {event.guestCount} expected guests
                </p>
              </div>

              <div className="card-surface space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">Financial Health</p>
                <p className="font-serif text-3xl font-bold text-navy-950">
                  {formatCurrency(summary.availableBudgetMinor, summary.currency)}
                </p>
                <p className="text-xs text-slate-500">
                  Available of {formatCurrency(summary.totalBudgetMinor, summary.currency)} total budget
                </p>
                <p className="text-xs text-slate-600">
                  Confirmed: {formatCurrency(summary.confirmedCommitmentsMinor, summary.currency)} • Paid:{' '}
                  {formatCurrency(summary.amountPaidMinor, summary.currency)}
                </p>
              </div>

              <div className="card-surface space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-700">Execution Progress</p>
                <p className="text-xs text-slate-700">
                  Requirements Booked:{' '}
                  <strong>
                    {requirements.filter(r => r.status === 'booked').length} / {requirements.length}
                  </strong>
                </p>
                <p className="text-xs text-slate-700">
                  Tasks Completed:{' '}
                  <strong>
                    {tasks.filter(t => t.status === 'completed').length} / {tasks.length}
                  </strong>
                </p>
                <p className="text-xs text-slate-700">
                  Guests Attending: <strong>{guestMetrics?.attendingCount || 0}</strong> ({guestMetrics?.checkedInCount || 0}{' '}
                  checked in)
                </p>
              </div>
            </div>

            {event.description && (
              <div className="card-surface">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Event Brief</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">{event.description}</p>
              </div>
            )}

            {event.status !== 'cancelled' && event.status !== 'archived' && (
              <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/40 px-5 py-4">
                <div>
                  <p className="text-sm font-semibold text-rose-900">Event Cancellation</p>
                  <p className="text-xs text-rose-700">
                    Cancelling this event automatically cancels active vendor bookings and releases reserved dates.
                  </p>
                </div>
                <button
                  onClick={() => setCancelOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  <XCircle className="h-4 w-4" /> Cancel Event
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'vendors' && (
          <VendorsAndBookingsTab
            event={event}
            requirements={requirements}
            bookings={bookings}
            onRefresh={loadWorkspace}
          />
        )}

        {tab === 'budget' && (
          <BudgetTab
            eventId={event._id}
            summary={summary}
            bookings={bookings}
            ledger={ledger}
            onRefresh={loadWorkspace}
          />
        )}

        {tab === 'tasks' && (
          <TasksTab eventId={event._id} tasks={tasks} alerts={taskAlerts} onRefresh={loadWorkspace} />
        )}

        {tab === 'guests' && (
          <GuestsAndCheckInTab
            eventId={event._id}
            guests={guests}
            metrics={guestMetrics}
            onRefresh={loadWorkspace}
          />
        )}

        {tab === 'memories' && (
          <MemoriesTab eventId={event._id} assets={assets} onRefresh={loadWorkspace} />
        )}
      </div>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit Event Details">
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Event Title</label>
            <input value={editTitle} onChange={e => setEditTitle(e.target.value)} className="input-field" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Budget (INR ₹)</label>
              <input
                type="number"
                value={editBudgetInr}
                onChange={e => setEditBudgetInr(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Guest Count</label>
              <input
                type="number"
                min="1"
                value={editGuests}
                onChange={e => setEditGuests(e.target.value)}
                className="input-field"
                required
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Event Date & Time</label>
            <input
              type="datetime-local"
              value={editDate}
              onChange={e => setEditDate(e.target.value)}
              className="input-field"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Confirm Event Cancellation">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Are you sure you want to cancel <strong>{event.title}</strong>? Active bookings will be cancelled and
            vendors notified.
          </p>
          <input
            value={cancelReason}
            onChange={e => setCancelReason(e.target.value)}
            placeholder="Reason for cancellation..."
            className="input-field"
          />
          <div className="flex justify-end gap-2">
            <button onClick={() => setCancelOpen(false)} className="btn-secondary">
              Keep Event
            </button>
            <button
              onClick={handleCancelEvent}
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Confirm Cancellation
            </button>
          </div>
        </div>
      </Modal>

      <AiAssistantDrawer eventId={event._id} eventTitle={event.title} onTasksAdded={loadWorkspace} />
    </DashboardLayout>
  );
};

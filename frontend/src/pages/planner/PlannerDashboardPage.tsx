import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bookmark, Calendar, Copy, Plus, Users, ArrowRight } from 'lucide-react';
import { formatCurrency } from '@nihi/shared';
import toast from 'react-hot-toast';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState, ErrorState, LoadingState, Modal, StatusBadge } from '../../components/ui/States';
import { AiAssistantDrawer } from '../../components/ui/AiAssistantDrawer';
import { eventsApi, organizationsApi, proposalsApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import type { ClientRecord, EventRecord, ProposalRecord, VendorRecord } from '../../types/api';

export const PlannerDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [templates, setTemplates] = useState<EventRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [savedVendors, setSavedVendors] = useState<VendorRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cloneSource, setCloneSource] = useState<EventRecord | null>(null);
  const [cloneTitle, setCloneTitle] = useState('');
  const [cloneClientId, setCloneClientId] = useState('');
  const [cloneDate, setCloneDate] = useState('');

  const loadStudio = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [evRes, tmplRes, clientRes, propRes, savedRes] = await Promise.all([
        eventsApi.list({ isTemplate: false }),
        eventsApi.list({ isTemplate: true }),
        organizationsApi.clients(),
        proposalsApi.list(),
        organizationsApi.savedVendors(),
      ]);
      setEvents(evRes.data);
      setTemplates(tmplRes.data);
      setClients(clientRes.data);
      setProposals(propRes.data);
      setSavedVendors(savedRes.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load planner studio'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudio();
  }, [loadStudio]);

  const handleCloneTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloneSource) return;
    try {
      const res = await eventsApi.cloneTemplate(cloneSource._id, {
        title: cloneTitle || `${cloneSource.title} — Client Edition`,
        clientId: cloneClientId || undefined,
        date: cloneDate ? new Date(cloneDate).toISOString() : undefined,
      });
      toast.success('Event created from template!');
      setCloneSource(null);
      navigate(`/events/${res.data._id}`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Planner Studio"
      subtitle="Multi-client portfolio, calendar pipeline, reusable templates, and curated vendor roster"
      actions={
        <Link to="/events/create" className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> New Client Event
        </Link>
      }
    >
      {loading ? (
        <LoadingState label="Loading planner studio..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadStudio} />
      ) : (
        <div className="space-y-8">
          {/* Studio KPIs */}
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="card-surface">
              <p className="text-xs text-slate-500">Client Events</p>
              <p className="mt-1 font-serif text-3xl font-bold text-navy-950">{events.length}</p>
            </div>
            <div className="card-surface">
              <p className="text-xs text-slate-500">Active Clients</p>
              <p className="mt-1 font-serif text-3xl font-bold text-navy-950">{clients.length}</p>
            </div>
            <div className="card-surface">
              <p className="text-xs text-slate-500">Proposals Issued</p>
              <p className="mt-1 font-serif text-3xl font-bold text-navy-950">{proposals.length}</p>
            </div>
            <div className="card-surface">
              <p className="text-xs text-slate-500">Saved Vendors</p>
              <p className="mt-1 font-serif text-3xl font-bold text-gold-700">{savedVendors.length}</p>
            </div>
          </div>

          {/* Client Events & Calendar Pipeline */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-navy-950">Upcoming Event Calendar</h2>
              <Link to="/planner/proposals" className="text-xs font-semibold text-gold-700 hover:underline">
                Manage Proposals →
              </Link>
            </div>

            {events.length === 0 ? (
              <EmptyState
                title="No client events scheduled"
                description="Create an event or clone a template to manage client budgets, approvals, and vendors."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {events.map(ev => {
                  const client = typeof ev.clientId === 'object' && ev.clientId ? ev.clientId : null;
                  return (
                    <Link
                      key={ev._id}
                      to={`/events/${ev._id}`}
                      className="card-surface group flex flex-col justify-between transition hover:border-gold-400"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                            {client ? client.name : 'Studio Event'}
                          </span>
                          <StatusBadge status={ev.status} />
                        </div>
                        <h3 className="mt-2 font-serif text-2xl font-bold text-navy-950 group-hover:text-gold-700">
                          {ev.title}
                        </h3>
                        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                          <Calendar className="h-3.5 w-3.5 text-gold-600" />
                          {new Date(ev.date).toLocaleDateString('en-IN')} • {ev.location.city}
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                          <Users className="h-3.5 w-3.5 text-gold-600" />
                          {ev.guestCount} guests • {formatCurrency(ev.budgetMinor, ev.currency)}
                        </p>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-surface-100 pt-3 text-xs font-semibold text-navy-900">
                        <span>Open Project</span>
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Reusable Templates */}
            <section className="card-surface space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-bold text-navy-950">Event Templates</h2>
                <Link to="/events/create" className="text-xs font-semibold text-gold-700 hover:underline">
                  + New Template
                </Link>
              </div>
              {templates.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Save any event as a template during creation to reuse its requirements, tasks, and budget split.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {templates.map(t => (
                    <div key={t._id} className="flex items-center justify-between rounded-lg border border-surface-200 p-3">
                      <div>
                        <p className="text-sm font-semibold text-navy-950">{t.title}</p>
                        <p className="text-xs text-slate-500">
                          {t.category} • {formatCurrency(t.budgetMinor)}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setCloneSource(t);
                          setCloneTitle(`${t.title} — Client Project`);
                        }}
                        className="btn-secondary py-1.5 text-xs"
                      >
                        <Copy className="h-3.5 w-3.5" /> Use Template
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Saved Vendors */}
            <section className="card-surface space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-bold text-navy-950">Saved Vendors</h2>
                <Link to="/vendors" className="text-xs font-semibold text-gold-700 hover:underline">
                  Browse Directory →
                </Link>
              </div>
              {savedVendors.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Bookmark preferred vendors in the Vendor Directory for fast access across client projects.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {savedVendors.map(v => (
                    <div key={v._id} className="flex items-center justify-between rounded-lg border border-surface-200 p-3">
                      <div className="flex items-center gap-2.5">
                        <Bookmark className="h-4 w-4 text-gold-600" />
                        <div>
                          <p className="text-sm font-semibold text-navy-950">{v.businessName}</p>
                          <p className="text-xs text-slate-500">{v.cities.join(', ')}</p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-navy-900">{v.rating.toFixed(1)}★</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(cloneSource)}
        onClose={() => setCloneSource(null)}
        title={`Clone Template: ${cloneSource?.title || ''}`}
      >
        <form onSubmit={handleCloneTemplate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">New Event Title</label>
            <input value={cloneTitle} onChange={e => setCloneTitle(e.target.value)} className="input-field" required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Client</label>
            <select value={cloneClientId} onChange={e => setCloneClientId(e.target.value)} className="input-field">
              <option value="">No client selected</option>
              {clients.map(c => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Target Event Date</label>
            <input
              type="datetime-local"
              value={cloneDate}
              onChange={e => setCloneDate(e.target.value)}
              className="input-field"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCloneSource(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create From Template
            </button>
          </div>
        </form>
      </Modal>

      <AiAssistantDrawer />
    </DashboardLayout>
  );
};

import React, { useEffect, useState, useCallback } from 'react';
import { Copy, ExternalLink, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toMinorUnits } from '@hini/shared';
import toast from 'react-hot-toast';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState, ErrorState, LoadingState, Modal, StatusBadge } from '../../components/ui/States';
import { eventsApi, organizationsApi, proposalsApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import type { ClientRecord, EventRecord, ProposalRecord } from '../../types/api';

export const PlannerProposalsPage: React.FC = () => {
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [eventId, setEventId] = useState('');
  const [clientId, setClientId] = useState('');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [costInr, setCostInr] = useState('500000');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [propRes, evRes, clRes] = await Promise.all([
        proposalsApi.list(),
        eventsApi.list({ isTemplate: false }),
        organizationsApi.clients(),
      ]);
      setProposals(propRes.data);
      setEvents(evRes.data);
      setClients(clRes.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load proposals'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const costMinor = toMinorUnits(Number(costInr) || 0);
      await proposalsApi.create({
        eventId,
        clientId,
        title,
        summary,
        totalEstimatedCostMinor: costMinor,
        items: [
          {
            serviceCategory: 'other',
            title: 'Full Event Execution Package',
            costMinor,
          },
        ],
      });
      toast.success('Proposal created & ready for client review');
      setModalOpen(false);
      setTitle('');
      setSummary('');
      await loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const copyPortalLink = (proposalId: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/proposals/${proposalId}`);
    toast.success('Client approval link copied');
  };

  return (
    <DashboardLayout
      title="Proposals & Client Approvals"
      subtitle="Issue versioned client proposals and track formal approvals before confirming bookings"
      actions={
        <button onClick={() => setModalOpen(true)} className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> Create Proposal
        </button>
      }
    >
      {loading ? (
        <LoadingState label="Loading proposals..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : proposals.length === 0 ? (
        <EmptyState
          title="No proposals issued yet"
          description="Create a proposal for a client event to share a review link and capture formal approval."
        />
      ) : (
        <div className="space-y-3">
          {proposals.map(p => {
            const client = typeof p.clientId === 'object' ? p.clientId : null;
            const event = typeof p.eventId === 'object' ? p.eventId : null;
            return (
              <div
                key={p._id}
                className="card-surface flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-navy-950">{p.title}</h3>
                    <StatusBadge status={p.status} />
                    <span className="text-xs text-slate-500">v{p.currentVersion}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Client: {client?.name || 'Client'} • Event: {event?.title || 'Event'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => copyPortalLink(p._id)} className="btn-secondary py-1.5 text-xs">
                    <Copy className="h-3.5 w-3.5" /> Copy Client Link
                  </button>
                  <Link to={`/proposals/${p._id}`} className="btn-primary py-1.5 text-xs">
                    <ExternalLink className="h-3.5 w-3.5" /> Open Portal
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Client Proposal">
        <form onSubmit={handleCreateProposal} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Event</label>
            <select value={eventId} onChange={e => setEventId(e.target.value)} className="input-field" required>
              <option value="">Select Event...</option>
              {events.map(ev => (
                <option key={ev._id} value={ev._id}>
                  {ev.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Client</label>
            <select value={clientId} onChange={e => setClientId(e.target.value)} className="input-field" required>
              <option value="">Select Client...</option>
              {clients.map(c => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Proposal Title</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. TechVistara Concept & Production Plan"
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Estimated Total (INR ₹)</label>
            <input
              type="number"
              value={costInr}
              onChange={e => setCostInr(e.target.value)}
              className="input-field"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Executive Summary</label>
            <textarea
              rows={3}
              value={summary}
              onChange={e => setSummary(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Proposal
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

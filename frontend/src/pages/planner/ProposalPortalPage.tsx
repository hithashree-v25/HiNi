import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, MessageSquareWarning, XCircle } from 'lucide-react';
import { formatCurrency } from '@hini/shared';
import toast from 'react-hot-toast';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { ErrorState, LoadingState, StatusBadge } from '../../components/ui/States';
import { proposalsApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';

export const ProposalPortalPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<{ proposal: any; versions: any[]; approvals: any[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadProposal = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const res = await proposalsApi.get(id);
      setData(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Proposal not found'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProposal();
  }, [loadProposal]);

  const submitDecision = async (status: 'approved' | 'revision_requested' | 'rejected') => {
    if (!data?.proposal) return;
    const latestVersion = data.versions[0];
    setSubmitting(true);
    try {
      await proposalsApi.submitClientApproval({
        proposalId: data.proposal._id,
        proposalVersionId: latestVersion?._id,
        clientId: data.proposal.clientId?._id || data.proposal.clientId,
        status,
        feedback,
      });
      toast.success(`Decision recorded: ${status.replace('_', ' ')}`);
      setFeedback('');
      await loadProposal();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const latestVersion = data?.versions?.[0];

  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-12">
        {loading ? (
          <LoadingState label="Loading client proposal..." />
        ) : error || !data ? (
          <ErrorState message={error || 'Proposal not found'} onRetry={loadProposal} />
        ) : (
          <div className="space-y-6">
            <div className="rounded-2xl border border-ivory-200 bg-white p-8 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold-700">
                    Client Proposal Portal • Version {data.proposal.currentVersion}
                  </p>
                  <h1 className="mt-1 font-serif text-3xl font-bold text-navy-950">{data.proposal.title}</h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Prepared for <strong>{data.proposal.clientId?.name}</strong> • Event:{' '}
                    <strong>{data.proposal.eventId?.title}</strong>
                  </p>
                </div>
                <StatusBadge status={data.proposal.status} />
              </div>

              {latestVersion && (
                <div className="mt-6 space-y-4 border-t border-surface-100 pt-6">
                  {latestVersion.summary && <p className="text-sm text-slate-700">{latestVersion.summary}</p>}

                  <div className="divide-y divide-surface-100 rounded-xl border border-surface-200">
                    {latestVersion.items?.map((item: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between px-4 py-3 text-sm">
                        <div>
                          <p className="font-semibold text-navy-950">{item.title}</p>
                          <p className="text-xs capitalize text-slate-500">
                            {item.serviceCategory?.replace(/_/g, ' ')}
                          </p>
                        </div>
                        <span className="font-semibold text-navy-900">{formatCurrency(item.costMinor)}</span>
                      </div>
                    ))}
                    <div className="flex items-center justify-between bg-ivory-50 px-4 py-3.5">
                      <span className="text-sm font-bold text-navy-950">Estimated Proposal Total</span>
                      <span className="font-serif text-2xl font-bold text-gold-700">
                        {formatCurrency(latestVersion.totalEstimatedCostMinor)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-6 space-y-3 border-t border-surface-100 pt-6">
                <label className="block text-xs font-semibold text-navy-900">Client Feedback / Notes</label>
                <textarea
                  rows={2}
                  value={feedback}
                  onChange={e => setFeedback(e.target.value)}
                  placeholder="Optional approval notes or requested adjustments..."
                  className="input-field"
                />
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => submitDecision('approved')}
                    disabled={submitting}
                    className="btn-primary text-xs"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Approve Proposal
                  </button>
                  <button
                    onClick={() => submitDecision('revision_requested')}
                    disabled={submitting}
                    className="btn-secondary text-xs"
                  >
                    <MessageSquareWarning className="h-4 w-4" /> Request Revision
                  </button>
                  <button
                    onClick={() => submitDecision('rejected')}
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <XCircle className="h-4 w-4" /> Decline
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
};

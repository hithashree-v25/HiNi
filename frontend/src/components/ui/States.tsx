import React from 'react';
import { AlertCircle, Inbox, Loader2, X } from 'lucide-react';

export const LoadingState: React.FC<{ label?: string }> = ({ label = 'Loading workspace...' }) => (
  <div className="flex flex-col items-center justify-center py-16 text-slate-500">
    <Loader2 className="h-7 w-7 animate-spin text-gold-500" />
    <p className="mt-3 text-sm font-medium">{label}</p>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-surface-200 bg-surface-50/70 px-6 py-12 text-center">
    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-ivory-100 text-gold-600">
      <Inbox className="h-5 w-5" />
    </div>
    <h3 className="mt-3 text-base font-semibold text-navy-950">{title}</h3>
    <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorState: React.FC<{
  message: string;
  onRetry?: () => void;
}> = ({ message, onRetry }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50/60 px-6 py-10 text-center">
    <AlertCircle className="h-7 w-7 text-rose-600" />
    <p className="mt-2 text-sm font-medium text-rose-900">{message}</p>
    {onRetry && (
      <button onClick={onRetry} className="mt-4 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700">
        Try Again
      </button>
    )}
  </div>
);

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  attending: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  planning: 'bg-amber-50 text-amber-800 border-amber-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  request_submitted: 'bg-amber-50 text-amber-800 border-amber-200',
  quotation_received: 'bg-sky-50 text-sky-800 border-sky-200',
  accepted_awaiting_conditions: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  partially_paid: 'bg-sky-50 text-sky-800 border-sky-200',
  submitted: 'bg-sky-50 text-sky-800 border-sky-200',
  tentative: 'bg-amber-50 text-amber-800 border-amber-200',
  booked: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  open: 'bg-slate-100 text-slate-700 border-slate-200',
  unpaid: 'bg-slate-100 text-slate-700 border-slate-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
  declined: 'bg-rose-50 text-rose-700 border-rose-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  expired: 'bg-rose-50 text-rose-700 border-rose-200',
  overdue: 'bg-rose-50 text-rose-700 border-rose-200',
  revision_requested: 'bg-amber-50 text-amber-800 border-amber-200',
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${style}`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-surface-200 bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-surface-100 pb-3">
          <h3 className="font-serif text-2xl font-semibold text-navy-950">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-100 hover:text-navy-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

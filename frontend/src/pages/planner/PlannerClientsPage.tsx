import React, { useEffect, useState, useCallback } from 'react';
import { Mail, Phone, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState, ErrorState, LoadingState, Modal } from '../../components/ui/States';
import { organizationsApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import type { ClientRecord } from '../../types/api';

export const PlannerClientsPage: React.FC = () => {
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await organizationsApi.clients();
      setClients(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load clients'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await organizationsApi.createClient({ name, email, phone, address, notes });
      toast.success('Client added');
      setModalOpen(false);
      setName('');
      setEmail('');
      setPhone('');
      setAddress('');
      setNotes('');
      await loadClients();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Clients & Briefs"
      subtitle="Manage client contacts, accounts, and project briefs across your planning studio"
      actions={
        <button onClick={() => setModalOpen(true)} className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> Add Client
        </button>
      }
    >
      {loading ? (
        <LoadingState label="Loading clients..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadClients} />
      ) : clients.length === 0 ? (
        <EmptyState
          title="No clients yet"
          description="Add your first client to link events, track proposals, and collect formal approvals."
          action={
            <button onClick={() => setModalOpen(true)} className="btn-primary">
              Add First Client
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {clients.map(c => (
            <div key={c._id} className="card-surface space-y-2">
              <h3 className="font-serif text-2xl font-bold text-navy-950">{c.name}</h3>
              <p className="flex items-center gap-1.5 text-xs text-slate-600">
                <Mail className="h-3.5 w-3.5 text-gold-600" /> {c.email}
              </p>
              {c.phone && (
                <p className="flex items-center gap-1.5 text-xs text-slate-600">
                  <Phone className="h-3.5 w-3.5 text-gold-600" /> {c.phone}
                </p>
              )}
              {c.notes && <p className="pt-2 text-xs text-slate-500">{c.notes}</p>}
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Studio Client">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Client Name</label>
            <input value={name} onChange={e => setName(e.target.value)} className="input-field" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Phone</label>
              <input value={phone} onChange={e => setPhone(e.target.value)} className="input-field" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Address</label>
            <input value={address} onChange={e => setAddress(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Notes</label>
            <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} className="input-field" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Client
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

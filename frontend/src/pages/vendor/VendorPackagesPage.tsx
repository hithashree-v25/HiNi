import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { SERVICE_CATEGORIES, formatCurrency, toMinorUnits, vendorPackageSchema } from '@nihi/shared';
import toast from 'react-hot-toast';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState, ErrorState, LoadingState, Modal } from '../../components/ui/States';
import { vendorsApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import type { VendorPackageRecord } from '../../types/api';

export const VendorPackagesPage: React.FC = () => {
  const [packages, setPackages] = useState<VendorPackageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [serviceCategory, setServiceCategory] = useState('catering');
  const [priceInr, setPriceInr] = useState('150000');
  const [maxCapacity, setMaxCapacity] = useState('300');
  const [inclusionsText, setInclusionsText] = useState('Full Service Setup, Dedicated Coordinator');
  const [description, setDescription] = useState('');

  const loadPackages = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await vendorsApi.getMyProfile();
      setPackages(res.data.packages);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load packages'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPackages();
  }, [loadPackages]);

  const handleAddPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name,
      serviceCategory,
      description,
      priceMinor: toMinorUnits(Number(priceInr) || 0),
      maxCapacity: Number(maxCapacity) || undefined,
      inclusions: inclusionsText
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
    };

    const parsed = vendorPackageSchema.safeParse(payload);
    if (!parsed.success) {
      toast.error(parsed.error.errors[0]?.message || 'Invalid package details');
      return;
    }

    try {
      await vendorsApi.addPackage(parsed.data);
      toast.success('Service package published');
      setModalOpen(false);
      setName('');
      setDescription('');
      await loadPackages();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await vendorsApi.deletePackage(id);
      toast.success('Package removed');
      await loadPackages();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <DashboardLayout
      title="Packages & Pricing"
      subtitle="Define transparent packages so organizers can match and request quotations accurately"
      actions={
        <button onClick={() => setModalOpen(true)} className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> Add Package
        </button>
      }
    >
      {loading ? (
        <LoadingState label="Loading service packages..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadPackages} />
      ) : packages.length === 0 ? (
        <EmptyState
          title="No packages published"
          description="Add at least one package with pricing and capacity so your business appears in vendor matching."
          action={
            <button onClick={() => setModalOpen(true)} className="btn-primary">
              Publish First Package
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {packages.map(pkg => (
            <div key={pkg._id} className="card-surface flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                      {pkg.serviceCategory.replace(/_/g, ' ')}
                    </span>
                    <h3 className="text-lg font-bold text-navy-950">{pkg.name}</h3>
                  </div>
                  <span className="font-serif text-2xl font-bold text-navy-950">
                    {formatCurrency(pkg.priceMinor)}
                  </span>
                </div>
                {pkg.description && <p className="mt-2 text-xs text-slate-600">{pkg.description}</p>}
                {pkg.inclusions.length > 0 && (
                  <ul className="mt-3 list-disc space-y-0.5 pl-4 text-xs text-slate-600">
                    {pkg.inclusions.map(inc => (
                      <li key={inc}>{inc}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-surface-100 pt-3 text-xs text-slate-500">
                <span>Max Capacity: {pkg.maxCapacity || 'Flexible'} guests</span>
                <button
                  onClick={() => handleDelete(pkg._id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Publish Service Package">
        <form onSubmit={handleAddPackage} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Package Name</label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Royal Heritage Buffet"
              className="input-field"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Category</label>
              <select
                value={serviceCategory}
                onChange={e => setServiceCategory(e.target.value)}
                className="input-field"
              >
                {SERVICE_CATEGORIES.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Base Price (INR ₹)</label>
              <input
                type="number"
                min="1"
                value={priceInr}
                onChange={e => setPriceInr(e.target.value)}
                className="input-field"
                required
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Max Guest Capacity</label>
            <input
              type="number"
              min="1"
              value={maxCapacity}
              onChange={e => setMaxCapacity(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Inclusions (comma-separated)</label>
            <input
              value={inclusionsText}
              onChange={e => setInclusionsText(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Publish Package
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

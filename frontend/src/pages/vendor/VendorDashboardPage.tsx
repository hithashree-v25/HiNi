import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Package, Save, Store } from 'lucide-react';
import { SERVICE_CATEGORIES, formatCurrency } from '@nihi/shared';
import toast from 'react-hot-toast';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { ErrorState, LoadingState } from '../../components/ui/States';
import { bookingsApi, vendorsApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import type { BookingRecord, VendorPackageRecord, VendorRecord } from '../../types/api';

export const VendorDashboardPage: React.FC = () => {
  const [vendor, setVendor] = useState<VendorRecord | null>(null);
  const [packages, setPackages] = useState<VendorPackageRecord[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [citiesText, setCitiesText] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const loadVendorWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [profRes, bookRes] = await Promise.all([
        vendorsApi.getMyProfile(),
        bookingsApi.listForVendor(),
      ]);
      const v = profRes.data.vendor;
      setVendor(v);
      setPackages(profRes.data.packages);
      setBookings(bookRes.data);

      setBusinessName(v.businessName);
      setContactName(v.contactName);
      setPhone(v.phone);
      setCitiesText(v.cities.join(', '));
      setDescription(v.description);
      setSelectedCategories(v.serviceCategories);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load vendor workspace'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVendorWorkspace();
  }, [loadVendorWorkspace]);

  const toggleCategory = (catId: string) => {
    setSelectedCategories(prev =>
      prev.includes(catId) ? prev.filter(c => c !== catId) : [...prev, catId]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await vendorsApi.updateProfile({
        businessName,
        contactName,
        phone,
        description,
        serviceCategories: selectedCategories,
        cities: citiesText
          .split(',')
          .map(c => c.trim())
          .filter(Boolean),
      });
      toast.success('Vendor business profile updated');
      await loadVendorWorkspace();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const pendingRequests = bookings.filter(b =>
    ['request_submitted', 'vendor_reviewing', 'negotiation'].includes(b.status)
  ).length;
  const confirmedRevenue = bookings
    .filter(b => ['confirmed', 'in_progress', 'completed'].includes(b.status))
    .reduce((sum, b) => sum + b.totalAmountMinor, 0);
  const collectedPayments = bookings.reduce((sum, b) => sum + (b.paidAmountMinor || 0), 0);

  return (
    <DashboardLayout
      title={vendor?.businessName || 'Vendor Workspace'}
      subtitle="Manage your business profile, active service packages, incoming quote requests, and settlements"
    >
      {loading ? (
        <LoadingState label="Loading vendor workspace..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadVendorWorkspace} />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="card-surface">
              <p className="text-xs text-slate-500">Incoming Requests</p>
              <p className="mt-1 font-serif text-3xl font-bold text-amber-700">{pendingRequests}</p>
            </div>
            <div className="card-surface">
              <p className="text-xs text-slate-500">Active Packages</p>
              <p className="mt-1 font-serif text-3xl font-bold text-navy-950">{packages.length}</p>
            </div>
            <div className="card-surface">
              <p className="text-xs text-slate-500">Confirmed Contract Value</p>
              <p className="mt-1 font-serif text-3xl font-bold text-navy-950">
                {formatCurrency(confirmedRevenue)}
              </p>
            </div>
            <div className="card-surface">
              <p className="text-xs text-slate-500">Payments Collected</p>
              <p className="mt-1 font-serif text-3xl font-bold text-emerald-700">
                {formatCurrency(collectedPayments)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Link
              to="/vendor/bookings"
              className="card-surface flex items-center justify-between transition hover:border-gold-400"
            >
              <div className="flex items-center gap-3">
                <Calendar className="h-5 w-5 text-gold-600" />
                <div>
                  <p className="text-sm font-bold text-navy-950">Manage Requests & Quotations</p>
                  <p className="text-xs text-slate-500">{bookings.length} total bookings</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-gold-700">Open →</span>
            </Link>
            <Link
              to="/vendor/packages"
              className="card-surface flex items-center justify-between transition hover:border-gold-400"
            >
              <div className="flex items-center gap-3">
                <Package className="h-5 w-5 text-gold-600" />
                <div>
                  <p className="text-sm font-bold text-navy-950">Configure Packages & Pricing</p>
                  <p className="text-xs text-slate-500">{packages.length} published packages</p>
                </div>
              </div>
              <span className="text-xs font-semibold text-gold-700">Open →</span>
            </Link>
          </div>

          <form onSubmit={handleSaveProfile} className="card-surface space-y-5">
            <div className="flex items-center gap-2 border-b border-surface-100 pb-3">
              <Store className="h-5 w-5 text-gold-600" />
              <h2 className="font-serif text-2xl font-bold text-navy-950">Business Profile</h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Business Name</label>
                <input
                  value={businessName}
                  onChange={e => setBusinessName(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Contact Person</label>
                <input
                  value={contactName}
                  onChange={e => setContactName(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Phone</label>
                <input value={phone} onChange={e => setPhone(e.target.value)} className="input-field" required />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Cities Served (comma-separated)</label>
                <input
                  value={citiesText}
                  onChange={e => setCitiesText(e.target.value)}
                  placeholder="Bengaluru, Mysuru"
                  className="input-field"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold">Service Categories</label>
              <div className="flex flex-wrap gap-2">
                {SERVICE_CATEGORIES.map(cat => (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => toggleCategory(cat.id)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                      selectedCategories.includes(cat.id)
                        ? 'border-gold-500 bg-gold-50 text-gold-800'
                        : 'border-surface-200 text-slate-600 hover:bg-surface-50'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Business Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="input-field"
              />
            </div>

            <button type="submit" disabled={saving} className="btn-primary text-xs">
              <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
};

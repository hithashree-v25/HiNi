import React, { useEffect, useState, useCallback } from 'react';
import { Bookmark, CheckCircle2, MapPin, Search, Star } from 'lucide-react';
import { SERVICE_CATEGORIES, formatCurrency } from '@hini/shared';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { EmptyState, ErrorState, LoadingState, Modal } from '../../components/ui/States';
import { organizationsApi, vendorsApi } from '../../api/endpoints';
import { extractErrorMessage } from '../../api/client';
import { useAuth, getDefaultDashboardPath } from '../../context/AuthContext';
import type { VendorPackageRecord, VendorRecord } from '../../types/api';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

export const VendorDirectoryPage: React.FC = () => {
  const { user } = useAuth();
  const [vendors, setVendors] = useState<VendorRecord[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [selectedVendor, setSelectedVendor] = useState<{
    vendor: VendorRecord;
    packages: VendorPackageRecord[];
  } | null>(null);

  const loadVendors = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await vendorsApi.list({
        category: category || undefined,
        city: city.trim() || undefined,
      });
      setVendors(res.data);

      if (user?.role === 'professional_planner') {
        const savedRes = await organizationsApi.savedVendors();
        setSavedIds(new Set(savedRes.data.map(v => v._id)));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load vendors'));
    } finally {
      setLoading(false);
    }
  }, [category, city, user?.role]);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  const openDetails = async (vendorId: string) => {
    try {
      const res = await vendorsApi.get(vendorId);
      setSelectedVendor({ vendor: res.data.vendor, packages: res.data.packages });
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const handleToggleSave = async (vendorId: string) => {
    try {
      const res = await organizationsApi.toggleSavedVendor(vendorId);
      setSavedIds(new Set(res.data.savedVendors.map(v => v._id)));
      toast.success('Updated saved vendors');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  const content = (
    <div className="space-y-6">
      {/* Filters */}
      <div className="rounded-2xl border border-ivory-200 bg-white p-4 shadow-card">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <MapPin className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              value={city}
              onChange={e => setCity(e.target.value)}
              placeholder="Filter by city (e.g. Bengaluru)..."
              className="input-field pl-9"
            />
          </div>
          <select value={category} onChange={e => setCategory(e.target.value)} className="input-field">
            <option value="">All Service Categories</option>
            {SERVICE_CATEGORIES.map(c => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
          <button onClick={loadVendors} className="btn-primary">
            <Search className="h-4 w-4" /> Search Vendors
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Discovering verified vendors..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadVendors} />
      ) : vendors.length === 0 ? (
        <EmptyState
          title="No matching vendors found"
          description="Try clearing the city or category filter to view all active HiNi partners."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {vendors.map(vendor => (
            <div key={vendor._id} className="card-surface flex flex-col justify-between transition hover:border-gold-300">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-base font-semibold text-navy-950">{vendor.businessName}</h3>
                      {vendor.isVerified && <CheckCircle2 className="h-4 w-4 text-gold-600" />}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{vendor.cities.join(', ')}</p>
                  </div>
                  <div className="flex items-center gap-1 rounded-full bg-ivory-100 px-2.5 py-1 text-xs font-semibold text-navy-900">
                    <Star className="h-3.5 w-3.5 fill-gold-500 text-gold-500" />
                    {vendor.rating.toFixed(1)}
                  </div>
                </div>

                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {vendor.description || 'Verified event service partner.'}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {vendor.serviceCategories.map(cat => (
                    <span
                      key={cat}
                      className="rounded-md bg-surface-100 px-2 py-0.5 text-[11px] font-medium capitalize text-navy-800"
                    >
                      {cat.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-surface-100 pt-3">
                <span className="text-xs text-slate-500">
                  From{' '}
                  <strong className="text-navy-950">
                    {vendor.minPriceMinor > 0 ? formatCurrency(vendor.minPriceMinor) : 'Custom Quote'}
                  </strong>
                </span>
                <div className="flex items-center gap-2">
                  {user?.role === 'professional_planner' && (
                    <button
                      onClick={() => handleToggleSave(vendor._id)}
                      title="Save vendor"
                      className={`rounded-lg border p-2 transition ${
                        savedIds.has(vendor._id)
                          ? 'border-gold-400 bg-gold-50 text-gold-700'
                          : 'border-surface-200 text-slate-500 hover:bg-surface-50'
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button onClick={() => openDetails(vendor._id)} className="btn-secondary py-1.5 text-xs">
                    View Packages
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selectedVendor)}
        onClose={() => setSelectedVendor(null)}
        title={selectedVendor?.vendor.businessName || 'Vendor Details'}
      >
        {selectedVendor && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">{selectedVendor.vendor.description}</p>
            <div className="rounded-lg bg-surface-50 p-3 text-xs text-slate-700">
              <p>
                <strong>Contact:</strong> {selectedVendor.vendor.contactName} • {selectedVendor.vendor.phone}
              </p>
              <p className="mt-1">
                <strong>Cities:</strong> {selectedVendor.vendor.cities.join(', ')}
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-navy-900">Service Packages</h4>
              {selectedVendor.packages.length === 0 ? (
                <p className="text-xs text-slate-500">No active packages published yet.</p>
              ) : (
                selectedVendor.packages.map(pkg => (
                  <div key={pkg._id} className="rounded-xl border border-surface-200 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-navy-950">{pkg.name}</p>
                      <span className="text-sm font-bold text-gold-700">{formatCurrency(pkg.priceMinor)}</span>
                    </div>
                    {pkg.description && <p className="mt-1 text-xs text-slate-600">{pkg.description}</p>}
                    {pkg.inclusions.length > 0 && (
                      <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-slate-600">
                        {pkg.inclusions.map(inc => (
                          <li key={inc}>{inc}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              {user ? (
                <Link
                  to={getDefaultDashboardPath(user.role)}
                  className="btn-primary text-xs"
                >
                  Open Workspace
                </Link>
              ) : (
                <Link to="/register" className="btn-primary text-xs">
                  Sign Up to Request Quote
                </Link>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );

  if (user) {
    return (
      <DashboardLayout
        title="Vendor Directory"
        subtitle="Discover verified venues, caterers, photographers, and event specialists"
      >
        {content}
      </DashboardLayout>
    );
  }

  return (
    <PublicLayout>
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-700">Curated Marketplace</p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-navy-950">Verified Event Vendors</h1>
          <p className="mt-2 text-sm text-slate-600">
            Explore transparent service packages before creating your event or requesting a custom quotation.
          </p>
        </div>
        {content}
      </section>
    </PublicLayout>
  );
};

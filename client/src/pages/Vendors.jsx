import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import API from '../api/axios';
import VendorCard from '../components/VendorCard';
import toast from 'react-hot-toast';
import { HiPlus, HiFilter } from 'react-icons/hi';

const categories = [
  { value: '', label: 'All Categories' },
  { value: 'caterer', label: '🍽️ Caterer' },
  { value: 'decorator', label: '🎨 Decorator' },
  { value: 'photographer', label: '📷 Photographer' },
  { value: 'videographer', label: '🎬 Videographer' },
  { value: 'musician', label: '🎵 Musician' },
  { value: 'florist', label: '💐 Florist' },
  { value: 'venue', label: '🏛️ Venue' },
  { value: 'transportation', label: '🚗 Transportation' },
  { value: 'makeup-artist', label: '💄 Makeup Artist' },
  { value: 'mehndi-artist', label: '✋ Mehndi Artist' },
  { value: 'priest', label: '🙏 Priest' },
  { value: 'dj', label: '🎧 DJ' },
  { value: 'other', label: '📋 Other' },
];

const Vendors = () => {
  const { id } = useParams();
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filterCat, setFilterCat] = useState('');
  const [form, setForm] = useState({
    name: '', category: 'caterer', phone: '', email: '', price: '', rating: 0, location: '', description: ''
  });

  useEffect(() => { fetchVendors(); }, [id]);

  const fetchVendors = async () => {
    try {
      const res = await API.get(`/vendors/${id}`);
      setVendors(res.data);
    } catch { toast.error('Failed to load vendors'); }
    setLoading(false);
  };

  const addVendor = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/vendors', { ...form, price: Number(form.price) || 0, event: id });
      setVendors([...vendors, res.data]);
      setForm({ name: '', category: 'caterer', phone: '', email: '', price: '', rating: 0, location: '', description: '' });
      setShowForm(false);
      toast.success('Vendor added');
    } catch { toast.error('Failed to add vendor'); }
  };

  const bookVendor = async (vendorId) => {
    try {
      const vendor = vendors.find(v => v._id === vendorId);
      const res = await API.put(`/vendors/${vendorId}`, { isBooked: !vendor.isBooked });
      setVendors(vendors.map(v => v._id === vendorId ? res.data : v));
      toast.success(res.data.isBooked ? 'Vendor booked!' : 'Vendor unbooked');
    } catch { toast.error('Failed to update vendor'); }
  };

  const deleteVendor = async (vendorId) => {
    try {
      await API.delete(`/vendors/${vendorId}`);
      setVendors(vendors.filter(v => v._id !== vendorId));
      toast.success('Vendor removed');
    } catch { toast.error('Failed to delete vendor'); }
  };

  const filtered = filterCat ? vendors.filter(v => v.category === filterCat) : vendors;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="section-heading">Vendors</h1>
          <p className="text-surface-400 mt-1">{vendors.length} vendors · {vendors.filter(v => v.isBooked).length} booked</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2" id="add-vendor-btn">
          <HiPlus className="w-5 h-5" /> Add Vendor
        </button>
      </div>

      {showForm && (
        <form onSubmit={addVendor} className="glass-strong rounded-2xl p-6 space-y-4 animate-slide-down">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})}
              className="input-field" placeholder="Vendor name" required id="vendor-name" />
            <select value={form.category} onChange={e => setForm({...form, category: e.target.value})}
              className="input-field" id="vendor-category">
              {categories.filter(c => c.value).map(c => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
            <input type="tel" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}
              className="input-field" placeholder="Phone number" id="vendor-phone" />
            <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
              className="input-field" placeholder="Email" id="vendor-email" />
            <input type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})}
              className="input-field" placeholder="Price (₹)" id="vendor-price" />
            <input type="text" value={form.location} onChange={e => setForm({...form, location: e.target.value})}
              className="input-field" placeholder="Location" id="vendor-location" />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary" id="vendor-submit">Add Vendor</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      )}

      {/* Filter */}
      <div className="flex items-center gap-3">
        <HiFilter className="w-5 h-5 text-surface-400" />
        <select value={filterCat} onChange={e => setFilterCat(e.target.value)}
          className="input-field !w-auto" id="vendor-filter">
          {categories.map(c => (
            <option key={c.value} value={c.value}>{c.label}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(vendor => (
            <VendorCard key={vendor._id} vendor={vendor} onBook={bookVendor} onDelete={deleteVendor} />
          ))}
        </div>
      ) : (
        <div className="card text-center py-12">
          <p className="text-4xl mb-3">🤝</p>
          <p className="text-surface-400">No vendors yet. Add vendors to your event!</p>
        </div>
      )}
    </div>
  );
};

export default Vendors;

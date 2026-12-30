import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import io from 'socket.io-client';
import confetti from 'canvas-confetti';
import API from '../api/axios';
import GuestRow from '../components/GuestRow';
import QRModal from '../components/QRModal';
import toast from 'react-hot-toast';
import { HiPlus, HiSearch } from 'react-icons/hi';

const Guests = () => {
  const { id } = useParams();
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [eventTitle, setEventTitle] = useState('our event');
  const [form, setForm] = useState({ name: '', email: '', phone: '', dietaryPreference: '' });
  
  // QR modal states
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);

  useEffect(() => {
    fetchGuests();
    fetchEventTitle();
  }, [id]);

  useEffect(() => {
    // Connect to Socket.io backend
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(socketUrl);

    // Join room for this event
    socket.emit('join-event', id);

    // Listen for real-time guest RSVP updates
    socket.on('guest-rsvp-updated', (updatedGuest) => {
      setGuests((prev) => prev.map(g => g._id === updatedGuest._id ? updatedGuest : g));
      if (updatedGuest.rsvpStatus === 'accepted') {
        toast.success(`🎉 ${updatedGuest.name} accepted the invitation!`);
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.8 },
          colors: ['#6366f1', '#f97316', '#10b981']
        });
      } else {
        toast.info(`ℹ️ ${updatedGuest.name} RSVP updated to ${updatedGuest.rsvpStatus}`);
      }
    });

    // Listen for real-time check-in updates
    socket.on('guest-checked-in', (checkedInGuest) => {
      setGuests((prev) => prev.map(g => g._id === checkedInGuest._id ? checkedInGuest : g));
      toast.success(`✓ ${checkedInGuest.name} has checked in!`);
      confetti({
        particleCount: 40,
        spread: 30,
        origin: { y: 0.8 }
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [id]);

  const fetchGuests = async () => {
    try {
      const res = await API.get(`/guests/${id}`);
      setGuests(res.data);
    } catch { toast.error('Failed to load guests'); }
    setLoading(false);
  };

  const fetchEventTitle = async () => {
    try {
      const res = await API.get(`/events/${id}`);
      setEventTitle(res.data.title);
    } catch {
      console.warn('Could not fetch event title');
    }
  };

  const addGuest = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/guests', { ...form, event: id });
      setGuests([...guests, res.data]);
      setForm({ name: '', email: '', phone: '', dietaryPreference: '' });
      setShowForm(false);
      toast.success('Guest added with QR code');
    } catch { toast.error('Failed to add guest'); }
  };

  const checkinGuest = async (guestId) => {
    try {
      const res = await API.post(`/guests/${guestId}/checkin`);
      setGuests(guests.map(g => g._id === guestId ? res.data : g));
      toast.success('Guest checked in ✓');
    } catch { toast.error('Check-in failed'); }
  };

  const inviteGuest = (guest) => {
    const rsvpUrl = `${window.location.origin}/rsvp/${guest._id}`;
    const message = `Namaste! You are cordially invited to celebrate *${eventTitle}* with us. Please let us know if you will attend by RSVPing here:\n\n🔗 ${rsvpUrl}`;
    const encoded = encodeURIComponent(message);
    const cleanPhone = guest.phone ? guest.phone.replace(/[^0-9]/g, '') : '';
    // Formulate WhatsApp web link
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encoded}`;
    window.open(whatsappUrl, '_blank');
    toast.success(`WhatsApp invitation template prepared for ${guest.name}!`);
  };

  const deleteGuest = async (guestId) => {
    if (!confirm('Remove this guest?')) return;
    try {
      await API.delete(`/guests/${guestId}`);
      setGuests(guests.filter(g => g._id !== guestId));
      toast.success('Guest removed');
    } catch { toast.error('Failed to delete guest'); }
  };

  const handleViewQR = (guest) => {
    setSelectedGuest(guest);
    setIsQRModalOpen(true);
  };

  const filtered = guests.filter(g => {
    const matchSearch = g.name.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || g.rsvpStatus === filter;
    return matchSearch && matchFilter;
  });

  const stats = {
    total: guests.length,
    accepted: guests.filter(g => g.rsvpStatus === 'accepted').length,
    pending: guests.filter(g => g.rsvpStatus === 'pending').length,
    checkedIn: guests.filter(g => g.checkedIn).length,
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="section-heading">Guests</h1>
          <p className="text-surface-400 mt-1">{stats.total} total · {stats.accepted} accepted · {stats.checkedIn} checked in</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2" id="add-guest-btn">
          <HiPlus className="w-5 h-5" /> Add Guest
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Invitees', value: stats.total, color: 'text-white' },
          { label: 'Attending (RSVP)', value: stats.accepted, color: 'text-emerald-400 animate-pulse' },
          { label: 'Awaiting Response', value: stats.pending, color: 'text-amber-400' },
          { label: 'Checked In', value: stats.checkedIn, color: 'text-primary-400' },
        ].map((s, i) => (
          <div key={i} className="glass rounded-xl p-3 text-center border border-white/5 bg-gradient-to-b from-white/[0.01] to-transparent">
            <p className={`text-2xl font-extrabold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] font-bold text-surface-400 uppercase mt-1 tracking-wider">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Add Guest Form */}
      <AnimatePresence>
        {showForm && (
          <motion.form
            initial={{ opacity: 0, height: 0, y: -20 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -20 }}
            onSubmit={addGuest}
            className="glass-strong rounded-2xl p-6 space-y-4 overflow-hidden border border-white/10"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})}
                className="input-field" placeholder="Guest name" required id="guest-name" />
              <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})}
                className="input-field" placeholder="Email (optional)" id="guest-email" />
              <input type="tel" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}
                className="input-field" placeholder="Phone number (e.g. +91...)" id="guest-phone" />
              <input type="text" value={form.dietaryPreference} onChange={e => setForm({...form, dietaryPreference: e.target.value})}
                className="input-field" placeholder="Dietary preference (optional)" id="guest-diet" />
            </div>
            <div className="flex gap-3">
              <button type="submit" className="btn-primary" id="guest-submit">Add Guest</button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <HiSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-500" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            className="input-field !pl-12" placeholder="Search guests..." id="guest-search" />
        </div>
        <select value={filter} onChange={e => setFilter(e.target.value)}
          className="input-field !w-auto cursor-pointer" id="guest-filter">
          <option value="all" className="bg-surface-900 text-white">All RSVPs</option>
          <option value="pending" className="bg-surface-900 text-white">Pending</option>
          <option value="accepted" className="bg-surface-900 text-white">Accepted</option>
          <option value="declined" className="bg-surface-900 text-white">Declined</option>
          <option value="maybe" className="bg-surface-900 text-white">Maybe</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length > 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl overflow-hidden border border-white/5 shadow-xl"
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02]">
                  <th className="text-left py-3.5 px-4 text-xs font-bold text-surface-400 uppercase tracking-wider">Name</th>
                  <th className="text-left py-3.5 px-4 text-xs font-bold text-surface-400 uppercase tracking-wider">Phone</th>
                  <th className="text-left py-3.5 px-4 text-xs font-bold text-surface-400 uppercase tracking-wider">RSVP</th>
                  <th className="text-left py-3.5 px-4 text-xs font-bold text-surface-400 uppercase tracking-wider">Actions / Sync</th>
                  <th className="text-left py-3.5 px-4 text-xs font-bold text-surface-400 uppercase tracking-wider">Delete</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(guest => (
                  <GuestRow
                    key={guest._id}
                    guest={guest}
                    onCheckin={checkinGuest}
                    onDelete={deleteGuest}
                    onInvite={inviteGuest}
                    onViewQR={handleViewQR}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      ) : (
        <div className="card text-center py-12 border border-white/5">
          <p className="text-4xl mb-3">👥</p>
          <p className="text-surface-400">No guests found. Add your first guest and send WhatsApp invitations!</p>
        </div>
      )}

      {/* QR PASS MODAL */}
      <QRModal
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        guest={selectedGuest}
        eventTitle={eventTitle}
      />
    </motion.div>
  );
};

export default Guests;

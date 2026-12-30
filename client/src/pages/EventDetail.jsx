import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import API from '../api/axios';
import toast from 'react-hot-toast';
import FlipClockCountdown from '../components/FlipClockCountdown';
import {
  HiCalendar, HiLocationMarker, HiUsers, HiCurrencyDollar,
  HiClipboardList, HiQrcode, HiPhotograph, HiTrash, HiTruck
} from 'react-icons/hi';

const EventDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEvent();
  }, [id]);

  const fetchEvent = async () => {
    try {
      const res = await API.get(`/events/${id}`);
      setEvent(res.data);
    } catch {
      toast.error('Event not found');
      navigate('/dashboard');
    }
    setLoading(false);
  };

  const deleteEvent = async () => {
    if (!confirm('Are you sure you want to delete this event?')) return;
    try {
      await API.delete(`/events/${id}`);
      toast.success('Event deleted');
      navigate('/dashboard');
    } catch {
      toast.error('Failed to delete event');
    }
  };

  const updateStatus = async (status) => {
    try {
      const res = await API.put(`/events/${id}`, { status });
      setEvent(res.data);
      toast.success(`Status updated to ${status}`);
    } catch {
      toast.error('Failed to update status');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!event) return null;

  const tools = [
    { to: `/events/${id}/tasks`, icon: HiClipboardList, label: 'Tasks', desc: 'Manage tasks & timeline', color: 'from-blue-500 to-blue-700' },
    { to: `/events/${id}/guests`, icon: HiUsers, label: 'Guests', desc: 'Guest list & RSVPs', color: 'from-emerald-500 to-emerald-700' },
    { to: `/events/${id}/vendors`, icon: HiTruck, label: 'Vendors', desc: 'Book vendors & services', color: 'from-amber-500 to-amber-700' },
    { to: `/events/${id}/budget`, icon: HiCurrencyDollar, label: 'Budget', desc: 'Track expenses', color: 'from-rose-500 to-rose-700' },
    { to: `/events/${id}/checkin`, icon: HiQrcode, label: 'QR Check-in', desc: 'Event day check-in', color: 'from-violet-500 to-violet-700' },
    { to: `/events/${id}/memories`, icon: HiPhotograph, label: 'Memories', desc: 'Photos & videos', color: 'from-cyan-500 to-cyan-700' },
  ];

  const statusOptions = ['planning', 'confirmed', 'in-progress', 'completed', 'cancelled'];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-8"
    >
      {/* Header */}
      <div className="glass-strong rounded-2xl p-8 border border-white/5 bg-gradient-to-r from-white/[0.02] to-transparent">
        <div className="flex flex-col md:flex-row justify-between items-start gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-extrabold text-white leading-tight">{event.title}</h1>
              <span className="badge-primary capitalize">{event.type?.replace('-', ' ')}</span>
            </div>
            {event.description && (
              <p className="text-surface-400 mb-4 max-w-2xl text-sm leading-relaxed">{event.description}</p>
            )}
            <div className="flex flex-wrap gap-4 text-xs sm:text-sm text-surface-400">
              <span className="flex items-center gap-2">
                <HiCalendar className="w-4 h-4 text-primary-400" />
                {new Date(event.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              </span>
              {event.location?.venue && (
                <span className="flex items-center gap-2">
                  <HiLocationMarker className="w-4 h-4 text-accent-400" />
                  {event.location.venue}{event.location.city ? `, ${event.location.city}` : ''}
                </span>
              )}
              <span className="flex items-center gap-2">
                <HiUsers className="w-4 h-4 text-emerald-400" />
                {event.guestCount} guests
              </span>
              <span className="flex items-center gap-2">
                <HiCurrencyDollar className="w-4 h-4 text-amber-400" />
                ₹{event.budget?.toLocaleString('en-IN') || '0'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={event.status}
              onChange={(e) => updateStatus(e.target.value)}
              className="input-field !py-2 !px-3 text-sm !w-auto cursor-pointer"
            >
              {statusOptions.map(s => (
                <option key={s} value={s} className="bg-surface-900 text-white capitalize">{s}</option>
              ))}
            </select>
            <button onClick={deleteEvent} className="p-2 text-surface-400 hover:text-red-400 transition-colors">
              <HiTrash className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Countdown Clock */}
      <FlipClockCountdown targetDate={event.date} />

      {/* Tools Grid */}
      <div>
        <h2 className="text-xl font-bold text-white mb-4">Event Tools</h2>
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {tools.map((tool) => (
            <motion.div key={tool.to} variants={itemVariants}>
              <Link to={tool.to} className="card-hover group block h-full">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${tool.color} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform shadow-md`}>
                  <tool.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-bold text-white mb-1">{tool.label}</h3>
                <p className="text-sm text-surface-400 leading-relaxed">{tool.desc}</p>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </motion.div>
  );
};

export default EventDetail;

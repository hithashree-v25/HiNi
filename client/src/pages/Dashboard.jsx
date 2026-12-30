import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import API from '../api/axios';
import EventCard from '../components/EventCard';
import { HiPlus, HiCalendar, HiClipboardList, HiUsers, HiCurrencyDollar } from 'react-icons/hi';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const res = await API.get('/events');
      setEvents(res.data);
    } catch (error) {
      toast.error('Failed to load events');
    }
    setLoading(false);
  };

  const stats = [
    { label: 'Total Events', value: events.length, icon: HiCalendar, color: 'from-primary-500 to-primary-700' },
    { label: 'Active', value: events.filter(e => e.status === 'planning' || e.status === 'in-progress').length, icon: HiClipboardList, color: 'from-amber-500 to-amber-700' },
    { label: 'Completed', value: events.filter(e => e.status === 'completed').length, icon: HiUsers, color: 'from-emerald-500 to-emerald-700' },
    { label: 'Total Budget', value: `₹${events.reduce((s, e) => s + (e.budget || 0), 0).toLocaleString('en-IN')}`, icon: HiCurrencyDollar, color: 'from-rose-500 to-rose-700' },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-8"
    >
      {/* Welcome */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white">
            Welcome back, <span className="gradient-text">{user?.name?.split(' ')[0] || 'User'}</span>! 👋
          </h1>
          <p className="text-surface-400 mt-1 text-sm">Here's an overview of your active events.</p>
        </div>
        <Link to="/events/create" className="btn-primary flex items-center gap-2" id="create-event-btn">
          <HiPlus className="w-5 h-5" />
          Create Event
        </Link>
      </div>

      {/* Stats */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {stats.map((stat, i) => (
          <motion.div key={i} variants={itemVariants} className="card border border-white/5 bg-gradient-to-br from-white/[0.01] to-transparent">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-md`}>
                <stat.icon className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-2xl font-bold text-white font-mono leading-none mb-1">{stat.value}</p>
                <p className="text-[10px] font-bold text-surface-400 uppercase tracking-wider">{stat.label}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>

      {/* Events Grid */}
      <div>
        <h2 className="text-xl font-bold text-white mb-4">Your Events</h2>
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : events.length > 0 ? (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {events.map(event => (
              <motion.div key={event._id} variants={itemVariants}>
                <EventCard event={event} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <div className="card text-center py-16 border border-white/5">
            <div className="text-5xl mb-4">🎉</div>
            <h3 className="text-xl font-bold text-white mb-2">No Events Yet</h3>
            <p className="text-surface-400 mb-6 max-w-sm mx-auto text-sm">Create your first event and start planning!</p>
            <Link to="/events/create" className="btn-primary inline-flex items-center gap-2">
              <HiPlus className="w-5 h-5" />
              Create Your First Event
            </Link>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default Dashboard;

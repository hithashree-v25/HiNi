import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { HiCheckCircle, HiCalendar, HiUsers, HiHeart, HiEmojiSad } from 'react-icons/hi';
import confetti from 'canvas-confetti';
import toast, { Toaster } from 'react-hot-toast';

const RSVP = () => {
  const { guestId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ rsvpStatus: 'pending', dietaryPreference: '' });

  // Use raw axios to contact the server to ensure auth headers aren't enforced
  const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

  useEffect(() => {
    const fetchInvite = async () => {
      try {
        const res = await axios.get(`${backendUrl}/guests/public/${guestId}`);
        setData(res.data);
        setForm({
          rsvpStatus: res.data.guest.rsvpStatus || 'pending',
          dietaryPreference: res.data.guest.dietaryPreference || ''
        });
      } catch (err) {
        toast.error('Invitation link is invalid or expired');
      } finally {
        setLoading(false);
      }
    };
    fetchInvite();
  }, [guestId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.rsvpStatus === 'pending') {
      toast.error('Please select an RSVP response');
      return;
    }
    setSubmitting(true);
    try {
      await axios.put(`${backendUrl}/guests/public/${guestId}/rsvp`, form);
      setSubmitted(true);
      if (form.rsvpStatus === 'accepted') {
        // Trigger confetti!
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#6366f1', '#f97316', '#10b981', '#ec4899']
        });
      }
    } catch {
      toast.error('Failed to submit RSVP. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full glass rounded-3xl p-8 text-center border border-red-500/20 bg-red-500/5">
          <p className="text-5xl mb-4">⚠️</p>
          <h2 className="text-2xl font-bold text-white mb-2">Invitation Not Found</h2>
          <p className="text-surface-400">This RSVP link is invalid, expired, or has been removed by the host.</p>
        </div>
      </div>
    );
  }

  const { guest, eventTitle } = data;

  return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Decorative Rings */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-primary-500/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-accent-500/10 blur-[120px] pointer-events-none" />

      <Toaster position="top-center" />

      <AnimatePresence mode="wait">
        {!submitted ? (
          <motion.div
            key="rsvp-form"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.5 }}
            className="max-w-md w-full glass-strong rounded-3xl p-6 sm:p-8 border border-white/10 shadow-2xl relative z-10"
          >
            {/* Heart/Sparkle badge */}
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-accent-500 flex items-center justify-center text-white shadow-lg">
                <HiHeart className="w-8 h-8 animate-pulse" />
              </div>
            </div>

            <div className="text-center mb-6">
              <span className="text-xs font-bold text-accent-400 uppercase tracking-widest">Invitation RSVP</span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1 leading-tight">{eventTitle}</h1>
              <p className="text-surface-400 mt-3 text-sm">
                Namaste <strong className="text-white">{guest.name}</strong>, you are cordially invited to celebrate with us. Please let us know if you can make it!
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* RSVP Radio Statuses */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-surface-400 uppercase tracking-wider block mb-1">
                  Will You Attend?
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { val: 'accepted', label: 'Yes', color: 'border-emerald-500/30 hover:border-emerald-500/80 checked:bg-emerald-500' },
                    { val: 'maybe', label: 'Maybe', color: 'border-indigo-500/30 hover:border-indigo-500/80 checked:bg-indigo-500' },
                    { val: 'declined', label: 'No', color: 'border-red-500/30 hover:border-red-500/80 checked:bg-red-500' }
                  ].map((opt) => (
                    <label
                      key={opt.val}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border cursor-pointer transition-all duration-300 ${
                        form.rsvpStatus === opt.val
                          ? opt.val === 'accepted' ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                            : opt.val === 'maybe' ? 'bg-indigo-500/10 border-indigo-500 text-indigo-400'
                            : 'bg-red-500/10 border-red-500 text-red-400'
                          : 'bg-white/5 border-white/10 text-surface-400 hover:bg-white/[0.08]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="rsvpStatus"
                        value={opt.val}
                        checked={form.rsvpStatus === opt.val}
                        onChange={(e) => setForm({ ...form, rsvpStatus: e.target.value })}
                        className="sr-only"
                      />
                      <span className="font-bold text-sm">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Dietary preference */}
              <div className="space-y-1">
                <label htmlFor="dietary" className="text-xs font-bold text-surface-400 uppercase tracking-wider block">
                  Dietary Preferences (Optional)
                </label>
                <input
                  type="text"
                  id="dietary"
                  value={form.dietaryPreference}
                  onChange={(e) => setForm({ ...form, dietaryPreference: e.target.value })}
                  placeholder="e.g. Vegetarian, Vegan, Gluten-free..."
                  className="input-field"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full btn-primary !py-3 flex items-center justify-center gap-2"
                id="rsvp-submit"
              >
                {submitting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  'Submit RSVP Response'
                )}
              </button>
            </form>
          </motion.div>
        ) : (
          <motion.div
            key="rsvp-submitted"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', damping: 20 }}
            className="max-w-md w-full glass-strong rounded-3xl p-8 text-center border border-white/10 shadow-2xl relative z-10"
          >
            {form.rsvpStatus === 'accepted' ? (
              <div className="space-y-4">
                <div className="flex justify-center">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <HiCheckCircle className="w-10 h-10" />
                  </div>
                </div>
                <h2 className="text-2xl font-bold text-white">Wonderful! RSVP Received 🎉</h2>
                <p className="text-surface-400 text-sm">
                  Thank you, <strong className="text-white">{guest.name}</strong>! We are absolutely thrilled that you will join us for <strong>{eventTitle}</strong>.
                </p>
                <p className="text-xs text-indigo-400 font-semibold tracking-wider uppercase">
                  See you there!
                </p>
              </div>
            ) : form.rsvpStatus === 'maybe' ? (
              <div className="space-y-4">
                <div className="flex justify-center">
                  <div className="w-16 h-16 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                    <HiCalendar className="w-10 h-10" />
                  </div>
                </div>
                <h2 className="text-2xl font-bold text-white">RSVP Received</h2>
                <p className="text-surface-400 text-sm">
                  Thanks for letting us know, <strong className="text-white">{guest.name}</strong>. We've marked you as **Maybe** and will keep you in our planning count.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex justify-center">
                  <div className="w-16 h-16 rounded-full bg-red-500/20 text-red-400 flex items-center justify-center">
                    <HiEmojiSad className="w-10 h-10" />
                  </div>
                </div>
                <h2 className="text-2xl font-bold text-white">Response Logged</h2>
                <p className="text-surface-400 text-sm">
                  We are sorry you won't be able to make it, <strong className="text-white">{guest.name}</strong>. You'll be missed at <strong>{eventTitle}</strong>!
                </p>
              </div>
            )}
            <div className="mt-8 pt-4 border-t border-white/5">
              <span className="text-[10px] text-surface-500 uppercase tracking-widest">NiHi Event platform</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RSVP;

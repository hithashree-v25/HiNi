import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';
import toast from 'react-hot-toast';
import { HiArrowRight, HiArrowLeft } from 'react-icons/hi';

const eventTypes = [
  { value: 'wedding', label: 'Wedding', emoji: '💍' },
  { value: 'gruhapravesha', label: 'Gruhapravesha', emoji: '🏠' },
  { value: 'birthday', label: 'Birthday', emoji: '🎂' },
  { value: 'festival', label: 'Festival', emoji: '🪔' },
  { value: 'workshop', label: 'Workshop', emoji: '📚' },
  { value: 'corporate', label: 'Corporate', emoji: '💼' },
  { value: 'engagement', label: 'Engagement', emoji: '💑' },
  { value: 'baby-shower', label: 'Baby Shower', emoji: '👶' },
  { value: 'anniversary', label: 'Anniversary', emoji: '🎉' },
  { value: 'other', label: 'Other', emoji: '📋' },
];

const CreateEvent = () => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '',
    type: '',
    description: '',
    date: '',
    endDate: '',
    location: { venue: '', address: '', city: '', state: '' },
    budget: '',
    guestCount: '',
  });

  const update = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setForm(prev => ({ ...prev, [parent]: { ...prev[parent], [child]: value } }));
    } else {
      setForm(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const payload = {
        ...form,
        budget: Number(form.budget) || 0,
        guestCount: Number(form.guestCount) || 0,
      };
      const res = await API.post('/events', payload);
      toast.success('Event created successfully! 🎉');
      navigate(`/events/${res.data._id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create event');
    }
    setLoading(false);
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="section-heading mb-2">Create New Event</h1>
      <p className="text-surface-400 mb-8">Let's set up your event in a few easy steps.</p>

      {/* Progress */}
      <div className="flex items-center gap-2 mb-8">
        {[1, 2, 3].map(s => (
          <div key={s} className="flex-1 flex items-center gap-2">
            <div className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
              s <= step ? 'bg-gradient-to-r from-primary-500 to-primary-400' : 'bg-surface-800'
            }`} />
          </div>
        ))}
      </div>

      <div className="glass-strong rounded-2xl p-8">
        {/* Step 1: Type & Basic Info */}
        {step === 1 && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-3">Event Type</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {eventTypes.map(type => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => update('type', type.value)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      form.type === type.value
                        ? 'border-primary-500 bg-primary-500/10 text-white'
                        : 'border-surface-700 bg-surface-800/50 text-surface-400 hover:border-surface-600'
                    }`}
                  >
                    <span className="text-xl mr-2">{type.emoji}</span>
                    <span className="text-sm font-medium">{type.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">Event Title</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => update('title', e.target.value)}
                className="input-field"
                placeholder="e.g., Priya & Rahul's Wedding"
                id="event-title"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                className="input-field resize-none h-24"
                placeholder="Brief description of your event..."
                id="event-description"
              />
            </div>
          </div>
        )}

        {/* Step 2: Date & Location */}
        {step === 2 && (
          <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-surface-300 mb-2">Start Date</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => update('date', e.target.value)}
                  className="input-field"
                  id="event-date"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-300 mb-2">End Date (Optional)</label>
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => update('endDate', e.target.value)}
                  className="input-field"
                  id="event-end-date"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">Venue</label>
              <input
                type="text"
                value={form.location.venue}
                onChange={(e) => update('location.venue', e.target.value)}
                className="input-field"
                placeholder="e.g., Grand Palace Banquet Hall"
                id="event-venue"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">Address</label>
              <input
                type="text"
                value={form.location.address}
                onChange={(e) => update('location.address', e.target.value)}
                className="input-field"
                placeholder="Street address"
                id="event-address"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-surface-300 mb-2">City</label>
                <input
                  type="text"
                  value={form.location.city}
                  onChange={(e) => update('location.city', e.target.value)}
                  className="input-field"
                  placeholder="City"
                  id="event-city"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-300 mb-2">State</label>
                <input
                  type="text"
                  value={form.location.state}
                  onChange={(e) => update('location.state', e.target.value)}
                  className="input-field"
                  placeholder="State"
                  id="event-state"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Budget & Guests */}
        {step === 3 && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">Estimated Budget (₹)</label>
              <input
                type="number"
                value={form.budget}
                onChange={(e) => update('budget', e.target.value)}
                className="input-field"
                placeholder="e.g., 500000"
                id="event-budget"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-300 mb-2">Expected Guest Count</label>
              <input
                type="number"
                value={form.guestCount}
                onChange={(e) => update('guestCount', e.target.value)}
                className="input-field"
                placeholder="e.g., 200"
                id="event-guest-count"
              />
            </div>

            {/* Summary */}
            <div className="glass rounded-xl p-4 space-y-2">
              <h4 className="font-semibold text-white text-sm">Event Summary</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <span className="text-surface-400">Type:</span>
                <span className="text-white capitalize">{form.type || '—'}</span>
                <span className="text-surface-400">Title:</span>
                <span className="text-white">{form.title || '—'}</span>
                <span className="text-surface-400">Date:</span>
                <span className="text-white">{form.date || '—'}</span>
                <span className="text-surface-400">Venue:</span>
                <span className="text-white">{form.location.venue || '—'}</span>
                <span className="text-surface-400">Budget:</span>
                <span className="text-white">₹{Number(form.budget).toLocaleString('en-IN') || '0'}</span>
                <span className="text-surface-400">Guests:</span>
                <span className="text-white">{form.guestCount || '0'}</span>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex justify-between mt-8 pt-6 border-t border-white/10">
          {step > 1 ? (
            <button onClick={() => setStep(step - 1)} className="btn-secondary flex items-center gap-2">
              <HiArrowLeft className="w-4 h-4" /> Back
            </button>
          ) : <div />}

          {step < 3 ? (
            <button
              onClick={() => setStep(step + 1)}
              disabled={step === 1 && (!form.type || !form.title)}
              className="btn-primary flex items-center gap-2 disabled:opacity-50"
            >
              Next <HiArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={loading || !form.title || !form.type || !form.date}
              className="btn-accent flex items-center gap-2 disabled:opacity-50"
              id="create-event-submit"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <> Create Event <HiArrowRight className="w-4 h-4" /></>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateEvent;

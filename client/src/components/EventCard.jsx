import { Link } from 'react-router-dom';
import { HiCalendar, HiLocationMarker, HiUsers, HiCurrencyDollar } from 'react-icons/hi';

const eventTypeColors = {
  wedding: 'from-pink-500 to-rose-500',
  birthday: 'from-amber-500 to-orange-500',
  gruhapravesha: 'from-emerald-500 to-teal-500',
  festival: 'from-violet-500 to-purple-500',
  workshop: 'from-blue-500 to-cyan-500',
  corporate: 'from-slate-500 to-zinc-500',
  engagement: 'from-red-500 to-pink-500',
  'baby-shower': 'from-sky-400 to-blue-500',
  anniversary: 'from-yellow-500 to-amber-500',
  other: 'from-gray-500 to-slate-500',
};

const EventCard = ({ event }) => {
  const gradient = eventTypeColors[event.type] || eventTypeColors.other;
  const eventDate = new Date(event.date);

  return (
    <Link to={`/events/${event._id}`} className="card-hover group block">
      {/* Gradient Header */}
      <div className={`h-2 rounded-t-xl bg-gradient-to-r ${gradient} -mt-6 -mx-6 mb-4`} />

      <div className="space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-white group-hover:text-primary-300 transition-colors">
              {event.title}
            </h3>
            <span className="badge-primary mt-1 capitalize">{event.type.replace('-', ' ')}</span>
          </div>
          <span className={`badge text-xs ${
            event.status === 'completed' ? 'badge-success' :
            event.status === 'in-progress' ? 'badge-warning' :
            event.status === 'cancelled' ? 'badge-danger' : 'badge-primary'
          } capitalize`}>
            {event.status}
          </span>
        </div>

        <div className="space-y-2 text-sm text-surface-400">
          <div className="flex items-center gap-2">
            <HiCalendar className="w-4 h-4 text-primary-400" />
            <span>{eventDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          </div>
          {event.location?.venue && (
            <div className="flex items-center gap-2">
              <HiLocationMarker className="w-4 h-4 text-accent-400" />
              <span>{event.location.venue}{event.location.city ? `, ${event.location.city}` : ''}</span>
            </div>
          )}
          <div className="flex items-center gap-4">
            {event.guestCount > 0 && (
              <div className="flex items-center gap-1">
                <HiUsers className="w-4 h-4 text-emerald-400" />
                <span>{event.guestCount} guests</span>
              </div>
            )}
            {event.budget > 0 && (
              <div className="flex items-center gap-1">
                <HiCurrencyDollar className="w-4 h-4 text-amber-400" />
                <span>₹{event.budget.toLocaleString('en-IN')}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};

export default EventCard;

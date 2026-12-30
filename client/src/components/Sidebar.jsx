import { NavLink, useParams } from 'react-router-dom';
import {
  HiViewGrid, HiCalendar, HiClipboardList, HiUsers,
  HiCurrencyDollar, HiQrcode, HiPhotograph, HiX, HiTruck
} from 'react-icons/hi';

const Sidebar = ({ isOpen, onClose }) => {
  const { id } = useParams();

  const mainLinks = [
    { to: '/dashboard', icon: HiViewGrid, label: 'Dashboard' },
    { to: '/events/create', icon: HiCalendar, label: 'Create Event' },
  ];

  const eventLinks = id ? [
    { to: `/events/${id}`, icon: HiCalendar, label: 'Event Detail' },
    { to: `/events/${id}/tasks`, icon: HiClipboardList, label: 'Tasks' },
    { to: `/events/${id}/guests`, icon: HiUsers, label: 'Guests' },
    { to: `/events/${id}/vendors`, icon: HiTruck, label: 'Vendors' },
    { to: `/events/${id}/budget`, icon: HiCurrencyDollar, label: 'Budget' },
    { to: `/events/${id}/checkin`, icon: HiQrcode, label: 'QR Check-in' },
    { to: `/events/${id}/memories`, icon: HiPhotograph, label: 'Memories' },
  ] : [];

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
      isActive
        ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
        : 'text-surface-400 hover:text-white hover:bg-white/5'
    }`;

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={onClose} />
      )}

      <aside className={`
        fixed top-16 left-0 bottom-0 w-64 glass-strong z-40 overflow-y-auto
        transition-transform duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0
      `}>
        <div className="p-4 space-y-2">
          <div className="flex items-center justify-between md:hidden mb-4">
            <span className="text-sm font-semibold text-surface-400 uppercase tracking-wider">Menu</span>
            <button onClick={onClose} className="text-surface-400 hover:text-white">
              <HiX className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider px-4 py-2">Navigation</p>
            {mainLinks.map(link => (
              <NavLink key={link.to} to={link.to} className={linkClass} onClick={onClose} end>
                <link.icon className="w-5 h-5 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium">{link.label}</span>
              </NavLink>
            ))}
          </div>

          {eventLinks.length > 0 && (
            <div className="space-y-1 pt-4 border-t border-white/10">
              <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider px-4 py-2">Event Tools</p>
              {eventLinks.map(link => (
                <NavLink key={link.to} to={link.to} className={linkClass} onClick={onClose} end>
                  <link.icon className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  <span className="text-sm font-medium">{link.label}</span>
                </NavLink>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

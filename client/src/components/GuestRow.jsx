import { HiQrcode } from 'react-icons/hi';

const GuestRow = ({ guest, onDelete, onCheckin, onInvite, onViewQR }) => {
  const rsvpColors = {
    pending: 'badge-warning',
    accepted: 'badge-success',
    declined: 'badge-danger',
    maybe: 'badge-primary',
  };

  return (
    <tr className="border-b border-white/5 hover:bg-white/[0.03] transition-colors group">
      <td className="py-3 px-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-xs font-bold text-white">
            {guest.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-medium text-white text-sm">{guest.name}</p>
            {guest.email && <p className="text-xs text-surface-500">{guest.email}</p>}
          </div>
        </div>
      </td>
      <td className="py-3 px-4 text-sm text-surface-400">{guest.phone || '—'}</td>
      <td className="py-3 px-4">
        <span className={`${rsvpColors[guest.rsvpStatus]} capitalize`}>{guest.rsvpStatus}</span>
      </td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-2">
          {guest.checkedIn ? (
            <span className="badge-success">✓ Checked In</span>
          ) : (
            <button
              onClick={() => onCheckin(guest._id)}
              className="text-xs text-surface-400 hover:text-emerald-400 transition-colors"
            >
              Check In
            </button>
          )}
          <span className="text-surface-700">|</span>
          <button
            onClick={() => onInvite(guest)}
            className="text-xs text-emerald-500 hover:text-emerald-400 font-semibold transition-colors"
          >
            Invite
          </button>
          <span className="text-surface-700">|</span>
          <button
            onClick={() => onViewQR(guest)}
            className="text-xs text-primary-400 hover:text-primary-300 font-semibold flex items-center gap-1 transition-colors"
            title="View QR Code Pass"
          >
            <HiQrcode className="w-4 h-4" />
            Code
          </button>
        </div>
      </td>
      <td className="py-3 px-4">
        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={() => onDelete(guest._id)} className="text-surface-500 hover:text-red-400 text-xs">
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
};

export default GuestRow;

import { HiPhone, HiStar, HiLocationMarker, HiCheck, HiX } from 'react-icons/hi';

const categoryIcons = {
  caterer: '🍽️',
  decorator: '🎨',
  photographer: '📷',
  videographer: '🎬',
  musician: '🎵',
  florist: '💐',
  venue: '🏛️',
  transportation: '🚗',
  'makeup-artist': '💄',
  'mehndi-artist': '✋',
  priest: '🙏',
  dj: '🎧',
  other: '📋',
};

const VendorCard = ({ vendor, onBook, onDelete }) => {
  return (
    <div className="card group">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-surface-800 flex items-center justify-center text-2xl">
            {categoryIcons[vendor.category] || '📋'}
          </div>
          <div>
            <h4 className="font-semibold text-white">{vendor.name}</h4>
            <span className="text-xs text-surface-400 capitalize">{vendor.category.replace('-', ' ')}</span>
          </div>
        </div>
        <button
          onClick={() => onDelete(vendor._id)}
          className="opacity-0 group-hover:opacity-100 text-surface-500 hover:text-red-400 transition-all"
        >
          <HiX className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-2 text-sm">
        {vendor.phone && (
          <div className="flex items-center gap-2 text-surface-400">
            <HiPhone className="w-4 h-4" />
            <span>{vendor.phone}</span>
          </div>
        )}
        {vendor.location && (
          <div className="flex items-center gap-2 text-surface-400">
            <HiLocationMarker className="w-4 h-4" />
            <span>{vendor.location}</span>
          </div>
        )}
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map(star => (
            <HiStar key={star} className={`w-4 h-4 ${star <= vendor.rating ? 'text-amber-400' : 'text-surface-700'}`} />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/10">
        <span className="text-lg font-bold text-white">₹{vendor.price?.toLocaleString('en-IN') || '0'}</span>
        <button
          onClick={() => onBook(vendor._id)}
          className={`text-sm px-4 py-1.5 rounded-lg transition-all ${
            vendor.isBooked
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              : 'btn-primary !py-1.5 !px-4 text-sm'
          }`}
        >
          {vendor.isBooked ? (
            <span className="flex items-center gap-1"><HiCheck className="w-4 h-4" /> Booked</span>
          ) : 'Book'}
        </button>
      </div>
    </div>
  );
};

export default VendorCard;

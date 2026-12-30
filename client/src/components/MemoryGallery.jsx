import { HiX } from 'react-icons/hi';

const MemoryGallery = ({ memories, onDelete }) => {
  return (
    <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
      {memories.map((memory) => (
        <div key={memory._id} className="break-inside-avoid group relative rounded-xl overflow-hidden">
          {memory.type === 'photo' ? (
            <img
              src={memory.fileUrl}
              alt={memory.caption || 'Event memory'}
              className="w-full rounded-xl object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <video
              src={memory.fileUrl}
              controls
              className="w-full rounded-xl"
            />
          )}

          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl flex items-end p-3">
            <div className="flex-1">
              {memory.caption && (
                <p className="text-sm text-white font-medium">{memory.caption}</p>
              )}
              <p className="text-xs text-surface-300">
                {new Date(memory.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </div>
            <button
              onClick={() => onDelete(memory._id)}
              className="text-white/60 hover:text-red-400 transition-colors"
            >
              <HiX className="w-5 h-5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default MemoryGallery;

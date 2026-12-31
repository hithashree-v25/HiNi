import React, { useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { mediaApi } from '../../api/endpoints';
import { extractErrorMessage, resolveMediaUrl } from '../../api/client';
import type { MediaAssetRecord } from '../../types/api';
import { EmptyState } from '../ui/States';

interface MemoriesTabProps {
  eventId: string;
  assets: MediaAssetRecord[];
  onRefresh: () => Promise<void>;
}

export const MemoriesTab: React.FC<MemoriesTabProps> = ({ eventId, assets, onRefresh }) => {
  const [caption, setCaption] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('eventId', eventId);
      fd.append('caption', caption);
      await mediaApi.upload(fd);
      toast.success('Memory uploaded');
      setCaption('');
      setFile(null);
      await onRefresh();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await mediaApi.remove(id);
      toast.success('Photo removed');
      await onRefresh();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleUpload} className="card-surface flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="file"
          accept="image/*,video/*"
          onChange={e => setFile(e.target.files?.[0] || null)}
          className="text-xs text-slate-600"
          required
        />
        <input
          value={caption}
          onChange={e => setCaption(e.target.value)}
          placeholder="Caption (optional)..."
          className="input-field flex-1"
        />
        <button type="submit" disabled={uploading || !file} className="btn-primary text-xs">
          <ImagePlus className="h-4 w-4" /> {uploading ? 'Uploading...' : 'Upload Memory'}
        </button>
      </form>

      {assets.length === 0 ? (
        <EmptyState
          title="No event memories uploaded yet"
          description="Upload event photos or let guests share highlights directly from their invitation portal."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {assets.map(asset => (
            <div key={asset._id} className="card-surface overflow-hidden p-0">
              <img src={resolveMediaUrl(asset.fileUrl)} alt={asset.caption || 'Event memory'} className="h-48 w-full object-cover" />
              <div className="flex items-center justify-between p-3 text-xs">
                <span className="truncate text-slate-700">{asset.caption || 'Event Highlight'}</span>
                <button
                  onClick={() => handleDelete(asset._id)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

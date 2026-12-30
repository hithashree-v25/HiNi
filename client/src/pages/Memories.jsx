import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import API from '../api/axios';
import MemoryGallery from '../components/MemoryGallery';
import toast from 'react-hot-toast';
import io from 'socket.io-client';
import { HiUpload, HiPhotograph } from 'react-icons/hi';

const Memories = () => {
  const { id } = useParams();
  const [memories, setMemories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState('');

  useEffect(() => { fetchMemories(); }, [id]);

  useEffect(() => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(socketUrl);

    socket.emit('join-event', id);

    socket.on('memory-added', (newMemory) => {
      setMemories(prev => {
        if (prev.some(m => m._id === newMemory._id)) return prev;
        return [newMemory, ...prev];
      });
      toast.success('📸 New memory uploaded to the Live Event Wall!');
    });

    return () => {
      socket.disconnect();
    };
  }, [id]);

  const fetchMemories = async () => {
    try {
      const res = await API.get(`/memories/${id}`);
      setMemories(res.data);
    } catch { toast.error('Failed to load memories'); }
    setLoading(false);
  };

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploading(true);
    try {
      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('event', id);
        formData.append('caption', caption);
        formData.append('type', file.type.startsWith('video') ? 'video' : 'photo');

        const res = await API.post('/memories', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setMemories(prev => [res.data, ...prev]);
      }
      setCaption('');
      toast.success(`${files.length} file(s) uploaded! 📸`);
    } catch { toast.error('Upload failed'); }
    setUploading(false);
  };

  const deleteMemory = async (memoryId) => {
    try {
      await API.delete(`/memories/${memoryId}`);
      setMemories(memories.filter(m => m._id !== memoryId));
      toast.success('Memory deleted');
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-cyan-700 mb-4">
          <HiPhotograph className="w-8 h-8 text-white" />
        </div>
        <h1 className="section-heading">Memories</h1>
        <p className="text-surface-400 mt-2">{memories.length} photos & videos</p>
      </div>

      {/* Upload Area */}
      <div className="glass-strong rounded-2xl p-8 text-center">
        <input type="text" value={caption} onChange={e => setCaption(e.target.value)}
          className="input-field mb-4 max-w-md mx-auto" placeholder="Add a caption (optional)" id="memory-caption" />

        <label className={`
          block border-2 border-dashed rounded-xl p-8 cursor-pointer transition-all
          ${uploading ? 'border-primary-500 bg-primary-500/5' : 'border-surface-700 hover:border-primary-500 hover:bg-white/[0.02]'}
        `}>
          <input type="file" multiple accept="image/*,video/*" onChange={handleUpload}
            className="hidden" disabled={uploading} id="memory-upload" />
          {uploading ? (
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-surface-300">Uploading...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-surface-800 flex items-center justify-center">
                <HiUpload className="w-7 h-7 text-surface-400" />
              </div>
              <div>
                <p className="text-white font-medium">Click to upload photos & videos</p>
                <p className="text-sm text-surface-500">JPG, PNG, GIF, MP4, MOV (max 50MB)</p>
              </div>
            </div>
          )}
        </label>
      </div>

      {/* Gallery */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : memories.length > 0 ? (
        <MemoryGallery memories={memories} onDelete={deleteMemory} />
      ) : (
        <div className="card text-center py-16">
          <p className="text-5xl mb-4">📸</p>
          <h3 className="text-xl font-bold text-white mb-2">No Memories Yet</h3>
          <p className="text-surface-400">Upload photos and videos to preserve your event moments!</p>
        </div>
      )}
    </div>
  );
};

export default Memories;

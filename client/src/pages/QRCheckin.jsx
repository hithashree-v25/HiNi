import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import io from 'socket.io-client';
import confetti from 'canvas-confetti';
import API from '../api/axios';
import toast from 'react-hot-toast';
import { HiSearch, HiQrcode, HiCheck, HiCamera, HiStop } from 'react-icons/hi';

const QRCheckin = () => {
  const { id } = useParams();
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedGuest, setSelectedGuest] = useState(null);

  // Scanner states
  const [scanning, setScanning] = useState(false);
  const [jsqrLoaded, setJsqrLoaded] = useState(false);
  const [stream, setStream] = useState(null);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    fetchGuests();
  }, [id]);

  useEffect(() => {
    // Connect to Socket.io backend
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(socketUrl);

    // Join room for this event
    socket.emit('join-event', id);

    // Listen for real-time check-in updates
    socket.on('guest-checked-in', (checkedInGuest) => {
      setGuests((prev) => prev.map(g => g._id === checkedInGuest._id ? checkedInGuest : g));
      toast.success(`🎉 ${checkedInGuest.name} checked in successfully!`);
      
      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.65 },
        colors: ['#6366f1', '#f97316', '#10b981', '#ec4899']
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [id]);

  // Load jsQR dynamically from CDN
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js';
    script.async = true;
    script.onload = () => setJsqrLoaded(true);
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  // Control requestAnimationFrame tick loop
  useEffect(() => {
    let active = true;
    const tick = () => {
      if (!active || !scanning || !videoRef.current || !canvasRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');

      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.height = video.videoHeight;
        canvas.width = video.videoWidth;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        if (window.jsQR) {
          const code = window.jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });

          if (code) {
            try {
              const data = JSON.parse(code.data);
              if (data.guestId) {
                checkin(data.guestId);
                stopScanner();
                return;
              }
            } catch (e) {
              if (code.data.length === 24) {
                checkin(code.data);
                stopScanner();
                return;
              }
            }
          }
        }
      }
      requestAnimationFrame(tick);
    };

    if (scanning) {
      requestAnimationFrame(tick);
    }

    return () => {
      active = false;
    };
  }, [scanning]);

  const startScanner = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      setStream(mediaStream);
      setScanning(true);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.play();
      }
      toast.success('Camera active. Hold QR code in frame! 📸');
    } catch (err) {
      console.error(err);
      toast.error('Could not access camera. Please allow camera permissions.');
    }
  };

  const stopScanner = () => {
    setScanning(false);
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const fetchGuests = async () => {
    try {
      const res = await API.get(`/guests/${id}`);
      setGuests(res.data);
    } catch { toast.error('Failed to load guests'); }
    setLoading(false);
  };

  const checkin = async (guestId) => {
    try {
      const res = await API.post(`/guests/${guestId}/checkin`);
      setGuests(prev => prev.map(g => g._id === guestId ? res.data : g));
      setSelectedGuest(null);
    } catch { toast.error('Check-in failed'); }
  };

  const filtered = guests.filter(g =>
    g.name.toLowerCase().includes(search.toLowerCase()) ||
    g.phone?.includes(search) ||
    g.email?.toLowerCase().includes(search.toLowerCase())
  );

  const checkedIn = guests.filter(g => g.checkedIn).length;
  const progressPercent = guests.length > 0 ? Math.round((checkedIn / guests.length) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-violet-700 mb-4 shadow-lg shadow-violet-500/25">
          <HiQrcode className="w-8 h-8 text-white" />
        </div>
        <h1 className="section-heading">Live Check-in Dashboard</h1>
        <p className="text-surface-400 mt-2 font-medium">{checkedIn} / {guests.length} guests checked in</p>
      </div>

      {/* Camera controls & scanner view */}
      <div className="glass-strong rounded-2xl p-6 border border-white/5 bg-gradient-to-b from-white/[0.01] to-transparent shadow-xl flex flex-col items-center gap-4 text-center">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider">Live Web Scanner</h3>
        <p className="text-xs text-surface-400 max-w-sm">Scan digital or physical check-in passes in real-time to automate greeting and check-in logs!</p>
        
        {scanning ? (
          <div className="relative w-full max-w-xs aspect-square bg-black rounded-2xl overflow-hidden border-2 border-primary-500/50 shadow-lg">
            <video ref={videoRef} className="w-full h-full object-cover" />
            <canvas ref={canvasRef} className="hidden" />
            
            {/* Scanner Animation Overlay */}
            <div className="absolute inset-4 border-2 border-white/20 rounded-xl pointer-events-none">
              <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-primary-400" />
              <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-primary-400" />
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-primary-400" />
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-primary-400" />
              
              {/* Laser animation */}
              <div className="absolute left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-red-500 to-transparent top-1/2 -translate-y-1/2 animate-bounce" />
            </div>
            
            <button
              onClick={stopScanner}
              className="absolute bottom-4 left-1/2 -translate-x-1/2 btn-secondary !py-1.5 !px-3 rounded-lg text-xs flex items-center gap-1 shadow-xl"
            >
              <HiStop className="w-4 h-4 text-red-500" /> Stop Camera
            </button>
          </div>
        ) : (
          <button
            onClick={startScanner}
            disabled={!jsqrLoaded}
            className="btn-primary flex items-center justify-center gap-2 font-bold !py-3 shadow-lg hover:shadow-primary-500/35"
          >
            <HiCamera className="w-5 h-5" /> Start Live Camera Scanner
          </button>
        )}
      </div>

      {/* Progress Bar */}
      <div className="glass-strong rounded-2xl p-6 border border-white/5 bg-gradient-to-r from-white/[0.01] to-transparent shadow-xl">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-surface-400 font-bold uppercase tracking-wider text-[10px]">Check-in Progress</span>
          <span className="text-white font-bold font-mono">{progressPercent}%</span>
        </div>
        <div className="h-3 bg-surface-900 rounded-full overflow-hidden border border-white/5">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="h-full rounded-full bg-gradient-to-r from-primary-500 via-purple-500 to-accent-500"
          />
        </div>
      </div>

      {/* Search */}
      <div className="relative shadow-md">
        <HiSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-6 h-6 text-surface-500" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="input-field !pl-14 !py-4 text-base sm:text-lg"
          placeholder="Search invitees by name, phone, or email..."
          autoFocus
          id="checkin-search"
        />
      </div>

      {/* Guest List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(guest => (
            <motion.div
              key={guest._id}
              layoutId={guest._id}
              className={`glass rounded-xl p-4 flex items-center justify-between border border-white/5 transition-colors ${
                guest.checkedIn ? 'bg-emerald-500/5 border-emerald-500/10' : 'hover:bg-white/[0.05]'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold shadow-md transition-all ${
                  guest.checkedIn
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 scale-105'
                    : 'bg-gradient-to-br from-primary-500 to-primary-700 text-white'
                }`}>
                  {guest.checkedIn ? <HiCheck className="w-6 h-6" /> : guest.name.charAt(0)}
                </div>
                <div>
                  <p className="font-bold text-white text-base">{guest.name}</p>
                  <p className="text-xs text-surface-400 font-medium">{guest.phone || guest.email || 'No contact info'}</p>
                </div>
              </div>

              {guest.checkedIn ? (
                <div className="text-right">
                  <span className="badge-success text-[10px] font-extrabold uppercase tracking-wider">Checked In</span>
                  <p className="text-[10px] text-surface-500 font-mono mt-1">
                    {guest.checkedInAt ? new Date(guest.checkedInAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  {guest.qrCode && (
                    <button
                      onClick={() => setSelectedGuest(guest)}
                      className="btn-secondary !py-2 !px-3 flex items-center justify-center gap-1 text-xs"
                      title="View QR Code"
                    >
                      <HiQrcode className="w-4 h-4" /> Code
                    </button>
                  )}
                  <button
                    onClick={() => checkin(guest._id)}
                    className="btn-primary !py-2 !px-5 text-xs font-bold"
                    id={`checkin-${guest._id}`}
                  >
                    Check In
                  </button>
                </div>
              )}
            </motion.div>
          ))}

          {filtered.length === 0 && (
            <div className="card text-center py-12 border border-white/5">
              <p className="text-4xl mb-3">🔍</p>
              <p className="text-surface-400">
                {search ? 'No guests found matching your search query' : 'No guests registered for this event'}
              </p>
            </div>
          )}
        </div>
      )}

      {/* QR Code Modal */}
      <AnimatePresence>
        {selectedGuest && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={() => setSelectedGuest(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="glass-strong rounded-3xl p-8 max-w-sm w-full text-center border border-white/10 shadow-2xl relative"
              onClick={e => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedGuest(null)}
                className="absolute top-4 right-4 text-surface-400 hover:text-white transition-colors"
              >
                <HiCheck className="w-6 h-6 rotate-45" />
              </button>
              <h3 className="text-xl font-bold text-white mb-2">{selectedGuest.name}</h3>
              <p className="text-xs text-surface-400 mb-6 font-medium">Scan this code at the registration desk</p>
              {selectedGuest.qrCode && (
                <div className="p-3 bg-white rounded-2xl inline-block mb-6 shadow-inner">
                  <img src={selectedGuest.qrCode} alt="QR Code" className="w-48 h-48 rounded-xl" />
                </div>
              )}
              <button
                onClick={() => checkin(selectedGuest._id)}
                className="btn-primary w-full !py-3 font-bold"
              >
                Confirm Manual Check-in
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default QRCheckin;

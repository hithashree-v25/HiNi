import { motion, AnimatePresence } from 'framer-motion';
import { HiX, HiDownload, HiShare } from 'react-icons/hi';
import toast from 'react-hot-toast';

const QRModal = ({ isOpen, onClose, guest, eventTitle }) => {
  if (!isOpen || !guest) return null;

  const downloadQR = () => {
    try {
      const link = document.createElement('a');
      link.href = guest.qrCode;
      link.download = `${guest.name.replace(/\s+/g, '_')}_HiNi_QR.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('QR Code downloaded! 📥');
    } catch (err) {
      toast.error('Failed to download QR code');
    }
  };

  const shareInvitation = () => {
    const rsvpUrl = `${window.location.origin}/rsvp/${guest._id}`;
    const message = `Namaste! You are cordially invited to celebrate *${eventTitle || 'our event'}* with us. Here is your digital entry pass.\n\nRSVP & View QR Code Pass:\n🔗 ${rsvpUrl}`;
    const encoded = encodeURIComponent(message);
    const cleanPhone = guest.phone ? guest.phone.replace(/[^0-9]/g, '') : '';
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encoded}`;
    window.open(whatsappUrl, '_blank');
    toast.success('WhatsApp sharing initialized! 💬');
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        />

        {/* Modal Content */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="relative z-10 w-full max-w-sm glass-strong rounded-3xl p-6 border border-white/10 shadow-2xl text-center space-y-6"
        >
          {/* Header */}
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white text-left">Guest Check-in Pass</h3>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-surface-400 hover:text-white hover:bg-white/5 transition-all"
            >
              <HiX className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-xl font-extrabold text-white">
              {guest.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h4 className="text-xl font-bold text-white">{guest.name}</h4>
              <p className="text-xs text-surface-400 mt-1 capitalize">RSVP Status: {guest.rsvpStatus}</p>
            </div>

            {/* QR Frame */}
            <div className="relative mx-auto w-48 h-48 p-3 bg-white rounded-2xl shadow-xl flex items-center justify-center border-4 border-primary-500/20">
              <img
                src={guest.qrCode}
                alt={`${guest.name} QR Code`}
                className="w-full h-full object-contain rounded-lg"
              />
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary-500 rounded-full animate-ping" />
            </div>

            <p className="text-xs text-surface-400 max-w-xs mx-auto">
              Scan this QR code at the reception desk to instantly register guest attendance.
            </p>
          </div>

          {/* Footer Actions */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={downloadQR}
              className="btn-secondary flex items-center justify-center gap-2 !py-2.5 !px-3 text-sm font-semibold rounded-xl"
            >
              <HiDownload className="w-4 h-4" />
              Download
            </button>
            <button
              onClick={shareInvitation}
              className="btn-primary flex items-center justify-center gap-2 !py-2.5 !px-3 text-sm font-semibold rounded-xl"
            >
              <HiShare className="w-4 h-4" />
              Share WA
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default QRModal;

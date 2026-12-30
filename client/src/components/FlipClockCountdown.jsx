import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const FlipUnit = ({ value, label }) => {
  // Ensure two digits
  const formattedValue = String(value).padStart(2, '0');

  return (
    <div className="flex flex-col items-center">
      {/* Flip Card Container */}
      <div className="relative w-16 h-20 sm:w-20 sm:h-24 bg-surface-900 border border-white/10 rounded-2xl shadow-2xl flex items-center justify-center overflow-hidden">
        {/* Horizontal Divider Line */}
        <div className="absolute inset-x-0 top-1/2 h-[1px] bg-black/40 z-10" />

        {/* Backdrop for depth */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/[0.03] to-transparent pointer-events-none" />

        {/* Flipping Digits */}
        <AnimatePresence mode="popLayout">
          <motion.span
            key={formattedValue}
            initial={{ y: -30, opacity: 0, rotateX: 90 }}
            animate={{ y: 0, opacity: 1, rotateX: 0 }}
            exit={{ y: 30, opacity: 0, rotateX: -90 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18 }}
            className="text-3xl sm:text-4xl font-bold font-mono text-white tracking-widest origin-center z-0 flex items-center justify-center"
          >
            {formattedValue}
          </motion.span>
        </AnimatePresence>
      </div>
      {/* Label */}
      <span className="text-[10px] sm:text-xs font-semibold text-surface-400 mt-2 tracking-wider uppercase">
        {label}
      </span>
    </div>
  );
};

const FlipClockCountdown = ({ targetDate }) => {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [isEventOver, setIsEventOver] = useState(false);

  useEffect(() => {
    if (!targetDate) return;

    const calculateTime = () => {
      const difference = +new Date(targetDate) - +new Date();
      if (difference <= 0) {
        setIsEventOver(true);
        return { days: 0, hours: 0, minutes: 0, seconds: 0 };
      }

      return {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      };
    };

    // Initial calculation
    setTimeLeft(calculateTime());

    const timer = setInterval(() => {
      const time = calculateTime();
      setTimeLeft(time);
    }, 1000);

    return () => clearInterval(timer);
  }, [targetDate]);

  if (isEventOver) {
    return (
      <div className="glass rounded-2xl p-6 text-center border border-emerald-500/20 bg-emerald-500/5">
        <h4 className="text-lg font-bold text-emerald-400">🎉 Event Day is Here! 🎉</h4>
        <p className="text-sm text-surface-400 mt-1">Enjoy the celebrations and memory making.</p>
      </div>
    );
  }

  return (
    <div className="glass-strong rounded-2xl p-6 flex flex-col items-center border border-white/5 shadow-xl bg-gradient-to-b from-white/[0.02] to-transparent">
      <h4 className="text-xs font-bold text-indigo-400 tracking-widest uppercase mb-4">
        Countdown to the Celebration
      </h4>
      <div className="flex items-center gap-3 sm:gap-4">
        <FlipUnit value={timeLeft.days} label="Days" />
        <span className="text-xl sm:text-2xl font-bold text-surface-600 mb-6">:</span>
        <FlipUnit value={timeLeft.hours} label="Hours" />
        <span className="text-xl sm:text-2xl font-bold text-surface-600 mb-6">:</span>
        <FlipUnit value={timeLeft.minutes} label="Mins" />
        <span className="text-xl sm:text-2xl font-bold text-surface-600 mb-6">:</span>
        <FlipUnit value={timeLeft.seconds} label="Secs" />
      </div>
    </div>
  );
};

export default FlipClockCountdown;

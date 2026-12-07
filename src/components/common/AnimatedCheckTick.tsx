import { motion } from 'motion/react';

interface AnimatedCheckTickProps {
  variant?: 'checkin' | 'signout';
}

export function AnimatedCheckTick({ variant = 'checkin' }: AnimatedCheckTickProps) {
  const isCheckIn = variant === 'checkin';
  const bgClass = isCheckIn
    ? 'bg-[#16A34A]/10 text-[#16A34A]'
    : 'bg-[#1E5D9F]/10 text-[#1E5D9F]';
  const ringClass = isCheckIn ? 'border-[#16A34A]/40' : 'border-[#1E5D9F]/40';

  return (
    <div className="relative w-16 h-16 mx-auto mb-3 flex items-center justify-center">
      {/* Subtle one-shot pulse ring */}
      <motion.span
        aria-hidden="true"
        initial={{ scale: 0.75, opacity: 0.7 }}
        animate={{ scale: 1.4, opacity: 0 }}
        transition={{ duration: 0.65, ease: 'easeOut' }}
        className={`absolute inset-0 rounded-2xl border-2 ${ringClass} pointer-events-none`}
      />

      {/* Pop-in badge with animated circle & tick stroke */}
      <motion.div
        initial={{ scale: 0.55, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 20 }}
        className={`w-16 h-16 rounded-2xl ${bgClass} flex items-center justify-center`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="w-9 h-9"
          aria-hidden="true"
        >
          <motion.circle
            cx="12"
            cy="12"
            r="9.25"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0.4 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
          <motion.path
            d="M8.2 12.4L10.8 15L15.9 9.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ delay: 0.18, duration: 0.32, ease: 'easeOut' }}
          />
        </svg>
      </motion.div>
    </div>
  );
}

import { motion } from 'framer-motion';
import { type ReactNode } from 'react';
import { hapticTap } from '../lib/native';
import { unlockAudio } from '../lib/audio';

interface HapticButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'blue' | 'green' | 'purple' | 'orange' | 'red';
  className?: string;
  disabled?: boolean;
}

const variantClasses = {
  blue: 'haptic-btn',
  green: 'haptic-btn-green',
  purple: 'haptic-btn-purple',
  orange: 'haptic-btn-orange',
  red: 'haptic-btn-red',
};

export default function HapticButton({ children, onClick, variant = 'blue', className = '', disabled = false }: HapticButtonProps) {
  return (
    <motion.button
      onClick={() => {
        if (disabled) return;
        // Inside the user-gesture callstack — perfect spot to unlock the
        // WebView audio context for the rest of the session.
        unlockAudio();
        void hapticTap('Light');
        onClick?.();
      }}
      disabled={disabled}
      className={`${variantClasses[variant]} ${className} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      whileHover={{ scale: disabled ? 1 : 1.03 }}
      whileTap={{ scale: disabled ? 1 : 0.97 }}
    >
      {children}
    </motion.button>
  );
}

import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';

const botImages: Record<string, string> = {
  sad: '/assets/smart-bot-sad.png',
  happy: '/assets/smart-bot-happy.png',
  explain: '/assets/smart-bot-explain.png',
  thinking: '/assets/smart-bot-explain.png',
};

// Bubble auto-hides after this many ms so it never lingers over interactive
// game content. Audio still plays in full; user can re-open by tapping the bot.
const AUTO_HIDE_MS = 5500;

export default function SmartBot({ onClick }: { onClick?: () => void }) {
  const { botMessage, botEmotion, showBubble, setShowBubble, botMessageToken } = useGameStore();
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Schedule auto-hide whenever a new message arrives.
  useEffect(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (!botMessage) return;
    hideTimerRef.current = setTimeout(() => setShowBubble(false), AUTO_HIDE_MS);
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [botMessageToken, botMessage, setShowBubble]);

  return (
    // Top-right corner: away from the back button (top-left), the stage
    // indicator (top-center), and the bottom row that holds game items and
    // CTA buttons. The wrapper is pointer-events-none so it never swallows
    // taps; only the bot button and bubble close affordance are interactive.
    <div className="fixed top-3 right-3 z-40 flex flex-col items-end gap-2 pointer-events-none max-w-[78vw]">
      <motion.button
        onClick={() => {
          if (onClick) onClick();
          else setShowBubble(!showBubble);
        }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="relative pointer-events-auto"
        aria-label="Smart-bot"
      >
        <motion.img
          key={botEmotion}
          src={botImages[botEmotion] || botImages.happy}
          alt="Smart-bot"
          className="w-14 h-14 object-contain drop-shadow-lg"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          draggable={false}
        />
        {!showBubble && botMessage && (
          <motion.div
            className="absolute -top-1 -right-1 w-4 h-4 bg-blue-400 rounded-full flex items-center justify-center"
            animate={{ scale: [1, 1.25, 1] }}
            transition={{ repeat: Infinity, duration: 1.6 }}
          >
            <span className="text-white text-[9px] font-bold">!</span>
          </motion.div>
        )}
      </motion.button>

      <AnimatePresence>
        {showBubble && botMessage && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="speech-bubble speech-bubble-top max-w-[220px] text-left pointer-events-auto relative pr-7"
          >
            <p className="text-[13px] font-body font-semibold text-gray-800 leading-snug">
              {botMessage}
            </p>
            <button
              aria-label="Yopish"
              onClick={(e) => { e.stopPropagation(); setShowBubble(false); }}
              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-gray-100 hover:bg-gray-200 active:bg-gray-300 flex items-center justify-center text-gray-500 text-[10px] font-bold"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

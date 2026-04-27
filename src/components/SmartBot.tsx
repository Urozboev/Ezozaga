import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';

const botImages: Record<string, string> = {
  sad: '/assets/smart-bot-sad.png',
  happy: '/assets/smart-bot-happy.png',
  explain: '/assets/smart-bot-explain.png',
  thinking: '/assets/smart-bot-explain.png',
};

export default function SmartBot({ onClick }: { onClick?: () => void }) {
  const { botMessage, botEmotion, showBubble, setShowBubble } = useGameStore();

  return (
    // pointer-events-none on the wrapper so the bot never blocks taps on
    // content underneath — only the bot button itself and the bubble's
    // close affordance are interactive.
    <div className="fixed bottom-3 right-3 z-50 flex items-end gap-2 pointer-events-none">
      <AnimatePresence>
        {showBubble && botMessage && (
          <motion.div
            initial={{ opacity: 0, x: 10, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 10, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 400, damping: 22 }}
            className="speech-bubble speech-bubble-right mb-3 max-w-[220px] text-left pointer-events-auto relative pr-7"
          >
            <p className="text-sm font-body font-semibold text-gray-800 leading-relaxed">
              {botMessage}
            </p>
            <button
              aria-label="Yopish"
              onClick={(e) => { e.stopPropagation(); setShowBubble(false); }}
              className="absolute top-1 right-1 w-6 h-6 rounded-full bg-gray-100 hover:bg-gray-200 active:bg-gray-300 flex items-center justify-center text-gray-500 text-xs font-bold"
            >
              ✕
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        onClick={() => {
          if (onClick) onClick();
          else setShowBubble(!showBubble);
        }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="relative pointer-events-auto"
      >
        <motion.img
          key={botEmotion}
          src={botImages[botEmotion] || botImages.happy}
          alt="Smart-bot"
          className="w-20 h-20 object-contain drop-shadow-lg"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        />
        {!showBubble && botMessage && (
          <motion.div
            className="absolute -top-1 -right-1 w-5 h-5 bg-blue-400 rounded-full flex items-center justify-center"
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ repeat: Infinity, duration: 1.8 }}
          >
            <span className="text-white text-[10px] font-bold">!</span>
          </motion.div>
        )}
      </motion.button>
    </div>
  );
}

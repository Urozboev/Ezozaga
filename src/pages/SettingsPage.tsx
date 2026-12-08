import { motion } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import HapticButton from '../components/HapticButton';

export default function SettingsPage() {
  const { setScreen, soundEnabled, musicEnabled, toggleSound, toggleMusic } = useGameStore();

  return (
    <div className="screen-shell relative w-full overflow-hidden bg-gradient-to-br from-slate-100 via-gray-100 to-zinc-100">
      <div className="absolute inset-0 flex flex-col items-center [justify-content:safe_center] overflow-y-auto overscroll-contain px-4 py-8 [&>*]:shrink-0">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-full max-w-sm bg-white/90 backdrop-blur-md rounded-3xl p-6 shadow-xl"
        >
          <div className="flex items-center gap-3 mb-6">
            <img src="/assets/smart-bot-explain.png" alt="Smart-bot" className="w-12 h-12 object-contain" />
            <h1 className="font-heading text-2xl text-gray-800">Sozlamalar</h1>
          </div>

          {/* Sound toggle */}
          <div className="flex items-center justify-between py-4 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                </svg>
              </div>
              <span className="font-body font-bold text-gray-700">Ovoz efektlari</span>
            </div>
            <motion.button
              onClick={toggleSound}
              className={`w-14 h-8 rounded-full relative transition-colors ${soundEnabled ? 'bg-blue-400' : 'bg-gray-300'}`}
              whileTap={{ scale: 0.95 }}
            >
              <motion.div
                className="w-6 h-6 bg-white rounded-full absolute top-1 shadow-md"
                animate={{ left: soundEnabled ? 28 : 4 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              />
            </motion.button>
          </div>

          {/* Music toggle */}
          <div className="flex items-center justify-between py-4 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                </svg>
              </div>
              <span className="font-body font-bold text-gray-700">Musiqa</span>
            </div>
            <motion.button
              onClick={toggleMusic}
              className={`w-14 h-8 rounded-full relative transition-colors ${musicEnabled ? 'bg-purple-400' : 'bg-gray-300'}`}
              whileTap={{ scale: 0.95 }}
            >
              <motion.div
                className="w-6 h-6 bg-white rounded-full absolute top-1 shadow-md"
                animate={{ left: musicEnabled ? 28 : 4 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              />
            </motion.button>
          </div>

          {/* Back button */}
          <div className="mt-6 flex justify-center">
            <HapticButton onClick={() => setScreen('GAME_SELECT')} variant="blue">
              ← Orqaga
            </HapticButton>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

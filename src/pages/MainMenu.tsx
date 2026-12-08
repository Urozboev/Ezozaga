import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import { useAuth } from '../context/AuthContext';
import DashboardStats from '../components/DashboardStats';

const GAMES = [
  {
    id: 'gardener' as const,
    title: "Aqlli bog'bon",
    subtitle: 'Gul o\'stirish',
    img: '/assets/card-garden.png',
    bg: 'from-green-400 to-emerald-600',
  },
  {
    id: 'engineer' as const,
    title: 'Smart-Muhandis',
    subtitle: "Ko'prik qurish",
    img: '/assets/card-bridge.png',
    bg: 'from-purple-400 to-indigo-600',
  },
  {
    id: 'ecologist' as const,
    title: 'Smart-Ekolog',
    subtitle: 'Chiqindilarni saralash',
    img: '/assets/card-ecology.png',
    bg: 'from-green-500 to-teal-600',
  },
];

export default function MainMenu() {
  const { setScreen, setCurrentGame, setCurrentStage, resetStats, setStartTime } = useGameStore();
  const { profile, user, signOut } = useAuth();
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShowMenu(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  const startGame = (gameId: 'gardener' | 'engineer' | 'ecologist') => {
    setCurrentGame(gameId);
    setCurrentStage(1);
    resetStats(gameId);
    setStartTime(Date.now());
    if (gameId === 'gardener') setScreen('GARDENER');
    else if (gameId === 'engineer') setScreen('ENGINEER');
    else setScreen('ECOLOGIST');
  };

  return (
    <div className="screen-shell relative w-full overflow-hidden bg-gradient-to-br from-sky-300 via-blue-200 to-cyan-300">
      {/* Animated background particles */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(12)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full bg-white/30"
            style={{
              width: Math.random() * 60 + 20,
              height: Math.random() * 60 + 20,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -30, 0],
              x: [0, Math.random() * 20 - 10, 0],
              scale: [1, 1.1, 1],
            }}
            transition={{
              repeat: Infinity,
              duration: Math.random() * 4 + 3,
              delay: Math.random() * 2,
            }}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        {!showMenu ? (
          /* Loading / Intro Screen */
          <motion.div
            key="loading"
            className="absolute inset-0 flex flex-col items-center justify-center"
            exit={{ opacity: 0, y: -50 }}
            transition={{ duration: 0.5 }}
          >
            <motion.img
              src="/assets/smart-bot-happy.png"
              alt="Smart-bot"
              className="w-32 h-32 object-contain"
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: [0, -10, 0], opacity: 1 }}
              transition={{ y: { repeat: Infinity, duration: 2 }, opacity: { duration: 0.5 } }}
            />
            <motion.h1
              className="font-heading text-3xl text-white text-shadow-lg mt-6 text-center px-4"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, type: 'spring' }}
            >
              Smart Learning Games
            </motion.h1>
            <motion.p
              className="font-body text-white/80 mt-2 text-lg"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
            >
              3 ta qiziqarli o'yin!
            </motion.p>
            <motion.div
              className="mt-8 flex gap-1"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2 }}
            >
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="w-3 h-3 bg-white rounded-full"
                  animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
                  transition={{ repeat: Infinity, duration: 1, delay: i * 0.2 }}
                />
              ))}
            </motion.div>
          </motion.div>
        ) : (
          /* Main Menu - Game Selection */
          <motion.div
            key="menu"
            className="absolute inset-0 flex flex-col items-center overflow-y-auto overscroll-contain pt-12 pb-8 px-4 [&>*]:shrink-0"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {/* Header */}
            <motion.div
              className="mb-6 flex items-center gap-3"
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
            >
              <img src="/assets/smart-bot-happy.png" alt="Smart-bot" className="w-14 h-14 object-contain" />
              <div>
                <h1 className="font-heading text-2xl text-white text-shadow-lg">O'yinlar</h1>
                <p className="font-body text-white/70 text-sm">O'rganish va o'ynash!</p>
              </div>
            </motion.div>

            <motion.div
              className="mb-6 flex w-full max-w-sm flex-col gap-3"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
            >
              <DashboardStats />
              <div className="game-panel flex items-center justify-between rounded-3xl px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-black text-slate-700">
                    {profile?.full_name ?? user?.email}
                  </p>
                  <p className="truncate text-xs font-bold text-slate-400">
                    {profile?.child_name ? `Farzand: ${profile.child_name}` : user?.email}
                  </p>
                </div>
                <button
                  className="rounded-full bg-slate-800 px-4 py-2 text-xs font-black text-white"
                  onClick={() => void signOut()}
                  type="button"
                >
                  Chiqish
                </button>
              </div>
            </motion.div>

            {/* Game Cards */}
            <div className="flex flex-col gap-4 w-full max-w-sm">
              {GAMES.map((game, idx) => (
                <motion.button
                  key={game.id}
                  onClick={() => startGame(game.id)}
                  className={`relative w-full bg-gradient-to-r ${game.bg} rounded-3xl p-4 flex items-center gap-4 shadow-xl overflow-hidden`}
                  initial={{ x: -50, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: idx * 0.15 }}
                  whileHover={{ scale: 1.03, y: -3 }}
                  whileTap={{ scale: 0.97 }}
                >
                  {/* Decorative circle */}
                  <div className="absolute -right-8 -top-8 w-32 h-32 bg-white/10 rounded-full" />
                  <div className="absolute -right-4 -bottom-4 w-20 h-20 bg-white/10 rounded-full" />

                  <img src={game.img} alt={game.title} className="w-20 h-20 object-contain relative z-10" />
                  <div className="text-left relative z-10">
                    <h3 className="font-heading text-lg text-white">{game.title}</h3>
                    <p className="font-body text-white/80 text-sm">{game.subtitle}</p>
                  </div>
                  <motion.div
                    className="absolute right-4 top-1/2 -translate-y-1/2"
                    animate={{ x: [0, 5, 0] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                  >
                    <svg className="w-6 h-6 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                    </svg>
                  </motion.div>
                </motion.button>
              ))}
            </div>

            {/* Settings button */}
            <motion.button
              onClick={() => setScreen('SETTINGS')}
              className="mt-6 w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center"
              whileHover={{ scale: 1.1, backgroundColor: 'rgba(255,255,255,0.3)' }}
              whileTap={{ scale: 0.9 }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

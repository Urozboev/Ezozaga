import { motion } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import HapticButton from '../components/HapticButton';

const stageNames = ['Jalb qilish', "O'rganish", 'Tushuntirish', 'Kengaytirish', 'Baholash'];

export default function StatisticsPage() {
  const {
    setScreen,
    currentGame,
    gardenerStats,
    engineerStats,
    ecologistStats,
    resetStats,
    setCurrentStage,
    setStartTime,
  } = useGameStore();

  const stats = currentGame === 'gardener' ? gardenerStats :
    currentGame === 'engineer' ? engineerStats : ecologistStats;

  const gameNames: Record<string, string> = {
    gardener: "Aqlli bog'bon",
    engineer: 'Smart-Muhandis',
    ecologist: 'Smart-Ekolog',
  };

  const totalAttempts = Object.values(stats).slice(0, 5).reduce((sum, s) => sum + (s?.attempts || 0), 0);
  const totalErrors = Object.values(stats).slice(0, 5).reduce((sum, s) => sum + (s?.errors || 0), 0);
  const accuracy = totalAttempts > 0 ? Math.round(((totalAttempts - totalErrors) / totalAttempts) * 100) : 0;

  // Cognitive flexibility comparison (Ecologist game stages 2 vs 4)
  const stage2Errors = ecologistStats.stage2.errors;
  const stage4Errors = ecologistStats.stage4.errors;
  const cogFlexDiff = stage4Errors - stage2Errors;

  const restartGame = () => {
    if (!currentGame) {
      return;
    }

    resetStats(currentGame);
    setCurrentStage(1);
    setStartTime(Date.now());

    if (currentGame === 'gardener') {
      setScreen('GARDENER');
      return;
    }

    if (currentGame === 'engineer') {
      setScreen('ENGINEER');
      return;
    }

    setScreen('ECOLOGIST');
  };

  return (
    <div className="screen-shell relative w-full overflow-hidden bg-gradient-to-br from-blue-100 via-purple-50 to-pink-100">
      <div className="absolute inset-0 flex flex-col items-center pt-16 pb-8 px-4 overflow-y-auto overscroll-contain [&>*]:shrink-0">
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-center mb-6"
        >
          <img src="/assets/smart-bot-happy.png" alt="Smart-bot" className="w-20 h-20 object-contain mx-auto" />
          <h1 className="font-heading text-2xl text-gray-800 mt-2">Natijalar</h1>
          <p className="font-body text-gray-500 text-sm">{gameNames[currentGame || 'gardener']}</p>
        </motion.div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-sm mb-6">
          {[
            { label: 'Urinishlar', value: totalAttempts, color: 'bg-blue-100 text-blue-700' },
            { label: 'Xatolar', value: totalErrors, color: 'bg-red-100 text-red-700' },
            { label: 'Aniqlik', value: `${accuracy}%`, color: 'bg-green-100 text-green-700' },
          ].map((card, idx) => (
            <motion.div
              key={card.label}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: idx * 0.1 }}
              className={`${card.color} rounded-2xl p-3 text-center`}
            >
              <p className="font-heading text-2xl">{card.value}</p>
              <p className="font-body text-xs font-bold">{card.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Stage-by-stage breakdown */}
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="w-full max-w-sm bg-white/80 backdrop-blur-sm rounded-3xl p-4 shadow-lg mb-4"
        >
          <h3 className="font-heading text-lg text-gray-800 mb-3">Bosqichlar bo'yicha</h3>
          {stageNames.map((name, idx) => {
            const stageStat = stats[`stage${idx + 1}` as keyof typeof stats] as { attempts: number; errors: number };
            const stageAccuracy = stageStat?.attempts > 0
              ? Math.round(((stageStat.attempts - stageStat.errors) / stageStat.attempts) * 100)
              : 0;
            return (
              <div key={name} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                    stageAccuracy >= 80 ? 'bg-green-100 text-green-600' :
                    stageAccuracy >= 50 ? 'bg-yellow-100 text-yellow-600' :
                    'bg-gray-100 text-gray-400'
                  }`}>
                    {idx + 1}
                  </div>
                  <span className="font-body text-sm text-gray-700">{name}</span>
                </div>
                <div className="text-right">
                  <span className="font-body text-xs text-gray-500">
                    {stageStat?.errors || 0} xato
                  </span>
                  <div className="w-20 h-2 bg-gray-200 rounded-full mt-1 overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full ${stageAccuracy >= 80 ? 'bg-green-400' : stageAccuracy >= 50 ? 'bg-yellow-400' : 'bg-red-400'}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${stageAccuracy}%` }}
                      transition={{ delay: 0.5 + idx * 0.1, duration: 0.5 }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </motion.div>

        {/* Cognitive Flexibility (Ecologist only) */}
        {currentGame === 'ecologist' && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="w-full max-w-sm bg-white/80 backdrop-blur-sm rounded-3xl p-4 shadow-lg mb-4"
          >
            <h3 className="font-heading text-lg text-gray-800 mb-3">Kognitiv moslashuvchanlik</h3>
            <p className="font-body text-xs text-gray-500 mb-3">
              Eski qoida (rang) vs Yangi qoida (rasm) taqqoslash
            </p>
            <div className="flex gap-4">
              <div className="flex-1 bg-blue-50 rounded-xl p-3 text-center">
                <p className="font-body text-xs text-gray-500">2-bosqich (Rang)</p>
                <p className="font-heading text-xl text-blue-600">{stage2Errors} xato</p>
              </div>
              <div className="flex-1 bg-orange-50 rounded-xl p-3 text-center">
                <p className="font-body text-xs text-gray-500">4-bosqich (Rasm)</p>
                <p className="font-heading text-xl text-orange-600">{stage4Errors} xato</p>
              </div>
            </div>
            <div className="mt-3 bg-purple-50 rounded-xl p-3 text-center">
              <p className="font-body text-xs text-gray-500">Farq (+{cogFlexDiff} xato)</p>
              <p className="font-body text-sm text-purple-700 font-bold">
                {cogFlexDiff <= 1 ? 'Ajoyib moslashuv!' :
                 cogFlexDiff <= 3 ? 'Yaxshi moslashuv' :
                 'Moslashuv qobiliyati oshirilishi mumkin'}
              </p>
            </div>
          </motion.div>
        )}

        {/* Buttons */}
        <div className="flex gap-3 mt-2">
          <HapticButton onClick={restartGame} variant="blue">
            Qayta o'ynash
          </HapticButton>
          <HapticButton onClick={() => setScreen('GAME_SELECT')} variant="green">
            Boshqa o'yin
          </HapticButton>
        </div>
      </div>
    </div>
  );
}

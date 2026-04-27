import { motion } from 'framer-motion';
import { useGameStore } from '../store/gameStore';

const stageLabels = ['E1', 'E2', 'E3', 'E4', 'E5'];
const stageNames = ['Jalb', "O'rganish", 'Tushuntirish', 'Kengaytirish', 'Baholash'];

export default function StageIndicator() {
  const { currentStage } = useGameStore();

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-1">
      <div className="flex items-center gap-2 bg-white/80 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg">
        {stageLabels.map((label, idx) => {
          const stageNum = (idx + 1) as 1 | 2 | 3 | 4 | 5;
          const isCompleted = currentStage > stageNum;
          const isCurrent = currentStage === stageNum;

          return (
            <motion.div
              key={label}
              className={`stage-pill ${isCompleted ? 'completed' : isCurrent ? 'current' : 'future'}`}
              animate={isCurrent ? { scale: [1, 1.1, 1] } : {}}
              transition={isCurrent ? { repeat: Infinity, duration: 1.5 } : {}}
            >
              {isCompleted ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                label
              )}
            </motion.div>
          );
        })}
      </div>
      <motion.span
        key={currentStage}
        initial={{ opacity: 0, y: -5 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-xs font-body font-bold text-white text-shadow bg-black/20 px-3 py-1 rounded-full"
      >
        {stageNames[currentStage - 1]}
      </motion.span>
    </div>
  );
}

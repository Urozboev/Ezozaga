import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import StageIndicator from '../components/StageIndicator';
import HapticButton from '../components/HapticButton';
import SmartBot from '../components/SmartBot';
import { stageIdFromNumber, useGameSession } from '../hooks/useGameSession';
import { shuffleArray } from '../lib/utils';
import { playCorrect, playSuccess, playWrong } from '../lib/sfx';

type GameStage = 1 | 2 | 3 | 4 | 5;
type DropTarget = 'pot' | number | null;

interface ExploreItem {
  id: string;
  name: string;
  img: string;
  correct: boolean;
  msg?: string;
}

interface SequenceStep {
  id: string;
  label: string;
  img: string;
}

const ITEMS: ExploreItem[] = [
  { id: 'seed', name: "Urug'", img: '/assets/seed.png', correct: true },
  { id: 'water', name: 'Suv', img: '/assets/watering-can.png', correct: true },
  { id: 'sun', name: 'Quyosh', img: '/assets/sun.png', correct: true },
  {
    id: 'axe',
    name: "Bolg'a",
    img: '/assets/axe.png',
    correct: false,
    msg: "Yo'q, bolg'a gulga yordam bermaydi."
  },
  {
    id: 'icecream',
    name: 'Muzqaymoq',
    img: '/assets/ice-cream.png',
    correct: false,
    msg: "Muzqaymoq mazali, lekin gulni o'stirmaydi."
  },
];

const SEQUENCE_STEPS: SequenceStep[] = [
  { id: 'seed', label: 'Ekish', img: '/assets/seed.png' },
  { id: 'water', label: 'Suv quyish', img: '/assets/watering-can.png' },
  { id: 'sun', label: 'Quyosh nuri', img: '/assets/sun.png' },
  { id: 'flower', label: 'Gul ochilishi', img: '/assets/flower.png' },
];

const messages: Record<GameStage, { text: string; emotion: 'sad' | 'happy' | 'explain' | 'thinking'; voice: string }> = {
  1: {
    text: "Mening bog'imdagi gullar yo'qolib qoldi. Yangi gul o'stirishga yordam berasanmi?",
    emotion: 'sad',
    voice: 'gardener_s1',
  },
  2: {
    text: "Gulga nima kerakligini topamiz. Foydali narsalarni tanlab chiq!",
    emotion: 'explain',
    voice: 'gardener_s2',
  },
  3: {
    text: "Zo'r. Endi urug'ni tuvakka sudrab olib boramiz.",
    emotion: 'explain',
    voice: 'gardener_s3',
  },
  4: {
    text: "Endi gul o'sish tartibini to'g'ri joylashtiring: ekish, suv, quyosh, gul.",
    emotion: 'explain',
    voice: 'gardener_s4',
  },
  5: {
    text: "Agar quyosh bo'lmasa, gulimiz o'sarmidi?",
    emotion: 'thinking',
    voice: 'gardener_s5',
  },
};

function pointInElement(x: number, y: number, element: HTMLDivElement | null) {
  if (!element) {
    return false;
  }

  const rect = element.getBoundingClientRect();
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

export default function GardenerGame() {
  const { currentStage, advanceStage, setBotMessage, recordAttempt, setScreen } = useGameStore();
  const analytics = useGameSession('garden');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [shakeItem, setShakeItem] = useState<string | null>(null);
  const [wilted, setWilted] = useState(false);
  const [seedPlanted, setSeedPlanted] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState<DropTarget>(null);
  const [sequenceSlots, setSequenceSlots] = useState<Array<string | null>>([null, null, null, null]);
  const [reflectionAnswer, setReflectionAnswer] = useState<boolean | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const stageStartRef = useRef(Date.now());
  const stageAttemptsRef = useRef(0);
  const stageMistakesRef = useRef(0);
  const totalMistakesRef = useRef(0);
  const potRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    stageStartRef.current = Date.now();
    const stageMessage = messages[currentStage as GameStage];
    if (!stageMessage) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setBotMessage(stageMessage.text, stageMessage.emotion, stageMessage.voice);
    }, 500);

    return () => clearTimeout(timer);
  }, [currentStage, setBotMessage]);

  const selectedCount = selectedItems.length;
  const completedSequenceCount = sequenceSlots.filter(Boolean).length;
  const shuffledExploreItems = useMemo(() => shuffleArray(ITEMS), []);
  const shuffledSequenceSteps = useMemo(() => shuffleArray(SEQUENCE_STEPS), []);
  const availableSteps = useMemo(
    () => shuffledSequenceSteps.filter((step) => !sequenceSlots.includes(step.id)),
    [sequenceSlots, shuffledSequenceSteps],
  );

  const recordStageAttempt = (stage: GameStage, isError: boolean) => {
    stageAttemptsRef.current += 1;
    if (isError) {
      stageMistakesRef.current += 1;
      totalMistakesRef.current += 1;
    }
    recordAttempt('gardener', stage, isError, Date.now() - stageStartRef.current);
  };

  const finishCurrentStage = async () => {
    await analytics.recordStage(
      stageIdFromNumber(currentStage as GameStage),
      stageAttemptsRef.current,
      stageMistakesRef.current,
      Date.now() - stageStartRef.current,
    );
    stageAttemptsRef.current = 0;
    stageMistakesRef.current = 0;
    stageStartRef.current = Date.now();
  };

  const advanceWithAnalytics = async () => {
    await finishCurrentStage();
    advanceStage();
  };

  const handleExploreItem = (item: ExploreItem) => {
    recordStageAttempt(2, !item.correct);

    if (!item.correct) {
      playWrong();
      void analytics.recordEvent('explore', 'tool_select', item.id, false, {
        consequence: 'wilt',
      });
      setShakeItem(item.id);
      setWilted(true);
      const wrongKey =
        item.id === 'axe' ? 'gardener_pick_axe' :
        item.id === 'icecream' ? 'gardener_pick_icecream' :
        'gardener_pick_wrong';
      setBotMessage(item.msg ?? "Bu gul uchun to'g'ri emas.", 'sad', wrongKey);
      setTimeout(() => setShakeItem(null), 500);
      return;
    }

    if (selectedItems.includes(item.id)) {
      setBotMessage("Bu narsa allaqachon tanlangan. Yana boshqasini topaylik.", 'thinking', 'gardener_pick_already');
      return;
    }

    playCorrect();
    const nextSelected = [...selectedItems, item.id];
    setSelectedItems(nextSelected);
    setWilted(false);
    void analytics.recordEvent('explore', 'tool_select', item.id, true);

    if (nextSelected.length >= 3) {
      setBotMessage("Ajoyib. Endi urug'ni tuvakka ekamiz.", 'happy', 'gardener_pick_seed');
      setTimeout(() => {
        void advanceWithAnalytics();
      }, 1100);
      return;
    }

    // Generic "well done, keep going" — interpolated text, generic audio.
    setBotMessage(`Zo'r, ${item.name.toLowerCase()} kerak bo'ladi. Yana davom etamiz!`, 'happy', 'ui_well_done');
  };

  const onSeedDrag = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    setHoveredTarget(pointInElement(info.point.x, info.point.y, potRef.current) ? 'pot' : null);
  };

  const onSeedDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    setHoveredTarget(null);
    setDraggingId(null);

    const droppedInPot = pointInElement(info.point.x, info.point.y, potRef.current);
    if (!droppedInPot) {
      playWrong();
      setWilted(true);
      recordStageAttempt(3, true);
      void analytics.recordEvent('explain', 'drop', 'seed', false);
      setBotMessage("Urug' hali tuvakka tushmadi. Tuvakning ichiga olib boring.", 'sad', 'gardener_seed_pot');
      return;
    }

    playCorrect();
    recordStageAttempt(3, false);
    void analytics.recordEvent('explain', 'drop', 'seed', true);
    setSeedPlanted(true);
    setWilted(false);
    setBotMessage("Ajoyib. Urug' ekildi. Endi gul qanday o'sishini tartiblaymiz.", 'happy', 'gardener_seed_planted');
    setTimeout(() => {
      void advanceWithAnalytics();
    }, 900);
  };

  const findSequenceSlot = (x: number, y: number) =>
    slotRefs.current.findIndex((slot) => pointInElement(x, y, slot));

  const onSequenceDrag = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const slotIndex = findSequenceSlot(info.point.x, info.point.y);
    setHoveredTarget(slotIndex >= 0 ? slotIndex : null);
  };

  const onSequenceDragEnd = (pieceId: string) => (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    const slotIndex = findSequenceSlot(info.point.x, info.point.y);
    setHoveredTarget(null);
    setDraggingId(null);

    if (slotIndex < 0) {
      return;
    }

    const expectedPiece = SEQUENCE_STEPS[slotIndex]?.id;
    const slotAlreadyFilled = sequenceSlots[slotIndex] !== null;

    if (slotAlreadyFilled || expectedPiece !== pieceId) {
      playWrong();
      recordStageAttempt(4, true);
      void analytics.recordEvent('elaborate', 'sequence_place', pieceId, false);
      setSequenceSlots([null, null, null, null]);
      setWilted(true);
      setBotMessage("Tartib buzildi. Gul so'lib qoldi, qaytadan urinib ko'ramiz.", 'sad', 'gardener_step_wrong');
      return;
    }

    playCorrect();
    recordStageAttempt(4, false);
    void analytics.recordEvent('elaborate', 'sequence_place', pieceId, true, {
      slotIndex,
    });
    const nextSlots = [...sequenceSlots];
    nextSlots[slotIndex] = pieceId;
    setSequenceSlots(nextSlots);
    setWilted(false);
    setBotMessage("To'g'ri qadam. Gul asta-sekin kuchaymoqda.", 'happy', 'gardener_step_correct');

    if (nextSlots.every(Boolean)) {
      playSuccess();
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        void advanceWithAnalytics();
      }, 1400);
    }
  };

  const handleReflection = (answer: boolean) => {
    setReflectionAnswer(answer);
    recordStageAttempt(5, answer);
    void analytics.recordEvent('evaluate', 'reflection_answer', answer ? 'ha' : "yo'q", !answer);

    if (!answer) {
      playSuccess();
      void (async () => {
        await analytics.recordReflection(messages[5].text, "Yo'q", true);
        await finishCurrentStage();
        await analytics.finish(5, totalMistakesRef.current);
        setBotMessage("To'g'ri. Quyoshsiz gul o'sa olmaydi.", 'happy', 'gardener_reflection_correct');
        setTimeout(() => setScreen('STATISTICS'), 1500);
      })();
      return;
    }

    playWrong();
    setBotMessage("Qayta o'ylab ko'ring. Gulga yorug'lik ham kerak bo'ladi.", 'thinking', 'gardener_reflection_wrong');
  };

  return (
    <div className="screen-shell relative w-full overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: 'url(/assets/bg-garden.jpg)' }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/10 to-black/35" />
      </div>

      <StageIndicator />

      <button
        onClick={() => setScreen('GAME_SELECT')}
        className="fixed top-4 left-4 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-white/80 shadow-lg"
      >
        <svg className="h-5 w-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <div className="absolute inset-0 flex flex-col items-center px-4 pb-28 pt-20">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="game-panel w-full max-w-md rounded-[28px] p-5"
        >
          <p className="font-body text-sm font-bold text-gray-700">
            {currentStage === 1 && "Bo'sh tuvak Smart-botni kutyapti."}
            {currentStage === 2 && "Foydali narsalarni tanlab, gulga yordam bering."}
            {currentStage === 3 && "Urug'ni tuvak ichiga olib boring."}
            {currentStage === 4 && "To'g'ri tartib gulni yashnatadi."}
            {currentStage === 5 && "Endi xulosa qilamiz."}
          </p>
          <GardenScene
            activeStage={currentStage as GameStage}
            completedSteps={completedSequenceCount}
            hoveredTarget={hoveredTarget}
            potRef={potRef}
            seedPlanted={seedPlanted}
            selectedCount={selectedCount}
            wilted={wilted}
          />
        </motion.div>

        {currentStage === 1 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-auto">
            <HapticButton onClick={() => void advanceWithAnalytics()} variant="green" className="px-8 py-4 text-lg">
              Ha, yordam beraman!
            </HapticButton>
          </motion.div>
        )}

        {currentStage === 2 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-auto flex w-full max-w-md flex-col items-center gap-4"
          >
            <div className="flex flex-wrap justify-center gap-3">
              {shuffledExploreItems.map((item) => (
                <motion.button
                  key={item.id}
                  onClick={() => handleExploreItem(item)}
                  animate={shakeItem === item.id ? { x: [0, -8, 8, -6, 6, 0] } : {}}
                  transition={{ duration: 0.4 }}
                  className={`game-panel relative rounded-2xl p-3 transition-all ${
                    selectedItems.includes(item.id) ? 'bg-green-50 ring-4 ring-green-400' : ''
                  }`}
                  whileHover={{ scale: 1.04, y: -4 }}
                  whileTap={{ scale: 0.96 }}
                >
                  <img src={item.img} alt={item.name} className="h-16 w-16 object-contain" />
                  <p className="mt-1 text-center text-xs font-bold text-gray-700">{item.name}</p>
                  {selectedItems.includes(item.id) && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-green-500"
                    >
                      <svg className="h-4 w-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </motion.div>
                  )}
                </motion.button>
              ))}
            </div>
            <p className="text-sm font-bold text-white text-shadow">
              Topilgan foydali buyumlar: {selectedCount}/3
            </p>
          </motion.div>
        )}

        {currentStage === 3 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-auto flex w-full max-w-md flex-col items-center gap-4"
          >
            <div className="game-panel rounded-3xl px-4 py-3 text-center">
              <p className="text-sm font-bold text-gray-700">
                Urug'ni sudrab tuvak ichiga tushiring.
              </p>
            </div>
            <motion.div
              drag
              dragSnapToOrigin
              dragElastic={0.15}
              dragMomentum={false}
              onDragStart={() => setDraggingId('seed')}
              onDrag={onSeedDrag}
              onDragEnd={onSeedDragEnd}
              whileDrag={{ scale: 1.12, rotate: -6, zIndex: 30 }}
              className={`game-panel rounded-3xl p-4 ${draggingId === 'seed' ? 'shadow-2xl' : ''}`}
              style={{ touchAction: 'none' }}
            >
              <img src="/assets/seed.png" alt="Urug'" className="h-16 w-16 object-contain" draggable={false} />
              <p className="mt-2 text-center text-sm font-bold text-gray-700">Urug'</p>
            </motion.div>
          </motion.div>
        )}

        {currentStage === 4 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-auto flex w-full max-w-md flex-col gap-4"
          >
            <div className="game-panel rounded-[28px] p-4">
              <div className="grid grid-cols-4 gap-2">
                {SEQUENCE_STEPS.map((step, index) => (
                  <div
                    key={step.id}
                    ref={(node) => {
                      slotRefs.current[index] = node;
                    }}
                    className={`flex min-h-24 flex-col items-center justify-center rounded-2xl border-2 border-dashed px-2 py-3 transition-all ${
                      hoveredTarget === index
                        ? 'border-yellow-400 bg-yellow-50/90'
                        : sequenceSlots[index]
                          ? 'border-green-400 bg-green-50'
                          : 'border-gray-300 bg-white/60'
                    }`}
                  >
                    {sequenceSlots[index] ? (
                      <>
                        <img
                          src={SEQUENCE_STEPS.find((item) => item.id === sequenceSlots[index])?.img}
                          alt=""
                          className="h-10 w-10 object-contain"
                        />
                        <span className="mt-1 text-[10px] font-bold text-green-700">
                          {SEQUENCE_STEPS.find((item) => item.id === sequenceSlots[index])?.label}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-2xl font-black text-gray-300">{index + 1}</span>
                        <span className="mt-1 text-[10px] font-bold uppercase tracking-wide text-gray-400">
                          Qadam
                        </span>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              {availableSteps.map((step) => (
                <motion.div
                  key={step.id}
                  drag
                  dragSnapToOrigin
                  dragElastic={0.15}
                  dragMomentum={false}
                  onDragStart={() => setDraggingId(step.id)}
                  onDrag={onSequenceDrag}
                  onDragEnd={onSequenceDragEnd(step.id)}
                  whileDrag={{ scale: 1.08, rotate: step.id === 'sun' ? 8 : -5, zIndex: 30 }}
                  className={`game-panel rounded-2xl p-3 ${draggingId === step.id ? 'shadow-2xl' : ''}`}
                  style={{ touchAction: 'none' }}
                >
                  <img src={step.img} alt={step.label} className="h-14 w-14 object-contain" draggable={false} />
                  <p className="mt-1 text-center text-xs font-bold text-gray-700">{step.label}</p>
                </motion.div>
              ))}
            </div>

            <AnimatePresence>
              {showSuccess && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  className="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
                >
                  <div className="rounded-[28px] bg-white px-8 py-6 text-center shadow-2xl">
                    <div className="text-5xl">Gul ochildi!</div>
                    <p className="mt-3 font-heading text-2xl text-green-600">A'lo!</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {currentStage === 5 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-auto w-full max-w-md"
          >
            <div className="game-panel rounded-[28px] p-6 text-center">
              <img src="/assets/flower.png" alt="Gul" className="mx-auto h-32 w-32 object-contain" />
              <p className="mt-3 text-base font-bold text-gray-800">
                Agar quyosh bo'lmasa, gulimiz o'sarmidi?
              </p>
              <div className="mt-5 flex justify-center gap-4">
                <HapticButton
                  onClick={() => handleReflection(true)}
                  variant={reflectionAnswer === true ? 'red' : 'orange'}
                  className="px-6"
                >
                  Ha
                </HapticButton>
                <HapticButton
                  onClick={() => handleReflection(false)}
                  variant={reflectionAnswer === false ? 'green' : 'blue'}
                  className="px-6"
                >
                  Yo'q
                </HapticButton>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      <SmartBot />
    </div>
  );
}

function GardenScene({
  activeStage,
  completedSteps,
  hoveredTarget,
  potRef,
  seedPlanted,
  selectedCount,
  wilted,
}: {
  activeStage: GameStage;
  completedSteps: number;
  hoveredTarget: DropTarget;
  potRef: RefObject<HTMLDivElement | null>;
  seedPlanted: boolean;
  selectedCount: number;
  wilted: boolean;
}) {
  const showSprout = activeStage >= 4 && completedSteps >= 2;
  const showSun = (activeStage === 4 && completedSteps >= 3) || activeStage === 5;
  const showFlower = (activeStage === 4 && completedSteps >= 4) || activeStage === 5;
  const showSeed = seedPlanted || selectedCount >= 3 || completedSteps >= 1;

  return (
    <div className="relative mt-4 h-64 overflow-hidden rounded-[28px] bg-gradient-to-b from-sky-100 via-yellow-50 to-green-100">
      <motion.div
        animate={showSun ? { rotate: [0, 8, -8, 0] } : {}}
        transition={{ repeat: Infinity, duration: 4 }}
        className="absolute right-5 top-5 h-16 w-16 rounded-full bg-yellow-300 shadow-[0_0_30px_rgba(250,204,21,0.55)]"
      />

      <div className="absolute left-6 top-6 rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-green-700 shadow-sm">
        Tayyor buyumlar: {selectedCount}/3
      </div>

      <motion.div
        ref={potRef}
        animate={wilted ? { rotate: [0, -3, 3, 0] } : {}}
        transition={{ duration: 0.35 }}
        className={`absolute bottom-5 left-1/2 flex h-40 w-52 -translate-x-1/2 items-end justify-center rounded-[32px] border-2 border-transparent transition-all ${
          hoveredTarget === 'pot' ? 'scale-105 border-yellow-400 bg-yellow-50/60' : ''
        }`}
      >
        <img src="/assets/empty-pot.png" alt="Tuvak" className="h-40 w-40 object-contain" />

        {showSeed && (
          <motion.img
            src="/assets/seed.png"
            alt=""
            className="absolute bottom-[54px] h-7 w-7 object-contain"
            initial={{ scale: 0.7, opacity: 0.8 }}
            animate={{ scale: 1, opacity: 1 }}
          />
        )}

        {showSprout && !showFlower && (
          <motion.img
            src="/assets/sprout.png"
            alt=""
            className="absolute bottom-[58px] h-24 w-24 object-contain"
            initial={{ scale: 0.7, y: 8 }}
            animate={{ scale: 1, y: 0 }}
          />
        )}

        {showFlower && (
          <motion.img
            src="/assets/flower.png"
            alt=""
            className={`absolute bottom-[52px] h-28 w-28 object-contain ${wilted ? 'opacity-65' : ''}`}
            initial={{ scale: 0.7, rotate: -10 }}
            animate={wilted ? { rotate: 18, y: 6 } : { scale: 1, rotate: 0, y: 0 }}
            transition={{ type: 'spring', stiffness: 180, damping: 14 }}
          />
        )}
      </motion.div>

      {wilted && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-red-500/85 px-4 py-2 text-xs font-bold text-white shadow-lg"
        >
          Tartib buzilganda gul so'nadi
        </motion.div>
      )}
    </div>
  );
}

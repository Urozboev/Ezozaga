import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import StageIndicator from '../components/StageIndicator';
import HapticButton from '../components/HapticButton';
import SmartBot from '../components/SmartBot';
import { stageIdFromNumber, useGameSession } from '../hooks/useGameSession';
import { shuffleArray } from '../lib/utils';
import { playCorrect, playSuccess, playWrong } from '../lib/sfx';

type GameStage = 1 | 2 | 3 | 4 | 5;

interface WasteItem {
  id: string;
  name: string;
  img: string;
  type: 'glass' | 'paper' | 'plastic';
}

interface BinConfig {
  id: string;
  colorClass: string;
  img: string;
  accepts: WasteItem['type'];
  label: string;
}

const WASTE_ITEMS: WasteItem[] = [
  { id: 'g1', name: 'Shisha', img: '/assets/waste-glass.png', type: 'glass' },
  { id: 'p1', name: "Qog'oz", img: '/assets/waste-paper.png', type: 'paper' },
  { id: 'pl1', name: 'Plastik', img: '/assets/waste-plastic.png', type: 'plastic' },
  { id: 'g2', name: 'Shisha 2', img: '/assets/waste-glass.png', type: 'glass' },
  { id: 'p2', name: "Qog'oz 2", img: '/assets/waste-paper.png', type: 'paper' },
  { id: 'pl2', name: 'Plastik 2', img: '/assets/waste-plastic.png', type: 'plastic' },
  { id: 'g3', name: 'Shisha 3', img: '/assets/waste-glass.png', type: 'glass' },
  { id: 'p3', name: "Qog'oz 3", img: '/assets/waste-paper.png', type: 'paper' },
  { id: 'pl3', name: 'Plastik 3', img: '/assets/waste-plastic.png', type: 'plastic' },
];

const COLOR_BINS: BinConfig[] = [
  {
    id: 'blue',
    colorClass: 'bg-blue-50/90 ring-1 ring-blue-200',
    img: '/assets/bin-paper.png',
    accepts: 'paper',
    label: "Qog'oz"
  },
  {
    id: 'green',
    colorClass: 'bg-green-50/90 ring-1 ring-green-200',
    img: '/assets/bin-glass.png',
    accepts: 'glass',
    label: 'Shisha'
  },
  {
    id: 'yellow',
    colorClass: 'bg-yellow-50/90 ring-1 ring-yellow-200',
    img: '/assets/bin-plastic.png',
    accepts: 'plastic',
    label: 'Plastik'
  },
];

const PICTURE_BINS: BinConfig[] = [
  {
    id: 'blue',
    colorClass: 'bg-blue-50/90 ring-1 ring-blue-200',
    img: '/assets/bin-glass.png',
    accepts: 'glass',
    label: 'Shisha rasmi'
  },
  {
    id: 'green',
    colorClass: 'bg-green-50/90 ring-1 ring-green-200',
    img: '/assets/bin-paper.png',
    accepts: 'paper',
    label: "Qog'oz rasmi"
  },
  {
    id: 'yellow',
    colorClass: 'bg-yellow-50/90 ring-1 ring-yellow-200',
    img: '/assets/bin-plastic.png',
    accepts: 'plastic',
    label: 'Plastik rasmi'
  },
];

const messages: Record<GameStage, { text: string; emotion: 'sad' | 'happy' | 'explain' | 'thinking'; voice: string }> = {
  1: {
    text: "O'rmon ifloslanib ketibdi. Chiqindilarni tozalashga yordam berasanmi?",
    emotion: 'sad',
    voice: 'ecologist_s1',
  },
  2: {
    text: "Chiqindilarni qutilarga sudrang. Ko'k - qog'oz, yashil - shisha, sariq - plastik.",
    emotion: 'explain',
    voice: 'ecologist_s2',
  },
  3: {
    text: "To'g'ri saralangan plastik qayta ishlanib, yangi buyumlarga aylanadi.",
    emotion: 'happy',
    voice: 'ecologist_s3',
  },
  4: {
    text: "Endi rangga emas, qutidagi rasmga qarab saralang. Eski qoidani unuting.",
    emotion: 'thinking',
    voice: 'ecologist_s4',
  },
  5: {
    text: "Agar shishani yerga ko'msak, u urug'dek o'sib chiqadimi?",
    emotion: 'thinking',
    voice: 'ecologist_s5',
  },
};

function pointInRect(x: number, y: number, rect: DOMRect) {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

export default function EcologistGame() {
  const { currentStage, advanceStage, setBotMessage, recordAttempt, setScreen } = useGameStore();
  const analytics = useGameSession('ecology');
  const [bins, setBins] = useState<BinConfig[]>(COLOR_BINS);
  const [wasteItems, setWasteItems] = useState<WasteItem[]>(WASTE_ITEMS);
  const [sortedItems, setSortedItems] = useState<string[]>([]);
  const [hoveredBin, setHoveredBin] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [bouncingItem, setBouncingItem] = useState<string | null>(null);
  const [reflectionAnswer, setReflectionAnswer] = useState<boolean | null>(null);
  const stageStartRef = useRef(Date.now());
  const stageAttemptsRef = useRef(0);
  const stageMistakesRef = useRef(0);
  const totalMistakesRef = useRef(0);
  const binRefs = useRef<Record<string, HTMLDivElement | null>>({});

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

  useEffect(() => {
    if (currentStage === 2) {
      setBins(COLOR_BINS);
      setWasteItems(shuffleArray(WASTE_ITEMS));
      setSortedItems([]);
    }

    if (currentStage === 4) {
      setBins(PICTURE_BINS);
      setWasteItems(shuffleArray(WASTE_ITEMS));
      setSortedItems([]);
    }
  }, [currentStage]);

  const totalItems = WASTE_ITEMS.length;
  const cleanedCount = sortedItems.length;
  const cleanliness = useMemo(
    () => Math.round((cleanedCount / totalItems) * 100),
    [cleanedCount, totalItems],
  );

  const recordStageAttempt = (stage: GameStage, isError: boolean) => {
    stageAttemptsRef.current += 1;
    if (isError) {
      stageMistakesRef.current += 1;
      totalMistakesRef.current += 1;
    }
    recordAttempt('ecologist', stage, isError, Date.now() - stageStartRef.current);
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

  const findBinAtPoint = (x: number, y: number) => {
    for (const bin of bins) {
      const element = binRefs.current[bin.id];
      if (!element) {
        continue;
      }

      if (pointInRect(x, y, element.getBoundingClientRect())) {
        return bin.id;
      }
    }

    return null;
  };

  const handleSort = (item: WasteItem, binId: string) => {
    const selectedBin = bins.find((bin) => bin.id === binId);
    if (!selectedBin) {
      return;
    }

    const isCorrect = selectedBin.accepts === item.type;
    recordStageAttempt(currentStage as GameStage, !isCorrect);

    if (!isCorrect) {
      playWrong();
      void analytics.recordEvent(stageIdFromNumber(currentStage as GameStage), 'sort', item.id, false, {
        rule: currentStage === 4 ? 'picture' : 'color',
      });
      setBouncingItem(item.id);
      setBotMessage("Bu buyum boshqa qutiga tegishli. Rasmni va qoidani yana ko'rib chiqing.", 'sad', 'ecologist_wrong_bin');
      setTimeout(() => setBouncingItem(null), 500);
      return;
    }

    playCorrect();
    const nextSorted = [...sortedItems, item.id];
    setSortedItems(nextSorted);
    setWasteItems((current) => current.filter((entry) => entry.id !== item.id));
    void analytics.recordEvent(stageIdFromNumber(currentStage as GameStage), 'sort', item.id, true, {
      rule: currentStage === 4 ? 'picture' : 'color',
    });
    setBotMessage("Ajoyib. To'g'ri qutini topdingiz!", 'happy', 'ecologist_correct_bin');

    if (nextSorted.length < totalItems) {
      return;
    }

    playSuccess();
    setTimeout(() => {
      void advanceWithAnalytics();
    }, 900);
  };

  const onWasteDrag = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    setHoveredBin(findBinAtPoint(info.point.x, info.point.y));
  };

  const onWasteDragEnd = (item: WasteItem) => (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    const binId = findBinAtPoint(info.point.x, info.point.y);
    setHoveredBin(null);
    setDraggingId(null);

    if (!binId) {
      return;
    }

    handleSort(item, binId);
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
        setBotMessage("To'g'ri. Shisha o'simlik emas, u o'sib chiqmaydi.", 'happy', 'ecologist_reflection_correct');
        setTimeout(() => setScreen('STATISTICS'), 1500);
      })();
      return;
    }

    playWrong();
    setBotMessage("Qayta o'ylab ko'ring. Shisha yerga tushsa ham o'simlik bo'lib qolmaydi.", 'thinking', 'ecologist_reflection_wrong');
  };

  const helperLabel = currentStage === 4
    ? "Endi rasmlarga qarab saralang"
    : "Chiqindini qutiga sudrab tashlang";

  return (
    <div className="screen-shell relative w-full overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center transition-all duration-700"
        style={{
          backgroundImage: 'url(/assets/bg-forest.jpg)',
          filter: `brightness(${0.62 + (cleanliness / 100) * 0.38})`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-black/10 to-black/35" />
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

      {(currentStage === 2 || currentStage === 4) && (
        <div className="fixed left-1/2 top-16 z-40 -translate-x-1/2 rounded-full bg-white/85 px-4 py-1 shadow-lg backdrop-blur-sm">
          <span className="text-xs font-bold text-green-700">
            Tozalash: {cleanedCount}/{totalItems}
          </span>
        </div>
      )}

      <div className="absolute inset-0 flex flex-col items-center px-4 pb-28 pt-20">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="game-panel w-full max-w-md rounded-[28px] p-5"
        >
          <p className="font-body text-sm font-bold text-gray-700">
            {currentStage === 1 && "O'rmonning tozaligi hayvonlar uchun juda muhim."}
            {currentStage === 2 && "Rangli qutilar bo'yicha saralaymiz."}
            {currentStage === 3 && "To'g'ri saralash yangi foydali buyumlarga yo'l ochadi."}
            {currentStage === 4 && "Qoida o'zgardi: endi rasmlarga qaraymiz."}
            {currentStage === 5 && "Endi tabiat haqidagi xulosani topamiz."}
          </p>
          <ForestScene cleanLevel={cleanliness} currentStage={currentStage as GameStage} />
        </motion.div>

        {currentStage === 1 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-auto">
            <HapticButton onClick={() => void advanceWithAnalytics()} variant="green" className="px-8 py-4 text-lg">
              Tozalaymiz!
            </HapticButton>
          </motion.div>
        )}

        {(currentStage === 2 || currentStage === 4) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-auto flex w-full max-w-md flex-col gap-4"
          >
            {currentStage === 4 && (
              <div className="mx-auto rounded-2xl border-2 border-orange-300 bg-orange-100/90 px-4 py-2 text-center">
                <p className="text-xs font-bold text-orange-700">
                  Eslatma: bu safar rangi emas, qutidagi rasm muhim.
                </p>
              </div>
            )}

            <div className="flex justify-center gap-3">
              {bins.map((bin) => {
                const isHovered = hoveredBin === bin.id;
                return (
                  <motion.div
                    key={bin.id}
                    ref={(node) => {
                      binRefs.current[bin.id] = node;
                    }}
                    animate={isHovered ? { y: -6 } : { y: 0 }}
                    className={`flex flex-col items-center rounded-3xl p-2 transition-all ${
                      isHovered ? 'scale-105 ring-4 ring-blue-400' : ''
                    } ${bin.colorClass}`}
                  >
                    <img src={bin.img} alt={bin.label} className="h-24 w-16 object-contain" />
                    <span className="mt-1 text-[10px] font-bold text-gray-700">{bin.label}</span>
                  </motion.div>
                );
              })}
            </div>

            <div className="game-panel rounded-[28px] p-4">
              <div className="flex max-h-60 flex-wrap justify-center gap-2 overflow-y-auto">
                <AnimatePresence>
                  {wasteItems.map((item) => (
                    <motion.div
                      key={item.id}
                      layout
                      drag
                      dragSnapToOrigin
                      dragElastic={0.2}
                      dragMomentum={false}
                      onDragStart={() => setDraggingId(item.id)}
                      onDrag={onWasteDrag}
                      onDragEnd={onWasteDragEnd(item)}
                      whileDrag={{ scale: 1.12, rotate: 4, zIndex: 40 }}
                      animate={bouncingItem === item.id ? { x: [0, -14, 14, -10, 10, 0] } : {}}
                      exit={{ scale: 0, opacity: 0 }}
                      className={`rounded-2xl bg-white p-3 shadow-md ${
                        draggingId === item.id ? 'shadow-2xl' : ''
                      }`}
                      style={{ touchAction: 'none' }}
                    >
                      <img src={item.img} alt={item.name} className="h-12 w-12 object-contain" draggable={false} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>

            <p className="text-center text-xs font-bold text-white text-shadow">
              {helperLabel}
            </p>
          </motion.div>
        )}

        {currentStage === 3 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-auto w-full max-w-md"
          >
            <div className="game-panel rounded-[28px] p-6 text-center">
              <div className="flex items-center justify-center gap-4">
                <motion.img
                  src="/assets/waste-plastic.png"
                  alt="Plastik"
                  className="h-16 w-16 object-contain"
                  animate={{ y: [0, -4, 0] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                />
                <span className="text-2xl font-black text-gray-400">→</span>
                <motion.img
                  src="/assets/bin-plastic.png"
                  alt="Plastik qutisi"
                  className="h-20 w-16 object-contain"
                  animate={{ y: [0, 4, 0] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                />
              </div>
              <p className="mt-4 text-sm font-bold text-gray-800">
                Plastik qayta ishlansa, undan yangi o'yinchoq yoki foydali buyumlar tayyorlash mumkin.
              </p>
              <HapticButton onClick={() => void advanceWithAnalytics()} variant="green" className="mt-5 px-8">
                Davom etish
              </HapticButton>
            </div>
          </motion.div>
        )}

        {currentStage === 5 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-auto w-full max-w-md"
          >
            <div className="game-panel rounded-[28px] p-6 text-center">
              <img src="/assets/smart-bot-happy.png" alt="Smart-bot" className="mx-auto h-28 w-28 object-contain" />
              <p className="mt-3 text-base font-bold text-gray-800">
                Agar shishani yerga ko'msak, u urug'dek o'sib chiqadimi?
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

function ForestScene({ cleanLevel, currentStage }: { cleanLevel: number; currentStage: GameStage }) {
  const sceneIsClean = cleanLevel >= 60 || currentStage === 3 || currentStage === 5;

  return (
    <div className="relative mt-4 h-64 overflow-hidden rounded-[28px]">
      <img
        src="/assets/bg-forest.jpg"
        alt="O'rmon manzarasi"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/5 to-black/30" />

      {!sceneIsClean && (
        <>
          <img
            src="/assets/waste-paper.png"
            alt="Qog'oz chiqindi"
            className="absolute bottom-14 left-10 h-12 w-12 object-contain rotate-[-8deg]"
          />
          <img
            src="/assets/waste-plastic.png"
            alt="Plastik chiqindi"
            className="absolute bottom-12 left-1/2 h-12 w-12 -translate-x-1/2 object-contain rotate-[10deg]"
          />
          <img
            src="/assets/waste-glass.png"
            alt="Shisha chiqindi"
            className="absolute bottom-14 right-10 h-12 w-12 object-contain rotate-[8deg]"
          />
          <img
            src="/assets/smart-bot-sad.png"
            alt="Xafa Smart-bot"
            className="absolute left-1/2 top-6 h-24 w-24 -translate-x-1/2 object-contain"
          />
        </>
      )}

      {sceneIsClean && (
        <>
          <img
            src="/assets/smart-bot-happy.png"
            alt="Xursand Smart-bot"
            className="absolute left-1/2 top-6 h-24 w-24 -translate-x-1/2 object-contain"
          />
          <img
            src="/assets/bin-paper.png"
            alt="Qog'oz qutisi"
            className="absolute bottom-14 left-8 h-16 w-12 object-contain"
          />
          <img
            src="/assets/bin-glass.png"
            alt="Shisha qutisi"
            className="absolute bottom-14 right-8 h-16 w-12 object-contain"
          />
          <img
            src="/assets/bin-plastic.png"
            alt="Plastik qutisi"
            className="absolute bottom-12 left-1/2 h-16 w-12 -translate-x-1/2 object-contain"
          />
        </>
      )}

      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-green-700 shadow-sm">
        <span>Tozalik</span>
        <div className="h-2 w-28 overflow-hidden rounded-full bg-green-100">
          <motion.div
            className="h-full rounded-full bg-green-500"
            initial={{ width: 0 }}
            animate={{ width: `${cleanLevel}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>
      </div>
    </div>
  );
}

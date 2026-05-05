import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { motion, type PanInfo } from 'framer-motion';
import { useGameStore } from '../store/gameStore';
import StageIndicator from '../components/StageIndicator';
import HapticButton from '../components/HapticButton';
import SmartBot from '../components/SmartBot';
import { stageIdFromNumber, useGameSession } from '../hooks/useGameSession';
import { shuffleArray } from '../lib/utils';
import { playCorrect, playSuccess, playWrong } from '../lib/sfx';

type GameStage = 1 | 2 | 3 | 4 | 5;
type DropTarget = 'river' | number | null;

interface ShapeCard {
  id: string;
  name: string;
  img: string;
  stable: boolean;
  msg?: string;
  imgClassName?: string;
}

interface BridgePiece {
  id: string;
  name: string;
  img: string;
}

const SHAPES: ShapeCard[] = [
  { id: 'square', name: 'Kvadrat', img: '/assets/block-square.png', stable: true },
  {
    id: 'rectangle',
    name: "To'rtburchak",
    img: '/assets/bridge-plank.png',
    stable: true,
    imgClassName: 'h-12 w-20 object-contain'
  },
  { id: 'triangle', name: 'Uchburchak', img: '/assets/block-triangle.png', stable: true },
  {
    id: 'circle',
    name: 'Doira',
    img: '/assets/block-circle.png',
    stable: false,
    msg: "Doira dumalab ketadi, u ko'prikka tayanch bo'la olmaydi."
  },
];

const BRIDGE_PIECES: BridgePiece[] = [
  { id: 'pillar', name: 'Ustun', img: '/assets/bridge-pillar.png' },
  { id: 'plank', name: "Yo'l", img: '/assets/bridge-plank.png' },
  { id: 'railing', name: "To'siq", img: '/assets/bridge-railing.png' },
];

const messages: Record<GameStage, { text: string; emotion: 'sad' | 'happy' | 'explain' | 'thinking'; voice: string }> = {
  1: {
    text: "Ko'prik buzilib qolibdi. Smart-botni do'stlari yoniga o'tkazishga yordam berasanmi?",
    emotion: 'sad',
    voice: 'engineer_s1',
  },
  2: {
    text: "Bloklarni daryoga tushirib ko'ring. Qaysi shakllar mustahkam turadi?",
    emotion: 'explain',
    voice: 'engineer_s2',
  },
  3: {
    text: "Tekis qirrali shakllar ko'prikka tayanch bo'ladi. Endi yana bir barqaror blok qo'shing.",
    emotion: 'explain',
    voice: 'engineer_s3',
  },
  4: {
    text: "Ko'prik qurish tartibini toping: avval ustun, keyin yo'l, oxirida to'siq.",
    emotion: 'thinking',
    voice: 'engineer_s4',
  },
  5: {
    text: "Agar ko'prik qog'ozdan qurilsa, Smart-botni ko'tara oladimi?",
    emotion: 'thinking',
    voice: 'engineer_s5',
  },
};

function pointInElement(x: number, y: number, element: HTMLDivElement | null) {
  if (!element) {
    return false;
  }

  const rect = element.getBoundingClientRect();
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

export default function EngineerGame() {
  const { currentStage, advanceStage, setBotMessage, recordAttempt, setScreen } = useGameStore();
  const analytics = useGameSession('bridge');
  const [stableShapes, setStableShapes] = useState<string[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState<DropTarget>(null);
  const [bridgeCollapsed, setBridgeCollapsed] = useState(false);
  const [bridgeSlots, setBridgeSlots] = useState<Array<string | null>>([null, null, null]);
  const [botWalking, setBotWalking] = useState(false);
  const [reflectionAnswer, setReflectionAnswer] = useState<boolean | null>(null);
  const stageStartRef = useRef(Date.now());
  const stageAttemptsRef = useRef(0);
  const stageMistakesRef = useRef(0);
  const totalMistakesRef = useRef(0);
  const riverRef = useRef<HTMLDivElement | null>(null);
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

  const shuffledShapes = useMemo(() => shuffleArray(SHAPES), []);
  const shuffledBridgePieces = useMemo(() => shuffleArray(BRIDGE_PIECES), []);
  const availableBridgePieces = useMemo(
    () => shuffledBridgePieces.filter((piece) => !bridgeSlots.includes(piece.id)),
    [bridgeSlots, shuffledBridgePieces],
  );

  const recordStageAttempt = (stage: GameStage, isError: boolean) => {
    stageAttemptsRef.current += 1;
    if (isError) {
      stageMistakesRef.current += 1;
      totalMistakesRef.current += 1;
    }
    recordAttempt('engineer', stage, isError, Date.now() - stageStartRef.current);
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

  const handleShapeDrop = (shape: ShapeCard) => (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    setHoveredTarget(null);
    setDraggingId(null);

    if (!pointInElement(info.point.x, info.point.y, riverRef.current)) {
      return;
    }

    if (!shape.stable) {
      recordStageAttempt(currentStage as GameStage, true);
      void analytics.recordEvent(stageIdFromNumber(currentStage as GameStage), 'shape_drop', shape.id, false, {
        consequence: 'collapse',
      });
      playWrong();
      setBridgeCollapsed(true);
      setBotMessage(shape.msg ?? "Bu shakl mos emas.", 'sad', 'engineer_shape_wrong');
      setTimeout(() => setBridgeCollapsed(false), 900);
      return;
    }

    if (stableShapes.includes(shape.id)) {
      setBotMessage("Bu tayanch allaqachon qo'yilgan.", 'thinking', 'engineer_shape_taken');
      return;
    }

    playCorrect();
    recordStageAttempt(currentStage as GameStage, false);
    void analytics.recordEvent(stageIdFromNumber(currentStage as GameStage), 'shape_drop', shape.id, true);
    const nextStable = [...stableShapes, shape.id];
    setStableShapes(nextStable);
    setBridgeCollapsed(false);
    setBotMessage("Ajoyib. Bu shakl ko'prikni ushlab turadi.", 'happy', 'engineer_shape_correct');

    if (currentStage === 2 && nextStable.length >= 2) {
      setTimeout(() => {
        void advanceWithAnalytics();
      }, 1000);
      return;
    }

    if (currentStage === 3 && nextStable.length >= 3) {
      setTimeout(() => {
        void advanceWithAnalytics();
      }, 1000);
    }
  };

  const onShapeDrag = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    setHoveredTarget(pointInElement(info.point.x, info.point.y, riverRef.current) ? 'river' : null);
  };

  const findBridgeSlot = (x: number, y: number) =>
    slotRefs.current.findIndex((slot) => pointInElement(x, y, slot));

  const onBridgePieceDrag = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const slotIndex = findBridgeSlot(info.point.x, info.point.y);
    setHoveredTarget(slotIndex >= 0 ? slotIndex : null);
  };

  const onBridgePieceDrop = (pieceId: string) => (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    const slotIndex = findBridgeSlot(info.point.x, info.point.y);
    setHoveredTarget(null);
    setDraggingId(null);

    if (slotIndex < 0) {
      return;
    }

    const expectedPiece = BRIDGE_PIECES[slotIndex]?.id;
    const slotAlreadyFilled = bridgeSlots[slotIndex] !== null;

    if (slotAlreadyFilled || expectedPiece !== pieceId) {
      playWrong();
      recordStageAttempt(4, true);
      void analytics.recordEvent('elaborate', 'sequence_place', pieceId, false, {
        consequence: 'collapse',
      });
      setBridgeSlots([null, null, null]);
      setBridgeCollapsed(true);
      setBotMessage("Tartib buzildi. Ko'prik qulab tushdi, yana boshidan quramiz.", 'sad', 'engineer_step_wrong');
      setTimeout(() => setBridgeCollapsed(false), 1000);
      return;
    }

    playCorrect();
    recordStageAttempt(4, false);
    void analytics.recordEvent('elaborate', 'sequence_place', pieceId, true, {
      slotIndex,
    });
    const nextSlots = [...bridgeSlots];
    nextSlots[slotIndex] = pieceId;
    setBridgeSlots(nextSlots);
    setBridgeCollapsed(false);
    setBotMessage("To'g'ri. Ko'prik bosqichma-bosqich mustahkamlanmoqda.", 'happy', 'engineer_step_correct');

    if (nextSlots.every(Boolean)) {
      playSuccess();
      setBotWalking(true);
      setTimeout(() => {
        setBotWalking(false);
        void advanceWithAnalytics();
      }, 2200);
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
        setBotMessage("To'g'ri. Qog'oz ko'prik og'irlikni ko'tara olmaydi.", 'happy', 'engineer_reflection_correct');
        setTimeout(() => setScreen('STATISTICS'), 1500);
      })();
      return;
    }

    playWrong();
    setBotMessage("Qayta o'ylab ko'ring. Ko'prikka mustahkam material kerak bo'ladi.", 'thinking', 'engineer_reflection_wrong');
  };

  return (
    <div className="screen-shell relative w-full overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: 'url(/assets/bg-river.jpg)' }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/5 to-black/30" />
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
            {currentStage === 1 && "Daryoning narigi tomonida do'stlar kutyapti."}
            {currentStage === 2 && 'Mustahkam tayanchlarni topamiz.'}
            {currentStage === 3 && "Yana bir tayanch qo'shib, ko'prikni barqaror qilamiz."}
            {currentStage === 4 && "Qurilish tartibi ko'prikni saqlab qoladi."}
            {currentStage === 5 && 'Endi material haqida o\'ylab ko\'ramiz.'}
          </p>
          <BridgeScene
            activeStage={currentStage as GameStage}
            botWalking={botWalking}
            bridgeCollapsed={bridgeCollapsed}
            bridgeSlots={bridgeSlots}
            hoveredTarget={hoveredTarget}
            riverRef={riverRef}
            stableShapeIds={stableShapes}
          />
        </motion.div>

        {currentStage === 1 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-auto">
            <HapticButton onClick={() => void advanceWithAnalytics()} variant="purple" className="px-8 py-4 text-lg">
              Yordam beraman!
            </HapticButton>
          </motion.div>
        )}

        {(currentStage === 2 || currentStage === 3) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-auto flex w-full max-w-md flex-col items-center gap-4"
          >
            {currentStage === 3 && (
              <div className="game-panel rounded-3xl px-4 py-3 text-center">
                <p className="text-sm font-bold text-gray-700">
                  Tekis qirrali shakllar bir-biriga jips turadi. Yana bitta tayanch qo'shing.
                </p>
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3">
              {shuffledShapes.map((shape) => {
                const isLocked = shape.stable && stableShapes.includes(shape.id);
                return (
                  <motion.div
                    key={shape.id}
                    drag={!isLocked}
                    dragSnapToOrigin
                    dragElastic={0.15}
                    dragMomentum={false}
                    onDragStart={() => setDraggingId(shape.id)}
                    onDrag={onShapeDrag}
                    onDragEnd={handleShapeDrop(shape)}
                    whileDrag={{ scale: 1.08, rotate: shape.id === 'circle' ? 10 : -6, zIndex: 30 }}
                    className={`game-panel rounded-2xl p-3 ${
                      isLocked ? 'opacity-50 ring-4 ring-green-400' : draggingId === shape.id ? 'shadow-2xl' : ''
                    }`}
                    style={{ touchAction: 'none' }}
                  >
                    <img
                      src={shape.img}
                      alt={shape.name}
                      className={shape.imgClassName ?? 'h-16 w-16 object-contain'}
                      draggable={false}
                    />
                    <p className="mt-2 text-center text-xs font-bold text-gray-700">{shape.name}</p>
                  </motion.div>
                );
              })}
            </div>

            <p className="text-sm font-bold text-white text-shadow">
              Topilgan tayanchlar: {stableShapes.length}/3
            </p>
          </motion.div>
        )}

        {currentStage === 4 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-auto flex w-full max-w-md flex-col gap-4"
          >
            <div className="game-panel rounded-[28px] p-4">
              <div className="grid grid-cols-3 gap-3">
                {BRIDGE_PIECES.map((piece, index) => (
                  <div
                    key={piece.id}
                    ref={(node) => {
                      slotRefs.current[index] = node;
                    }}
                    className={`flex min-h-24 flex-col items-center justify-center rounded-2xl border-2 border-dashed px-2 py-3 transition-all ${
                      hoveredTarget === index
                        ? 'border-blue-400 bg-blue-50'
                        : bridgeSlots[index]
                          ? 'border-green-400 bg-green-50'
                          : 'border-gray-300 bg-white/60'
                    }`}
                  >
                    {bridgeSlots[index] ? (
                      <>
                        <img
                          src={BRIDGE_PIECES.find((item) => item.id === bridgeSlots[index])?.img}
                          alt=""
                          className="h-12 w-16 object-contain"
                        />
                        <span className="mt-1 text-[10px] font-bold text-green-700">
                          {BRIDGE_PIECES.find((item) => item.id === bridgeSlots[index])?.name}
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

            <div className="flex justify-center gap-3">
              {availableBridgePieces.map((piece) => (
                <motion.div
                  key={piece.id}
                  drag
                  dragSnapToOrigin
                  dragElastic={0.15}
                  dragMomentum={false}
                  onDragStart={() => setDraggingId(piece.id)}
                  onDrag={onBridgePieceDrag}
                  onDragEnd={onBridgePieceDrop(piece.id)}
                  whileDrag={{ scale: 1.08, rotate: -5, zIndex: 30 }}
                  className={`game-panel rounded-2xl p-3 ${draggingId === piece.id ? 'shadow-2xl' : ''}`}
                  style={{ touchAction: 'none' }}
                >
                  <img src={piece.img} alt={piece.name} className="h-14 w-14 object-contain" draggable={false} />
                  <p className="mt-1 text-center text-xs font-bold text-gray-700">{piece.name}</p>
                </motion.div>
              ))}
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
              <img src="/assets/card-bridge.png" alt="Ko'prik" className="mx-auto h-32 w-32 object-contain" />
              <p className="mt-3 text-base font-bold text-gray-800">
                Agar ko'prik qog'ozdan qurilsa, u Smart-botni ko'tara oladimi?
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

function BridgeScene({
  activeStage,
  botWalking,
  bridgeCollapsed,
  bridgeSlots,
  hoveredTarget,
  riverRef,
  stableShapeIds,
}: {
  activeStage: GameStage;
  botWalking: boolean;
  bridgeCollapsed: boolean;
  bridgeSlots: Array<string | null>;
  hoveredTarget: DropTarget;
  riverRef: RefObject<HTMLDivElement | null>;
  stableShapeIds: string[];
}) {
  const stableShapes = stableShapeIds
    .map((shapeId) => SHAPES.find((shape) => shape.id === shapeId))
    .filter((shape): shape is ShapeCard => Boolean(shape));

  return (
    <div className="relative mt-4 h-64 overflow-hidden rounded-[28px]">
      <img
        src="/assets/bg-river.jpg"
        alt="Daryo manzarasi"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/0 to-black/25" />

      <div
        ref={riverRef}
        className={`absolute left-[19%] top-28 h-20 w-[62%] rounded-3xl border-2 border-dashed transition-all ${
          hoveredTarget === 'river'
            ? 'border-blue-400 bg-blue-200/60'
            : 'border-transparent bg-transparent'
        }`}
      />

      {activeStage < 4 && stableShapes.map((shape, index) => (
        <motion.img
          key={shape.id}
          src={shape.img}
          alt={shape.name}
          className={shape.imgClassName ?? 'h-14 w-14 object-contain'}
          initial={{ y: -18, opacity: 0 }}
          animate={{
            x: [-2, 2, -2],
            y: 0,
            opacity: 1,
          }}
          transition={{
            x: { repeat: Infinity, duration: 2.8, delay: index * 0.2 },
            y: { duration: 0.35 },
            opacity: { duration: 0.35 },
          }}
          style={{
            left: `${30 + index * 16}%`,
            position: 'absolute',
            top: index === 1 ? '6.05rem' : '5.9rem',
          }}
        />
      ))}

      {activeStage >= 4 && bridgeSlots.map((pieceId, index) => {
        const piece = BRIDGE_PIECES.find((item) => item.id === pieceId);
        if (!piece) {
          return null;
        }

        return (
          <motion.img
            key={`${pieceId}-${index}`}
            src={piece.img}
            alt={piece.name}
            className="absolute h-16 w-16 object-contain"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={bridgeCollapsed ? { y: [0, 28], opacity: [1, 0.2], rotate: [0, 10] } : { scale: 1, opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: bridgeCollapsed ? 0.45 : 0.3 }}
            style={{
              left: `${29 + index * 15}%`,
              top: index === 0 ? '5.2rem' : index === 1 ? '4.85rem' : '4.6rem',
            }}
          />
        );
      })}

      <img
        src="/assets/smart-bot-happy.png"
        alt="Smart-bot"
        className="absolute bottom-8 left-4 h-16 w-16 object-contain"
      />
      <img
        src="/assets/robot-friends.png"
        alt="Do'stlar"
        className="absolute right-3 top-16 h-20 w-24 object-contain"
      />

      {botWalking && (
        <motion.img
          src="/assets/smart-bot-happy.png"
          alt="Yurayotgan Smart-bot"
          className="absolute bottom-14 h-12 w-12 object-contain"
          initial={{ x: 44 }}
          animate={{ x: 228 }}
          transition={{ duration: 2, ease: 'easeInOut' }}
        />
      )}

      {bridgeCollapsed && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 flex items-center justify-center bg-red-500/20"
        >
          <div className="rounded-full bg-red-500/90 px-4 py-2 text-sm font-bold text-white shadow-lg">
            Ko'prik qulab tushdi
          </div>
        </motion.div>
      )}
    </div>
  );
}

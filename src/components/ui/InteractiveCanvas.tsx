import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowDownRight,
  ArrowUpRight,
  CandlestickChart,
  CheckCircle2,
  Layers,
  Minus,
  Pause,
  Play,
  RotateCcw,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatINR } from '../../lib/utils.ts';

export type InteractiveConcept = 'candlestick' | 'bid-ask' | 'compounding';

export interface InteractiveCanvasProps {
  concept?: InteractiveConcept;
  frame?: number; // optional controlled 0..100 frame from SeekhoAcademyView; falls back to built-in player when omitted
  mode?: 'guided' | 'explore';
  onConceptChange?: (concept: InteractiveConcept) => void;
  showConceptTabs?: boolean;
}

const CONCEPT_META: Array<{
  id: InteractiveConcept;
  label: string;
  shortDesc: string;
  icon: typeof CandlestickChart;
}> = [
  {
    id: 'candlestick',
    label: 'Hammer & Candlestick Formation',
    shortDesc: '4-phase Hammer formation, demand rejection & OHLC anatomy',
    icon: CandlestickChart,
  },
  {
    id: 'bid-ask',
    label: 'Bid-Ask Spread',
    shortDesc: 'Order book depth, liquidity & slippage',
    icon: Layers,
  },
  {
    id: 'compounding',
    label: 'Compounding Interest',
    shortDesc: 'Exponential SIP/Lump Sum growth & inflation',
    icon: TrendingUp,
  },
];

// ============================================================================
// 1. HAMMER & CANDLESTICK FORMATION MODULE
// ============================================================================

interface CandlePreset {
  id: string;
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  priorCandles: Array<{ o: number; h: number; l: number; c: number; label: string }>;
  confirmCandle: { o: number; h: number; l: number; c: number };
  ticks: number[];
  supportLevel: number;
  takeaway: string;
}

const CANDLE_PRESETS: CandlePreset[] = [
  {
    id: 'hammer',
    label: 'Hammer (Bullish)',
    open: 2460,
    high: 2470,
    low: 2402,
    close: 2468,
    priorCandles: [
      { o: 2494, h: 2498, l: 2472, c: 2475, label: 'Day -2' },
      { o: 2475, h: 2478, l: 2456, c: 2460, label: 'Day -1' },
    ],
    confirmCandle: { o: 2470, h: 2496, l: 2466, c: 2492 },
    ticks: [2460, 2448, 2430, 2414, 2402, 2412, 2426, 2440, 2454, 2464, 2470, 2468],
    supportLevel: 2404,
    takeaway:
      'After a 2-session sell-off, bears drove price down to ₹2,402 support before institutional buyers aggressively swept offers back to ₹2,468 — forging a ≥2× lower shadow that signals reversal.',
  },
  {
    id: 'bullish-marubozu',
    label: 'Bullish Marubozu',
    open: 2418,
    high: 2486,
    low: 2416,
    close: 2484,
    priorCandles: [
      { o: 2434, h: 2440, l: 2418, c: 2422, label: 'Day -2' },
      { o: 2422, h: 2428, l: 2412, c: 2418, label: 'Day -1' },
    ],
    confirmCandle: { o: 2484, h: 2498, l: 2480, c: 2495 },
    ticks: [2418, 2416, 2425, 2434, 2441, 2450, 2459, 2466, 2472, 2479, 2486, 2484],
    supportLevel: 2416,
    takeaway:
      'Open sits near the session Low and Close near the High — zero hesitation from buyers across the entire interval.',
  },
  {
    id: 'shooting-star',
    label: 'Shooting Star',
    open: 2428,
    high: 2494,
    low: 2422,
    close: 2425,
    priorCandles: [
      { o: 2402, h: 2422, l: 2398, c: 2418, label: 'Day -2' },
      { o: 2418, h: 2436, l: 2415, c: 2430, label: 'Day -1' },
    ],
    confirmCandle: { o: 2424, h: 2428, l: 2400, c: 2404 },
    ticks: [2428, 2444, 2466, 2486, 2494, 2478, 2460, 2445, 2435, 2428, 2422, 2425],
    supportLevel: 2492,
    takeaway:
      'Inverse of the Hammer at resistance: breakout buyers were rejected hard at ₹2,494, leaving a tall upper supply shadow.',
  },
  {
    id: 'doji',
    label: 'Equilibrium Doji',
    open: 2450,
    high: 2482,
    low: 2418,
    close: 2451,
    priorCandles: [
      { o: 2476, h: 2480, l: 2458, c: 2462, label: 'Day -2' },
      { o: 2462, h: 2466, l: 2446, c: 2450, label: 'Day -1' },
    ],
    confirmCandle: { o: 2452, h: 2476, l: 2448, c: 2472 },
    ticks: [2450, 2466, 2482, 2468, 2452, 2436, 2418, 2430, 2444, 2458, 2448, 2451],
    supportLevel: 2418,
    takeaway:
      'Wide swings in both directions finished right where the candle opened — a stalemate waiting for next-candle confirmation.',
  },
];

const HAMMER_PHASES = [
  { id: 0, label: '1. Downtrend', targetFrame: 14, desc: 'Prior red candles establish bearish pressure into a key support zone.' },
  { id: 1, label: '2. Sell-Off Low', targetFrame: 42, desc: 'Panic selling pushes price sharply below Open to the ₹2,402 intraday low.' },
  { id: 2, label: '3. Demand Wick', targetFrame: 76, desc: 'Institutional bids absorb supply and rally price back above Open, forging a long lower shadow.' },
  { id: 3, label: '4. Confirmation', targetFrame: 96, desc: 'Follow-through green candle breaks above the Hammer high, confirming reversal.' },
] as const;

function buildCustomTicks(open: number, high: number, low: number, close: number): number[] {
  const bull = close >= open;
  const firstExtreme = bull ? low : high;
  const secondExtreme = bull ? high : low;
  return [
    open,
    open + (firstExtreme - open) * 0.45,
    open + (firstExtreme - open) * 0.8,
    firstExtreme,
    firstExtreme + (secondExtreme - firstExtreme) * 0.28,
    firstExtreme + (secondExtreme - firstExtreme) * 0.52,
    (open + close) / 2,
    firstExtreme + (secondExtreme - firstExtreme) * 0.8,
    secondExtreme,
    secondExtreme + (close - secondExtreme) * 0.55,
    close,
  ];
}

interface LiveTickEntry {
  id: number;
  timeLabel: string;
  price: number;
  delta: number;
  volume: number;
}

function HammerCandlestickCanvas({
  frame,
  mode,
  onJumpFrame,
}: {
  frame: number;
  mode: 'guided' | 'explore';
  onJumpFrame?: (nextFrame: number) => void;
}) {
  const prefersReduced = useReducedMotion();
  const [presetId, setPresetId] = useState<string>('hammer');
  const [customActive, setCustomActive] = useState(false);
  const [manualFrameOverride, setManualFrameOverride] = useState<number | null>(null);
  const [liveTickMode, setLiveTickMode] = useState<boolean>(false);
  const [liveStream, setLiveStream] = useState<LiveTickEntry[]>([]);

  const activePreset = useMemo(
    () => CANDLE_PRESETS.find((p) => p.id === presetId) ?? CANDLE_PRESETS[0],
    [presetId]
  );

  const [openVal, setOpenVal] = useState(activePreset.open);
  const [highVal, setHighVal] = useState(activePreset.high);
  const [lowVal, setLowVal] = useState(activePreset.low);
  const [closeVal, setCloseVal] = useState(activePreset.close);

  useEffect(() => {
    setOpenVal(activePreset.open);
    setHighVal(activePreset.high);
    setLowVal(activePreset.low);
    setCloseVal(activePreset.close);
    setCustomActive(false);
    setManualFrameOverride(null);
    setLiveStream([
      {
        id: 1,
        timeLabel: '09:15:00',
        price: activePreset.open,
        delta: 0,
        volume: 1200,
      },
    ]);
  }, [activePreset]);

  useEffect(() => {
    setManualFrameOverride(null);
  }, [frame]);

  // Real-time simulated price tick feed engine when liveTickMode is active
  useEffect(() => {
    if (!liveTickMode) return;
    const id = window.setInterval(() => {
      setLiveStream((prev) => {
        const last = prev[prev.length - 1] ?? {
          id: 1,
          timeLabel: '09:15:00',
          price: activePreset.open,
          delta: 0,
          volume: 1200,
        };
        const stepIdx = prev.length;
        // Guided drift toward the selected pattern's signature shape while staying organic
        const targetIdx = Math.min(activePreset.ticks.length - 1, Math.floor(stepIdx / 2));
        const targetPrice = activePreset.ticks[targetIdx] ?? activePreset.close;
        const pull = (targetPrice - last.price) * 0.42;
        const microOsc = Math.sin(stepIdx * 1.9) * 3.8 + Math.cos(stepIdx * 0.85) * 2.1;
        const nextPrice = Math.max(2395, Math.min(2500, Number((last.price + pull + microOsc).toFixed(1))));
        const delta = Number((nextPrice - last.price).toFixed(1));
        const secs = (stepIdx * 5) % 60;
        const mins = 15 + Math.floor((stepIdx * 5) / 60);
        const timeLabel = `09:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        const vol = Math.round(900 + Math.abs(delta) * 420 + ((stepIdx * 317) % 1400));
        const nextEntry: LiveTickEntry = {
          id: Date.now() + stepIdx,
          timeLabel,
          price: nextPrice,
          delta,
          volume: vol,
        };
        const combined = [...prev, nextEntry];
        return combined.length > 26 ? [combined[0], ...combined.slice(-25)] : combined;
      });
    }, 650);
    return () => window.clearInterval(id);
  }, [liveTickMode, activePreset]);

  const injectTickImpulse = (direction: 'BUY' | 'SELL') => {
    setLiveTickMode(true);
    setCustomActive(false);
    setLiveStream((prev) => {
      const last = prev[prev.length - 1] ?? {
        id: 1,
        timeLabel: '09:15:00',
        price: activePreset.open,
        delta: 0,
        volume: 1200,
      };
      const impulse = direction === 'BUY' ? 12.5 : -12.5;
      const nextPrice = Math.max(2395, Math.min(2500, Number((last.price + impulse).toFixed(1))));
      const secs = (prev.length * 5) % 60;
      const mins = 15 + Math.floor((prev.length * 5) / 60);
      const nextEntry: LiveTickEntry = {
        id: Date.now(),
        timeLabel: `09:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
        price: nextPrice,
        delta: Number((nextPrice - last.price).toFixed(1)),
        volume: 4800,
      };
      const combined = [...prev, nextEntry];
      return combined.length > 26 ? [combined[0], ...combined.slice(-25)] : combined;
    });
  };

  const effectiveFrame = manualFrameOverride ?? frame;

  const fullTicks = useMemo(
    () => (customActive ? buildCustomTicks(openVal, highVal, lowVal, closeVal) : activePreset.ticks),
    [customActive, openVal, highVal, lowVal, closeVal, activePreset]
  );

  const formationProgress = Math.max(0.08, Math.min(1, effectiveFrame / 82));
  const visibleCount =
    mode === 'explore' && customActive
      ? fullTicks.length
      : Math.max(2, Math.round(formationProgress * fullTicks.length));
  const showConfirmation = !customActive && !liveTickMode && effectiveFrame >= 82;
  const confirmProgress = showConfirmation ? Math.min(1, (effectiveFrame - 82) / 16) : 0;

  const activeTicks = liveTickMode
    ? liveStream.map((t) => t.price)
    : fullTicks.slice(0, visibleCount);
  const liveOpen = activeTicks[0] ?? activePreset.open;
  const liveClose = activeTicks[activeTicks.length - 1] ?? liveOpen;
  const liveHigh = Math.max(...activeTicks);
  const liveLow = Math.min(...activeTicks);
  const prevTickPrice = activeTicks.length >= 2 ? activeTicks[activeTicks.length - 2] : liveOpen;
  const lastTickDelta = liveClose - prevTickPrice;

  const minPrice = 2390;
  const maxPrice = 2506;
  const mapY = (p: number) => 224 - ((p - minPrice) / (maxPrice - minPrice)) * 184;

  const isBullish = liveClose > liveOpen + 1.5;
  const isBearish = liveClose < liveOpen - 1.5;
  const biasLabel = isBullish ? 'Bullish' : isBearish ? 'Bearish' : 'Equilibrium';
  const accentHex = isBullish ? '#10b981' : isBearish ? '#f43f5e' : '#f59e0b';

  const range = Math.max(1, liveHigh - liveLow);
  const bodySize = Math.max(1, Math.abs(liveClose - liveOpen));
  const upperWick = Math.max(0, liveHigh - Math.max(liveOpen, liveClose));
  const lowerWick = Math.max(0, Math.min(liveOpen, liveClose) - liveLow);

  const bodyPct = Math.round((Math.abs(liveClose - liveOpen) / range) * 100);
  const upperPct = Math.round((upperWick / range) * 100);
  const lowerPct = Math.max(0, 100 - bodyPct - upperPct);
  const lowerToBodyRatio = lowerWick / bodySize;

  const hammerChecks = useMemo(() => {
    const wickRule = lowerToBodyRatio >= 2.0 && lowerPct >= 50;
    const upperRule = upperPct <= 20;
    const upperThirdRule = (Math.min(liveOpen, liveClose) - liveLow) / range >= 0.58;
    const downtrendContext = activePreset.id !== 'shooting-star';
    return {
      wickRule,
      upperRule,
      upperThirdRule,
      downtrendContext,
      isValidHammer: wickRule && upperRule && upperThirdRule && downtrendContext,
    };
  }, [lowerToBodyRatio, lowerPct, upperPct, liveOpen, liveClose, liveLow, range, activePreset.id]);

  const activePhaseIdx =
    effectiveFrame < 25 ? 0 : effectiveFrame < 56 ? 1 : effectiveFrame < 82 ? 2 : 3;

  const yOpen = mapY(liveOpen);
  const yClose = mapY(liveClose);
  const yHigh = mapY(liveHigh);
  const yLow = mapY(liveLow);
  const bodyTop = Math.min(yOpen, yClose);
  const bodyHeight = Math.max(4, Math.abs(yClose - yOpen));

  const denomCount = liveTickMode ? Math.max(8, activeTicks.length - 1) : Math.max(1, fullTicks.length - 1);
  const tickPoints = activeTicks.map((val, idx) => {
    const x = 150 + (idx / denomCount) * 196;
    const y = mapY(val);
    return { x, y, val };
  });
  const tickPathD = tickPoints.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ');
  const lastPt = tickPoints[tickPoints.length - 1] ?? { x: 150, y: yOpen, val: liveOpen };

  const confC = activePreset.confirmCandle.o + (activePreset.confirmCandle.c - activePreset.confirmCandle.o) * confirmProgress;
  const confH = activePreset.confirmCandle.o + (activePreset.confirmCandle.h - activePreset.confirmCandle.o) * confirmProgress;
  const confL = activePreset.confirmCandle.o + (activePreset.confirmCandle.l - activePreset.confirmCandle.o) * confirmProgress;
  const confBull = activePreset.confirmCandle.c >= activePreset.confirmCandle.o;

  const handleSliderChange = (field: 'open' | 'high' | 'low' | 'close', val: number) => {
    setLiveTickMode(false);
    setCustomActive(true);
    if (field === 'open') {
      setOpenVal(val);
      if (val > highVal) setHighVal(val);
      if (val < lowVal) setLowVal(val);
    } else if (field === 'close') {
      setCloseVal(val);
      if (val > highVal) setHighVal(val);
      if (val < lowVal) setLowVal(val);
    } else if (field === 'high') {
      setHighVal(Math.max(val, openVal, closeVal));
    } else {
      setLowVal(Math.min(val, openVal, closeVal));
    }
  };

  const springCfg = prefersReduced ? { duration: 0.01 } : { type: 'spring' as const, stiffness: 280, damping: 24 };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Left Interactive Canvas (65%) */}
      <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] p-4 flex flex-col justify-between gap-3">
        {/* Top Metadata Header + Real-Time Tick Stream Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {customActive ? 'Custom OHLC Sculptor' : activePreset.label}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {liveTickMode ? `Simulated Tick Stream (${liveStream.length} ticks)` : HAMMER_PHASES[activePhaseIdx].label}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium tabular-nums">
            <button
              type="button"
              onClick={() => {
                setCustomActive(false);
                setLiveTickMode((v) => !v);
              }}
              className={`px-2.5 py-1 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap ${
                liveTickMode
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:border-blue-400'
              }`}
            >
              {liveTickMode ? 'Stop Tick Feed' : 'Stream Live Ticks'}
            </button>
            <div className="flex items-center gap-1">
              {isBullish ? (
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
              ) : isBearish ? (
                <ArrowDownRight className="w-3.5 h-3.5 text-rose-500" />
              ) : (
                <Minus className="w-3.5 h-3.5 text-amber-500" />
              )}
              <span
                className={
                  isBullish
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : isBearish
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-amber-600 dark:text-amber-400'
                }
              >
                ₹{liveClose.toFixed(1)} ({liveClose >= liveOpen ? '+' : ''}
                {(liveClose - liveOpen).toFixed(1)})
              </span>
            </div>
          </div>
        </div>

        {/* 4-Phase Interactive Stepper Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {HAMMER_PHASES.map((phase) => {
            const active = !liveTickMode && activePhaseIdx === phase.id;
            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => {
                  setLiveTickMode(false);
                  setCustomActive(false);
                  setManualFrameOverride(phase.targetFrame);
                  onJumpFrame?.(phase.targetFrame);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-left border transition-colors whitespace-nowrap truncate ${
                  active
                    ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-400 hover:border-blue-400'
                }`}
              >
                {phase.label}
              </button>
            );
          })}
        </div>

        {/* Main Animated SVG Canvas */}
        <svg
          viewBox="0 0 600 268"
          className="w-full h-64 select-none"
          role="img"
          aria-label="Animated Hammer Candlestick Formation and Tick Stream Diagram"
        >
          {/* Price Grid Lines */}
          {[2400, 2425, 2450, 2475, 2500].map((lvl) => {
            const y = mapY(lvl);
            return (
              <g key={lvl}>
                <line
                  x1="44"
                  y1={y}
                  x2="584"
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeDasharray="3 4"
                />
                <text x="4" y={y + 3} fontSize="9.5" className="fill-slate-400 dark:fill-slate-500 font-mono">
                  {lvl}
                </text>
              </g>
            );
          })}

          {/* Demand / Support Rejection Zone Band */}
          <rect
            x="44"
            y={mapY(activePreset.supportLevel + 8)}
            width="540"
            height={Math.abs(mapY(activePreset.supportLevel - 8) - mapY(activePreset.supportLevel + 8))}
            fill={activePreset.id === 'shooting-star' ? '#f43f5e' : '#10b981'}
            fillOpacity="0.09"
            rx="3"
          />
          <text
            x="52"
            y={mapY(activePreset.supportLevel) + 3}
            fontSize="9"
            className={
              activePreset.id === 'shooting-star'
                ? 'fill-rose-600 dark:fill-rose-400 font-mono'
                : 'fill-emerald-600 dark:fill-emerald-400 font-mono'
            }
          >
            {activePreset.id === 'shooting-star' ? 'Supply Zone' : 'Demand / Support Zone'}
          </text>

          {/* Column Dividers & Headers */}
          <line x1="138" y1="24" x2="138" y2="246" stroke="currentColor" className="text-slate-200 dark:text-slate-800" />
          <line x1="358" y1="24" x2="358" y2="246" stroke="currentColor" className="text-slate-200 dark:text-slate-800" />
          <text x="52" y="18" fontSize="9.5" className="fill-slate-500 dark:fill-slate-400 font-medium">
            Prior Trend
          </text>
          <text x="150" y="18" fontSize="9.5" className="fill-slate-500 dark:fill-slate-400 font-medium">
            Real-Time Tick Battle (09:15 → 15:30)
          </text>
          <text x="372" y="18" fontSize="9.5" className="fill-slate-500 dark:fill-slate-400 font-medium">
            Growing Candle &amp; Confirm
          </text>

          {/* 2 Prior Context Candles */}
          {activePreset.priorCandles.map((c, idx) => {
            const cx = 74 + idx * 36;
            const bull = c.c >= c.o;
            const col = bull ? '#10b981' : '#f43f5e';
            const top = Math.min(mapY(c.o), mapY(c.c));
            const h = Math.max(4, Math.abs(mapY(c.c) - mapY(c.o)));
            return (
              <g key={c.label} opacity={0.85}>
                <line x1={cx} y1={mapY(c.h)} x2={cx} y2={mapY(c.l)} stroke={col} strokeWidth="2" />
                <rect x={cx - 9} y={top} width="18" height={h} rx="2" fill={col} />
                <text x={cx} y="256" textAnchor="middle" fontSize="9" className="fill-slate-400 font-mono">
                  {c.label}
                </text>
              </g>
            );
          })}

          {/* Micro Volume Histogram Bars Growing Under Tick Stream */}
          {tickPoints.map((pt, idx) => {
            const prevVal = idx > 0 ? tickPoints[idx - 1].val : pt.val;
            const barUp = pt.val >= prevVal;
            const mag = Math.min(26, 6 + Math.abs(pt.val - prevVal) * 1.15);
            return (
              <motion.rect
                key={`vol-${idx}`}
                x={pt.x - 2.5}
                width="5"
                rx="1"
                fill={barUp ? '#10b981' : '#f43f5e'}
                fillOpacity={0.35}
                initial={{ y: 244, height: 0 }}
                animate={{ y: 244 - mag, height: mag }}
                transition={springCfg}
              />
            );
          })}

          {/* Horizontal projection guides from Tick Stream into Growing Candle */}
          <motion.line
            x1="150"
            x2="412"
            animate={{ y1: yHigh, y2: yHigh }}
            transition={springCfg}
            stroke="#94a3b8"
            strokeWidth="1"
            strokeDasharray="2 3"
            opacity={0.5}
          />
          <motion.line
            x1="150"
            x2="412"
            animate={{ y1: yLow, y2: yLow }}
            transition={springCfg}
            stroke="#10b981"
            strokeWidth="1"
            strokeDasharray="2 3"
            opacity={0.6}
          />
          <motion.line
            x1={lastPt.x}
            x2="398"
            animate={{ y1: yClose, y2: yClose }}
            transition={springCfg}
            stroke={accentHex}
            strokeWidth="1.25"
            strokeDasharray="4 3"
          />

          {/* Live Intraday Tick Trajectory */}
          <motion.path
            d={tickPathD}
            fill="none"
            stroke={accentHex}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
          />

          {/* Open marker */}
          <circle cx={tickPoints[0].x} cy={tickPoints[0].y} r="3.5" fill="#3b82f6" />
          <text
            x={tickPoints[0].x + 5}
            y={tickPoints[0].y - 6}
            fontSize="9"
            className="fill-blue-600 dark:fill-blue-400 font-mono"
          >
            Open ₹{liveOpen.toFixed(0)}
          </text>

          {/* Animated Live Price Bead + Ripple Wave on Every Tick Update */}
          <motion.circle r="4.5" fill={accentHex} animate={{ cx: lastPt.x, cy: lastPt.y }} transition={springCfg} />
          <motion.circle
            key={`ripple-${activeTicks.length}-${liveClose.toFixed(1)}`}
            cx={lastPt.x}
            cy={lastPt.y}
            fill="none"
            stroke={accentHex}
            strokeWidth="1.5"
            initial={prefersReduced ? false : { r: 5, opacity: 0.7 }}
            animate={{ r: 16, opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
          />

          {/* Growing Candlestick — Wick */}
          <motion.line
            x1="414"
            x2="414"
            animate={{ y1: yHigh, y2: yLow, stroke: accentHex }}
            transition={springCfg}
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Growing Candlestick — Real Body with Live Delta Flash */}
          <motion.rect
            x="396"
            width="36"
            rx="3.5"
            animate={{ y: bodyTop, height: bodyHeight, fill: accentHex }}
            transition={springCfg}
            fillOpacity={0.94}
          />

          {/* Live LTP Tag Next to Growing Candle */}
          <motion.g animate={{ y: yClose }} transition={springCfg}>
            <rect x="440" y="-9" width="60" height="18" rx="3" fill={accentHex} fillOpacity="0.16" />
            <text x="445" y="3" fontSize="9.5" fill={accentHex} className="font-mono font-semibold">
              ₹{liveClose.toFixed(1)}
            </text>
          </motion.g>

          <text x="414" y="256" textAnchor="middle" fontSize="9.5" className="fill-slate-700 dark:fill-slate-200 font-mono font-semibold">
            {activePreset.id === 'hammer' && !customActive ? 'Hammer' : 'Candle'}
          </text>

          {/* Lower Shadow Ratio Callout Bracket */}
          {lowerPct >= 30 && (
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
              <line x1="386" y1={bodyTop + bodyHeight} x2="386" y2={yLow} stroke="#10b981" strokeWidth="1.5" />
              <line x1="386" y1={bodyTop + bodyHeight} x2="390" y2={bodyTop + bodyHeight} stroke="#10b981" strokeWidth="1.5" />
              <line x1="386" y1={yLow} x2="390" y2={yLow} stroke="#10b981" strokeWidth="1.5" />
              <text
                x="382"
                y={(bodyTop + bodyHeight + yLow) / 2 + 3}
                textAnchor="end"
                fontSize="9"
                className="fill-emerald-600 dark:fill-emerald-400 font-mono font-semibold"
              >
                {lowerToBodyRatio.toFixed(1)}×
              </text>
            </motion.g>
          )}

          {/* Phase 4: Animated Confirmation Candle */}
          <AnimatePresence>
            {showConfirmation && (
              <motion.g
                initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={springCfg}
              >
                <line
                  x1="536"
                  y1={mapY(confH)}
                  x2="536"
                  y2={mapY(confL)}
                  stroke={confBull ? '#10b981' : '#f43f5e'}
                  strokeWidth="2.5"
                />
                <rect
                  x="522"
                  y={Math.min(mapY(activePreset.confirmCandle.o), mapY(confC))}
                  width="28"
                  height={Math.max(4, Math.abs(mapY(confC) - mapY(activePreset.confirmCandle.o)))}
                  rx="3"
                  fill={confBull ? '#10b981' : '#f43f5e'}
                  fillOpacity="0.9"
                />
                <text
                  x="536"
                  y="256"
                  textAnchor="middle"
                  fontSize="9"
                  className={
                    confBull
                      ? 'fill-emerald-600 dark:fill-emerald-400 font-mono font-semibold'
                      : 'fill-rose-600 dark:fill-rose-400 font-mono font-semibold'
                  }
                >
                  Confirm
                </text>
              </motion.g>
            )}
          </AnimatePresence>
        </svg>

        {/* Interactive Order Impulse Strip + Live Tick Tape */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => injectTickImpulse('BUY')}
              className="px-2.5 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
            >
              + Buy Surge Tick
            </button>
            <button
              type="button"
              onClick={() => injectTickImpulse('SELL')}
              className="px-2.5 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold transition-colors whitespace-nowrap"
            >
              − Sell Sweep Tick
            </button>
            {liveTickMode && (
              <button
                type="button"
                onClick={() =>
                  setLiveStream([
                    { id: Date.now(), timeLabel: '09:15:00', price: activePreset.open, delta: 0, volume: 1200 },
                  ])
                }
                className="px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Reset Ticks
              </button>
            )}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Last Tick:{' '}
            <span className={lastTickDelta >= 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
              {lastTickDelta >= 0 ? '▲' : '▼'} {lastTickDelta >= 0 ? '+' : ''}
              {lastTickDelta.toFixed(1)}
            </span>{' '}
            · H ₹{liveHigh.toFixed(1)} · L ₹{liveLow.toFixed(1)}
          </div>
        </div>

        {/* Wick / Body / Wick Decomposition Bar */}
        <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            <span>Upper Wick: {upperPct}%</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Real Body: {bodyPct}% (₹{Math.abs(liveClose - liveOpen).toFixed(1)})
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              Lower Wick: {lowerPct}% ({lowerToBodyRatio.toFixed(1)}×)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
            <motion.div className="h-full bg-slate-400 dark:bg-slate-500" animate={{ width: `${upperPct}%` }} transition={springCfg} />
            <motion.div className="h-full" style={{ backgroundColor: accentHex }} animate={{ width: `${bodyPct}%` }} transition={springCfg} />
            <motion.div className="h-full bg-emerald-500/75" animate={{ width: `${lowerPct}%` }} transition={springCfg} />
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300">
            {liveTickMode
              ? 'Simulated real-time tick stream active: inject Buy Surge or Sell Sweep ticks to watch wicks extend and the real body grow dynamically.'
              : HAMMER_PHASES[activePhaseIdx].desc}
          </p>
        </div>
      </div>

      {/* Right Control, Hammer Validity Checklist & OHLC Sculptor Deck (35%) */}
      <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">Pattern Scenarios</div>
          <div className="grid grid-cols-2 gap-1.5">
            {CANDLE_PRESETS.map((preset) => {
              const active = !customActive && presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setPresetId(preset.id)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-medium text-left transition-colors whitespace-nowrap truncate border ${
                    active
                      ? 'border-blue-600 text-blue-700 dark:text-blue-300 bg-blue-600/10'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Live Hammer Pattern Validity Checklist */}
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900 dark:text-slate-100">Hammer Checklist</span>
              <span
                className={`font-mono font-semibold ${
                  hammerChecks.isValidHammer
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {hammerChecks.isValidHammer ? 'VALID HAMMER' : 'FORMING / OTHER'}
              </span>
            </div>
            <div className="space-y-1 text-[11px]">
              {[
                { ok: hammerChecks.downtrendContext, label: 'Appears after prior downtrend' },
                { ok: hammerChecks.wickRule, label: `Lower wick ≥ 2× body (${lowerToBodyRatio.toFixed(1)}×)` },
                { ok: hammerChecks.upperRule, label: `Tiny upper wick ≤ 20% (${upperPct}%)` },
                { ok: hammerChecks.upperThirdRule, label: 'Real body sits near top of range' },
              ].map((rule) => (
                <div key={rule.label} className="flex items-center gap-1.5 font-mono tabular-nums">
                  {rule.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span className={rule.ok ? 'text-slate-800 dark:text-slate-200' : 'text-slate-400'}>
                    {rule.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive OHLC Sliders */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">Test OHLC Geometry</span>
              {customActive && (
                <button
                  type="button"
                  onClick={() => {
                    setOpenVal(activePreset.open);
                    setHighVal(activePreset.high);
                    setLowVal(activePreset.low);
                    setCloseVal(activePreset.close);
                    setCustomActive(false);
                  }}
                  className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {[
              { key: 'high' as const, label: 'High', value: highVal, accent: 'accent-slate-600' },
              { key: 'open' as const, label: 'Open', value: openVal, accent: 'accent-blue-600' },
              { key: 'close' as const, label: 'Close', value: closeVal, accent: 'accent-emerald-600' },
              { key: 'low' as const, label: 'Low', value: lowVal, accent: 'accent-rose-600' },
            ].map((item) => (
              <label key={item.key} className="block space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-600 dark:text-slate-400">{item.label}</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    ₹{item.value.toFixed(0)}
                  </span>
                </div>
                <input
                  type="range"
                  min={2395}
                  max={2500}
                  step={1}
                  value={item.value}
                  onChange={(e) => handleSliderChange(item.key, Number(e.target.value))}
                  className={`w-full h-1.5 ${item.accent}`}
                />
              </label>
            ))}
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Trader Takeaway</div>
          {customActive
            ? hammerChecks.isValidHammer
              ? `Valid Hammer geometry: a ${lowerToBodyRatio.toFixed(1)}× lower shadow signals strong demand absorption near ₹${lowVal}.`
              : `Not a Hammer yet: stretch Low downward so Lower Wick is at least 2× the real body while keeping Upper Wick small.`
            : activePreset.takeaway}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. BID-ASK SPREAD MECHANICS CANVAS
// ============================================================================

interface BookLevel {
  price: number;
  qty: number;
}

interface OrderBookPreset {
  id: 'liquid' | 'thin';
  label: string;
  symbol: string;
  bids: BookLevel[];
  asks: BookLevel[];
}

const BOOK_PRESETS: Record<'liquid' | 'thin', OrderBookPreset> = {
  liquid: {
    id: 'liquid',
    label: 'Liquid Large-Cap',
    symbol: 'RELIANCE · NSE',
    bids: [
      { price: 1336.45, qty: 1450 },
      { price: 1336.4, qty: 2100 },
      { price: 1336.35, qty: 2650 },
      { price: 1336.3, qty: 3200 },
      { price: 1336.25, qty: 4100 },
    ],
    asks: [
      { price: 1336.55, qty: 1300 },
      { price: 1336.6, qty: 1950 },
      { price: 1336.65, qty: 2500 },
      { price: 1336.7, qty: 3100 },
      { price: 1336.75, qty: 3900 },
    ],
  },
  thin: {
    id: 'thin',
    label: 'Illiquid Small-Cap',
    symbol: 'MIDCAP ILLIQUID · NSE',
    bids: [
      { price: 412.0, qty: 120 },
      { price: 410.5, qty: 210 },
      { price: 408.8, qty: 350 },
      { price: 406.5, qty: 480 },
      { price: 404.0, qty: 620 },
    ],
    asks: [
      { price: 415.4, qty: 140 },
      { price: 417.2, qty: 240 },
      { price: 419.5, qty: 320 },
      { price: 422.0, qty: 450 },
      { price: 425.0, qty: 600 },
    ],
  },
};

interface ExecutionReceipt {
  id: number;
  side: 'BUY' | 'SELL' | 'LIMIT';
  qty: number;
  vwap: number;
  slippagePts: number;
  slippageBps: number;
  levelsSwept: number;
  note: string;
}

function BidAskSpreadCanvas({ frame }: { frame: number }) {
  const prefersReduced = useReducedMotion();
  const [regime, setRegime] = useState<'liquid' | 'thin'>('liquid');
  const [orderQty, setOrderQty] = useState<number>(1500);
  const [bids, setBids] = useState<BookLevel[]>(() => BOOK_PRESETS.liquid.bids.map((b) => ({ ...b })));
  const [asks, setAsks] = useState<BookLevel[]>(() => BOOK_PRESETS.liquid.asks.map((a) => ({ ...a })));
  const [lastExec, setLastExec] = useState<ExecutionReceipt | null>(null);
  const [hasMutated, setHasMutated] = useState(false);

  const resetBook = (nextRegime: 'liquid' | 'thin' = regime) => {
    setRegime(nextRegime);
    setBids(BOOK_PRESETS[nextRegime].bids.map((b) => ({ ...b })));
    setAsks(BOOK_PRESETS[nextRegime].asks.map((a) => ({ ...a })));
    setOrderQty(nextRegime === 'liquid' ? 1800 : 450);
    setLastExec(null);
    setHasMutated(false);
  };

  const displayBids = useMemo(() => {
    if (hasMutated) return bids;
    return bids.map((lvl, idx) => {
      const wave = Math.sin((frame / 100) * Math.PI * 2 + idx * 1.1) * 0.14;
      return { ...lvl, qty: Math.max(40, Math.round(lvl.qty * (1 + wave))) };
    });
  }, [bids, frame, hasMutated]);

  const displayAsks = useMemo(() => {
    if (hasMutated) return asks;
    return asks.map((lvl, idx) => {
      const wave = Math.cos((frame / 100) * Math.PI * 2 + idx * 0.9) * 0.14;
      return { ...lvl, qty: Math.max(40, Math.round(lvl.qty * (1 + wave))) };
    });
  }, [asks, frame, hasMutated]);

  const bestBid = displayBids.find((b) => b.qty > 0)?.price ?? displayBids[0].price;
  const bestAsk = displayAsks.find((a) => a.qty > 0)?.price ?? displayAsks[0].price;
  const midPrice = (bestBid + bestAsk) / 2;
  const spreadAbs = Math.max(0, bestAsk - bestBid);
  const spreadBps = midPrice > 0 ? (spreadAbs / midPrice) * 10000 : 0;
  const maxQty = Math.max(...displayBids.map((b) => b.qty), ...displayAsks.map((a) => a.qty), 100);

  const executeMarketOrder = (side: 'BUY' | 'SELL') => {
    const book = (side === 'BUY' ? displayAsks : displayBids).map((l) => ({ ...l }));
    const referencePrice = book.find((l) => l.qty > 0)?.price ?? midPrice;
    let remaining = orderQty;
    let totalCost = 0;
    let filledQty = 0;
    let levelsSwept = 0;

    for (const lvl of book) {
      if (remaining <= 0) break;
      if (lvl.qty <= 0) continue;
      const take = Math.min(remaining, lvl.qty);
      lvl.qty -= take;
      totalCost += take * lvl.price;
      filledQty += take;
      remaining -= take;
      levelsSwept++;
    }

    if (filledQty === 0) return;
    const vwap = totalCost / filledQty;
    const slippagePts = Math.abs(vwap - referencePrice);
    const slippageBps = referencePrice > 0 ? (slippagePts / referencePrice) * 10000 : 0;

    setHasMutated(true);
    if (side === 'BUY') setAsks(book);
    else setBids(book);

    setLastExec({
      id: Date.now(),
      side,
      qty: filledQty,
      vwap,
      slippagePts,
      slippageBps,
      levelsSwept,
      note:
        levelsSwept > 1
          ? `Swept ${levelsSwept} resting price levels, incurring ${slippageBps.toFixed(1)} bps of market impact cost.`
          : `Filled cleanly at the top-of-book quote with zero multi-level slippage.`,
    });
  };

  const postLimitInsideSpread = () => {
    const tick = regime === 'liquid' ? 0.05 : 0.2;
    const improvedBid = Number((bestBid + tick).toFixed(2));
    if (improvedBid >= bestAsk) {
      executeMarketOrder('BUY');
      return;
    }
    const nextBids = [{ price: improvedBid, qty: orderQty }, ...displayBids.slice(0, 4)];
    setHasMutated(true);
    setBids(nextBids);
    setLastExec({
      id: Date.now(),
      side: 'LIMIT',
      qty: orderQty,
      vwap: improvedBid,
      slippagePts: 0,
      slippageBps: 0,
      levelsSwept: 0,
      note: `Posted passive Limit Bid at ₹${improvedBid.toFixed(2)}, tightening the spread without paying crossing slippage.`,
    });
  };

  const springCfg = prefersReduced ? { duration: 0.01 } : { type: 'spring' as const, stiffness: 280, damping: 26 };
  const spreadBarRatio = Math.min(1, Math.max(0.12, spreadBps / 120));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] p-4 flex flex-col justify-between gap-4">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-slate-800">
            <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
              <span className="font-semibold text-slate-900 dark:text-slate-100">{BOOK_PRESETS[regime].symbol}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Mid ₹{midPrice.toFixed(2)}</span>
            </div>
            <div className="font-mono tabular-nums text-xs">
              <span className="text-slate-500 dark:text-slate-400">Spread: </span>
              <span className={spreadBps > 30 ? 'text-amber-600 dark:text-amber-400 font-semibold' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}>
                ₹{spreadAbs.toFixed(2)} ({spreadBps.toFixed(1)} bps)
              </span>
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-2 text-xs font-mono tabular-nums">
            <div className="col-span-4 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
              <div className="text-[10px] text-emerald-700 dark:text-emerald-400">Best Bid (Buyers)</div>
              <div className="text-sm font-bold text-emerald-700 dark:text-emerald-300">₹{bestBid.toFixed(2)}</div>
            </div>
            <div className="col-span-4 flex flex-col items-center justify-center gap-1">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">Bid-Ask Gap</div>
              <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center overflow-hidden">
                <motion.div
                  className={`h-full rounded-full ${spreadBps > 30 ? 'bg-amber-500' : 'bg-blue-500'}`}
                  animate={{ width: `${Math.round(spreadBarRatio * 100)}%` }}
                  transition={springCfg}
                />
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                {spreadBps > 30 ? 'Wide · High Impact' : 'Tight · Deep Book'}
              </div>
            </div>
            <div className="col-span-4 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-right">
              <div className="text-[10px] text-rose-700 dark:text-rose-400">Best Ask (Sellers)</div>
              <div className="text-sm font-bold text-rose-700 dark:text-rose-300">₹{bestAsk.toFixed(2)}</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 px-1">
              <span>Bid Qty</span>
              <span>Bid Price (₹)</span>
            </div>
            {displayBids.map((lvl, idx) => {
              const ratio = lvl.qty / maxQty;
              return (
                <div
                  key={`bid-${lvl.price}-${idx}`}
                  className="relative h-8 rounded-md bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 overflow-hidden flex items-center justify-between px-2.5 text-xs font-mono tabular-nums"
                >
                  <motion.div
                    className="absolute inset-y-0 right-0 bg-emerald-500/20 origin-right"
                    style={{ width: '100%' }}
                    animate={{ scaleX: ratio }}
                    transition={springCfg}
                  />
                  <span className={`relative z-10 ${lvl.qty === 0 ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200'}`}>
                    {lvl.qty.toLocaleString('en-IN')}
                  </span>
                  <span className={`relative z-10 font-semibold ${lvl.qty === 0 ? 'text-slate-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    ₹{lvl.price.toFixed(2)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 px-1">
              <span>Ask Price (₹)</span>
              <span>Ask Qty</span>
            </div>
            {displayAsks.map((lvl, idx) => {
              const ratio = lvl.qty / maxQty;
              return (
                <div
                  key={`ask-${lvl.price}-${idx}`}
                  className="relative h-8 rounded-md bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 overflow-hidden flex items-center justify-between px-2.5 text-xs font-mono tabular-nums"
                >
                  <motion.div
                    className="absolute inset-y-0 left-0 bg-rose-500/20 origin-left"
                    style={{ width: '100%' }}
                    animate={{ scaleX: ratio }}
                    transition={springCfg}
                  />
                  <span className={`relative z-10 font-semibold ${lvl.qty === 0 ? 'text-slate-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    ₹{lvl.price.toFixed(2)}
                  </span>
                  <span className={`relative z-10 ${lvl.qty === 0 ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-200'}`}>
                    {lvl.qty.toLocaleString('en-IN')}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {lastExec ? (
            <motion.div
              key={lastExec.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="p-3 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs space-y-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {lastExec.side === 'LIMIT'
                    ? `LIMIT BID POSTED · ${lastExec.qty.toLocaleString('en-IN')} sh @ ₹${lastExec.vwap.toFixed(2)}`
                    : `MARKET ${lastExec.side} FILLED · ${lastExec.qty.toLocaleString('en-IN')} sh @ VWAP ₹${lastExec.vwap.toFixed(2)}`}
                </span>
                <span className={lastExec.slippageBps > 5 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}>
                  Slippage: ₹{lastExec.slippagePts.toFixed(2)} ({lastExec.slippageBps.toFixed(1)} bps)
                </span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">{lastExec.note}</p>
            </motion.div>
          ) : (
            <motion.div
              key="idle-prompt"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-3 rounded-lg bg-white/70 dark:bg-[#111827]/70 border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400"
            >
              Fire a Market Buy, Market Sell, or Limit Order on the right to see how orders consume resting liquidity across price levels.
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">Liquidity Regime</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(['liquid', 'thin'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => resetBook(r)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap truncate ${
                    regime === r
                      ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {BOOK_PRESETS[r].label}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Order Size</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {orderQty.toLocaleString('en-IN')} shares
              </span>
            </div>
            <input
              type="range"
              min={100}
              max={regime === 'liquid' ? 6000 : 1200}
              step={50}
              value={orderQty}
              onChange={(e) => setOrderQty(Number(e.target.value))}
              className="w-full h-1.5 accent-blue-600"
            />
            <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Est. Notional: {formatINR(orderQty * midPrice)}
            </div>
          </label>

          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => executeMarketOrder('BUY')}
                className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Market Buy
              </button>
              <button
                type="button"
                onClick={() => executeMarketOrder('SELL')}
                className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Market Sell
              </button>
            </div>
            <button
              type="button"
              onClick={postLimitInsideSpread}
              className="w-full px-3 py-2 rounded-lg border border-blue-600/50 bg-blue-600/10 hover:bg-blue-600/15 text-blue-700 dark:text-blue-300 text-xs font-semibold transition-colors"
            >
              Post Limit Bid Inside Spread
            </button>
            <button
              type="button"
              onClick={() => resetBook(regime)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-medium inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Order Book</span>
            </button>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <div className="font-semibold text-slate-900 dark:text-slate-100 mb-1">Execution Rule</div>
          Market orders trade immediacy for spread + slippage cost. Limit orders add depth and control your worst-case fill price.
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. COMPOUNDING INTEREST CANVAS
// ============================================================================

interface CompoundYearPoint {
  year: number;
  invested: number;
  nominal: number;
  real: number;
  annualInterest: number;
}

function CompoundingInterestCanvas({ frame }: { frame: number }) {
  const prefersReduced = useReducedMotion();
  const [planType, setPlanType] = useState<'sip' | 'lumpsum'>('sip');
  const [monthlySip, setMonthlySip] = useState(15000);
  const [lumpSum, setLumpSum] = useState(500000);
  const [cagr, setCagr] = useState(13);
  const [years, setYears] = useState(20);
  const [inflation, setInflation] = useState(6);

  const series = useMemo<CompoundYearPoint[]>(() => {
    const out: CompoundYearPoint[] = [];
    const rMonthly = cagr / 100 / 12;
    const rAnnual = cagr / 100;
    const inf = inflation / 100;

    let prevNominal = planType === 'lumpsum' ? lumpSum : 0;
    out.push({
      year: 0,
      invested: planType === 'lumpsum' ? lumpSum : 0,
      nominal: prevNominal,
      real: prevNominal,
      annualInterest: 0,
    });

    for (let y = 1; y <= years; y++) {
      let invested = 0;
      let nominal = 0;
      if (planType === 'sip') {
        const n = y * 12;
        invested = monthlySip * n;
        nominal =
          rMonthly > 0
            ? monthlySip * ((Math.pow(1 + rMonthly, n) - 1) / rMonthly) * (1 + rMonthly)
            : invested;
      } else {
        invested = lumpSum;
        nominal = lumpSum * Math.pow(1 + rAnnual, y);
      }
      const real = nominal / Math.pow(1 + inf, y);
      const addedContribution = planType === 'sip' ? monthlySip * 12 : 0;
      const annualInterest = Math.max(0, nominal - prevNominal - addedContribution);
      prevNominal = nominal;
      out.push({ year: y, invested, nominal, real, annualInterest });
    }
    return out;
  }, [planType, monthlySip, lumpSum, cagr, years, inflation]);

  const activeYearIdx = Math.max(1, Math.min(years, Math.round((frame / 100) * years)));
  const activePoint = series[activeYearIdx] ?? series[series.length - 1];
  const finalPoint = series[series.length - 1];

  const crossoverPoint = useMemo(
    () => series.find((p) => p.year > 0 && p.nominal - p.invested >= p.invested) ?? null,
    [series]
  );

  const delayedFinal = useMemo(() => {
    const delayedYears = Math.max(1, years - 5);
    if (planType === 'sip') {
      const rM = cagr / 100 / 12;
      const n = delayedYears * 12;
      return rM > 0 ? monthlySip * ((Math.pow(1 + rM, n) - 1) / rM) * (1 + rM) : monthlySip * n;
    }
    return lumpSum * Math.pow(1 + cagr / 100, delayedYears);
  }, [planType, monthlySip, lumpSum, cagr, years]);
  const delayPenalty = Math.max(0, finalPoint.nominal - delayedFinal);

  const maxVal = Math.max(finalPoint.nominal, 1);
  const mapX = (yr: number) => 54 + (yr / Math.max(1, years)) * 476;
  const mapY = (val: number) => 222 - (val / maxVal) * 184;

  const visibleSlice = series.slice(0, activeYearIdx + 1);
  const nominalPath = visibleSlice
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapX(p.year).toFixed(1)} ${mapY(p.nominal).toFixed(1)}`)
    .join(' ');
  const realPath = visibleSlice
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapX(p.year).toFixed(1)} ${mapY(p.real).toFixed(1)}`)
    .join(' ');
  const investedPath = visibleSlice
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${mapX(p.year).toFixed(1)} ${mapY(p.invested).toFixed(1)}`)
    .join(' ');
  const areaPath =
    visibleSlice.length > 1
      ? `${nominalPath} L ${mapX(activePoint.year).toFixed(1)} 222 L 54 222 Z`
      : '';

  const gains = Math.max(0, activePoint.nominal - activePoint.invested);
  const principalPct = activePoint.nominal > 0 ? Math.round((activePoint.invested / activePoint.nominal) * 100) : 100;
  const gainsPct = Math.max(0, 100 - principalPct);

  const springCfg = prefersReduced ? { duration: 0.01 } : { type: 'spring' as const, stiffness: 240, damping: 24 };

  const formatCompactINR = (val: number) => {
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)} L`;
    return formatINR(val);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] p-4 flex flex-col justify-between gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200/70 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100">Exponential Wealth Curve</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-blue-600 dark:text-blue-400 font-semibold">
              Year {activePoint.year} of {years}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-emerald-500 inline-block" /> Nominal
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-amber-500 inline-block" /> Real ({inflation}% CPI)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-0.5 bg-slate-400 inline-block" /> Invested
            </span>
          </div>
        </div>

        <svg viewBox="0 0 560 252" className="w-full h-60 select-none" role="img" aria-label="Compounding Interest Growth Chart">
          <defs>
            <linearGradient id="compoundAreaGradUi" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const val = maxVal * t;
            const y = mapY(val);
            return (
              <g key={t}>
                <line
                  x1="54"
                  y1={y}
                  x2="532"
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeDasharray="3 4"
                />
                <text x="4" y={y + 3} fontSize="9.5" className="fill-slate-400 dark:fill-slate-500 font-mono">
                  {t === 0 ? '₹0' : formatCompactINR(val).replace('₹', '')}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#compoundAreaGradUi)" />}
          <path d={investedPath} fill="none" stroke="#94a3b8" strokeWidth="1.75" strokeDasharray="5 4" />
          <path d={realPath} fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
          <path d={nominalPath} fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" />

          {crossoverPoint && crossoverPoint.year <= activePoint.year && (
            <motion.g initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={springCfg}>
              <line
                x1={mapX(crossoverPoint.year)}
                y1={mapY(crossoverPoint.nominal)}
                x2={mapX(crossoverPoint.year)}
                y2="222"
                stroke="#3b82f6"
                strokeWidth="1"
                strokeDasharray="2 3"
              />
              <circle cx={mapX(crossoverPoint.year)} cy={mapY(crossoverPoint.nominal)} r="4.5" fill="#3b82f6" />
              <text
                x={Math.min(435, mapX(crossoverPoint.year) + 6)}
                y={Math.max(30, mapY(crossoverPoint.nominal) - 8)}
                fontSize="9.5"
                className="fill-blue-600 dark:fill-blue-400 font-mono font-semibold"
              >
                Yr {crossoverPoint.year}: Gains &gt; Principal
              </text>
            </motion.g>
          )}

          <motion.line
            y1="32"
            y2="222"
            animate={{ x1: mapX(activePoint.year), x2: mapX(activePoint.year) }}
            transition={springCfg}
            stroke="#10b981"
            strokeWidth="1"
            strokeDasharray="3 3"
            opacity={0.7}
          />
          <motion.circle
            r="5.5"
            fill="#10b981"
            animate={{ cx: mapX(activePoint.year), cy: mapY(activePoint.nominal) }}
            transition={springCfg}
          />
          <motion.circle
            r="4"
            fill="#f59e0b"
            animate={{ cx: mapX(activePoint.year), cy: mapY(activePoint.real) }}
            transition={springCfg}
          />

          {[0, Math.round(years * 0.25), Math.round(years * 0.5), Math.round(years * 0.75), years].map((yr) => (
            <text key={yr} x={mapX(yr)} y="242" textAnchor="middle" fontSize="10" className="fill-slate-500 dark:fill-slate-400 font-mono">
              Yr {yr}
            </text>
          ))}
        </svg>

        <div className="space-y-2.5 pt-2.5 border-t border-slate-200/70 dark:border-slate-800">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
            <div className="p-2 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-slate-500">Invested (Yr {activePoint.year})</div>
              <div className="font-bold text-slate-800 dark:text-slate-100">{formatCompactINR(activePoint.invested)}</div>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-emerald-600 dark:text-emerald-400">Nominal Corpus</div>
              <div className="font-bold text-emerald-600 dark:text-emerald-400">{formatCompactINR(activePoint.nominal)}</div>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-amber-600 dark:text-amber-400">Real Value (CPI)</div>
              <div className="font-bold text-amber-600 dark:text-amber-400">{formatCompactINR(activePoint.real)}</div>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
              <div className="text-[10px] text-blue-600 dark:text-blue-400">Yr {activePoint.year} Interest</div>
              <div className="font-bold text-blue-600 dark:text-blue-400">+{formatCompactINR(activePoint.annualInterest)}</div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              <span>Your Money: {principalPct}%</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                Compounded Gains: {gainsPct}% ({formatCompactINR(gains)})
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
              <motion.div className="h-full bg-slate-500 dark:bg-slate-400" animate={{ width: `${principalPct}%` }} transition={springCfg} />
              <motion.div className="h-full bg-emerald-500" animate={{ width: `${gainsPct}%` }} transition={springCfg} />
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex flex-col justify-between gap-4">
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-1.5">
            {([
              { id: 'sip', label: 'Monthly SIP' },
              { id: 'lumpsum', label: 'Lump Sum' },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPlanType(tab.id)}
                className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                  planType === tab.id
                    ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {planType === 'sip' ? (
            <label className="block space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Monthly SIP</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {formatINR(monthlySip)}/mo
                </span>
              </div>
              <input
                type="range"
                min={1000}
                max={100000}
                step={1000}
                value={monthlySip}
                onChange={(e) => setMonthlySip(Number(e.target.value))}
                className="w-full h-1.5 accent-emerald-600"
              />
            </label>
          ) : (
            <label className="block space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Initial Lump Sum</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {formatCompactINR(lumpSum)}
                </span>
              </div>
              <input
                type="range"
                min={50000}
                max={2500000}
                step={50000}
                value={lumpSum}
                onChange={(e) => setLumpSum(Number(e.target.value))}
                className="w-full h-1.5 accent-emerald-600"
              />
            </label>
          )}

          <label className="block space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Annual Return (CAGR)</span>
              <span className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">{cagr}% p.a.</span>
            </div>
            <input type="range" min={6} max={20} step={0.5} value={cagr} onChange={(e) => setCagr(Number(e.target.value))} className="w-full h-1.5 accent-emerald-600" />
          </label>

          <label className="block space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Investment Horizon</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">{years} years</span>
            </div>
            <input type="range" min={5} max={35} step={1} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full h-1.5 accent-blue-600" />
          </label>

          <label className="block space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">Indian CPI Inflation</span>
              <span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">{inflation}% p.a.</span>
            </div>
            <input type="range" min={0} max={9} step={0.5} value={inflation} onChange={(e) => setInflation(Number(e.target.value))} className="w-full h-1.5 accent-amber-500" />
          </label>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-900 dark:text-slate-100">Cost of Waiting 5 Years</span>
            <span className="font-mono tabular-nums font-bold text-rose-600 dark:text-rose-400">−{formatCompactINR(delayPenalty)}</span>
          </div>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
            Waiting 5 years cuts your Year {years} corpus from{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{formatCompactINR(finalPoint.nominal)}</span>{' '}
            to{' '}
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{formatCompactINR(delayedFinal)}</span>.
          </p>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN EXPORTED COMPONENT: InteractiveCanvas (src/components/ui/InteractiveCanvas.tsx)
// ============================================================================

export function InteractiveCanvas({
  concept: controlledConcept,
  frame: controlledFrame,
  mode = 'guided',
  onConceptChange,
  showConceptTabs = true,
}: InteractiveCanvasProps) {
  const prefersReduced = useReducedMotion();
  const [internalConcept, setInternalConcept] = useState<InteractiveConcept>('candlestick');
  const [internalFrame, setInternalFrame] = useState(40);
  const [internalPlaying, setInternalPlaying] = useState(true);

  const activeConcept = controlledConcept ?? internalConcept;
  const activeFrame = controlledFrame ?? internalFrame;
  const isStandalone = controlledFrame === undefined;

  useEffect(() => {
    if (!isStandalone || !internalPlaying) return;
    const id = window.setInterval(() => {
      setInternalFrame((prev) => (prev >= 100 ? 0 : Math.min(100, prev + 2)));
    }, 120);
    return () => window.clearInterval(id);
  }, [isStandalone, internalPlaying]);

  const handleSelectConcept = (next: InteractiveConcept) => {
    setInternalConcept(next);
    onConceptChange?.(next);
  };

  return (
    <div className="space-y-4">
      {(showConceptTabs || isStandalone) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {showConceptTabs && (
            <div
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
              role="tablist"
              aria-label="Interactive market concept visualizers"
            >
              {CONCEPT_META.map((item) => {
                const Icon = item.icon;
                const active = activeConcept === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectConcept(item.id)}
                    className={`relative px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                      active
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="uiInteractiveCanvasActiveTab"
                        className="absolute inset-0 rounded-md bg-white dark:bg-[#111827] shadow-xs border border-slate-200/80 dark:border-slate-700"
                        transition={prefersReduced ? { duration: 0.01 } : { type: 'spring', stiffness: 360, damping: 30 }}
                      />
                    )}
                    <Icon className="relative z-10 w-3.5 h-3.5" />
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-2">
            {isStandalone && (
              <button
                type="button"
                onClick={() => setInternalPlaying((p) => !p)}
                className="h-8 px-2.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {internalPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{internalPlaying ? 'Pause' : 'Play'}</span>
              </button>
            )}
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {CONCEPT_META.find((m) => m.id === activeConcept)?.shortDesc}
            </span>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={activeConcept}
          initial={prefersReduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          {activeConcept === 'candlestick' && (
            <HammerCandlestickCanvas
              frame={activeFrame}
              mode={mode}
              onJumpFrame={isStandalone ? (f) => { setInternalPlaying(false); setInternalFrame(f); } : undefined}
            />
          )}
          {activeConcept === 'bid-ask' && <BidAskSpreadCanvas frame={activeFrame} />}
          {activeConcept === 'compounding' && <CompoundingInterestCanvas frame={activeFrame} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export default InteractiveCanvas;

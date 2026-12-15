import { useMemo, useState } from 'react';
import { getHistoricalCandles } from '../../../data/indianStocks.ts';
import {
  analyzeOptionChainOi,
  estimateSpanAndPinRisk,
  type SimOptionChainRow,
  simulateDailyKillSwitch,
  simulateIvCrushEvent,
} from '../../../lib/quant/academySimMath.ts';
import { calcEMA, calcSMA } from '../../../lib/quant/indicators.ts';
import { evaluateOptionsStrategy, type OptionStrategyLeg } from '../../../lib/quant/optionsMath.ts';
import { formatINR } from '../../../lib/utils.ts';
import type { VisualizerProps } from './GeneralAndInvestingVisualizers.tsx';
import { VisualizerExplainerFooter } from './VisualizerExplainerFooter.tsx';

// 8. SMA vs EMA Crossover Chart Lab (Track 3: Intraday Moving Averages)
export function SmaEmaCrossoverVisualizer({ frame }: VisualizerProps) {
  const [fastPeriod, setFastPeriod] = useState(9);
  const [slowPeriod, setSlowPeriod] = useState(21);
  const [maType, setMaType] = useState<'EMA' | 'SMA'>('EMA');

  const computed = useMemo(() => {
    const candles = getHistoricalCandles('INFY', '1D', 90);
    const closes = candles.map((c) => c.close);
    const safeSlow = Math.max(fastPeriod + 4, slowPeriod);
    const fast = maType === 'EMA' ? calcEMA(closes, fastPeriod) : calcSMA(closes, fastPeriod);
    const slow = maType === 'EMA' ? calcEMA(closes, safeSlow) : calcSMA(closes, safeSlow);
    const signals: Array<{ idx: number; kind: 'GOLDEN' | 'DEATH' }> = [];
    for (let i = 1; i < closes.length; i++) {
      if (fast[i] !== null && slow[i] !== null && fast[i - 1] !== null && slow[i - 1] !== null) {
        if (fast[i - 1]! <= slow[i - 1]! && fast[i]! > slow[i]!) signals.push({ idx: i, kind: 'GOLDEN' });
        if (fast[i - 1]! >= slow[i - 1]! && fast[i]! < slow[i]!) signals.push({ idx: i, kind: 'DEATH' });
      }
    }
    return { candles, fast, slow, safeSlow, signals };
  }, [fastPeriod, slowPeriod, maType]);

  const visibleN = Math.max(28, Math.min(computed.candles.length, Math.round((frame / 100) * computed.candles.length)));
  const slice = computed.candles.slice(0, visibleN);
  const minP = Math.min(...slice.map((c) => c.low)) * 0.992;
  const maxP = Math.max(...slice.map((c) => c.high)) * 1.008;
  const W = 640;
  const H = 195;
  const xOf = (i: number) => 24 + (i / Math.max(1, computed.candles.length - 1)) * (W - 48);
  const yOf = (p: number) => 16 + ((maxP - p) / Math.max(1, maxP - minP)) * (H - 32);

  const last = visibleN - 1;
  const lastFast = computed.fast[last];
  const lastSlow = computed.slow[last];
  const regime = lastFast && lastSlow ? (lastFast >= lastSlow ? 'BULLISH ALIGNMENT' : 'BEARISH ALIGNMENT') : 'WARMING UP';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          {(['EMA', 'SMA'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setMaType(t)}
              className={`px-3 py-1 rounded-md font-medium ${maType === t ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
            >
              {t} Crossover
            </button>
          ))}
        </div>
        <span className="font-mono text-slate-500">
          {maType}({fastPeriod}/{computed.safeSlow}) ·{' '}
          <strong className={regime.includes('BULLISH') ? 'text-emerald-500' : 'text-rose-500'}>{regime}</strong>
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
        <polyline fill="none" stroke="#94A3B8" strokeWidth="1.5" points={slice.map((c, i) => `${xOf(i)},${yOf(c.close)}`).join(' ')} />
        <polyline
          fill="none"
          stroke="#10B981"
          strokeWidth="2.2"
          points={slice.map((_, i) => (computed.fast[i] !== null ? `${xOf(i)},${yOf(computed.fast[i]!)}` : '')).filter(Boolean).join(' ')}
        />
        <polyline
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2.2"
          points={slice.map((_, i) => (computed.slow[i] !== null ? `${xOf(i)},${yOf(computed.slow[i]!)}` : '')).filter(Boolean).join(' ')}
        />
        {computed.signals
          .filter((s) => s.idx < visibleN)
          .map((s) => (
            <circle key={`${s.idx}-${s.kind}`} cx={xOf(s.idx)} cy={yOf(computed.candles[s.idx].close)} r="4.5" fill={s.kind === 'GOLDEN' ? '#10B981' : '#EF4444'} />
          ))}
      </svg>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Fast {maType} Period</span><span className="font-mono">{fastPeriod}</span></div>
          <input type="range" min={5} max={20} step={1} value={fastPeriod} onChange={(e) => setFastPeriod(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Slow {maType} Period</span><span className="font-mono">{computed.safeSlow}</span></div>
          <input type="range" min={12} max={50} step={1} value={slowPeriod} onChange={(e) => setSlowPeriod(Number(e.target.value))} className="w-full accent-amber-500" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="SMA(n) = (1/n)ΣClose_i. EMA(n) = α·Close_t + (1−α)·EMA_{t−1} where α = 2/(n+1). Signal fires when Fast crosses Slow."
        assumptions="Computed on INFY deterministic OHLC series; EMA reacts faster to recent intraday price ticks than equal-weighted SMA."
        limitations="Moving averages are lagging indicators—they generate false whipsaw crossovers during flat, sideways ranges (filter with ADX > 22 or VWAP)."
      />
    </div>
  );
}

// 9. False Breakout (Bull Trap) vs Genuine Pullback Retest Animation
export function FalseBreakoutRetestVisualizer({ frame }: VisualizerProps) {
  const [scenario, setScenario] = useState<'FAKEOUT' | 'RETEST'>('FAKEOUT');
  const resistance = 500;
  const fakeoutBars = [
    { o: 486, h: 492, l: 484, c: 490, v: 100 },
    { o: 490, h: 498, l: 489, c: 496, v: 115 },
    { o: 496, h: 509, l: 495, c: 498, v: 95 }, // Low-volume wick above 500 -> closes back BELOW 500!
    { o: 498, h: 501, l: 486, c: 488, v: 210 }, // Trapped longs dump
    { o: 488, h: 490, l: 478, c: 480, v: 240 },
  ];
  const retestBars = [
    { o: 486, h: 492, l: 484, c: 490, v: 100 },
    { o: 490, h: 498, l: 489, c: 497, v: 120 },
    { o: 497, h: 511, l: 496, c: 509, v: 245 }, // Strong close >500 on 2.4x volume
    { o: 509, h: 510, l: 500, c: 503, v: 110 }, // Orderly low-volume retest of 500
    { o: 503, h: 521, l: 502, c: 519, v: 260 }, // Confirmation continuation
  ];

  const bars = scenario === 'FAKEOUT' ? fakeoutBars : retestBars;
  const visibleCount = Math.max(1, Math.min(bars.length, Math.ceil((frame / 100) * bars.length)));
  const yOf = (p: number) => 175 - ((p - 472) / 56) * 155;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setScenario('FAKEOUT')}
            className={`px-3 py-1 rounded-md font-medium ${scenario === 'FAKEOUT' ? 'bg-rose-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
          >
            False Breakout Trap
          </button>
          <button
            type="button"
            onClick={() => setScenario('RETEST')}
            className={`px-3 py-1 rounded-md font-medium ${scenario === 'RETEST' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
          >
            Valid Breakout + Retest
          </button>
        </div>
        <span className="font-mono text-slate-500">Bar {visibleCount}/{bars.length} · Key Level ₹{resistance}</span>
      </div>

      <svg viewBox="0 0 540 195" className="w-full h-48 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
        <line x1="24" y1={yOf(resistance)} x2="516" y2={yOf(resistance)} stroke="#F59E0B" strokeWidth="1.6" strokeDasharray="5 4" />
        <text x="395" y={yOf(resistance) - 6} fontSize="9.5" fill="#F59E0B" className="font-mono">
          Resistance ₹500
        </text>
        {bars.slice(0, visibleCount).map((b, i) => {
          const cx = 85 + i * 92;
          const up = b.c >= b.o;
          const top = yOf(Math.max(b.o, b.c));
          const bot = yOf(Math.min(b.o, b.c));
          return (
            <g key={i}>
              <line x1={cx} y1={yOf(b.h)} x2={cx} y2={yOf(b.l)} stroke={up ? '#10B981' : '#EF4444'} strokeWidth="2.2" />
              <rect x={cx - 14} y={top} width="28" height={Math.max(3, bot - top)} fill={up ? '#10B981' : '#EF4444'} rx="2" />
              <text x={cx} y="188" textAnchor="middle" fontSize="9" className="fill-slate-400 font-mono">
                Vol {(b.v / 100).toFixed(1)}×
              </text>
            </g>
          );
        })}
      </svg>

      <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
        {scenario === 'FAKEOUT'
          ? 'Bar 3 pokes above ₹500 on weak 0.95× volume and fails to close above resistance—trapping premature buyers before heavy 2.1×–2.4× liquidation.'
          : 'Bar 3 closes decisively above ₹500 on 2.45× institutional volume; Bar 4 retests ₹500 on drying 1.1× volume before launching higher with a tight stop below ₹498.'}
      </div>

      <VisualizerExplainerFooter
        formula="Valid Breakout Check: Close_breakout > Resistance AND Volume_breakout ≥ 1.5 × AvgVolume(20); Retest holds within ±0.3% of broken level."
        assumptions="Standard horizontal supply zone on liquid 5m/15m intraday candles."
        limitations="High-momentum news breakouts sometimes run without offering a pullback retest; never chase with oversized stops."
      />
    </div>
  );
}

// 10. Gap-Up & Gap-Down Opening Auction Simulator
export function GapSimulatorVisualizer() {
  const [prevClose, setPrevClose] = useState(1000);
  const [gapPct, setGapPct] = useState(2.2);
  const [openVolMult, setOpenVolMult] = useState(2.1);

  const openPrice = Number((prevClose * (1 + gapPct / 100)).toFixed(2));
  const gapSize = Number((openPrice - prevClose).toFixed(2));
  const classification =
    Math.abs(gapPct) < 0.5
      ? 'FLAT / COMMON GAP (High Fill Probability)'
      : openVolMult >= 1.8 && Math.abs(gapPct) >= 1.5
      ? 'BREAKAWAY / CONTINUATION GAP (Fade Risk High)'
      : 'EXHAUSTION / FADE CANDIDATE (Watch First 15-Min Low/High)';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Prev Day Close</div>
          <div className="mt-0.5 font-bold">{formatINR(prevClose)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">09:15 Auction Open</div>
          <div className={`mt-0.5 font-bold ${gapPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{formatINR(openPrice)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Overnight Gap</div>
          <div className={`mt-0.5 font-bold ${gapPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
            {gapSize >= 0 ? '+' : ''}₹{gapSize} ({gapPct >= 0 ? '+' : ''}{gapPct}%)
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">09:15–09:30 Volume</div>
          <div className="mt-0.5 font-bold">{openVolMult.toFixed(1)}× Avg</div>
        </div>
      </div>

      <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/30 text-xs font-medium text-slate-800 dark:text-slate-200">
        Gap Classification: <strong className="font-mono">{classification}</strong>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Prev Close</span><span className="font-mono">₹{prevClose}</span></div>
          <input type="range" min={200} max={3000} step={50} value={prevClose} onChange={(e) => setPrevClose(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Opening Gap %</span><span className="font-mono">{gapPct >= 0 ? '+' : ''}{gapPct}%</span></div>
          <input type="range" min={-5} max={5} step={0.2} value={gapPct} onChange={(e) => setGapPct(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Opening Volume Multiple</span><span className="font-mono">{openVolMult.toFixed(1)}×</span></div>
          <input type="range" min={0.5} max={4} step={0.1} value={openVolMult} onChange={(e) => setOpenVolMult(Number(e.target.value))} className="w-full accent-amber-500" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="Gap (%) = [(Open_t − Close_{t−1}) / Close_{t−1}] × 100. Discovered during NSE Pre-Open Call Auction (09:00–09:08 IST)."
        assumptions="High opening volume (≥1.8×) signals institutional order imbalance; wait for first 15-min range before acting."
        limitations="Large corporate-event gaps (earnings/RBI) can remain unfilled for weeks—blindly shorting every gap-up is a common beginner trap."
      />
    </div>
  );
}

// 11. Daily Loss Limit & Hard Kill-Switch Simulator
export function DailyLossKillSwitchVisualizer() {
  const [capital, setCapital] = useState(100000);
  const [dailyCapPct, setDailyCapPct] = useState(2);
  const [revengeSeq, setRevengeSeq] = useState<'BAD_DAY' | 'NORMAL_DAY'>('BAD_DAY');

  const pnls = revengeSeq === 'BAD_DAY' ? [-950, -1100, -1400, -2200, -3100, -1800] : [-900, 1850, -850, 2100, -700, 1200];
  const sim = useMemo(() => simulateDailyKillSwitch(capital, dailyCapPct, pnls), [capital, dailyCapPct, pnls]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setRevengeSeq('BAD_DAY')}
            className={`px-3 py-1 rounded-md font-medium ${revengeSeq === 'BAD_DAY' ? 'bg-rose-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
          >
            Tilt / Revenge Spiral Day
          </button>
          <button
            type="button"
            onClick={() => setRevengeSeq('NORMAL_DAY')}
            className={`px-3 py-1 rounded-md font-medium ${revengeSeq === 'NORMAL_DAY' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
          >
            Disciplined Session
          </button>
        </div>
        <span className="font-mono text-slate-500">Hard Daily Cap: -{formatINR(sim.maxDailyLossRupees, 0)} ({dailyCapPct}%)</span>
      </div>

      <div className="grid grid-cols-6 gap-2 text-center font-mono tabular-nums text-[11px]">
        {pnls.map((p, idx) => {
          const blocked = sim.triggeredAtTrade !== null && idx + 1 > sim.triggeredAtTrade;
          return (
            <div
              key={idx}
              className={`p-2 rounded-lg border ${
                blocked
                  ? 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 opacity-50 line-through'
                  : p >= 0
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
              }`}
            >
              <div className="text-[10px] text-slate-500">Trade {idx + 1}</div>
              <div className="font-bold mt-0.5">{p >= 0 ? '+' : ''}₹{p}</div>
              {blocked && <div className="text-[9px] text-blue-500 no-underline">BLOCKED</div>}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Without Kill-Switch</div>
          <div className={`mt-0.5 font-bold ${sim.unconstrainedPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{formatINR(sim.unconstrainedPnl, 0)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">With Kill-Switch ({sim.tradesBlocked} blocked)</div>
          <div className={`mt-0.5 font-bold ${sim.lockedPnl >= 0 ? 'text-emerald-500' : 'text-amber-500'}`}>{formatINR(sim.lockedPnl, 0)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
          <div className="text-[11px] font-sans text-emerald-700 dark:text-emerald-400">Capital Preserved</div>
          <div className="mt-0.5 font-bold text-emerald-600 dark:text-emerald-400">+{formatINR(sim.capitalSaved, 0)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Trading Capital</span><span className="font-mono">{formatINR(capital, 0)}</span></div>
          <input type="range" min={25000} max={500000} step={25000} value={capital} onChange={(e) => setCapital(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Daily Loss Cap %</span><span className="font-mono">{dailyCapPct}%</span></div>
          <input type="range" min={1} max={5} step={0.5} value={dailyCapPct} onChange={(e) => setDailyCapPct(Number(e.target.value))} className="w-full accent-rose-500" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="Daily Max Loss = Capital × MaxDailyLoss%. When Cumulative Realized + MTM P&L ≤ −DailyMaxLoss, broker kill-switch blocks further entries."
        assumptions="Fixed-percentage risk discipline (typically 2% daily cap = 2× 1% per-trade risk)."
        limitations="Kill-switch only works if enforced on the broker terminal—manual willpower fails during emotional revenge tilt."
      />
    </div>
  );
}

// 12. Option Chain OI, Change in OI, Max Pain & PCR Visualizer
const BASE_OC_ROWS: SimOptionChainRow[] = [
  { strike: 24400, callOi: 14, callChgOi: -2, putOi: 58, putChgOi: 12 },
  { strike: 24500, callOi: 22, callChgOi: 3, putOi: 96, putChgOi: 24 },
  { strike: 24600, callOi: 38, callChgOi: 8, putOi: 82, putChgOi: 18 },
  { strike: 24700, callOi: 66, callChgOi: 14, putOi: 70, putChgOi: 11 },
  { strike: 24800, callOi: 92, callChgOi: 26, putOi: 42, putChgOi: -4 },
  { strike: 24900, callOi: 112, callChgOi: 34, putOi: 24, putChgOi: -6 },
  { strike: 25000, callOi: 130, callChgOi: 28, putOi: 16, putChgOi: -3 },
];

export function OptionChainOiPcrVisualizer() {
  const [putWritingBoost, setPutWritingBoost] = useState(1.0);
  const [callWritingBoost, setCallWritingBoost] = useState(1.0);

  const rows = useMemo(
    () =>
      BASE_OC_ROWS.map((r) => ({
        ...r,
        putOi: Math.round(r.putOi * putWritingBoost),
        callOi: Math.round(r.callOi * callWritingBoost),
      })),
    [putWritingBoost, callWritingBoost]
  );
  const stats = useMemo(() => analyzeOptionChainOi(rows), [rows]);
  const maxOi = Math.max(...rows.flatMap((r) => [r.callOi, r.putOi]), 1);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Put-Call Ratio (PCR)</div>
          <div className={`mt-0.5 text-sm font-bold ${stats.pcr >= 1.1 ? 'text-emerald-500' : stats.pcr <= 0.8 ? 'text-rose-500' : 'text-blue-500'}`}>
            {stats.pcr.toFixed(2)}
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Max Put Wall (Support)</div>
          <div className="mt-0.5 text-sm font-bold text-emerald-500">{stats.maxPutWall}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Max Call Wall (Resist)</div>
          <div className="mt-0.5 text-sm font-bold text-rose-500">{stats.maxCallWall}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Calculated Max Pain</div>
          <div className="mt-0.5 text-sm font-bold text-amber-500">{stats.maxPainStrike}</div>
        </div>
      </div>

      <div className="space-y-1.5 text-xs font-mono tabular-nums">
        {rows.map((r) => (
          <div key={r.strike} className="grid grid-cols-11 items-center gap-2">
            <div className="col-span-4 flex items-center justify-end gap-1.5">
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400">{r.putOi}L</span>
              <div className="h-3.5 bg-emerald-500/75 rounded-l" style={{ width: `${(r.putOi / maxOi) * 100}%` }} />
            </div>
            <div className={`col-span-3 text-center font-semibold ${r.strike === stats.maxPainStrike ? 'text-amber-500' : 'text-slate-700 dark:text-slate-200'}`}>
              {r.strike}
            </div>
            <div className="col-span-4 flex items-center gap-1.5">
              <div className="h-3.5 bg-rose-500/75 rounded-r" style={{ width: `${(r.callOi / maxOi) * 100}%` }} />
              <span className="text-[10px] text-rose-500">{r.callOi}L</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Put Writing Intensity (Support)</span><span className="font-mono">{putWritingBoost.toFixed(1)}×</span></div>
          <input type="range" min={0.4} max={2.0} step={0.1} value={putWritingBoost} onChange={(e) => setPutWritingBoost(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Call Writing Intensity (Resistance)</span><span className="font-mono">{callWritingBoost.toFixed(1)}×</span></div>
          <input type="range" min={0.4} max={2.0} step={0.1} value={callWritingBoost} onChange={(e) => setCallWritingBoost(Number(e.target.value))} className="w-full accent-rose-500" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="PCR = ΣPutOI / ΣCallOI. Max Pain minimizes Σ[max(0, S−K)·CallOI + max(0, K−S)·PutOI] across candidate expiry prices S."
        assumptions="Option writers (sellers) dominate institutional OI; Put OI builds support floors and Call OI builds overhead resistance ceilings."
        limitations="Short-covering squeezes can blow straight through a high Call OI wall; always confirm OI shifts alongside live price action."
      />
    </div>
  );
}

// 13. IV Crush Event Simulator
export function IvCrushVisualizer() {
  const [spotMove, setSpotMove] = useState(110);
  const [ivPre, setIvPre] = useState(28);
  const [ivPost, setIvPost] = useState(14);
  const [dtePre, setDtePre] = useState(6);

  const res = useMemo(
    () =>
      simulateIvCrushEvent({
        spotPre: 24700,
        spotMovePts: spotMove,
        strike: 24700,
        optionType: 'CE',
        dtePre,
        ivPrePct: ivPre,
        ivPostPct: ivPost,
        lotSize: 75,
      }),
    [spotMove, ivPre, ivPost, dtePre]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Pre-Event ATM Call</div>
          <div className="mt-0.5 font-bold">₹{res.prePrice}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Post-Event Call</div>
          <div className="mt-0.5 font-bold">₹{res.postPrice}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Delta vs Vega Impact</div>
          <div className="mt-0.5 font-bold">
            <span className="text-emerald-500">{res.deltaContribution >= 0 ? '+' : ''}₹{res.deltaContribution}</span> /{' '}
            <span className="text-rose-500">₹{res.vegaShockContribution}</span>
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Net Buyer P&amp;L (1 Lot)</div>
          <div className={`mt-0.5 text-sm font-bold ${res.netPnlPerLot >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
            {res.netPnlPerLot >= 0 ? '+' : ''}{formatINR(res.netPnlPerLot, 0)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Event Spot Move</span><span className="font-mono">{spotMove >= 0 ? '+' : ''}{spotMove} pts</span></div>
          <input type="range" min={-300} max={400} step={10} value={spotMove} onChange={(e) => setSpotMove(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Pre-Event IV</span><span className="font-mono">{ivPre}%</span></div>
          <input type="range" min={14} max={45} step={1} value={ivPre} onChange={(e) => setIvPre(Number(e.target.value))} className="w-full accent-amber-500" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Post-Event IV</span><span className="font-mono">{ivPost}%</span></div>
          <input type="range" min={8} max={35} step={1} value={ivPost} onChange={(e) => setIvPost(Number(e.target.value))} className="w-full accent-rose-500" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Days to Expiry</span><span className="font-mono">{dtePre}d</span></div>
          <input type="range" min={2} max={25} step={1} value={dtePre} onChange={(e) => setDtePre(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="PostPrice = BS(Spot+ΔS, K, T−1/365, r, IV_post). Net Change ≈ Δ·ΔS + ½Γ·(ΔS)² + Θ·(1d) + ν·(IV_post − IV_pre)."
        assumptions="NIFTY 24,700 ATM Call, Lot Size 75, r = 6.8%, 1-day overnight event gap (RBI policy, Union Budget, or corporate earnings)."
        limitations="Real volatility smiles shift differently across OTM vs ATM strikes; bid-ask spreads also widen sharply right after event prints."
      />
    </div>
  );
}

// 14. Bull Put & Bear Call Credit Spread Payoff Visualizer
const CREDIT_SPREADS: Record<'bull_put' | 'bear_call', { label: string; legs: OptionStrategyLeg[]; note: string }> = {
  bull_put: {
    label: 'Bull Put Credit Spread (Bullish / Neutral)',
    note: 'Sell 24,600 PE @ ₹135 + Buy 24,400 PE @ ₹65 → Net Credit ₹70/unit (₹5,250/lot). Wins if NIFTY stays above 24,530!',
    legs: [
      { id: 'bp1', action: 'SELL', type: 'PE', strike: 24600, premium: 135, lots: 1, lotSize: 75, iv: 0.145, expiryDays: 10 },
      { id: 'bp2', action: 'BUY', type: 'PE', strike: 24400, premium: 65, lots: 1, lotSize: 75, iv: 0.145, expiryDays: 10 },
    ],
  },
  bear_call: {
    label: 'Bear Call Credit Spread (Bearish / Neutral)',
    note: 'Sell 24,800 CE @ ₹140 + Buy 25,000 CE @ ₹68 → Net Credit ₹72/unit (₹5,400/lot). Wins if NIFTY stays below 24,872!',
    legs: [
      { id: 'bc1', action: 'SELL', type: 'CE', strike: 24800, premium: 140, lots: 1, lotSize: 75, iv: 0.145, expiryDays: 10 },
      { id: 'bc2', action: 'BUY', type: 'CE', strike: 25000, premium: 68, lots: 1, lotSize: 75, iv: 0.145, expiryDays: 10 },
    ],
  },
};

export function CreditSpreadsVisualizer({ frame }: VisualizerProps) {
  const [spreadId, setSpreadId] = useState<'bull_put' | 'bear_call'>('bull_put');
  const [dte, setDte] = useState(8);
  const spread = CREDIT_SPREADS[spreadId];
  const res = useMemo(
    () =>
      evaluateOptionsStrategy(
        spread.legs.map((l) => ({ ...l, expiryDays: dte })),
        24700,
        dte
      ),
    [spread, dte]
  );

  const pts = res.points;
  const idx = Math.min(pts.length - 1, Math.max(0, Math.round((frame / 100) * (pts.length - 1))));
  const active = pts[idx] ?? pts[0];
  const minY = Math.min(...pts.map((p) => Math.min(p.expiryPnl, p.t0Pnl)), -10000);
  const maxY = Math.max(...pts.map((p) => Math.max(p.expiryPnl, p.t0Pnl)), 6000);
  const W = 600;
  const H = 190;
  const xOf = (i: number) => 28 + (i / Math.max(1, pts.length - 1)) * (W - 56);
  const yOf = (v: number) => 16 + ((maxY - v) / Math.max(1, maxY - minY)) * (H - 32);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {(['bull_put', 'bear_call'] as const).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setSpreadId(id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium border whitespace-nowrap ${
              spreadId === id ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {CREDIT_SPREADS[id].label}
          </button>
        ))}
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
        <line x1="20" y1={yOf(0)} x2={W - 20} y2={yOf(0)} stroke="#64748B" strokeDasharray="4 4" />
        <polyline fill="none" stroke="#3B82F6" strokeWidth="2" strokeDasharray="4 3" points={pts.map((p, i) => `${xOf(i)},${yOf(p.t0Pnl)}`).join(' ')} />
        <polyline fill="none" stroke="#10B981" strokeWidth="2.8" points={pts.map((p, i) => `${xOf(i)},${yOf(p.expiryPnl)}`).join(' ')} />
        <circle cx={xOf(idx)} cy={yOf(active.expiryPnl)} r="5" fill={active.expiryPnl >= 0 ? '#10B981' : '#EF4444'} />
      </svg>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Max Credit Profit</div>
          <div className="mt-0.5 font-bold text-emerald-500">{res.maxProfit === 'UNLIMITED' ? 'UNLIMITED' : formatINR(res.maxProfit, 0)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Capped Max Loss</div>
          <div className="mt-0.5 font-bold text-rose-500">{res.maxLoss === 'UNLIMITED' ? 'UNLIMITED' : formatINR(res.maxLoss, 0)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Breakeven</div>
          <div className="mt-0.5 font-bold">{res.breakevens.map((b) => Math.round(b)).join(', ') || '—'}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Expiry P&amp;L @ {active.spot}</div>
          <div className={`mt-0.5 font-bold ${active.expiryPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{formatINR(active.expiryPnl, 0)}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-600 dark:text-slate-300">{spread.note}</span>
        <div className="flex items-center gap-2">
          <span className="text-slate-500">T+0 DTE:</span>
          <input type="range" min={1} max={25} value={dte} onChange={(e) => setDte(Number(e.target.value))} className="w-28 accent-blue-600" />
          <span className="font-mono">{dte}d</span>
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="Credit Spread Max Profit = NetCredit × LotSize; Max Loss = (StrikeWidth − NetCredit) × LotSize; Bull Put BE = ShortPut − NetCredit; Bear Call BE = ShortCall + NetCredit."
        assumptions="NIFTY Lot Size 75, IV 14.5%, simultaneous hedged execution (buy protective wing first under SEBI Peak Margin)."
        limitations="Credit spreads carry asymmetric risk-reward (higher win probability, larger max loss than max profit); size conservatively."
      />
    </div>
  );
}

// 15. SPAN Margin & Physical Expiry Pin-Risk Educational Simulator
export function SpanMarginPinRiskVisualizer() {
  const [isSingleStock, setIsSingleStock] = useState(true);
  const [spot, setSpot] = useState(1412);
  const [shortStrike, setShortStrike] = useState(1410);
  const [wingWidth, setWingWidth] = useState(40);
  const [dte, setDte] = useState(1);

  const lotSize = isSingleStock ? 500 : 75;
  const effSpot = isSingleStock ? spot : 24700 + (spot - 1400) * 5;
  const effStrike = isSingleStock ? shortStrike : 24700 + (shortStrike - 1400) * 5;
  const effWing = isSingleStock ? wingWidth : wingWidth * 5;

  const est = useMemo(
    () =>
      estimateSpanAndPinRisk({
        spot: effSpot,
        shortStrike: effStrike,
        hedgeWingWidth: effWing,
        lotSize,
        ivPct: 18,
        isSingleStock,
        daysToExpiry: dte,
      }),
    [effSpot, effStrike, effWing, lotSize, isSingleStock, dte]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setIsSingleStock(true)}
            className={`px-3 py-1 rounded-md font-medium ${isSingleStock ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
          >
            Single-Stock (Physical Settlement)
          </button>
          <button
            type="button"
            onClick={() => setIsSingleStock(false)}
            className={`px-3 py-1 rounded-md font-medium ${!isSingleStock ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
          >
            NIFTY Index (Cash Settled)
          </button>
        </div>
        <span className={`font-mono font-bold ${est.pinRiskLevel === 'HIGH_PIN_RISK' ? 'text-rose-500' : est.pinRiskLevel === 'MODERATE' ? 'text-amber-500' : 'text-emerald-500'}`}>
          Pin Risk: {est.pinRiskLevel} ({est.pinDistancePct}% from strike)
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Naked SPAN+Exp Est.</div>
          <div className="mt-0.5 font-bold text-rose-500">{formatINR(est.nakedMarginEst, 0)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
          <div className="text-[11px] font-sans text-emerald-700 dark:text-emerald-400">Hedged Margin Est.</div>
          <div className="mt-0.5 font-bold text-emerald-600 dark:text-emerald-400">
            {formatINR(est.hedgedMarginEst, 0)} (-{est.marginSavedPct}%)
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Contract Notional</div>
          <div className="mt-0.5 font-bold">{formatINR(est.contractNotional, 0)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Physical Delivery Margin</div>
          <div className={`mt-0.5 font-bold ${est.physicalMarginAtExpiry > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
            {est.physicalMarginAtExpiry > 0 ? formatINR(est.physicalMarginAtExpiry, 0) : '₹0 (Cash / OTM)'}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Spot Price</span><span className="font-mono">₹{effSpot}</span></div>
          <input type="range" min={1340} max={1480} step={2} value={spot} onChange={(e) => setSpot(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Short Call Strike</span><span className="font-mono">₹{effStrike}</span></div>
          <input type="range" min={1350} max={1470} step={5} value={shortStrike} onChange={(e) => setShortStrike(Number(e.target.value))} className="w-full accent-amber-500" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Protective Wing Width</span><span className="font-mono">{effWing === 0 ? 'Naked' : `₹${effWing}`}</span></div>
          <input type="range" min={0} max={100} step={10} value={wingWidth} onChange={(e) => setWingWidth(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Days to Expiry (E-n)</span><span className="font-mono">E-{dte}</span></div>
          <input type="range" min={0} max={10} step={1} value={dte} onChange={(e) => setDte(Number(e.target.value))} className="w-full accent-rose-500" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="Hedged Margin ≈ 1.18×(WingWidth×LotSize) + ExposureFloor; Single-Stock ITM Physical Margin escalates E-4 (40%) → E-2 (65%) → E-day (100% of Notional)."
        assumptions="Educational approximation of NSE Clearing (NCL) SPAN + Exposure framework; actual exchange SPAN uses 16-scenario risk arrays."
        limitations="Broker-specific physical delivery margins and intraday Peak Margin snapshots vary by scrip volatility—always square off ITM stock options before E-2."
      />
    </div>
  );
}

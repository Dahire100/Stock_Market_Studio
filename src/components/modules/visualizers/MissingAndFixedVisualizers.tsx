import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { formatINR } from '../../../lib/utils.ts';
import type { VisualizerProps } from './GeneralAndInvestingVisualizers.tsx';
import { VisualizerExplainerFooter } from './VisualizerExplainerFooter.tsx';

// 1. OHLC Anatomy, Market Structure (HH-HL / LH-LL) & Support/Resistance Role Reversal (Ch 5)
export function MarketStructureSrVisualizer({ frame }: VisualizerProps) {
  const [showRoleReversal, setShowRoleReversal] = useState(true);
  const progress = Math.min(1, Math.max(0.08, frame / 100));

  const swingPoints = [
    { x: 40, y: 138, label: 'HL1', price: 2420 },
    { x: 115, y: 92, label: 'HH1', price: 2495 },
    { x: 185, y: 116, label: 'HL2', price: 2458 },
    { x: 265, y: 72, label: 'Resistance / HH2', price: 2535 },
    { x: 330, y: 96, label: 'HL3', price: 2498 },
    { x: 410, y: 42, label: 'Breakout', price: 2582 },
    { x: 475, y: 72, label: 'Retest (S=R)', price: 2535 },
    { x: 560, y: 26, label: 'HH3', price: 2610 },
  ];

  const visibleCount = Math.max(2, Math.round(progress * swingPoints.length));
  const activePoints = swingPoints.slice(0, visibleCount);
  const pathD = activePoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
        <span>Price Action Structure · HH-HL Uptrend &amp; Resistance-to-Support Flip</span>
        <button
          type="button"
          onClick={() => setShowRoleReversal((v) => !v)}
          className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500"
        >
          {showRoleReversal ? 'Hide S/R Flip Zone' : 'Show S/R Flip Zone'}
        </button>
      </div>

      <svg viewBox="0 0 600 170" className="w-full h-44 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
        {showRoleReversal && (
          <>
            <rect x="24" y="66" width="552" height="12" fill="rgba(59,130,246,0.12)" />
            <line x1="24" y1="72" x2="576" y2="72" stroke="#3B82F6" strokeDasharray="5 4" strokeWidth="1.5" />
            <text x="30" y="62" fontSize="9.5" fill="#3B82F6" className="font-mono">
              ₹2,535 Key Level (Resistance → Flips to Support on Retest)
            </text>
          </>
        )}

        <path d={pathD} fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinejoin="round" />

        {activePoints.map((pt) => (
          <g key={pt.label}>
            <circle cx={pt.x} cy={pt.y} r="4.5" fill="#10B981" stroke="#fff" strokeWidth="1.5" />
            <text
              x={pt.x}
              y={pt.y > 105 ? pt.y + 14 : pt.y - 8}
              textAnchor="middle"
              fontSize="9"
              fill="#64748B"
              className="font-mono"
            >
              {pt.label}
            </text>
          </g>
        ))}
      </svg>

      <div className="grid grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500">Current Regime</div>
          <div className="mt-0.5 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
            {visibleCount >= 6 ? 'Breakout & Retest' : 'HH-HL Accumulation'}
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500">Latest Swing</div>
          <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100">
            {activePoints[activePoints.length - 1].label} · {formatINR(activePoints[activePoints.length - 1].price)}
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500">Invalidation</div>
          <div className="mt-0.5 font-mono font-semibold text-rose-600 dark:text-rose-400">Close &lt; Prior HL</div>
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="Uptrend = Higher Highs (HH) + Higher Lows (HL); Breakout Valid = Close > Resistance + Retest Hold"
        assumptions="Swing pivots are identified cleanly without intraday noise spikes; volume confirms expansion."
        limitations="False breakouts can briefly pierce ₹2,535 before snapping back below the range."
      />
    </div>
  );
}

// 2. Cash Flow Statement: CFO, CFI, CFF & Free Cash Flow (Ch 4)
export function CashFlowWaterfallVisualizer({ frame }: VisualizerProps) {
  const [pat, setPat] = useState(1200);
  const [cfo, setCfo] = useState(1480);
  const [capex, setCapex] = useState(520);
  const [cff, setCff] = useState(-340);

  const fcf = cfo - capex;
  const netCashChange = cfo - capex + cff;
  const conversionPct = pat > 0 ? (cfo / pat) * 100 : 0;
  const reveal = Math.min(1, Math.max(0.15, frame / 100));

  const bars = [
    { label: 'Net Profit (PAT)', value: pat, color: 'bg-slate-500' },
    { label: 'Operating CF (CFO)', value: cfo, color: 'bg-emerald-500' },
    { label: 'CapEx (-CFI)', value: -capex, color: 'bg-amber-500' },
    { label: 'Free Cash Flow (FCF)', value: fcf, color: fcf >= 0 ? 'bg-blue-600' : 'bg-rose-500' },
    { label: 'Financing CF (CFF)', value: cff, color: cff >= 0 ? 'bg-indigo-500' : 'bg-rose-400' },
  ];

  const maxAbs = Math.max(1, ...bars.map((b) => Math.abs(b.value)));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
        <span>Cash Flow Statement Waterfall (₹ Crore)</span>
        <span className={conversionPct >= 100 ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-amber-600 dark:text-amber-400 font-semibold'}>
          CFO / PAT = {conversionPct.toFixed(0)}% {conversionPct >= 100 ? '(High Cash Quality)' : '(Watch Receivables)'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <label className="space-y-1">
          <span className="text-slate-500">CFO: ₹{cfo} Cr</span>
          <input type="range" min={400} max={2400} step={40} value={cfo} onChange={(e) => setCfo(Number(e.target.value))} className="w-full accent-emerald-600" />
        </label>
        <label className="space-y-1">
          <span className="text-slate-500">CapEx: ₹{capex} Cr</span>
          <input type="range" min={100} max={1400} step={40} value={capex} onChange={(e) => setCapex(Number(e.target.value))} className="w-full accent-amber-500" />
        </label>
        <label className="space-y-1">
          <span className="text-slate-500">PAT: ₹{pat} Cr</span>
          <input type="range" min={400} max={2000} step={40} value={pat} onChange={(e) => setPat(Number(e.target.value))} className="w-full accent-blue-600" />
        </label>
      </div>

      <div className="space-y-2.5 p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
        {bars.map((b, idx) => {
          const widthPct = Math.round((Math.abs(b.value) / maxAbs) * 100 * reveal);
          return (
            <div key={b.label} className="space-y-1">
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-slate-600 dark:text-slate-300">{b.label}</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {b.value >= 0 ? `+₹${b.value}` : `-₹${Math.abs(b.value)}`} Cr
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ width: `${Math.max(4, widthPct)}%` }}
                  transition={{ duration: 0.25, delay: idx * 0.03 }}
                  className={`h-full rounded-full ${b.color}`}
                />
              </div>
            </div>
          );
        })}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between text-xs font-mono">
          <span className="text-slate-500">Net Cash Flow (CFO − CapEx + CFF)</span>
          <span className={`font-semibold ${netCashChange >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            {netCashChange >= 0 ? '+' : ''}₹{netCashChange} Cr
          </span>
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="FCF = CFO − CapEx; Cash Conversion = CFO / Net Profit (PAT)"
        assumptions="CFI consists primarily of maintenance & growth CapEx; CFF reflects debt repayment/dividends."
        limitations="One-off working capital releases can temporarily inflate CFO above sustainable earnings."
      />
    </div>
  );
}

// 3. Valuation Multiples & Profitability: P/E, P/B, PEG, ROE & ROCE (Ch 4)
export function ValuationMultiplesVisualizer({ frame }: VisualizerProps) {
  const [price, setPrice] = useState(1450);
  const [eps, setEps] = useState(58);
  const [growthPct, setGrowthPct] = useState(22);
  const [bookValue, setBookValue] = useState(320);

  const pe = eps > 0 ? price / eps : 0;
  const pb = bookValue > 0 ? price / bookValue : 0;
  const peg = growthPct > 0 ? pe / growthPct : 0;
  const roe = bookValue > 0 ? (eps / bookValue) * 100 : 0;
  const gaugeProgress = Math.min(1, Math.max(0.2, frame / 100));

  const verdict =
    peg < 1 ? 'GARP / Undervalued (PEG < 1)' : peg <= 1.6 ? 'Fairly Valued (PEG 1.0–1.6)' : 'Rich / Priced for Perfection';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
        <span>Valuation Multiples Lab · P/E, P/B, PEG &amp; ROE</span>
        <span className="font-semibold text-blue-600 dark:text-blue-400">{verdict}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <label className="space-y-1">
          <span className="text-slate-500">Share Price: {formatINR(price)}</span>
          <input type="range" min={500} max={3000} step={25} value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full accent-blue-600" />
        </label>
        <label className="space-y-1">
          <span className="text-slate-500">EPS: {formatINR(eps)}</span>
          <input type="range" min={20} max={120} step={2} value={eps} onChange={(e) => setEps(Number(e.target.value))} className="w-full accent-emerald-600" />
        </label>
        <label className="space-y-1">
          <span className="text-slate-500">EPS Growth: {growthPct}%/yr</span>
          <input type="range" min={5} max={40} step={1} value={growthPct} onChange={(e) => setGrowthPct(Number(e.target.value))} className="w-full accent-amber-500" />
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        {[
          { label: 'P/E Multiple', val: `${pe.toFixed(1)}×`, bar: Math.min(100, (pe / 50) * 100 * gaugeProgress), color: 'bg-blue-600' },
          { label: 'P/B Multiple', val: `${pb.toFixed(2)}×`, bar: Math.min(100, (pb / 10) * 100 * gaugeProgress), color: 'bg-indigo-500' },
          { label: 'PEG Ratio', val: peg.toFixed(2), bar: Math.min(100, (peg / 3) * 100 * gaugeProgress), color: peg <= 1.2 ? 'bg-emerald-500' : 'bg-rose-500' },
          { label: 'Implied ROE', val: `${roe.toFixed(1)}%`, bar: Math.min(100, (roe / 35) * 100 * gaugeProgress), color: roe >= 15 ? 'bg-emerald-500' : 'bg-amber-500' },
        ].map((card) => (
          <div key={card.label} className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-[11px] text-slate-500">{card.label}</div>
            <div className="text-base font-mono font-bold text-slate-900 dark:text-slate-100">{card.val}</div>
            <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className={`h-full rounded-full ${card.color}`} style={{ width: `${Math.round(card.bar)}%` }} />
            </div>
          </div>
        ))}
      </div>

      <VisualizerExplainerFooter
        formula="P/E = Price / EPS; P/B = Price / Book Value; PEG = (P/E) / EPS Growth%; ROE = EPS / BVPS"
        assumptions="Forward EPS growth is sustainable over 3–5 years without equity dilution."
        limitations="High-cyclical stocks look artificially cheap on trailing P/E right at cycle peaks."
      />
    </div>
  );
}

// 4. Volatility Strategies: Long/Short Straddle & Strangle (Ch 11)
export function VolatilityStraddleVisualizer({ frame }: VisualizerProps) {
  const [mode, setMode] = useState<'long_straddle' | 'short_straddle' | 'long_strangle'>('long_straddle');
  const spot = 25000;
  const atmPremium = 210;
  const otmPremium = 95;
  const wing = 200;

  const animatedSpot = useMemo(() => {
    const offset = Math.sin((frame / 100) * Math.PI * 2) * 550;
    return Math.round(spot + offset);
  }, [frame]);

  const payoffAt = (s: number) => {
    if (mode === 'long_straddle') {
      return Math.abs(s - spot) - atmPremium * 2;
    }
    if (mode === 'short_straddle') {
      return atmPremium * 2 - Math.abs(s - spot);
    }
    const callPay = Math.max(0, s - (spot + wing));
    const putPay = Math.max(0, spot - wing - s);
    return callPay + putPay - otmPremium * 2;
  };

  const points = useMemo(() => {
    const xs: Array<{ s: number; pnl: number }> = [];
    for (let s = 24200; s <= 25800; s += 50) {
      xs.push({ s, pnl: payoffAt(s) });
    }
    return xs;
  }, [mode]);

  const toX = (s: number) => 36 + ((s - 24200) / 1600) * 528;
  const toY = (pnl: number) => 86 - (pnl / 600) * 65;
  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.s)} ${toY(p.pnl)}`).join(' ');
  const currentPnl = payoffAt(animatedSpot);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['long_straddle', 'Long Straddle'],
              ['short_straddle', 'Short Straddle'],
              ['long_strangle', 'Long Strangle'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`px-2.5 py-1 rounded border text-xs font-medium ${
                mode === id
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="font-mono text-slate-500">
          Expiry Spot: <strong className="text-slate-900 dark:text-slate-100">{animatedSpot}</strong> · P&amp;L:{' '}
          <strong className={currentPnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
            {currentPnl >= 0 ? '+' : ''}
            {currentPnl} pts
          </strong>
        </span>
      </div>

      <svg viewBox="0 0 600 170" className="w-full h-44 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
        <line x1="36" y1="86" x2="564" y2="86" stroke="#94A3B8" strokeDasharray="4 4" />
        <line x1={toX(spot)} y1="16" x2={toX(spot)} y2="154" stroke="#CBD5E1" strokeDasharray="3 3" />
        <path d={pathD} fill="none" stroke={mode === 'short_straddle' ? '#F59E0B' : '#3B82F6'} strokeWidth="2.5" />
        <circle cx={toX(animatedSpot)} cy={toY(currentPnl)} r="5" fill={currentPnl >= 0 ? '#10B981' : '#EF4444'} stroke="#fff" strokeWidth="1.5" />
      </svg>

      <VisualizerExplainerFooter
        formula="Long Straddle P&L = |S_T − K| − (C + P); Breakevens = K ± (C + P)"
        assumptions="Payoff curve plotted at expiry on NIFTY 25,000 ATM strike without brokerage/STT."
        limitations="Short straddles carry unlimited tail risk on sudden overnight gap moves."
      />
    </div>
  );
}

// 5. Defined-Risk Range Income: Iron Condor & Iron Butterfly (Ch 11)
export function IronCondorVisualizer({ frame }: VisualizerProps) {
  const [strategy, setStrategy] = useState<'iron_condor' | 'iron_butterfly'>('iron_condor');
  const spot = 25000;
  const animatedSpot = Math.round(spot + Math.sin((frame / 100) * Math.PI * 2) * 500);

  const payoffAt = (s: number) => {
    if (strategy === 'iron_butterfly') {
      // Sell 25000 CE+PE for 320, Buy 25300 CE + 24700 PE for 120 => net credit 200
      const shortLoss = Math.abs(s - 25000);
      const wingProtect = Math.max(0, Math.abs(s - 25000) - 300);
      return 200 - shortLoss + wingProtect;
    }
    // Iron Condor: Sell 24800 PE + 25200 CE, Buy 24600 PE + 25400 CE => net credit 110, width 200
    const callLoss = Math.max(0, s - 25200) - Math.max(0, s - 25400);
    const putLoss = Math.max(0, 24800 - s) - Math.max(0, 24600 - s);
    return 110 - callLoss - putLoss;
  };

  const points = useMemo(() => {
    const out: Array<{ s: number; pnl: number }> = [];
    for (let s = 24300; s <= 25700; s += 25) {
      out.push({ s, pnl: payoffAt(s) });
    }
    return out;
  }, [strategy]);

  const toX = (s: number) => 36 + ((s - 24300) / 1400) * 528;
  const toY = (pnl: number) => 88 - (pnl / 260) * 65;
  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.s)} ${toY(p.pnl)}`).join(' ');
  const curPnl = payoffAt(animatedSpot);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setStrategy('iron_condor')}
            className={`px-2.5 py-1 rounded border font-medium ${
              strategy === 'iron_condor'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            Iron Condor (Wide Range)
          </button>
          <button
            type="button"
            onClick={() => setStrategy('iron_butterfly')}
            className={`px-2.5 py-1 rounded border font-medium ${
              strategy === 'iron_butterfly'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            Iron Butterfly (Pin Peak)
          </button>
        </div>
        <span className="font-mono text-slate-500">
          Spot: <strong className="text-slate-900 dark:text-slate-100">{animatedSpot}</strong> · Payoff:{' '}
          <strong className={curPnl >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
            {curPnl >= 0 ? '+' : ''}
            {curPnl} pts
          </strong>
        </span>
      </div>

      <svg viewBox="0 0 600 170" className="w-full h-44 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
        <rect
          x={toX(strategy === 'iron_condor' ? 24800 : 24800)}
          y="18"
          width={toX(strategy === 'iron_condor' ? 25200 : 25200) - toX(24800)}
          height="134"
          fill="rgba(16,185,129,0.08)"
        />
        <line x1="36" y1="88" x2="564" y2="88" stroke="#94A3B8" strokeDasharray="4 4" />
        <path d={pathD} fill="none" stroke="#10B981" strokeWidth="2.5" />
        <circle cx={toX(animatedSpot)} cy={toY(curPnl)} r="5" fill={curPnl >= 0 ? '#10B981' : '#EF4444'} stroke="#fff" strokeWidth="1.5" />
      </svg>

      <VisualizerExplainerFooter
        formula="Max Profit = Net Credit; Max Loss = Wing Width − Net Credit"
        assumptions="All 4 legs share the same expiry and are held to settlement."
        limitations="Early assignment or illiquid far-OTM wings can distort realized slippage."
      />
    </div>
  );
}

// 6. Quantitative Finance: Log Returns & Purged Walk-Forward CV (Ch 16)
export function QuantTimeSeriesMlVisualizer({ frame }: VisualizerProps) {
  const activeFold = Math.min(3, Math.floor((frame / 100) * 4));
  const folds = [
    { trainEnd: 40, embargoEnd: 46, testEnd: 60 },
    { trainEnd: 52, embargoEnd: 58, testEnd: 72 },
    { trainEnd: 64, embargoEnd: 70, testEnd: 84 },
    { trainEnd: 76, embargoEnd: 82, testEnd: 98 },
  ];
  const f = folds[activeFold];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
        <span>Purged Walk-Forward Time-Series Cross-Validation</span>
        <span className="text-blue-600 dark:text-blue-400 font-semibold">Fold {activeFold + 1} of 4 Active</span>
      </div>

      <div className="space-y-2.5 p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
        {folds.map((fold, idx) => (
          <div key={idx} className={`space-y-1 ${idx === activeFold ? 'opacity-100' : 'opacity-45'}`}>
            <div className="flex justify-between text-[11px] font-mono text-slate-500">
              <span>Split {idx + 1}</span>
              <span>
                Train 0–{fold.trainEnd}% · Embargo {fold.trainEnd}–{fold.embargoEnd}% · OOS Test {fold.embargoEnd}–{fold.testEnd}%
              </span>
            </div>
            <div className="h-3.5 rounded bg-slate-200 dark:bg-slate-800 flex overflow-hidden">
              <div className="bg-blue-600 h-full" style={{ width: `${fold.trainEnd}%` }} />
              <div className="bg-amber-500 h-full" style={{ width: `${fold.embargoEnd - fold.trainEnd}%` }} />
              <div className="bg-emerald-500 h-full" style={{ width: `${fold.testEnd - fold.embargoEnd}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500">Log Return</div>
          <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100">r_t = ln(P_t / P_t-1)</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500">Embargo Gap</div>
          <div className="mt-0.5 font-mono font-semibold text-amber-600 dark:text-amber-400">{f.embargoEnd - f.trainEnd}% Buffer</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500">Leakage Guard</div>
          <div className="mt-0.5 font-mono font-semibold text-emerald-600 dark:text-emerald-400">Zero Look-Ahead</div>
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="r_t = ln(P_t / P_{t-1}); OOS Sharpe = √252 · μ(r_test) / σ(r_test)"
        assumptions="Features use strictly lagged bars (t−1) and an embargo window separates train from test."
        limitations="Standard random K-Fold leaks overlapping serial correlation and invalidates backtests."
      />
    </div>
  );
}

// 7. NCL Clearing, SEBI Peak Margin, Early Pay-In & Auction Microstructure (Ch 24)
export function ClearingSettlementVisualizer({ frame }: VisualizerProps) {
  const stepIndex = Math.min(4, Math.floor((frame / 100) * 5));
  const stages = [
    { title: 'T+0 Trade Executed', desc: 'NSE/BSE order matches → sent to NCL / ICCL', tag: 'T+0 09:30' },
    { title: '4× Peak Margin Snapshots', desc: 'Clearing Corp samples intraday peak margin vs upfront cash', tag: 'Intraday' },
    { title: 'EOD Multilateral Netting', desc: 'Buy/Sell obligations netted per broker & client UCC', tag: 'T+0 16:30' },
    { title: 'Early Pay-In (EPI) & Pledge', desc: 'CDSL/NSDL block shares early to release sell margin', tag: 'EPI' },
    { title: 'T+1 Payout / Auction', desc: 'Funds & shares settle T+1; short-deliveries go to auction', tag: 'T+1 11:00' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
        <span>NCL Clearing, Peak Margin &amp; T+1 Settlement Pipeline</span>
        <span className="text-blue-600 dark:text-blue-400 font-semibold">Stage {stepIndex + 1}/5</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
        {stages.map((st, idx) => {
          const active = idx === stepIndex;
          const done = idx < stepIndex;
          return (
            <motion.div
              key={st.title}
              animate={{ scale: active ? 1.03 : 1 }}
              className={`p-3 rounded-lg border text-xs transition-colors ${
                active
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40'
                  : done
                    ? 'border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120]'
              }`}
            >
              <div className="text-[10px] font-mono text-slate-400">{st.tag}</div>
              <div className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{st.title}</div>
              <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300 leading-snug">{st.desc}</p>
            </motion.div>
          );
        })}
      </div>

      <VisualizerExplainerFooter
        formula="Peak Margin Penalty = Shortfall% × (0.5% to 5% tiered SEBI schedule)"
        assumptions="Client trades equity delivery/intraday through a SEBI-registered clearing member."
        limitations="Auction close-out price can exceed the original trade price by up to +20% on short-deliveries."
      />
    </div>
  );
}

// 8. Trading Psychology, Behavioral Biases & Discipline Curve (Ch 23)
export function PsychologyBiasesVisualizer({ frame }: VisualizerProps) {
  const [selectedBias, setSelectedBias] = useState<'fomo' | 'revenge' | 'loss_aversion'>('revenge');
  const progress = Math.min(1, Math.max(0.15, frame / 100));

  const trades = 12;
  const visibleTrades = Math.max(2, Math.round(progress * trades));

  const ruleCurve = [100, 103, 101, 105, 108, 106, 110, 113, 111, 116, 120, 124];
  const biasCurves = {
    fomo: [100, 102, 97, 94, 98, 92, 89, 91, 86, 83, 85, 81],
    revenge: [100, 103, 98, 89, 78, 82, 71, 64, 68, 59, 53, 49],
    loss_aversion: [100, 102, 101, 99, 97, 94, 91, 88, 85, 82, 79, 76],
  };
  const biasCurve = biasCurves[selectedBias];

  const toX = (i: number) => 36 + (i / (trades - 1)) * 528;
  const toY = (v: number) => 150 - ((v - 40) / 90) * 130;

  const rulePath = ruleCurve
    .slice(0, visibleTrades)
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i)} ${toY(v)}`)
    .join(' ');
  const biasPath = biasCurve
    .slice(0, visibleTrades)
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i)} ${toY(v)}`)
    .join(' ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['revenge', 'Revenge Sizing (2× after loss)'],
              ['fomo', 'FOMO Late Chasing'],
              ['loss_aversion', 'Disposition / Holding Losers'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedBias(id)}
              className={`px-2.5 py-1 rounded border font-medium ${
                selectedBias === id
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="font-mono text-slate-500">
          Rule-Based: <strong className="text-emerald-600">₹{ruleCurve[visibleTrades - 1]}k</strong> vs Bias:{' '}
          <strong className="text-rose-600">₹{biasCurve[visibleTrades - 1]}k</strong>
        </span>
      </div>

      <svg viewBox="0 0 600 170" className="w-full h-44 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
        <line x1="36" y1={toY(100)} x2="564" y2={toY(100)} stroke="#94A3B8" strokeDasharray="4 4" />
        <path d={rulePath} fill="none" stroke="#10B981" strokeWidth="2.5" />
        <path d={biasPath} fill="none" stroke="#EF4444" strokeWidth="2.5" />
        <text x="42" y="24" fontSize="9.5" fill="#10B981" className="font-mono">
          Fixed 1% Risk + Written Journal
        </text>
        <text x="42" y="38" fontSize="9.5" fill="#EF4444" className="font-mono">
          Emotional Bias Trajectory
        </text>
      </svg>

      <VisualizerExplainerFooter
        formula="Expectancy = (Win% × AvgWin) − (Loss% × AvgLoss); Risk-of-Ruin spikes when size doubles after losses"
        assumptions="Simulated ₹100k account over 12 consecutive setups comparing fixed 1% risk vs emotional sizing."
        limitations="Also remember Indian tax rules: STT & STCG (20%) / LTCG (12.5% above ₹1.25L) apply regardless of psychology."
      />
    </div>
  );
}

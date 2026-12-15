import { useMemo, useState } from 'react';
import { getHistoricalCandles } from '../../../data/indianStocks.ts';
import {
  computeFibonacciLevels,
  computeWalkForwardRobustness,
  estimateIndianMarketTax,
  simulateFuturesMtm,
} from '../../../lib/quant/academySimMath.ts';
import { calcADX, calcATR, calcBollingerBands, calcStochastic, calcVolumeProfile } from '../../../lib/quant/indicators.ts';
import { formatINR } from '../../../lib/utils.ts';
import type { VisualizerProps } from './GeneralAndInvestingVisualizers.tsx';
import { VisualizerExplainerFooter } from './VisualizerExplainerFooter.tsx';

// 16. Fibonacci Retracement & Extension Lab
export function FibonacciLabVisualizer() {
  const [swingLow, setSwingLow] = useState(1000);
  const [swingHigh, setSwingHigh] = useState(1250);
  const [direction, setDirection] = useState<'UPTREND' | 'DOWNTREND'>('UPTREND');

  const levels = useMemo(
    () => computeFibonacciLevels(Math.min(swingLow, swingHigh - 20), swingHigh, direction),
    [swingLow, swingHigh, direction]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          {(['UPTREND', 'DOWNTREND'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDirection(d)}
              className={`px-3 py-1 rounded-md font-medium ${direction === d ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
            >
              {d === 'UPTREND' ? 'Uptrend Pullback' : 'Downtrend Bounce'}
            </button>
          ))}
        </div>
        <span className="font-mono text-slate-500">Impulse Range: ₹{Math.max(20, swingHigh - swingLow)}</span>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2 text-center font-mono tabular-nums text-[11px]">
        {levels.map((lv) => (
          <div
            key={lv.label}
            className={`p-2 rounded-lg border ${
              lv.isGoldenZone
                ? 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120]'
            }`}
          >
            <div className="text-[10px] text-slate-500">{lv.label}</div>
            <div className="font-bold mt-0.5">₹{lv.price.toFixed(0)}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Swing Low</span><span className="font-mono">₹{swingLow}</span></div>
          <input type="range" min={400} max={swingHigh - 30} step={10} value={Math.min(swingLow, swingHigh - 30)} onChange={(e) => setSwingLow(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Swing High</span><span className="font-mono">₹{swingHigh}</span></div>
          <input type="range" min={swingLow + 30} max={2500} step={10} value={Math.max(swingHigh, swingLow + 30)} onChange={(e) => setSwingHigh(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="Uptrend Retracement(r) = SwingHigh − r × (SwingHigh − SwingLow). Golden Zone spans 38.2% to 61.8%."
        assumptions="Anchor drawn strictly from a verified structural swing pivot to the subsequent impulse extreme."
        limitations="Fibonacci ratios are crowd-watched confluence zones, not standalone guarantees—always confirm with structure, VWAP, or reversal candles."
      />
    </div>
  );
}

// 17. Bollinger Bands & Volatility Squeeze Lab
export function BollingerLabVisualizer({ frame }: VisualizerProps) {
  const [period, setPeriod] = useState(20);
  const [stdMult, setStdMult] = useState(2.0);

  const data = useMemo(() => {
    const candles = getHistoricalCandles('HDFCBANK', '1D', 90);
    const bb = calcBollingerBands(candles, period, stdMult);
    return { candles, bb };
  }, [period, stdMult]);

  const visibleN = Math.max(period + 5, Math.min(data.candles.length, Math.round((frame / 100) * data.candles.length)));
  const slice = data.candles.slice(0, visibleN);
  const last = visibleN - 1;
  const up = data.bb.upper[last];
  const mid = data.bb.middle[last];
  const lo = data.bb.lower[last];
  const bwPct = up && lo && mid ? Number((((up - lo) / mid) * 100).toFixed(2)) : 0;
  const pctB = up && lo && up !== lo ? Number((((slice[last].close - lo) / (up - lo)) * 100).toFixed(1)) : 50;

  const vals = slice.flatMap((c, i) => [c.close, data.bb.upper[i] ?? c.close, data.bb.lower[i] ?? c.close]);
  const minP = Math.min(...vals) * 0.994;
  const maxP = Math.max(...vals) * 1.006;
  const W = 640;
  const H = 190;
  const xOf = (i: number) => 24 + (i / Math.max(1, data.candles.length - 1)) * (W - 48);
  const yOf = (p: number) => 16 + ((maxP - p) / Math.max(1, maxP - minP)) * (H - 32);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2.5 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Upper / Mid / Lower</div>
          <div className="mt-0.5 font-bold">{up ? `${Math.round(up)} / ${Math.round(mid!)} / ${Math.round(lo!)}` : '—'}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">BandWidth (Squeeze)</div>
          <div className={`mt-0.5 font-bold ${bwPct < 6 ? 'text-amber-500' : 'text-blue-500'}`}>{bwPct}% {bwPct < 6 ? '(SQUEEZE)' : ''}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">%B Position</div>
          <div className="mt-0.5 font-bold">{pctB}%</div>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
        <polyline fill="none" stroke="#3B82F6" strokeWidth="1.5" strokeDasharray="4 3" points={slice.map((_, i) => (data.bb.upper[i] ? `${xOf(i)},${yOf(data.bb.upper[i]!)}` : '')).filter(Boolean).join(' ')} />
        <polyline fill="none" stroke="#F59E0B" strokeWidth="1.8" points={slice.map((_, i) => (data.bb.middle[i] ? `${xOf(i)},${yOf(data.bb.middle[i]!)}` : '')).filter(Boolean).join(' ')} />
        <polyline fill="none" stroke="#3B82F6" strokeWidth="1.5" strokeDasharray="4 3" points={slice.map((_, i) => (data.bb.lower[i] ? `${xOf(i)},${yOf(data.bb.lower[i]!)}` : '')).filter(Boolean).join(' ')} />
        <polyline fill="none" stroke="#10B981" strokeWidth="2.2" points={slice.map((c, i) => `${xOf(i)},${yOf(c.close)}`).join(' ')} />
      </svg>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>SMA Window (n)</span><span className="font-mono">{period} bars</span></div>
          <input type="range" min={10} max={30} step={1} value={period} onChange={(e) => setPeriod(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Std Dev Multiplier (k)</span><span className="font-mono">{stdMult.toFixed(1)}σ</span></div>
          <input type="range" min={1.0} max={3.0} step={0.1} value={stdMult} onChange={(e) => setStdMult(Number(e.target.value))} className="w-full accent-amber-500" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="Middle = SMA(n); Upper = Middle + k·σ(n); Lower = Middle − k·σ(n); BandWidth = (Upper − Lower)/Middle; %B = (Close − Lower)/(Upper − Lower)."
        assumptions="Computed via Stock Market Studio calcBollingerBands on HDFCBANK daily OHLC series."
        limitations="Touching the Upper Band is NOT an automatic sell signal—in strong squeeze breakouts, price can 'walk the upper band' for weeks."
      />
    </div>
  );
}

// 18. ADX Trend Strength, Stochastic Oscillator & ATR Regime Lab
export function AdxStochasticAtrVisualizer({ frame }: VisualizerProps) {
  const [adxPeriod, setAdxPeriod] = useState(14);
  const [stochPeriod, setStochPeriod] = useState(14);

  const calc = useMemo(() => {
    const candles = getHistoricalCandles('ICICIBANK', '1D', 90);
    return {
      candles,
      adx: calcADX(candles, adxPeriod),
      stoch: calcStochastic(candles, stochPeriod, 3),
      atr: calcATR(candles, adxPeriod),
    };
  }, [adxPeriod, stochPeriod]);

  const idx = Math.max(30, Math.min(calc.candles.length - 1, Math.round((frame / 100) * (calc.candles.length - 1))));
  const curAdx = calc.adx.adx[idx] ?? 20;
  const curPlus = calc.adx.plusDI[idx] ?? 20;
  const curMinus = calc.adx.minusDI[idx] ?? 20;
  const curK = calc.stoch.kLine[idx] ?? 50;
  const curD = calc.stoch.dLine[idx] ?? 50;
  const curAtr = calc.atr[idx] ?? 12;
  const regime = curAdx >= 25 ? 'TRENDING REGIME → Favor Trend Tools (+DI/-DI, Supertrend)' : 'RANGING REGIME → Favor Mean-Reversion (Stochastic %K/%D)';

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/30 text-xs font-medium text-slate-800 dark:text-slate-200">
        Active Regime (Bar {idx + 1}/90): <strong className="font-mono">{regime}</strong>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">ADX({adxPeriod}) Strength</div>
          <div className={`mt-0.5 text-sm font-bold ${curAdx >= 25 ? 'text-emerald-500' : 'text-amber-500'}`}>{curAdx.toFixed(1)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">+DI vs -DI Direction</div>
          <div className="mt-0.5 text-sm font-bold">
            <span className="text-emerald-500">{curPlus.toFixed(1)}</span> / <span className="text-rose-500">{curMinus.toFixed(1)}</span>
          </div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Stochastic %K / %D</div>
          <div className="mt-0.5 text-sm font-bold">{curK.toFixed(1)} / {curD.toFixed(1)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">ATR({adxPeriod}) / 1.5× Stop</div>
          <div className="mt-0.5 text-sm font-bold">₹{curAtr.toFixed(1)} / ₹{(curAtr * 1.5).toFixed(1)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>ADX / ATR Period</span><span className="font-mono">{adxPeriod}</span></div>
          <input type="range" min={7} max={24} step={1} value={adxPeriod} onChange={(e) => setAdxPeriod(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Stochastic Lookback</span><span className="font-mono">{stochPeriod}</span></div>
          <input type="range" min={5} max={24} step={1} value={stochPeriod} onChange={(e) => setStochPeriod(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="DX = 100×|+DI − −DI|/(+DI + −DI); ADX = WilderSmooth(DX). Stochastic %K = 100×(C − Low_n)/(High_n − Low_n). ATR = WilderSmooth(TR)."
        assumptions="Computed on ICICIBANK 90-bar series; ADX measures trend intensity only (direction comes from +DI vs −DI)."
        limitations="ADX lags early trend inflections; Stochastic stays pinned >80 during runaway uptrends—never short >80 when ADX > 30."
      />
    </div>
  );
}

// 19. Volume Profile (POC, VAH, VAL) Lab
export function VolumeProfileLabVisualizer() {
  const [bins, setBins] = useState(14);
  const [symbol, setSymbol] = useState<'RELIANCE' | 'TCS' | 'SBIN'>('RELIANCE');

  const vp = useMemo(() => {
    const candles = getHistoricalCandles(symbol, '1D', 90);
    return calcVolumeProfile(candles, bins);
  }, [symbol, bins]);

  const maxVol = Math.max(...vp.buckets.map((b) => b.volume), 1);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          {(['RELIANCE', 'TCS', 'SBIN'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSymbol(s)}
              className={`px-3 py-1 rounded-md font-medium ${symbol === s ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
            >
              {s}
            </button>
          ))}
        </div>
        <span className="font-mono text-slate-500">
          VAL {formatINR(vp.valPrice)} · <strong className="text-amber-500">POC {formatINR(vp.pocPrice)}</strong> · VAH {formatINR(vp.vahPrice)}
        </span>
      </div>

      <div className="space-y-1 text-[11px] font-mono tabular-nums">
        {vp.buckets.slice().reverse().map((b) => {
          const inValueArea = b.priceMid >= vp.valPrice && b.priceMid <= vp.vahPrice;
          return (
            <div key={b.priceMid} className="flex items-center gap-2">
              <span className="w-16 text-right text-slate-500">₹{b.priceMid.toFixed(0)}</span>
              <div className="flex-1 h-3 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full ${b.isPOC ? 'bg-amber-500' : inValueArea ? 'bg-blue-500/80' : 'bg-slate-400/50'}`}
                  style={{ width: `${(b.volume / maxVol) * 100}%` }}
                />
              </div>
              <span className="w-12 text-right text-[10px] text-slate-400">{b.isPOC ? 'POC' : inValueArea ? 'VA' : 'LVN'}</span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-3 text-xs">
        <span className="text-slate-500">Price Histogram Buckets:</span>
        <input type="range" min={8} max={20} step={2} value={bins} onChange={(e) => setBins(Number(e.target.value))} className="flex-1 accent-blue-600" />
        <span className="font-mono font-semibold">{bins} bins</span>
      </div>

      <VisualizerExplainerFooter
        formula="POC = argmax(Volume_bin). Value Area (VAH–VAL) expands outward from POC until enclosing 70% of total session volume."
        assumptions="Distributes OHLC bar volume across price buckets via calcVolumeProfile on 90-day NSE reference series."
        limitations="Bar-level volume approximation lacks tick-by-tick footprint bid/ask delta; HVN/LVN zones shift after major earnings gaps."
      />
    </div>
  );
}

// 20. Walk-Forward Testing & Overfitting Visualizer
export function WalkForwardOverfitVisualizer() {
  const [paramCount, setParamCount] = useState(3);
  const [lookbackYears, setLookbackYears] = useState(6);
  const [txCostBps, setTxCostBps] = useState(12);

  const wf = useMemo(
    () => computeWalkForwardRobustness({ paramCount, lookbackYears, txCostBps }),
    [paramCount, lookbackYears, txCostBps]
  );

  const curvePts = Array.from({ length: 10 }, (_, i) => {
    const p = i + 1;
    const r = computeWalkForwardRobustness({ paramCount: p, lookbackYears, txCostBps });
    return { p, is: r.inSampleCagr, oos: r.outOfSampleCagr };
  });
  const W = 560;
  const H = 160;
  const xOf = (p: number) => 32 + ((p - 1) / 9) * (W - 64);
  const yOf = (v: number) => 16 + ((45 - Math.max(-15, Math.min(45, v))) / 60) * (H - 32);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">In-Sample CAGR</div>
          <div className="mt-0.5 font-bold text-blue-500">{wf.inSampleCagr}%</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Out-of-Sample CAGR</div>
          <div className={`mt-0.5 font-bold ${wf.outOfSampleCagr >= 8 ? 'text-emerald-500' : 'text-rose-500'}`}>{wf.outOfSampleCagr}%</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Walk-Forward Eff. (WFE)</div>
          <div className="mt-0.5 font-bold">{wf.wfeRatio.toFixed(2)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Diagnostic Verdict</div>
          <div className={`mt-0.5 font-bold ${wf.overfitRisk === 'ROBUST' ? 'text-emerald-500' : wf.overfitRisk === 'MODERATE_FIT' ? 'text-amber-500' : 'text-rose-500'}`}>
            {wf.overfitRisk}
          </div>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-40 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
        <line x1="24" y1={yOf(0)} x2={W - 24} y2={yOf(0)} stroke="#64748B" strokeDasharray="4 4" />
        <polyline fill="none" stroke="#3B82F6" strokeWidth="2.5" points={curvePts.map((pt) => `${xOf(pt.p)},${yOf(pt.is)}`).join(' ')} />
        <polyline fill="none" stroke="#10B981" strokeWidth="2.5" points={curvePts.map((pt) => `${xOf(pt.p)},${yOf(pt.oos)}`).join(' ')} />
        <line x1={xOf(paramCount)} y1="12" x2={xOf(paramCount)} y2={H - 12} stroke="#F59E0B" strokeDasharray="3 3" />
        <text x="36" y="24" fontSize="9.5" fill="#3B82F6" className="font-mono">Blue: In-Sample (Rises with Curve-Fitting)</text>
        <text x="36" y="37" fontSize="9.5" fill="#10B981" className="font-mono">Emerald: Out-of-Sample (Collapses past 4–5 Params)</text>
      </svg>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Tuned Strategy Parameters</span><span className="font-mono">{paramCount}</span></div>
          <input type="range" min={1} max={10} step={1} value={paramCount} onChange={(e) => setParamCount(Number(e.target.value))} className="w-full accent-amber-500" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>History Length</span><span className="font-mono">{lookbackYears} yrs</span></div>
          <input type="range" min={2} max={12} step={1} value={lookbackYears} onChange={(e) => setLookbackYears(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Slippage + Charges</span><span className="font-mono">{txCostBps} bps</span></div>
          <input type="range" min={0} max={35} step={1} value={txCostBps} onChange={(e) => setTxCostBps(Number(e.target.value))} className="w-full accent-rose-500" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="Walk-Forward Efficiency (WFE) = Out-of-Sample Annualized Return / In-Sample Annualized Return. Robust systems generally maintain WFE ≥ 0.50–0.60."
        assumptions="Illustrative bias-variance tradeoff showing excess parameter degrees-of-freedom overfitting noise on finite Indian market history."
        limitations="Even strong walk-forward tests can degrade during structural regime shifts (e.g., new SEBI F&O lot/expiry rules); deploy with small initial size."
      />
    </div>
  );
}

// 21. Indian Capital Gains Tax Estimator (Configurable Assumptions)
export function IndianTaxEstimatorVisualizer() {
  const [stcgGain, setStcgGain] = useState(120000);
  const [ltcgGain, setLtcgGain] = useState(275000);
  const [intradayProfit, setIntradayProfit] = useState(60000);
  const [fnoProfit, setFnoProfit] = useState(90000);
  const [slabRate, setSlabRate] = useState(30);
  const [stcgRate, setStcgRate] = useState(20);
  const [ltcgRate, setLtcgRate] = useState(12.5);
  const [ltcgExempt, setLtcgExempt] = useState(125000);

  const tax = useMemo(
    () =>
      estimateIndianMarketTax({
        stcgGain,
        ltcgGain,
        intradayProfit,
        fnoProfit,
        stcgRatePct: stcgRate,
        ltcgRatePct: ltcgRate,
        ltcgExemption: ltcgExempt,
        slabRatePct: slabRate,
      }),
    [stcgGain, ltcgGain, intradayProfit, fnoProfit, stcgRate, ltcgRate, ltcgExempt, slabRate]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">STCG ({stcgRate}%)</div>
          <div className="mt-0.5 font-bold">{formatINR(tax.stcgTax, 0)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">LTCG ({ltcgRate}%)</div>
          <div className="mt-0.5 font-bold">{formatINR(tax.ltcgTax, 0)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Intraday + F&amp;O ({slabRate}%)</div>
          <div className="mt-0.5 font-bold">{formatINR(tax.intradayTax + tax.fnoTax, 0)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">4% Health/Ed Cess</div>
          <div className="mt-0.5 font-bold">{formatINR(tax.cess, 0)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30">
          <div className="text-[11px] font-sans text-amber-700 dark:text-amber-300">Est. Total Tax</div>
          <div className="mt-0.5 text-sm font-bold text-amber-600 dark:text-amber-400">
            {formatINR(tax.totalTax, 0)} ({tax.effectiveRatePct}%)
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Equity STCG (&le;12m)</span><span className="font-mono">{formatINR(stcgGain, 0)}</span></div>
          <input type="range" min={0} max={500000} step={10000} value={stcgGain} onChange={(e) => setStcgGain(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Equity LTCG (&gt;12m)</span><span className="font-mono">{formatINR(ltcgGain, 0)}</span></div>
          <input type="range" min={0} max={1000000} step={25000} value={ltcgGain} onChange={(e) => setLtcgGain(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Intraday Profit</span><span className="font-mono">{formatINR(intradayProfit, 0)}</span></div>
          <input type="range" min={0} max={500000} step={10000} value={intradayProfit} onChange={(e) => setIntradayProfit(Number(e.target.value))} className="w-full accent-amber-500" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>F&amp;O Net Profit</span><span className="font-mono">{formatINR(fnoProfit, 0)}</span></div>
          <input type="range" min={0} max={500000} step={10000} value={fnoProfit} onChange={(e) => setFnoProfit(Number(e.target.value))} className="w-full accent-rose-500" />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1 border-t border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex justify-between mb-1"><span>STCG Rate (Editable)</span><span className="font-mono">{stcgRate}%</span></div>
          <input type="range" min={10} max={30} step={1} value={stcgRate} onChange={(e) => setStcgRate(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>LTCG Rate (Editable)</span><span className="font-mono">{ltcgRate}%</span></div>
          <input type="range" min={10} max={20} step={0.5} value={ltcgRate} onChange={(e) => setLtcgRate(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>LTCG Exempt Limit</span><span className="font-mono">{formatINR(ltcgExempt, 0)}</span></div>
          <input type="range" min={100000} max={200000} step={25000} value={ltcgExempt} onChange={(e) => setLtcgExempt(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Marginal Slab Rate</span><span className="font-mono">{slabRate}%</span></div>
          <input type="range" min={5} max={30} step={5} value={slabRate} onChange={(e) => setSlabRate(Number(e.target.value))} className="w-full accent-amber-500" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="BaseTax = STCG×r_stcg + max(0, LTCG − Exempt)×r_ltcg + (Intraday + F&O)×SlabRate. Total = BaseTax × 1.04 (4% Cess)."
        assumptions="Defaults reflect Indian Finance (No. 2) Act 2024 (Sec 111A 20%, Sec 112A 12.5% above ₹1.25L); rates are user-configurable for future budget updates."
        limitations="Educational estimator only—excludes surcharge for high-income brackets, Sec 87A rebate edge cases, and loss set-off rules. Consult a Chartered Accountant for ITR filing."
        label="Configurable Indian Tax Model (CBDT Baseline)"
      />
    </div>
  );
}

// 22. Futures MTM, Margin & Rollover Simulator
export function FuturesMtmVisualizer({ frame }: VisualizerProps) {
  const [spotPrice, setSpotPrice] = useState(24700);
  const [marginPct, setMarginPct] = useState(14);
  const [daysToExpiry, setDaysToExpiry] = useState(22);
  const [rolloverSpread, setRolloverSpread] = useState(145);

  const closes = useMemo(
    () => [spotPrice + 95, spotPrice + 165, spotPrice + 40, spotPrice - 210, spotPrice - 390, spotPrice - 120],
    [spotPrice]
  );

  const sim = useMemo(
    () =>
      simulateFuturesMtm({
        spotPrice,
        riskFreePct: 6.8,
        daysToExpiry,
        lotSize: 75,
        marginPct,
        dailyCloses: closes,
        nextMonthSpreadPts: rolloverSpread,
      }),
    [spotPrice, daysToExpiry, marginPct, closes, rolloverSpread]
  );

  const visibleDays = Math.max(1, Math.min(sim.dailyMtms.length, Math.ceil((frame / 100) * sim.dailyMtms.length)));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Fair Future (Cost of Carry)</div>
          <div className="mt-0.5 font-bold">{formatINR(sim.fairFuturePrice)} (+{sim.basisPts} pts)</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Contract Notional (75 Lot)</div>
          <div className="mt-0.5 font-bold">{formatINR(sim.contractNotional, 0)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Initial Margin ({sim.leverageMultiple}× Lev)</div>
          <div className="mt-0.5 font-bold text-blue-500">{formatINR(sim.initialMargin, 0)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Monthly Rollover Cost</div>
          <div className="mt-0.5 font-bold text-amber-500">{formatINR(sim.rolloverCostPerLot, 0)} / lot</div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center font-mono tabular-nums text-[11px]">
        {sim.dailyMtms.slice(0, visibleDays).map((d) => (
          <div
            key={d.day}
            className={`p-2 rounded-lg border ${
              d.marginCall
                ? 'border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-400'
                : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120]'
            }`}
          >
            <div className="text-[10px] text-slate-500">Day {d.day} · {d.close}</div>
            <div className={`font-bold mt-0.5 ${d.dailyMtm >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {d.dailyMtm >= 0 ? '+' : ''}₹{d.dailyMtm.toLocaleString('en-IN')}
            </div>
            <div className="text-[9px] text-slate-400 mt-0.5">
              {d.marginCall ? 'MARGIN CALL!' : `Bal ${formatINR(d.marginLeft, 0)}`}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>NIFTY Spot</span><span className="font-mono">{spotPrice}</span></div>
          <input type="range" min={20000} max={28000} step={100} value={spotPrice} onChange={(e) => setSpotPrice(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Margin %</span><span className="font-mono">{marginPct}%</span></div>
          <input type="range" min={10} max={30} step={1} value={marginPct} onChange={(e) => setMarginPct(Number(e.target.value))} className="w-full accent-amber-500" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Days to Expiry</span><span className="font-mono">{daysToExpiry}d</span></div>
          <input type="range" min={1} max={30} step={1} value={daysToExpiry} onChange={(e) => setDaysToExpiry(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Rollover Spread</span><span className="font-mono">{rolloverSpread} pts</span></div>
          <input type="range" min={40} max={250} step={5} value={rolloverSpread} onChange={(e) => setRolloverSpread(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="Fair Future F = S·e^(r·T). Daily MTM = (Close_t − Close_{t−1}) × LotSize. Margin Call triggers when Remaining Margin < 70% of Initial Margin."
        assumptions="Long 1 NIFTY Futures lot (75 units), 6.8% Indian T-Bill carry rate, zero dividend yield."
        limitations="Real NSE clearing settles MTM daily in cash T+1 and revises intraday SPAN margins upward during sudden volatility spikes."
      />
    </div>
  );
}

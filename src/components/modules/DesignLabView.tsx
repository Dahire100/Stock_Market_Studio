import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStudio } from '../../context/StudioContext.tsx';
import { useHistoricalCandles } from '../../hooks/useHistoricalCandles.ts';
import {
  calcADLine,
  calcADX,
  calcATR,
  calcBollingerBands,
  calcCCI,
  calcDonchianChannels,
  calcEMA,
  calcIchimoku,
  calcKeltnerChannels,
  calcMACD,
  calcMFI,
  calcOBV,
  calcParabolicSAR,
  calcROC,
  calcRSI,
  calcSMA,
  calcStochastic,
  calcSupertrend,
  calcVolumeProfile,
  calcVWAP,
  calcWilliamsR,
  extractIndicatorSignals,
  INDICATOR_CATALOG,
  IndicatorCategory,
  IndicatorId,
} from '../../lib/quant/indicators.ts';
import { formatINR } from '../../lib/utils.ts';
import { Timeframe } from '../../types/market.ts';
import { CandleChart, OverlayLineSpec } from '../charts/CandleChart.tsx';
import { ProvenanceBar } from '../common/ProvenanceBar.tsx';

const CATEGORIES: IndicatorCategory[] = ['Trend', 'Momentum', 'Volume', 'Volatility'];

export function DesignLabView() {
  const { stocks, selectedSymbol, setSelectedSymbol } = useStudio();
  const [compareSymbol, setCompareSymbol] = useState<string>('NONE');
  const [timeframe, setTimeframe] = useState<Timeframe>('1D');
  const [activeCategory, setActiveCategory] = useState<IndicatorCategory>('Trend');
  const [focusedId, setFocusedId] = useState<IndicatorId>('supertrend');
  const [enabledIds, setEnabledIds] = useState<IndicatorId[]>(['supertrend', 'ema', 'rsi']);

  // Dynamic parameter store initialized from indicator catalog defaults
  const [paramValues, setParamValues] = useState<Record<string, Record<string, number>>>(() => {
    const init: Record<string, Record<string, number>> = {};
    for (const ind of INDICATOR_CATALOG) {
      init[ind.id] = {};
      for (const p of ind.params) init[ind.id][p.key] = p.defaultValue;
    }
    return init;
  });

  const focusedMeta = useMemo(
    () => INDICATOR_CATALOG.find((i) => i.id === focusedId) ?? INDICATOR_CATALOG[0],
    [focusedId]
  );

  const candleFeed = useHistoricalCandles(selectedSymbol, timeframe, 200);
  const compareFeed = useHistoricalCandles(compareSymbol !== 'NONE' ? compareSymbol : '', timeframe, 200);
  const candles = candleFeed.candles;
  const compareCandles = compareSymbol !== 'NONE' && compareFeed.candles.length > 0 ? compareFeed.candles : null;

  const toggleIndicator = (id: IndicatorId) => {
    setFocusedId(id);
    setEnabledIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const updateParam = (id: IndicatorId, key: string, val: number) => {
    setParamValues((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? {}), [key]: val },
    }));
  };

  // Compute all enabled overlays + focused oscillator series using pure mathematical engines
  const { overlays, supertrend, oscillatorSeries, volProfile, signals } = useMemo(() => {
    if (candles.length === 0) {
      return {
        overlays: [] as OverlayLineSpec[],
        supertrend: undefined,
        oscillatorSeries: {
          target: 'rsi' as IndicatorId,
          rows: [] as Array<{ time: string; v1: number | null; v2?: number | null; hist?: number | null }>,
        },
        volProfile: { pocPrice: 0, vahPrice: 0, valPrice: 0, buckets: [] },
        signals: [],
      };
    }
    const closes = candles.map((c) => c.close);
    const ovs: OverlayLineSpec[] = [];
    let stOut: Array<{ value: number | null; direction: 1 | -1 | null }> | undefined;

    if (enabledIds.includes('sma')) {
      const p = paramValues.sma?.period ?? 20;
      ovs.push({ id: 'sma', label: `SMA(${p})`, color: '#A855F7', values: calcSMA(closes, p) });
    }
    if (enabledIds.includes('ema')) {
      const p = paramValues.ema?.period ?? 20;
      ovs.push({ id: 'ema', label: `EMA(${p})`, color: '#3B82F6', values: calcEMA(closes, p) });
    }
    if (enabledIds.includes('supertrend')) {
      stOut = calcSupertrend(candles, paramValues.supertrend?.period ?? 10, paramValues.supertrend?.multiplier ?? 3);
    }
    if (enabledIds.includes('vwap')) {
      ovs.push({ id: 'vwap', label: 'VWAP', color: '#06B6D4', values: calcVWAP(candles, paramValues.vwap?.anchorBars ?? 60), dashed: true });
    }
    if (enabledIds.includes('bollinger')) {
      const bb = calcBollingerBands(candles, paramValues.bollinger?.period ?? 20, paramValues.bollinger?.stdDev ?? 2);
      ovs.push({ id: 'bbU', label: 'BB Upper', color: '#94A3B8', values: bb.upper, lineWidth: 1, dashed: true });
      ovs.push({ id: 'bbM', label: 'BB Mid', color: '#64748B', values: bb.middle, lineWidth: 1 });
      ovs.push({ id: 'bbL', label: 'BB Lower', color: '#94A3B8', values: bb.lower, lineWidth: 1, dashed: true });
    }
    if (enabledIds.includes('keltner')) {
      const kc = calcKeltnerChannels(candles, paramValues.keltner?.period ?? 20, paramValues.keltner?.multiplier ?? 2);
      ovs.push({ id: 'kcU', label: 'Keltner U', color: '#F59E0B', values: kc.upper, lineWidth: 1, dashed: true });
      ovs.push({ id: 'kcL', label: 'Keltner L', color: '#F59E0B', values: kc.lower, lineWidth: 1, dashed: true });
    }
    if (enabledIds.includes('donchian')) {
      const dc = calcDonchianChannels(candles, paramValues.donchian?.period ?? 20);
      ovs.push({ id: 'dcU', label: 'Donchian U', color: '#10B981', values: dc.upper, lineWidth: 1 });
      ovs.push({ id: 'dcL', label: 'Donchian L', color: '#EF4444', values: dc.lower, lineWidth: 1 });
    }
    if (enabledIds.includes('ichimoku')) {
      const ich = calcIchimoku(
        candles,
        paramValues.ichimoku?.tenkan ?? 9,
        paramValues.ichimoku?.kijun ?? 26,
        paramValues.ichimoku?.senkouB ?? 52
      );
      ovs.push({ id: 'tenkan', label: 'Tenkan', color: '#3B82F6', values: ich.tenkan, lineWidth: 1 });
      ovs.push({ id: 'kijun', label: 'Kijun', color: '#EF4444', values: ich.kijun, lineWidth: 1 });
      ovs.push({ id: 'spanA', label: 'Span A', color: '#10B981', values: ich.spanA, lineWidth: 1, dashed: true });
      ovs.push({ id: 'spanB', label: 'Span B', color: '#F59E0B', values: ich.spanB, lineWidth: 1, dashed: true });
    }
    if (enabledIds.includes('psar')) {
      ovs.push({
        id: 'psar',
        label: 'Parabolic SAR',
        color: '#EC4899',
        values: calcParabolicSAR(candles, paramValues.psar?.step ?? 0.02, paramValues.psar?.max ?? 0.2),
        lineWidth: 1,
        dashed: true,
      });
    }

    // Build oscillator sub-pane for the currently focused non-overlay indicator (or RSI default)
    const oscTarget: IndicatorId = !focusedMeta.overlay ? focusedMeta.id : 'rsi';
    const tail = 90;
    const offset = Math.max(0, candles.length - tail);
    let oscRows: Array<{ time: string; v1: number | null; v2?: number | null; hist?: number | null }> = [];

    if (oscTarget === 'rsi') {
      const r = calcRSI(candles, paramValues.rsi?.period ?? 14);
      oscRows = candles.slice(offset).map((c, i) => ({ time: c.time.slice(5), v1: r[offset + i] }));
    } else if (oscTarget === 'macd') {
      const m = calcMACD(candles, paramValues.macd?.fast ?? 12, paramValues.macd?.slow ?? 26, paramValues.macd?.signal ?? 9);
      oscRows = candles.slice(offset).map((c, i) => ({
        time: c.time.slice(5),
        v1: m.macdLine[offset + i],
        v2: m.signalLine[offset + i],
        hist: m.histogram[offset + i],
      }));
    } else if (oscTarget === 'adx') {
      const a = calcADX(candles, paramValues.adx?.period ?? 14);
      oscRows = candles.slice(offset).map((c, i) => ({
        time: c.time.slice(5),
        v1: a.adx[offset + i],
        v2: a.plusDI[offset + i],
      }));
    } else if (oscTarget === 'stochastic') {
      const s = calcStochastic(candles, paramValues.stochastic?.kPeriod ?? 14, paramValues.stochastic?.dPeriod ?? 3);
      oscRows = candles.slice(offset).map((c, i) => ({
        time: c.time.slice(5),
        v1: s.kLine[offset + i],
        v2: s.dLine[offset + i],
      }));
    } else if (oscTarget === 'cci') {
      const cci = calcCCI(candles, paramValues.cci?.period ?? 20);
      oscRows = candles.slice(offset).map((c, i) => ({ time: c.time.slice(5), v1: cci[offset + i] }));
    } else if (oscTarget === 'roc') {
      const roc = calcROC(candles, paramValues.roc?.period ?? 12);
      oscRows = candles.slice(offset).map((c, i) => ({ time: c.time.slice(5), v1: roc[offset + i] }));
    } else if (oscTarget === 'williamsR') {
      const wr = calcWilliamsR(candles, paramValues.williamsR?.period ?? 14);
      oscRows = candles.slice(offset).map((c, i) => ({ time: c.time.slice(5), v1: wr[offset + i] }));
    } else if (oscTarget === 'obv') {
      const obv = calcOBV(candles);
      const obvMa = calcSMA(obv, paramValues.obv?.signalPeriod ?? 20);
      oscRows = candles.slice(offset).map((c, i) => ({
        time: c.time.slice(5),
        v1: Math.round(obv[offset + i] / 100000),
        v2: obvMa[offset + i] !== null ? Math.round(obvMa[offset + i]! / 100000) : null,
      }));
    } else if (oscTarget === 'mfi') {
      const mfi = calcMFI(candles, paramValues.mfi?.period ?? 14);
      oscRows = candles.slice(offset).map((c, i) => ({ time: c.time.slice(5), v1: mfi[offset + i] }));
    } else if (oscTarget === 'adLine') {
      const ad = calcADLine(candles);
      oscRows = candles.slice(offset).map((c, i) => ({ time: c.time.slice(5), v1: Math.round(ad[offset + i] / 100000) }));
    } else if (oscTarget === 'atr') {
      const atr = calcATR(candles, paramValues.atr?.period ?? 14);
      oscRows = candles.slice(offset).map((c, i) => ({ time: c.time.slice(5), v1: atr[offset + i] }));
    }

    const vp = calcVolumeProfile(candles, paramValues.volumeProfile?.bins ?? 20);
    const sigs = extractIndicatorSignals(focusedMeta.id, candles, paramValues[focusedMeta.id] ?? {});

    return {
      overlays: ovs,
      supertrend: stOut,
      oscillatorSeries: { target: oscTarget, rows: oscRows },
      volProfile: vp,
      signals: sigs,
    };
  }, [candles, enabledIds, paramValues, focusedMeta]);

  const compareMetrics = useMemo(() => {
    if (!compareCandles || candles.length === 0 || compareCandles.length === 0) return null;
    const baseSt = calcSupertrend(candles, 10, 3);
    const cmpSt = calcSupertrend(compareCandles, 10, 3);
    const baseRsi = calcRSI(candles, 14);
    const cmpRsi = calcRSI(compareCandles, 14);
    return {
      baseReturn: ((candles[candles.length - 1].close - candles[0].close) / candles[0].close) * 100,
      cmpReturn: ((compareCandles[compareCandles.length - 1].close - compareCandles[0].close) / compareCandles[0].close) * 100,
      baseRsi: baseRsi[baseRsi.length - 1],
      cmpRsi: cmpRsi[cmpRsi.length - 1],
      baseStDir: baseSt[baseSt.length - 1]?.direction,
      cmpStDir: cmpSt[cmpSt.length - 1]?.direction,
    };
  }, [candles, compareCandles]);

  return (
    <div className="space-y-6">
      {/* Header & Stock/Timeframe Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Design Lab — Mathematical Indicator Sandbox
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Experiment with all 21 real-formula Trend, Momentum, Volume, and Volatility indicators. Change parameters and observe exact signal shifts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedSymbol}
            onChange={(e) => setSelectedSymbol(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] font-mono text-xs font-semibold"
          >
            {stocks.map((s) => (
              <option key={s.symbol} value={s.symbol}>
                {s.symbol}
              </option>
            ))}
          </select>

          <select
            value={compareSymbol}
            onChange={(e) => setCompareSymbol(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] font-mono text-xs"
          >
            <option value="NONE">Compare Stock: None</option>
            {stocks
              .filter((s) => s.symbol !== selectedSymbol)
              .map((s) => (
                <option key={s.symbol} value={s.symbol}>
                  Compare vs {s.symbol}
                </option>
              ))}
          </select>

          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {(['15m', '1H', '1D', '1W'] as Timeframe[]).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 rounded text-xs font-mono ${
                  timeframe === tf ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white' : 'text-slate-500'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main 12-Col Lab Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: 21-Indicator Catalog & Parameter Sliders */}
        <aside className="xl:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-4">
          {/* Category Segmented Tabs */}
          <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`py-1.5 rounded-md text-xs font-medium transition-colors ${
                  activeCategory === cat
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Indicator Toggle List */}
          <div className="space-y-1.5">
            {INDICATOR_CATALOG.filter((i) => i.category === activeCategory).map((ind) => {
              const enabled = enabledIds.includes(ind.id);
              const focused = focusedId === ind.id;
              return (
                <div
                  key={ind.id}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-colors ${
                    focused
                      ? 'border-blue-500 bg-blue-500/10'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <button
                    onClick={() => setFocusedId(ind.id)}
                    className="text-left flex-1 min-w-0 pr-2"
                  >
                    <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">{ind.name}</div>
                    <div className="text-[11px] text-slate-500">{ind.overlay ? 'Price Overlay' : 'Oscillator Sub-Pane'}</div>
                  </button>
                  <button
                    onClick={() => toggleIndicator(ind.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap ${
                      enabled
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {enabled ? 'Active' : 'Enable'}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Parameter Sliders for Focused Indicator */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Parameters · {focusedMeta.shortName}
            </div>
            {focusedMeta.params.map((p) => {
              const currentVal = paramValues[focusedMeta.id]?.[p.key] ?? p.defaultValue;
              return (
                <div key={p.key} className="text-xs">
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-600 dark:text-slate-300">{p.label}</span>
                    <span className="font-mono font-semibold">{currentVal}</span>
                  </div>
                  <input
                    type="range"
                    min={p.min}
                    max={p.max}
                    step={p.step}
                    value={currentVal}
                    onChange={(e) => updateParam(focusedMeta.id, p.key, Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                </div>
              );
            })}
          </div>

          {/* Formula & Mathematical Guide */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
            <div className="font-semibold text-slate-900 dark:text-slate-100">Mathematical Formula</div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 font-mono text-[11px] text-blue-600 dark:text-blue-400 break-words">
              {focusedMeta.formula}
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{focusedMeta.mathExplanation}</p>
            <div className="space-y-1.5 pt-2">
              <div><strong className="text-emerald-600 dark:text-emerald-400">Bullish:</strong> {focusedMeta.bullishSignal}</div>
              <div><strong className="text-rose-500">Bearish:</strong> {focusedMeta.bearishSignal}</div>
              <div><strong className="text-slate-900 dark:text-slate-100">Trending Regime:</strong> {focusedMeta.trendingBehavior}</div>
              <div><strong className="text-amber-600 dark:text-amber-400">Sideways Regime:</strong> {focusedMeta.sidewaysBehavior}</div>
              <div><strong className="text-slate-900 dark:text-slate-100">False Signals & Limits:</strong> {focusedMeta.falseSignals} {focusedMeta.limitations}</div>
              <div><strong className="text-blue-600 dark:text-blue-400">Strategy Combos:</strong> {focusedMeta.combinations.join(' · ')}</div>
            </div>
          </div>
        </aside>

        {/* Right: Multi-Indicator Chart, Sub-Pane / Volume Profile, Signals & Stock Comparison */}
        <div className="xl:col-span-8 space-y-5">
          <ProvenanceBar
            symbol={selectedSymbol}
            dataStatus={candleFeed.dataStatus}
            sourceLabel={candleFeed.sourceLabel}
            exchangeTimestamp={candleFeed.exchangeTimestamp}
            fetchedAt={candleFeed.fetchedAt}
            loading={candleFeed.loading}
            error={candleFeed.error}
            onRefresh={candleFeed.refresh}
            compact
          />

          {/* Active Overlays Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
            <span>
              {selectedSymbol} · {timeframe} · Active Indicators ({enabledIds.length}): {enabledIds.join(', ').toUpperCase()}
            </span>
          </div>

          {candleFeed.loading && candles.length === 0 ? (
            <div className="h-[410px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-center text-xs font-mono text-slate-500">
              Loading official NSE Bhavcopy history for {selectedSymbol}...
            </div>
          ) : candles.length === 0 ? (
            <div className="h-[300px] rounded-xl border border-rose-500/30 bg-rose-500/5 flex flex-col items-center justify-center gap-2 p-6 text-center text-xs">
              <div className="font-semibold text-rose-500">Exchange OHLCV Unavailable</div>
              <p className="text-slate-500">{candleFeed.error || 'Official NSE Bhavcopy returned no candles.'}</p>
            </div>
          ) : (
            <CandleChart candles={candles} overlays={overlays} supertrendOverlay={supertrend} height={410} />
          )}

          {/* Focused Oscillator Sub-Pane OR Volume Profile Histogram */}
          {focusedMeta.id === 'volumeProfile' ? (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-2">
              <div className="flex flex-wrap justify-between text-xs">
                <span className="font-semibold">Volume Profile Distribution (Price-Level Volume)</span>
                <span className="font-mono text-slate-500">
                  POC: <strong className="text-amber-500">{formatINR(volProfile.pocPrice)}</strong> · VAH: {formatINR(volProfile.vahPrice)} · VAL: {formatINR(volProfile.valPrice)}
                </span>
              </div>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={volProfile.buckets}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                    <XAxis dataKey="priceMid" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="volume" name="Traded Volume">
                      {volProfile.buckets.map((b) => (
                        <Cell key={b.priceMid} fill={b.isPOC ? '#F59E0B' : '#3B82F6'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-semibold">
                  Oscillator Sub-Pane · {oscillatorSeries.target.toUpperCase()}
                </span>
                <span className="font-mono text-slate-500">Computed purely from historical OHLCV</span>
              </div>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={oscillatorSeries.rows}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                    <XAxis dataKey="time" tick={{ fontSize: 10 }} minTickGap={22} />
                    <YAxis tick={{ fontSize: 10 }} width={40} />
                    <Tooltip />
                    {oscillatorSeries.target === 'rsi' && (
                      <>
                        <ReferenceLine y={70} stroke="#EF4444" strokeDasharray="3 3" />
                        <ReferenceLine y={30} stroke="#10B981" strokeDasharray="3 3" />
                      </>
                    )}
                    {oscillatorSeries.target === 'macd' && (
                      <Bar dataKey="hist" name="Histogram" fill="#64748B" fillOpacity={0.5} />
                    )}
                    <Line type="monotone" dataKey="v1" name="Primary" stroke="#3B82F6" dot={false} strokeWidth={2} />
                    <Line type="monotone" dataKey="v2" name="Signal" stroke="#F59E0B" dot={false} strokeWidth={1.5} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Cross-Stock Indicator Comparison Card (if selected) */}
          {compareMetrics && (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
              <h3 className="text-xs font-semibold mb-3">
                Cross-Stock Technical Comparison: {selectedSymbol} vs {compareSymbol} ({timeframe})
              </h3>
              <div className="grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                <div className="p-2.5 rounded bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] font-sans text-slate-500">Period Return</div>
                  <div className="mt-1">{selectedSymbol}: {compareMetrics.baseReturn.toFixed(1)}%</div>
                  <div>{compareSymbol}: {compareMetrics.cmpReturn.toFixed(1)}%</div>
                </div>
                <div className="p-2.5 rounded bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] font-sans text-slate-500">Latest RSI(14)</div>
                  <div className="mt-1">{selectedSymbol}: {compareMetrics.baseRsi}</div>
                  <div>{compareSymbol}: {compareMetrics.cmpRsi}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] font-sans text-slate-500">Supertrend(10,3)</div>
                  <div className="mt-1">{selectedSymbol}: {compareMetrics.baseStDir === 1 ? 'BULLISH' : 'BEARISH'}</div>
                  <div>{compareSymbol}: {compareMetrics.cmpStDir === 1 ? 'BULLISH' : 'BEARISH'}</div>
                </div>
              </div>
            </div>
          )}

          {/* Deterministic Historical Signal Log */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold">
                Historical Mathematical Signal Events ({focusedMeta.shortName})
              </h3>
              <span className="text-[11px] font-mono text-slate-500">{signals.length} events shown</span>
            </div>
            {signals.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                Select Supertrend, RSI, MACD, SMA, EMA, or Bollinger Bands to inspect crossover/flip event timestamps on this chart.
              </p>
            ) : (
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs font-mono">
                {signals.map((sig) => (
                  <div key={`${sig.time}-${sig.type}`} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <span className={sig.type === 'BULLISH' ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                        {sig.type}
                      </span>{' '}
                      <span className="text-slate-500">{sig.time}</span>
                      <span className="ml-2 font-sans text-slate-600 dark:text-slate-300">{sig.reason}</span>
                    </div>
                    <span className="tabular-nums font-semibold">{formatINR(sig.price)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStudio } from '../../context/StudioContext.tsx';
import { useHistoricalCandles } from '../../hooks/useHistoricalCandles.ts';
import {
  calcBollingerBands,
  calcEMA,
  calcRSI,
  calcSMA,
  calcSupertrend,
  calcVWAP,
} from '../../lib/quant/indicators.ts';
import { formatINR } from '../../lib/utils.ts';
import { Timeframe } from '../../types/market.ts';
import { CandleChart, OverlayLineSpec } from '../charts/CandleChart.tsx';
import { ProvenanceBar } from '../common/ProvenanceBar.tsx';

const TIMEFRAMES: Timeframe[] = ['5m', '15m', '1H', '1D', '1W'];

export function TechnicalAnalysisView() {
  const { stocks, indices, selectedSymbol, setSelectedSymbol, setActiveSection } = useStudio();
  const [timeframe, setTimeframe] = useState<Timeframe>('1D');
  const [showEma20, setShowEma20] = useState(true);
  const [showEma50, setShowEma50] = useState(true);
  const [showSma200, setShowSma200] = useState(false);
  const [showBollinger, setShowBollinger] = useState(false);
  const [showVwap, setShowVwap] = useState(false);
  const [showSupertrend, setShowSupertrend] = useState(true);
  const [showSR, setShowSR] = useState(true);

  const instruments = useMemo(() => {
    const base = [...indices.map((i) => i.symbol), ...stocks.map((s) => s.symbol)];
    if (!base.includes(selectedSymbol)) base.unshift(selectedSymbol);
    return base;
  }, [indices, stocks, selectedSymbol]);

  const candleFeed = useHistoricalCandles(selectedSymbol, timeframe, 240);
  const candles = candleFeed.candles;

  const { overlays, supertrend, rsiData, supportLevel, resistanceLevel, latestCandle } = useMemo(() => {
    if (candles.length === 0) {
      return {
        overlays: [] as OverlayLineSpec[],
        supertrend: undefined,
        rsiData: [] as Array<{ time: string; rsi: number | null }>,
        supportLevel: 0,
        resistanceLevel: 0,
        latestCandle: undefined,
      };
    }
    const closes = candles.map((c) => c.close);
    const ovs: OverlayLineSpec[] = [];
    if (showEma20) ovs.push({ id: 'ema20', label: 'EMA 20', color: '#3B82F6', values: calcEMA(closes, 20) });
    if (showEma50) ovs.push({ id: 'ema50', label: 'EMA 50', color: '#F59E0B', values: calcEMA(closes, 50) });
    if (showSma200) ovs.push({ id: 'sma200', label: 'SMA 200', color: '#A855F7', values: calcSMA(closes, 200) });
    if (showVwap) ovs.push({ id: 'vwap', label: 'VWAP', color: '#06B6D4', values: calcVWAP(candles, 60), dashed: true });
    if (showBollinger) {
      const bb = calcBollingerBands(candles, 20, 2);
      ovs.push({ id: 'bbu', label: 'BB Upper', color: '#64748B', values: bb.upper, lineWidth: 1, dashed: true });
      ovs.push({ id: 'bbl', label: 'BB Lower', color: '#64748B', values: bb.lower, lineWidth: 1, dashed: true });
    }

    const st = showSupertrend ? calcSupertrend(candles, 10, 3) : undefined;
    const rsi = calcRSI(candles, 14);
    const tail = Math.min(90, candles.length);
    const rsiSeries = candles.slice(-tail).map((c, idx) => ({
      time: c.time.slice(5),
      rsi: rsi[candles.length - tail + idx],
    }));

    const recent60 = candles.slice(-Math.min(60, candles.length));
    const support = Math.min(...recent60.map((c) => c.low));
    const resistance = Math.max(...recent60.map((c) => c.high));

    return {
      overlays: ovs,
      supertrend: st,
      rsiData: rsiSeries,
      supportLevel: Number(support.toFixed(2)),
      resistanceLevel: Number(resistance.toFixed(2)),
      latestCandle: candles[candles.length - 1],
    };
  }, [candles, showEma20, showEma50, showSma200, showBollinger, showVwap, showSupertrend]);

  const priceLines = useMemo(
    () =>
      showSR && candles.length > 0
        ? [
            { price: resistanceLevel, color: '#EF4444', title: '60-Bar Resistance' },
            { price: supportLevel, color: '#10B981', title: '60-Bar Support' },
          ]
        : [],
    [showSR, candles.length, resistanceLevel, supportLevel]
  );

  const lastRsi = rsiData[rsiData.length - 1]?.rsi;
  const lastSt = supertrend?.[supertrend.length - 1];
  const matchedProfile = stocks.find((s) => s.symbol === selectedSymbol);

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedSymbol}
            onChange={(e) => setSelectedSymbol(e.target.value)}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono text-xs font-semibold"
          >
            {instruments.map((sym) => (
              <option key={sym} value={sym}>
                {sym}
              </option>
            ))}
          </select>

          <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors ${
                  timeframe === tf
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSection('design-lab')}
            className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Open 21-Indicator Design Lab
          </button>
          <button
            onClick={() => setActiveSection('practice')}
            className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
          >
            Practice Replay
          </button>
        </div>
      </div>

      {/* Provenance & Exchange Timestamp Banner */}
      <ProvenanceBar
        symbol={selectedSymbol}
        exchange={selectedSymbol === 'SENSEX' ? 'BSE' : 'NSE'}
        isin={matchedProfile?.isin}
        dataStatus={candleFeed.dataStatus}
        sourceLabel={candleFeed.sourceLabel}
        exchangeTimestamp={candleFeed.exchangeTimestamp}
        fetchedAt={candleFeed.fetchedAt}
        loading={candleFeed.loading}
        error={candleFeed.error}
        onRefresh={candleFeed.refresh}
      />

      {/* Overlay Toggles */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {[
          { label: 'EMA 20', active: showEma20, toggle: () => setShowEma20((v) => !v), color: 'text-blue-500' },
          { label: 'EMA 50', active: showEma50, toggle: () => setShowEma50((v) => !v), color: 'text-amber-500' },
          { label: 'SMA 200', active: showSma200, toggle: () => setShowSma200((v) => !v), color: 'text-purple-500' },
          { label: 'Supertrend (10,3)', active: showSupertrend, toggle: () => setShowSupertrend((v) => !v), color: 'text-emerald-500' },
          { label: 'Bollinger (20,2)', active: showBollinger, toggle: () => setShowBollinger((v) => !v), color: 'text-slate-400' },
          { label: 'Anchored VWAP', active: showVwap, toggle: () => setShowVwap((v) => !v), color: 'text-cyan-500' },
          { label: 'Auto S/R Zones', active: showSR, toggle: () => setShowSR((v) => !v), color: 'text-rose-500' },
        ].map((item) => (
          <button
            key={item.label}
            onClick={item.toggle}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              item.active
                ? 'border-blue-500/60 bg-blue-500/10 text-slate-900 dark:text-slate-100'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-500'
            }`}
          >
            <span className={item.active ? item.color : ''}>●</span> {item.label}
          </button>
        ))}
      </div>

      {/* OHLC Readout Strip */}
      {latestCandle && (
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 font-mono tabular-nums text-xs">
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
            <div className="text-[11px] font-sans text-slate-500">Open</div>
            <div className="mt-0.5 font-semibold">{formatINR(latestCandle.open)}</div>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
            <div className="text-[11px] font-sans text-slate-500">High</div>
            <div className="mt-0.5 font-semibold text-emerald-600 dark:text-emerald-400">{formatINR(latestCandle.high)}</div>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
            <div className="text-[11px] font-sans text-slate-500">Low</div>
            <div className="mt-0.5 font-semibold text-rose-500">{formatINR(latestCandle.low)}</div>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
            <div className="text-[11px] font-sans text-slate-500">Close ({latestCandle.time})</div>
            <div className="mt-0.5 font-semibold">{formatINR(latestCandle.close)}</div>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
            <div className="text-[11px] font-sans text-slate-500">RSI (14)</div>
            <div className="mt-0.5 font-semibold">{lastRsi ?? '--'}</div>
          </div>
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
            <div className="text-[11px] font-sans text-slate-500">Supertrend</div>
            <div className={`mt-0.5 font-semibold ${lastSt?.direction === 1 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {lastSt ? `${lastSt.direction === 1 ? 'BULL' : 'BEAR'} ${formatINR(lastSt.value ?? 0)}` : 'Off'}
            </div>
          </div>
        </div>
      )}

      {/* Primary Interactive TradingView Lightweight Candlestick Chart */}
      {candleFeed.loading && candles.length === 0 ? (
        <div className="h-[440px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-center text-xs font-mono text-slate-500">
          Loading official NSE Bhavcopy OHLCV history for {selectedSymbol} ({timeframe})...
        </div>
      ) : candles.length === 0 ? (
        <div className="h-[340px] rounded-xl border border-rose-500/30 bg-rose-500/5 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <div className="text-sm font-semibold text-rose-600 dark:text-rose-400">
            Exchange EOD History Unavailable for {selectedSymbol}
          </div>
          <p className="max-w-md text-xs text-slate-600 dark:text-slate-300">
            {candleFeed.error || 'No verified OHLCV data returned by NSE Bhavcopy MCP. Stock Market Studio refuses to fabricate synthetic prices in place of missing exchange candles.'}
          </p>
          <button
            type="button"
            onClick={candleFeed.refresh}
            className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
          >
            Retry Official Feed
          </button>
        </div>
      ) : (
        <>
          <CandleChart
            candles={candles}
            overlays={overlays}
            supertrendOverlay={supertrend}
            priceLines={priceLines}
            height={440}
          />

          {/* RSI(14) Sub-Pane */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold">RSI (14) Momentum Oscillator</span>
              <span className="font-mono text-slate-500">Oversold &lt; 30 · Overbought &gt; 70</span>
            </div>
            <div className="h-36 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={rsiData}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                  <XAxis dataKey="time" tick={{ fontSize: 10 }} minTickGap={25} />
                  <YAxis domain={[0, 100]} ticks={[30, 50, 70]} tick={{ fontSize: 10 }} width={32} />
                  <Tooltip />
                  <ReferenceLine y={70} stroke="#EF4444" strokeDasharray="3 3" />
                  <ReferenceLine y={30} stroke="#10B981" strokeDasharray="3 3" />
                  <Area type="monotone" dataKey="rsi" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.12} strokeWidth={1.8} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

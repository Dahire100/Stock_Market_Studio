import {
  CandlestickSeries,
  ColorType,
  createChart,
  createSeriesMarkers,
  HistogramSeries,
  IChartApi,
  LineSeries,
  LineStyle,
  SeriesMarker,
  Time,
  UTCTimestamp,
} from 'lightweight-charts';
import { useEffect, useRef } from 'react';
import { useStudio } from '../../context/StudioContext.tsx';
import { Candle } from '../../types/market.ts';

export interface OverlayLineSpec {
  id: string;
  label: string;
  color: string;
  values: (number | null)[];
  lineWidth?: 1 | 2 | 3 | 4;
  dashed?: boolean;
}

export interface ChartMarkerSpec {
  timestamp: number;
  side: 'BUY' | 'SELL';
  text: string;
}

interface CandleChartProps {
  candles: Candle[];
  overlays?: OverlayLineSpec[];
  supertrendOverlay?: Array<{ value: number | null; direction: 1 | -1 | null }>;
  height?: number;
  showVolume?: boolean;
  priceLines?: Array<{ price: number; color: string; title: string }>;
  markers?: ChartMarkerSpec[];
}

export function CandleChart({
  candles,
  overlays = [],
  supertrendOverlay,
  height = 420,
  showVolume = true,
  priceLines = [],
  markers = [],
}: CandleChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const { theme } = useStudio();

  useEffect(() => {
    const el = containerRef.current;
    if (!el || candles.length === 0) return;

    const isDark = theme === 'dark';
    const chart = createChart(el, {
      width: el.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: isDark ? '#111827' : '#FFFFFF' },
        textColor: isDark ? '#94A3B8' : '#475569',
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: isDark ? 'rgba(30, 41, 59, 0.7)' : 'rgba(226, 232, 240, 0.8)' },
        horzLines: { color: isDark ? 'rgba(30, 41, 59, 0.7)' : 'rgba(226, 232, 240, 0.8)' },
      },
      rightPriceScale: {
        borderColor: isDark ? '#1E293B' : '#E2E8F0',
        scaleMargins: { top: 0.08, bottom: showVolume ? 0.22 : 0.08 },
      },
      timeScale: {
        borderColor: isDark ? '#1E293B' : '#E2E8F0',
        timeVisible: true,
        secondsVisible: false,
      },
      crosshair: {
        vertLine: { color: isDark ? '#475569' : '#94A3B8', style: LineStyle.Dashed },
        horzLine: { color: isDark ? '#475569' : '#94A3B8', style: LineStyle.Dashed },
      },
    });
    chartRef.current = chart;

    // Deduplicate ascending timestamps required by lightweight-charts
    const uniqueCandles: Candle[] = [];
    let lastTs = -1;
    for (const c of candles) {
      if (c.timestamp > lastTs) {
        uniqueCandles.push(c);
        lastTs = c.timestamp;
      }
    }

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#10B981',
      downColor: '#EF4444',
      borderUpColor: '#10B981',
      borderDownColor: '#EF4444',
      wickUpColor: '#10B981',
      wickDownColor: '#EF4444',
    });

    candleSeries.setData(
      uniqueCandles.map((c) => ({
        time: c.timestamp as UTCTimestamp,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    );

    for (const pl of priceLines) {
      candleSeries.createPriceLine({
        price: pl.price,
        color: pl.color,
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: pl.title,
      });
    }

    if (markers.length > 0 && uniqueCandles.length > 0) {
      const validSet = new Set(uniqueCandles.map((c) => c.timestamp));
      const sortedMarkers: SeriesMarker<Time>[] = markers
        .filter((m) => validSet.has(m.timestamp))
        .sort((a, b) => a.timestamp - b.timestamp)
        .map((m) => ({
          time: m.timestamp as UTCTimestamp,
          position: m.side === 'BUY' ? 'belowBar' : 'aboveBar',
          color: m.side === 'BUY' ? '#10B981' : '#EF4444',
          shape: m.side === 'BUY' ? 'arrowUp' : 'arrowDown',
          text: m.text,
        }));
      if (sortedMarkers.length > 0) {
        createSeriesMarkers(candleSeries, sortedMarkers);
      }
    }

    if (showVolume) {
      const volSeries = chart.addSeries(HistogramSeries, {
        priceFormat: { type: 'volume' },
        priceScaleId: '',
      });
      volSeries.priceScale().applyOptions({
        scaleMargins: { top: 0.82, bottom: 0 },
      });
      volSeries.setData(
        uniqueCandles.map((c) => ({
          time: c.timestamp as UTCTimestamp,
          value: c.volume,
          color: c.close >= c.open ? 'rgba(16, 185, 129, 0.28)' : 'rgba(239, 68, 68, 0.28)',
        }))
      );
    }

    // Standard line overlays (SMA, EMA, Bollinger, VWAP, Keltner, Donchian, Ichimoku, PSAR)
    for (const ov of overlays) {
      const lineSeries = chart.addSeries(LineSeries, {
        color: ov.color,
        lineWidth: ov.lineWidth ?? 2,
        lineStyle: ov.dashed ? LineStyle.Dashed : LineStyle.Solid,
        priceLineVisible: false,
        lastValueVisible: true,
      });
      const data: Array<{ time: UTCTimestamp; value: number }> = [];
      for (let i = 0; i < uniqueCandles.length; i++) {
        const val = ov.values[i];
        if (val !== null && val !== undefined && Number.isFinite(val)) {
          data.push({ time: uniqueCandles[i].timestamp as UTCTimestamp, value: val });
        }
      }
      if (data.length > 0) lineSeries.setData(data);
    }

    // Dual-colored Supertrend overlay (Emerald bullish / Crimson bearish)
    if (supertrendOverlay && supertrendOverlay.length > 0) {
      const bullLine = chart.addSeries(LineSeries, {
        color: '#10B981',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
      });
      const bearLine = chart.addSeries(LineSeries, {
        color: '#EF4444',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
      });

      const bullData: Array<{ time: UTCTimestamp; value?: number }> = [];
      const bearData: Array<{ time: UTCTimestamp; value?: number }> = [];

      for (let i = 0; i < uniqueCandles.length; i++) {
        const pt = supertrendOverlay[i];
        const t = uniqueCandles[i].timestamp as UTCTimestamp;
        if (!pt || pt.value === null) continue;
        if (pt.direction === 1) {
          bullData.push({ time: t, value: pt.value });
          bearData.push({ time: t });
        } else {
          bearData.push({ time: t, value: pt.value });
          bullData.push({ time: t });
        }
      }
      if (bullData.length > 0) bullLine.setData(bullData as never);
      if (bearData.length > 0) bearLine.setData(bearData as never);
    }

    chart.timeScale().fitContent();

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        chart.applyOptions({ width: Math.floor(entry.contentRect.width) });
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [candles, overlays, supertrendOverlay, height, showVolume, theme, priceLines, markers]);

  return (
    <div
      ref={containerRef}
      className="w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
      style={{ height }}
    />
  );
}

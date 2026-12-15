import { useCallback, useEffect, useState } from 'react';
import type { Candle, DataProvenanceStatus, Timeframe } from '../types/market.ts';

export interface HistoricalCandlesState {
  symbol: string;
  timeframe: Timeframe;
  candles: Candle[];
  dataStatus: DataProvenanceStatus;
  sourceLabel: string;
  exchangeTimestamp: string;
  fetchedAt: string;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

interface CandlesApiResponse {
  symbol: string;
  timeframe: Timeframe;
  dataStatus: DataProvenanceStatus;
  sourceLabel: string;
  exchangeTimestamp?: string;
  lastUpdated?: string;
  fetchedAt?: string;
  error?: string;
  candles: Candle[];
}

/**
 * Fetches verified historical OHLCV candles from `/api/market/candles/:symbol`
 * (powered by official NSE Bhavcopy MCP for 1D/1W, and explicitly labeled SIMULATED
 * educational replay for intraday timeframes). Uses controlled exponential backoff
 * and never fabricates fallback candles on upstream EOD failure.
 */
export function useHistoricalCandles(
  symbol: string,
  timeframe: Timeframe = '1D',
  count = 240
): HistoricalCandlesState {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [dataStatus, setDataStatus] = useState<DataProvenanceStatus>('END OF DAY');
  const [sourceLabel, setSourceLabel] = useState<string>('NSE Official MCP · nse-bhavcopy');
  const [exchangeTimestamp, setExchangeTimestamp] = useState<string>('');
  const [fetchedAt, setFetchedAt] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const refresh = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const upper = symbol.trim().toUpperCase();
    if (!upper) return;

    async function fetchWithBackoff() {
      setLoading(true);
      setError(null);

      const delays = [0, 700, 1800];
      let lastErr = 'Unable to reach market data server.';

      for (let attempt = 0; attempt < delays.length; attempt++) {
        if (cancelled) return;
        if (delays[attempt] > 0) {
          await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
        }
        if (cancelled) return;

        try {
          const url = `/api/market/candles/${encodeURIComponent(upper)}?timeframe=${encodeURIComponent(timeframe)}&count=${count}`;
          const res = await fetch(url);
          if (!res.ok) {
            lastErr = `Server returned HTTP ${res.status} while loading ${upper} (${timeframe}).`;
            continue;
          }
          const payload = (await res.json()) as CandlesApiResponse;
          if (cancelled) return;

          setCandles(Array.isArray(payload.candles) ? payload.candles : []);
          setDataStatus(payload.dataStatus || 'UNAVAILABLE');
          setSourceLabel(payload.sourceLabel || 'NSE Official MCP · nse-bhavcopy');
          setExchangeTimestamp(payload.exchangeTimestamp || payload.lastUpdated || '');
          setFetchedAt(payload.fetchedAt || new Date().toISOString());
          setError(payload.error || (payload.dataStatus === 'UNAVAILABLE' ? 'Official exchange EOD data currently unavailable.' : null));
          setLoading(false);
          return;
        } catch (err) {
          lastErr = err instanceof Error ? err.message : 'Network error loading market candles.';
        }
      }

      if (!cancelled) {
        setCandles([]);
        setDataStatus('UNAVAILABLE');
        setSourceLabel('NSE Official MCP · nse-bhavcopy');
        setFetchedAt(new Date().toISOString());
        setError(`${lastErr} No synthetic candles were fabricated.`);
        setLoading(false);
      }
    }

    fetchWithBackoff();
    return () => {
      cancelled = true;
    };
  }, [symbol, timeframe, count, reloadTick]);

  return {
    symbol: symbol.trim().toUpperCase(),
    timeframe,
    candles,
    dataStatus,
    sourceLabel,
    exchangeTimestamp,
    fetchedAt,
    loading,
    error,
    refresh,
  };
}

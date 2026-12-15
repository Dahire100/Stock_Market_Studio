import { useCallback, useEffect, useRef, useState } from 'react';

export interface LiveTickerIndex {
  symbol: string;
  last: number;
  previousClose: number;
  change: number;
  percChange: number;
  high?: number;
  low?: number;
  timeVal?: string;
  dataStatus: 'DELAYED' | 'HISTORICAL';
}

export interface NseMarketWrap {
  nseTimestamp?: string;
  updatedAt?: string;
  date?: string;
  time?: string;
  spokenTime?: string;
  benchmark?: {
    name: string;
    last: number;
    change: number;
    percChange: number;
  };
  keyBenchmarks?: Array<{
    name: string;
    last: number;
    change: number;
    percChange: number;
  }>;
  sectoral?: {
    count: number;
    gainers: Array<{ name: string; last: number; change: number; percChange: number }>;
    losers: Array<{ name: string; last: number; change: number; percChange: number }>;
  };
  equityIndices?: {
    count: number;
    rose: number;
    fell: number;
    unchanged: number;
    topGainer?: { name: string; last: number; change: number; percChange: number };
    topLoser?: { name: string; last: number; change: number; percChange: number };
  };
  stocks?: {
    segment: string;
    count: number;
    advanced: number;
    declined: number;
    unchanged: number;
    updatedAt?: string;
  };
  niftyMovers?: {
    index: string;
    gainers: Array<{ name: string; symbol: string; lastPrice: number; percChange: number }>;
    losers: Array<{ name: string; symbol: string; lastPrice: number; percChange: number }>;
  };
  mostActive?: {
    byValue?: Array<{ name: string; symbol: string; lastPrice: number; percChange: number; valueCrore: number }>;
    byShares?: Array<{ name: string; symbol: string; lastPrice: number; percChange: number; volume: number }>;
  };
  fiftyTwoWeek?: {
    highs?: number;
    lows?: number;
    highCount?: number;
    lowCount?: number;
  };
  vix?: {
    last?: number;
    change?: number;
    percChange?: number;
  };
}

export interface MarketDataState {
  indices: LiveTickerIndex[];
  marketWrap: NseMarketWrap | null;
  connected: boolean;
  dataStatus: 'DELAYED' | 'HISTORICAL';
  sourceLabel: string;
  nseTimestamp: string;
  updatedAt: string;
  loading: boolean;
  error: string | null;
  refresh: (force?: boolean) => Promise<void>;
}

interface UseMarketDataOptions {
  pollIntervalMs?: number;
  enabled?: boolean;
}

/**
 * Fetches live NSE index quotes and original Market Wrap snapshots
 * from the server's configured official NSE MCP endpoints (`cm-market`).
 */
export function useMarketData(options: UseMarketDataOptions = {}): MarketDataState {
  const { pollIntervalMs = 60_000, enabled = true } = options;

  const [indices, setIndices] = useState<LiveTickerIndex[]>([]);
  const [marketWrap, setMarketWrap] = useState<NseMarketWrap | null>(null);
  const [connected, setConnected] = useState(false);
  const [dataStatus, setDataStatus] = useState<'DELAYED' | 'HISTORICAL'>('HISTORICAL');
  const [sourceLabel, setSourceLabel] = useState('Connecting to NSE Official MCP...');
  const [nseTimestamp, setNseTimestamp] = useState('');
  const [updatedAt, setUpdatedAt] = useState('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const fetchSnapshot = useCallback(async (force = false) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading((prev) => (indices.length === 0 || force ? true : prev));
    try {
      const res = await fetch(`/api/market/mcp-live${force ? '?refresh=1' : ''}`, {
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`Market feed returned HTTP ${res.status}`);
      }
      const payload = (await res.json()) as {
        connected: boolean;
        dataStatus: 'DELAYED' | 'HISTORICAL';
        sourceLabel: string;
        nseTimestamp: string;
        updatedAt: string;
        tickerIndices: LiveTickerIndex[];
        marketWrap: NseMarketWrap | null;
      };
      setIndices(Array.isArray(payload.tickerIndices) ? payload.tickerIndices : []);
      setMarketWrap(payload.marketWrap ?? null);
      setConnected(Boolean(payload.connected));
      setDataStatus(payload.dataStatus || 'HISTORICAL');
      setSourceLabel(payload.sourceLabel || 'NSE Official MCP');
      setNseTimestamp(payload.nseTimestamp || '');
      setUpdatedAt(payload.updatedAt || '');
      setError(null);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Unable to reach NSE MCP market feed.');
    } finally {
      setLoading(false);
    }
  }, [indices.length]);

  useEffect(() => {
    if (!enabled) return;
    fetchSnapshot(false);
    if (pollIntervalMs <= 0) return;
    const id = window.setInterval(() => {
      fetchSnapshot(false);
    }, pollIntervalMs);
    return () => {
      window.clearInterval(id);
      abortRef.current?.abort();
    };
  }, [enabled, pollIntervalMs, fetchSnapshot]);

  return {
    indices,
    marketWrap,
    connected,
    dataStatus,
    sourceLabel,
    nseTimestamp,
    updatedAt,
    loading,
    error,
    refresh: fetchSnapshot,
  };
}

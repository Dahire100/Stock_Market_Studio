import { AlertCircle, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';
import { useStudio } from '../../context/StudioContext.tsx';
import { useMarketData } from '../../hooks/useMarketData.ts';
import { formatSignedPct } from '../../lib/utils.ts';

const INDEX_CHART_SYMBOL_MAP: Record<string, string> = {
  'NIFTY BANK': 'BANK NIFTY',
};

export function MarketTicker() {
  const { openStockIn } = useStudio();
  const { indices, connected, dataStatus, nseTimestamp, loading, error, refresh } = useMarketData({
    pollIntervalMs: 60_000,
  });

  if (loading && indices.length === 0) {
    return (
      <div
        aria-label="Market index ticker loading"
        className="h-9 px-4 border-b border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-[#080D1A] flex items-center gap-6 overflow-hidden text-xs text-slate-400"
      >
        <span className="font-mono text-[11px] shrink-0">NSE MCP</span>
        <div className="flex items-center gap-6 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-3 w-36 rounded bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  if (error && indices.length === 0) {
    return (
      <div className="h-9 px-4 border-b border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-[#080D1A] flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex items-center gap-2 truncate">
          <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span className="truncate">Market ticker unavailable ({error})</span>
        </div>
        <button
          onClick={() => refresh(true)}
          className="inline-flex items-center gap-1 font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
        >
          <RefreshCw className="w-3 h-3" />
          Retry
        </button>
      </div>
    );
  }

  // Duplicate list once for seamless continuous marquee scrolling
  const items = [...indices, ...indices];

  return (
    <div
      aria-label="Live NSE Major Index Ticker"
      className="h-9 border-b border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-[#080D1A] flex items-center overflow-hidden text-xs select-none"
    >
      {/* Left Provenance Anchor */}
      <div className="h-full px-3 border-r border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#080D1A] flex items-center gap-2 shrink-0 z-10">
        <span className="font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
          {connected ? 'NSE MCP' : 'NSE REF'}
        </span>
        <span className="hidden sm:inline font-mono text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
          {dataStatus}
        </span>
      </div>

      {/* Horizontal Scrolling Marquee Track */}
      <div className="flex-1 overflow-hidden relative">
        <div className="sms-ticker-track flex items-center gap-6 whitespace-nowrap w-max px-4">
          {items.map((idx, i) => {
            const up = idx.change >= 0;
            const targetSymbol = INDEX_CHART_SYMBOL_MAP[idx.symbol] ?? idx.symbol;
            return (
              <button
                key={`${idx.symbol}-${i}`}
                onClick={() => openStockIn(targetSymbol, 'technical')}
                className="inline-flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors py-1"
                title={`Open ${idx.symbol} chart`}
              >
                <span className="font-semibold text-slate-800 dark:text-slate-200 text-[11px]">
                  {idx.symbol}
                </span>
                <span className="font-mono tabular-nums text-[11px] font-medium text-slate-900 dark:text-slate-100">
                  {idx.last.toLocaleString('en-IN', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
                <span
                  className={`inline-flex items-center gap-0.5 font-mono tabular-nums text-[11px] font-medium ${
                    up ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {formatSignedPct(idx.percChange)}
                </span>
                <span className="text-slate-300 dark:text-slate-700 ml-2" aria-hidden="true">
                  ·
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Timestamp + Refresh Button */}
      <div className="h-full px-3 border-l border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#080D1A] flex items-center gap-2 shrink-0 z-10">
        {nseTimestamp && (
          <span className="hidden md:inline font-mono text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {nseTimestamp}
          </span>
        )}
        <button
          onClick={() => refresh(true)}
          disabled={loading}
          className="p-1 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors"
          title="Refresh NSE MCP indices"
          aria-label="Refresh NSE MCP indices"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>
    </div>
  );
}

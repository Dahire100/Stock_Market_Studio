import { AlertTriangle, Clock, Database, RefreshCw } from 'lucide-react';
import { formatFreshness, formatIST, getIndianMarketStatus } from '../../lib/utils.ts';
import type { DataProvenanceStatus } from '../../types/market.ts';

interface ProvenanceBarProps {
  symbol: string;
  exchange?: string;
  isin?: string;
  dataStatus: DataProvenanceStatus;
  sourceLabel: string;
  exchangeTimestamp?: string;
  fetchedAt?: string;
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  compact?: boolean;
}

const STATUS_STYLE: Record<DataProvenanceStatus, string> = {
  LIVE: 'text-emerald-600 dark:text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
  DELAYED: 'text-sky-600 dark:text-sky-400 border-sky-500/40 bg-sky-500/10',
  'END OF DAY': 'text-indigo-600 dark:text-indigo-400 border-indigo-500/40 bg-indigo-500/10',
  HISTORICAL: 'text-slate-600 dark:text-slate-300 border-slate-500/40 bg-slate-500/10',
  SIMULATED: 'text-amber-700 dark:text-amber-300 border-amber-500/40 bg-amber-500/10',
  STALE: 'text-orange-600 dark:text-orange-400 border-orange-500/40 bg-orange-500/10',
  UNAVAILABLE: 'text-rose-600 dark:text-rose-400 border-rose-500/40 bg-rose-500/10',
};

export function ProvenanceBar({
  symbol,
  exchange = 'NSE',
  isin,
  dataStatus,
  sourceLabel,
  exchangeTimestamp,
  fetchedAt,
  loading = false,
  error,
  onRefresh,
  compact = false,
}: ProvenanceBarProps) {
  const session = getIndianMarketStatus();
  const statusClass = STATUS_STYLE[dataStatus] || STATUS_STYLE.HISTORICAL;

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 px-3 py-2 text-[11px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider border ${statusClass}`}>
            {dataStatus === 'UNAVAILABLE' && <AlertTriangle className="h-3 w-3" />}
            {dataStatus}
          </span>
          <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
            {exchange}:{symbol}
          </span>
          {isin && (
            <span className="font-mono text-slate-500 dark:text-slate-400">
              ISIN {isin}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
            <Database className="h-3 w-3 text-slate-400" />
            {sourceLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-slate-500 dark:text-slate-400">
          {!compact && exchangeTimestamp && (
            <span title="Exchange reported timestamp in Asia/Kolkata (IST)">
              Exch: <strong className="text-slate-700 dark:text-slate-200">{formatIST(exchangeTimestamp)}</strong>
            </span>
          )}
          {fetchedAt && (
            <span title="App fetch timestamp in Asia/Kolkata (IST)">
              Fetched: <strong className="text-slate-700 dark:text-slate-200">{formatFreshness(fetchedAt)}</strong>
              {!compact && ` (${formatIST(fetchedAt)})`}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
            <Clock className="h-3 w-3" />
            {session.status === 'OPEN' ? 'Market Open' : session.status === 'PRE_OPEN' ? 'Pre-Open' : 'Market Closed'} · {session.istClock}
          </span>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-2 flex items-start gap-2 rounded border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-700 dark:text-rose-300">
          <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

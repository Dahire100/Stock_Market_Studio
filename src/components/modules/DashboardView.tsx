import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Briefcase,
  CandlestickChart,
  Eye,
  EyeOff,
  FlaskConical,
  RefreshCw,
  Rocket,
  RotateCcw,
  Sliders,
  SlidersHorizontal,
  Star,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useStudio } from '../../context/StudioContext.tsx';
import { ALL_LESSONS, TOTAL_LESSON_STEPS } from '../../data/seekhoCurriculum.ts';
import { useMarketData } from '../../hooks/useMarketData.ts';
import { cn, formatINR, formatSignedPct } from '../../lib/utils.ts';

type DashboardWidgetId = 'indices' | 'mcp-wrap' | 'kpis' | 'watchlist-movers' | 'orders-news';

interface DashboardLayoutPrefs {
  order: DashboardWidgetId[];
  hidden: Record<DashboardWidgetId, boolean>;
  pinnedIndices: string[];
  density: 'comfortable' | 'compact';
}

const WIDGET_META: Record<DashboardWidgetId, { label: string; description: string }> = {
  indices: {
    label: 'Live NSE Benchmark Indices',
    description: 'Pinned index cards hydrated directly from NSE cm-market MCP',
  },
  'mcp-wrap': {
    label: 'NSE MCP Market Wrap & Breadth',
    description: 'Live NSE mainboard A/D breadth, sectoral leaders, and most active stocks',
  },
  kpis: {
    label: 'Academy, Virtual Portfolio & Labs',
    description: 'Seekho progress, ₹1,00,000 paper equity, and studio shortcuts',
  },
  'watchlist-movers': {
    label: 'Watchlist & Live Nifty 50 Movers',
    description: 'Your starred stocks alongside live NSE Nifty 50 gainers & losers',
  },
  'orders-news': {
    label: 'Recent Paper Orders & Market Digest',
    description: 'Simulated trade history and educational market takeaways',
  },
};

const DEFAULT_LAYOUT: DashboardLayoutPrefs = {
  order: ['indices', 'mcp-wrap', 'kpis', 'watchlist-movers', 'orders-news'],
  hidden: {
    indices: false,
    'mcp-wrap': false,
    kpis: false,
    'watchlist-movers': false,
    'orders-news': false,
  },
  pinnedIndices: ['NIFTY 50', 'NIFTY BANK', 'NIFTY IT', 'INDIA VIX'],
  density: 'comfortable',
};

const LAYOUT_STORAGE_KEY = 'sms_dashboard_layout_v1';

function loadLayoutPrefs(): DashboardLayoutPrefs {
  try {
    const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) return DEFAULT_LAYOUT;
    const parsed = JSON.parse(raw) as Partial<DashboardLayoutPrefs>;
    const validOrder =
      Array.isArray(parsed.order) && parsed.order.length === DEFAULT_LAYOUT.order.length
        ? (parsed.order.filter((id): id is DashboardWidgetId => id in WIDGET_META))
        : DEFAULT_LAYOUT.order;
    const finalOrder =
      validOrder.length === DEFAULT_LAYOUT.order.length ? validOrder : DEFAULT_LAYOUT.order;
    return {
      order: finalOrder,
      hidden: { ...DEFAULT_LAYOUT.hidden, ...(parsed.hidden || {}) },
      pinnedIndices:
        Array.isArray(parsed.pinnedIndices) && parsed.pinnedIndices.length > 0
          ? parsed.pinnedIndices
          : DEFAULT_LAYOUT.pinnedIndices,
      density: parsed.density === 'compact' ? 'compact' : 'comfortable',
    };
  } catch {
    return DEFAULT_LAYOUT;
  }
}

export function DashboardView() {
  const {
    indices: fallbackIndices,
    stocks,
    news,
    workspace,
    setActiveSection,
    setActiveLessonId,
    openStockIn,
    toggleWatchlist,
  } = useStudio();

  const {
    indices: mcpIndices,
    marketWrap,
    connected: mcpConnected,
    dataStatus: mcpStatus,
    nseTimestamp,
    loading: mcpLoading,
    refresh: refreshMcp,
  } = useMarketData({ pollIntervalMs: 60_000 });

  const [layout, setLayout] = useState<DashboardLayoutPrefs>(loadLayoutPrefs);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layout));
    } catch {
      // ignore storage quota errors
    }
  }, [layout]);

  const toggleWidget = (id: DashboardWidgetId) => {
    setLayout((prev) => ({
      ...prev,
      hidden: { ...prev.hidden, [id]: !prev.hidden[id] },
    }));
  };

  const moveWidget = (id: DashboardWidgetId, direction: -1 | 1) => {
    setLayout((prev) => {
      const idx = prev.order.indexOf(id);
      if (idx === -1) return prev;
      const target = idx + direction;
      if (target < 0 || target >= prev.order.length) return prev;
      const nextOrder = [...prev.order];
      [nextOrder[idx], nextOrder[target]] = [nextOrder[target], nextOrder[idx]];
      return { ...prev, order: nextOrder };
    });
  };

  const togglePinnedIndex = (symbol: string) => {
    setLayout((prev) => {
      const exists = prev.pinnedIndices.includes(symbol);
      if (exists && prev.pinnedIndices.length <= 1) return prev;
      return {
        ...prev,
        pinnedIndices: exists
          ? prev.pinnedIndices.filter((s) => s !== symbol)
          : [...prev.pinnedIndices, symbol].slice(0, 8),
      };
    });
  };

  const resetLayout = () => {
    setLayout(DEFAULT_LAYOUT);
  };

  // Merge live NSE MCP indices with fallback indices
  const availableIndices = useMemo(() => {
    if (mcpIndices.length > 0) return mcpIndices;
    return fallbackIndices.map((i) => ({
      symbol: i.symbol,
      last: i.value,
      previousClose: i.prevClose,
      change: i.change,
      percChange: i.changePercent,
      high: i.dayHigh,
      low: i.dayLow,
      dataStatus: i.dataStatus === 'DELAYED' ? ('DELAYED' as const) : ('HISTORICAL' as const),
    }));
  }, [mcpIndices, fallbackIndices]);

  const displayedIndices = useMemo(() => {
    const map = new Map(availableIndices.map((i) => [i.symbol.toUpperCase(), i]));
    const pinned = layout.pinnedIndices
      .map((sym) => map.get(sym.toUpperCase()))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    return pinned.length > 0 ? pinned : availableIndices.slice(0, 4);
  }, [availableIndices, layout.pinnedIndices]);

  const completedCount = Object.values(workspace.completedSteps).filter(Boolean).length;
  const progressPct = Math.round((completedCount / Math.max(1, TOTAL_LESSON_STEPS)) * 100);

  const currentLevel =
    progressPct >= 75
      ? 'Level 4 · Professional'
      : progressPct >= 50
      ? 'Level 3 · Advanced'
      : progressPct >= 20
      ? 'Level 2 · Intermediate'
      : 'Level 1 · Beginner';

  const recommendedLesson = useMemo(() => {
    for (const lesson of ALL_LESSONS) {
      const done = lesson.steps.every((_, i) => workspace.completedSteps[`${lesson.id}:${i}`]);
      if (!done) return lesson;
    }
    return ALL_LESSONS[0];
  }, [workspace.completedSteps]);

  const portfolioStats = useMemo(() => {
    let invested = 0;
    let currentValue = 0;
    for (const h of workspace.holdings) {
      const stock = stocks.find((s) => s.symbol === h.symbol);
      const ltp = stock?.price ?? h.avgPrice;
      invested += h.avgPrice * h.quantity;
      currentValue += ltp * h.quantity;
    }
    const unrealizedPnl = currentValue - invested;
    const totalEquity = workspace.virtualBalance + currentValue;
    const netReturnPct = ((totalEquity - workspace.startingBalance) / workspace.startingBalance) * 100;
    return { invested, currentValue, unrealizedPnl, totalEquity, netReturnPct };
  }, [workspace, stocks]);

  const fallbackGainers = useMemo(
    () => [...stocks].sort((a, b) => b.changePercent - a.changePercent).slice(0, 4),
    [stocks]
  );
  const fallbackLosers = useMemo(
    () => [...stocks].sort((a, b) => a.changePercent - b.changePercent).slice(0, 4),
    [stocks]
  );
  const watchlistStocks = useMemo(
    () => stocks.filter((s) => workspace.watchlist.includes(s.symbol)),
    [stocks, workspace.watchlist]
  );

  const pad = layout.density === 'compact' ? 'p-3.5' : 'p-5';
  const sectionGap = layout.density === 'compact' ? 'space-y-4' : 'space-y-6';

  const renderWidget = (id: DashboardWidgetId): React.ReactNode => {
    if (layout.hidden[id]) return null;

    switch (id) {
      case 'indices':
        return (
          <section key="indices" aria-label="Market Indices" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {displayedIndices.map((idx) => {
              const isUp = idx.change >= 0;
              const chartTarget = idx.symbol === 'NIFTY BANK' ? 'BANK NIFTY' : idx.symbol;
              return (
                <button
                  key={idx.symbol}
                  onClick={() => openStockIn(chartTarget, 'technical')}
                  className={cn(
                    'text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] hover:border-blue-500/50 transition-colors',
                    layout.density === 'compact' ? 'p-3.5' : 'p-4'
                  )}
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{idx.symbol}</span>
                    <span className="font-mono">NSE · {idx.dataStatus}</span>
                  </div>
                  <div className="mt-2 font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100">
                    {idx.last.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div
                    className={`mt-1.5 flex items-center gap-1.5 text-xs font-mono tabular-nums font-medium ${
                      isUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {isUp ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                    <span>
                      {idx.change >= 0 ? '+' : ''}
                      {idx.change.toFixed(2)} ({formatSignedPct(idx.percChange)})
                    </span>
                  </div>
                </button>
              );
            })}
          </section>
        );

      case 'mcp-wrap': {
        const adv = marketWrap?.stocks?.advanced ?? 0;
        const dec = marketWrap?.stocks?.declined ?? 0;
        const unch = marketWrap?.stocks?.unchanged ?? 0;
        const totalStocks = marketWrap?.stocks?.count ?? adv + dec + unch;
        const advPct = totalStocks > 0 ? Math.round((adv / totalStocks) * 100) : 50;
        const decPct = totalStocks > 0 ? Math.round((dec / totalStocks) * 100) : 50;

        return (
          <section
            key="mcp-wrap"
            className={cn(
              'rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]',
              pad
            )}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Original NSE MCP Live Market Wrap
                  </h2>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Direct exchange snapshot from <span className="font-mono">cm-market</span> ·{' '}
                  {marketWrap?.date || 'NSE Session'} {marketWrap?.spokenTime ? `· ${marketWrap.spokenTime} IST` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                <span>{mcpConnected ? 'NSE MCP · DELAYED' : 'FALLBACK'}</span>
                <button
                  onClick={() => refreshMcp(true)}
                  disabled={mcpLoading}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  <RefreshCw className={`w-3 h-3 ${mcpLoading ? 'animate-spin' : ''}`} />
                  Sync
                </button>
              </div>
            </div>

            {marketWrap ? (
              <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Mainboard Breadth + Index Breadth */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    NSE Mainboard Breadth ({totalStocks.toLocaleString('en-IN')} EQ Stocks)
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                    <div className="h-full bg-emerald-500" style={{ width: `${advPct}%` }} />
                    <div className="h-full bg-rose-500" style={{ width: `${decPct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {adv.toLocaleString('en-IN')} Adv ({advPct}%)
                    </span>
                    <span className="text-slate-400">{unch} Unch</span>
                    <span className="text-rose-600 dark:text-rose-400">
                      {dec.toLocaleString('en-IN')} Dec ({decPct}%)
                    </span>
                  </div>

                  {marketWrap.equityIndices && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs space-y-1">
                      <div className="text-slate-500 dark:text-slate-400">
                        NSE Equity Indices ({marketWrap.equityIndices.count} tracked)
                      </div>
                      <div className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {marketWrap.equityIndices.rose} Rose
                        </span>{' '}
                        ·{' '}
                        <span className="text-rose-600 dark:text-rose-400">
                          {marketWrap.equityIndices.fell} Fell
                        </span>{' '}
                        · {marketWrap.equityIndices.unchanged} Flat
                      </div>
                    </div>
                  )}
                </div>

                {/* Live Sectoral Leaders & Laggards */}
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Sectoral Performance ({marketWrap.sectoral?.count ?? 21} Sectors)
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {(marketWrap.sectoral?.gainers || []).slice(0, 2).map((sec) => (
                      <div
                        key={sec.name}
                        className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800/70"
                      >
                        <span className="text-slate-700 dark:text-slate-200 truncate pr-2">{sec.name}</span>
                        <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-medium shrink-0">
                          {formatSignedPct(sec.percChange)}
                        </span>
                      </div>
                    ))}
                    {(marketWrap.sectoral?.losers || []).slice(0, 2).map((sec) => (
                      <div
                        key={sec.name}
                        className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800/70 last:border-0"
                      >
                        <span className="text-slate-700 dark:text-slate-200 truncate pr-2">{sec.name}</span>
                        <span className="font-mono tabular-nums text-rose-600 dark:text-rose-400 font-medium shrink-0">
                          {formatSignedPct(sec.percChange)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Most Active by Value (₹ Cr) */}
                <div className="space-y-2.5">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Most Active on NSE (By Turnover ₹ Cr)
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {(marketWrap.mostActive?.byValue || []).slice(0, 4).map((item) => {
                      const up = item.percChange >= 0;
                      return (
                        <button
                          key={item.symbol}
                          onClick={() => openStockIn(item.symbol, 'technical')}
                          className="w-full flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800/70 last:border-0 hover:text-blue-600 dark:hover:text-blue-400 text-left"
                        >
                          <div className="min-w-0 pr-2">
                            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                              {item.symbol}
                            </span>
                            <span className="ml-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                              ₹{Math.round(item.valueCrore).toLocaleString('en-IN')} Cr
                            </span>
                          </div>
                          <span
                            className={`font-mono tabular-nums shrink-0 ${
                              up ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {formatINR(item.lastPrice)} ({formatSignedPct(item.percChange)})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                {mcpLoading
                  ? 'Loading live NSE Market Wrap from cm-market MCP...'
                  : 'NSE Market Wrap is currently offline; click Sync to retry.'}
              </div>
            )}
          </section>
        );
      }

      case 'kpis':
        return (
          <section key="kpis" className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Seekho Progress */}
            <div className={cn('rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col justify-between', pad)}>
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Seekho Academy Progress</span>
                  <span className="font-mono">{currentLevel}</span>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {progressPct}%
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {completedCount} of {TOTAL_LESSON_STEPS} steps
                  </span>
                </div>
                <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
                    style={{ width: `${Math.max(3, progressPct)}%` }}
                  />
                </div>
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Recommended Next Lesson</div>
                  <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Chapter {String(recommendedLesson.chapterNumber).padStart(2, '0')} · {recommendedLesson.title}
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  setActiveLessonId(recommendedLesson.id);
                  setActiveSection('seekho');
                }}
                className="mt-4 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                <span>Continue Lesson</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Virtual Trading Account */}
            <div className={cn('rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col justify-between', pad)}>
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Virtual Trading Account</span>
                  <span>Simulated · ₹1,00,000 Base</span>
                </div>
                <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {formatINR(portfolioStats.totalEquity)}
                </div>
                <div
                  className={`mt-1 font-mono tabular-nums text-xs font-medium ${
                    portfolioStats.netReturnPct >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  Total Return: {formatSignedPct(portfolioStats.netReturnPct)} · Realized {formatINR(workspace.realizedPnl)}
                </div>
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Available Cash</div>
                    <div className="mt-0.5 font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {formatINR(workspace.virtualBalance)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Unrealized P&L</div>
                    <div
                      className={`mt-0.5 font-mono tabular-nums font-semibold ${
                        portfolioStats.unrealizedPnl >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatINR(portfolioStats.unrealizedPnl)}
                    </div>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setActiveSection('practice')}
                className="mt-4 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-medium transition-colors"
              >
                <Briefcase className="w-4 h-4" />
                <span>Open Practice Studio & Replay</span>
              </button>
            </div>

            {/* Interactive Labs & IPO Center Launchpad */}
            <div className={cn('rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col justify-between', pad)}>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Studios & Market Centers</div>
                <h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                  Quick Launch Workspace
                </h2>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2">
                <button
                  onClick={() => setActiveSection('ipo')}
                  className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80 text-xs font-medium text-slate-800 dark:text-slate-200"
                >
                  <span className="flex items-center gap-2">
                    <Rocket className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    IPO Center · NSE SME, Call Auction & Valuation
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
                <button
                  onClick={() => setActiveSection('design-lab')}
                  className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80 text-xs font-medium text-slate-800 dark:text-slate-200"
                >
                  <span className="flex items-center gap-2">
                    <FlaskConical className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    Design Lab · 21 Technical Indicators
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
                <button
                  onClick={() => setActiveSection('options-lab')}
                  className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80 text-xs font-medium text-slate-800 dark:text-slate-200"
                >
                  <span className="flex items-center gap-2">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Options Lab · Black-Scholes & Payoffs
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
                <button
                  onClick={() => setActiveSection('backtesting')}
                  className="flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80 text-xs font-medium text-slate-800 dark:text-slate-200"
                >
                  <span className="flex items-center gap-2">
                    <CandlestickChart className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    Backtesting Studio · Rule Builder
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              </div>
            </div>
          </section>
        );

      case 'watchlist-movers': {
        const liveGainers = marketWrap?.niftyMovers?.gainers;
        const liveLosers = marketWrap?.niftyMovers?.losers;
        return (
          <section key="watchlist-movers" className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Watchlist Table */}
            <div className="xl:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Your NSE / BSE Watchlist</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Live hydrated quotes via NSE MCP — click any stock to inspect research or charts.
                  </p>
                </div>
                <button
                  onClick={() => setActiveSection('screener')}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  Browse Screener
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-4">Company</th>
                      <th className="py-2.5 px-3 text-right">Price (₹)</th>
                      <th className="py-2.5 px-3 text-right">Change</th>
                      <th className="py-2.5 px-3 text-right hidden sm:table-cell">P/E</th>
                      <th className="py-2.5 px-3 text-right hidden md:table-cell">ROCE</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                    {watchlistStocks.map((s) => {
                      const up = s.changePercent >= 0;
                      return (
                        <tr key={s.symbol} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => toggleWatchlist(s.symbol)}
                                className="text-amber-500 hover:text-amber-400"
                                title="Remove from watchlist"
                              >
                                <Star className="w-3.5 h-3.5 fill-current" />
                              </button>
                              <button
                                onClick={() => openStockIn(s.symbol, 'research')}
                                className="text-left hover:text-blue-600 dark:hover:text-blue-400"
                              >
                                <div className="font-mono font-semibold text-xs text-slate-900 dark:text-slate-100">
                                  {s.symbol}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                                  {s.shortName}
                                </div>
                              </button>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs font-medium">
                            {formatINR(s.price)}
                          </td>
                          <td
                            className={`py-2.5 px-3 text-right font-mono tabular-nums text-xs font-medium ${
                              up ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {formatSignedPct(s.changePercent)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 hidden sm:table-cell">
                            {s.pe.toFixed(1)}×
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 hidden md:table-cell">
                            {s.roce.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => openStockIn(s.symbol, 'research')}
                                className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                Research
                              </button>
                              <button
                                onClick={() => openStockIn(s.symbol, 'technical')}
                                className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                Chart
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {watchlistStocks.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                          Your watchlist is empty. Star stocks in Live Market or Stock Screener to track them here.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Live NSE Nifty 50 Gainers & Losers */}
            <div className={cn('rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-5', pad)}>
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {liveGainers?.length ? 'Live Nifty 50 Movers (NSE MCP)' : 'Top Movers (Reference)'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {liveGainers?.length
                    ? 'Original exchange leaders from cm-market'
                    : 'Strongest daily advancers & decliners'}
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Top Gainers</div>
                {liveGainers && liveGainers.length > 0
                  ? liveGainers.map((g) => (
                      <button
                        key={g.symbol}
                        onClick={() => openStockIn(g.symbol, 'technical')}
                        className="w-full flex items-center justify-between py-1.5 px-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/50 text-xs"
                      >
                        <div className="text-left min-w-0 pr-2">
                          <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">{g.symbol}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{g.name}</div>
                        </div>
                        <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-medium shrink-0">
                          {formatINR(g.lastPrice)} ({formatSignedPct(g.percChange)})
                        </span>
                      </button>
                    ))
                  : fallbackGainers.map((g) => (
                      <button
                        key={g.symbol}
                        onClick={() => openStockIn(g.symbol, 'research')}
                        className="w-full flex items-center justify-between py-1.5 px-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/50 text-xs"
                      >
                        <span className="font-mono font-medium text-slate-900 dark:text-slate-100">{g.symbol}</span>
                        <span className="font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-medium">
                          {formatINR(g.price)} ({formatSignedPct(g.changePercent)})
                        </span>
                      </button>
                    ))}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="text-xs font-medium text-rose-600 dark:text-rose-400">Top Losers</div>
                {liveLosers && liveLosers.length > 0
                  ? liveLosers.map((l) => (
                      <button
                        key={l.symbol}
                        onClick={() => openStockIn(l.symbol, 'technical')}
                        className="w-full flex items-center justify-between py-1.5 px-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/50 text-xs"
                      >
                        <div className="text-left min-w-0 pr-2">
                          <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">{l.symbol}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{l.name}</div>
                        </div>
                        <span className="font-mono tabular-nums text-rose-600 dark:text-rose-400 font-medium shrink-0">
                          {formatINR(l.lastPrice)} ({formatSignedPct(l.percChange)})
                        </span>
                      </button>
                    ))
                  : fallbackLosers.map((l) => (
                      <button
                        key={l.symbol}
                        onClick={() => openStockIn(l.symbol, 'research')}
                        className="w-full flex items-center justify-between py-1.5 px-2 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800/50 text-xs"
                      >
                        <span className="font-mono font-medium text-slate-900 dark:text-slate-100">{l.symbol}</span>
                        <span className="font-mono tabular-nums text-rose-600 dark:text-rose-400 font-medium">
                          {formatINR(l.price)} ({formatSignedPct(l.changePercent)})
                        </span>
                      </button>
                    ))}
              </div>
            </div>
          </section>
        );
      }

      case 'orders-news':
        return (
          <section key="orders-news" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Virtual Trades */}
            <div className={cn('rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]', pad)}>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Recent Simulated Orders</h2>
                <button
                  onClick={() => setActiveSection('practice')}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Trade Paper Account
                </button>
              </div>
              {workspace.orders.length === 0 ? (
                <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No simulated trades placed yet. Practice order execution with realistic NSE brokerage, STT, and stamp duty.
                  </p>
                  <button
                    onClick={() => setActiveSection('practice')}
                    className="mt-3 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                  >
                    Place First Paper Trade
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {workspace.orders.slice(0, 5).map((o) => (
                    <div key={o.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          <span className={o.side === 'BUY' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                            {o.side}
                          </span>{' '}
                          {o.symbol} × {o.quantity}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          {o.mode} · {o.orderType} · Charges {formatINR(o.charges.totalCharges)}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-slate-900 dark:text-slate-100">{formatINR(o.executionPrice)}</div>
                        {o.realizedPnl !== undefined && (
                          <div className={o.realizedPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                            P&L {formatINR(o.realizedPnl)}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Market Digest */}
            <div className={cn('rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]', pad)}>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
                Indian Market Digest & Learning Takeaways
              </h2>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {news.map((item) => (
                  <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-blue-600 dark:text-blue-400">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.publishedAt}</span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{item.title}</div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.summary}</p>
                    <div className="mt-1.5 text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-semibold">Takeaway:</span> {item.educationalTakeaway}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
    }
  };

  return (
    <div className={sectionGap}>
      {/* Page Title + Provenance + Customize Trigger */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Indian Stock Market Workspace
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Original NSE MCP market breadth, structured learning, research, indicators, options, IPO tools, and virtual trading.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
            <span>{mcpStatus}</span>
            <span aria-hidden="true">·</span>
            <span>{mcpConnected ? 'NSE Official MCP' : 'NSE Reference'}</span>
            {nseTimestamp && (
              <>
                <span aria-hidden="true">·</span>
                <span>{nseTimestamp} IST</span>
              </>
            )}
          </div>
          <button
            onClick={() => setCustomizeOpen((o) => !o)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors',
              customizeOpen
                ? 'border-blue-500 bg-blue-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            )}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Customize Dashboard</span>
          </button>
        </div>
      </div>

      {/* Collapsible Dashboard Customization Drawer */}
      {customizeOpen && (
        <section className="rounded-xl border border-blue-500/40 bg-white dark:bg-[#111827] p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Customize Your Dashboard Layout
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Show, hide, reorder widgets, choose pinned NSE indices, or adjust card density. Preferences save automatically.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-xs">
                <button
                  onClick={() => setLayout((p) => ({ ...p, density: 'comfortable' }))}
                  className={cn(
                    'px-2.5 py-1 rounded-md font-medium',
                    layout.density === 'comfortable'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  )}
                >
                  Comfortable
                </button>
                <button
                  onClick={() => setLayout((p) => ({ ...p, density: 'compact' }))}
                  className={cn(
                    'px-2.5 py-1 rounded-md font-medium',
                    layout.density === 'compact'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  )}
                >
                  Compact
                </button>
              </div>
              <button
                onClick={resetLayout}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Widget Order & Visibility */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Widgets Order & Visibility
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                {layout.order.map((wid, idx) => {
                  const isHidden = layout.hidden[wid];
                  return (
                    <div
                      key={wid}
                      className="px-3 py-2.5 flex items-center justify-between gap-3 bg-slate-50/50 dark:bg-[#0B1120]/50"
                    >
                      <div className="min-w-0">
                        <div className={cn('text-xs font-medium', isHidden ? 'text-slate-400 line-through' : 'text-slate-900 dark:text-slate-100')}>
                          {WIDGET_META[wid].label}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {WIDGET_META[wid].description}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => moveWidget(wid, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => moveWidget(wid, 1)}
                          disabled={idx === layout.order.length - 1}
                          className="p-1 rounded border border-slate-200 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => toggleWidget(wid)}
                          className={cn(
                            'p-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800',
                            isHidden ? 'text-slate-400' : 'text-blue-600 dark:text-blue-400'
                          )}
                          title={isHidden ? 'Show widget' : 'Hide widget'}
                        >
                          {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Pinned Indices Picker */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Pinned Benchmark Indices (Select up to 8)
              </div>
              <div className="flex flex-wrap gap-2">
                {availableIndices.map((idx) => {
                  const selected = layout.pinnedIndices.includes(idx.symbol);
                  return (
                    <button
                      key={idx.symbol}
                      onClick={() => togglePinnedIndex(idx.symbol)}
                      className={cn(
                        'px-2.5 py-1.5 rounded-md border text-xs font-mono transition-colors',
                        selected
                          ? 'border-blue-500 bg-blue-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                      )}
                    >
                      {idx.symbol}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                Indices shown here stream live from NSE Official MCP (<span className="font-mono">cm_get_live_indices</span>).
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Render Widgets in User's Custom Order */}
      {layout.order.map((wid) => renderWidget(wid))}
    </div>
  );
}

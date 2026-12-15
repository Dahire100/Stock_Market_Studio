import {
  AlertTriangle,
  BarChart2,
  Building2,
  Calendar,
  CheckCircle2,
  Newspaper,
  Search,
  Star,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStudio } from '../../context/StudioContext.tsx';
import { useHistoricalCandles } from '../../hooks/useHistoricalCandles.ts';
import {
  calcEMA,
  calcMACD,
  calcRSI,
  calcSupertrend,
} from '../../lib/quant/indicators.ts';
import { buildOptionChain } from '../../lib/quant/optionsMath.ts';
import { formatCompactINR, formatINR, formatIST, formatSignedPct } from '../../lib/utils.ts';
import type {
  LiveStockDetailPayload,
  SearchResolutionResult,
  Timeframe,
} from '../../types/market.ts';
import { CandleChart, OverlayLineSpec } from '../charts/CandleChart.tsx';
import { ProvenanceBar } from '../common/ProvenanceBar.tsx';

type ResearchTab =
  | 'overview'
  | 'chart'
  | 'fundamentals'
  | 'technical'
  | 'financials'
  | 'shareholding'
  | 'corporate-actions'
  | 'news'
  | 'derivatives'
  | 'mcp-copilot'
  | 'ai-prediction';

const TABS: Array<{ id: ResearchTab; label: string }> = [
  { id: 'overview', label: '1. Overview' },
  { id: 'chart', label: '2. Chart' },
  { id: 'fundamentals', label: '3. Fundamentals' },
  { id: 'technical', label: '4. Technical Analysis' },
  { id: 'financials', label: '5. Financial Statements' },
  { id: 'shareholding', label: '6. Shareholding' },
  { id: 'corporate-actions', label: '7. Corporate Actions' },
  { id: 'news', label: '8. News' },
  { id: 'derivatives', label: '9. Options & Futures' },
  { id: 'mcp-copilot', label: '10. Live MCP Copilot' },
  { id: 'ai-prediction', label: '11. AI Prediction' },
];

export function ResearchStudioView() {
  const { stocks, news, selectedSymbol, setSelectedSymbol, workspace, toggleWatchlist, openStockIn, user, authToken, setAuthModalOpen } = useStudio();
  const [activeTab, setActiveTab] = useState<ResearchTab>('overview');
  const [compareMode, setCompareMode] = useState(false);
  const [compareSymbols, setCompareSymbols] = useState<string[]>(['RELIANCE', 'TCS']);
  const [mcpLoading, setMcpLoading] = useState(false);
  const [mcpOutput, setMcpOutput] = useState<{ label: string; data: unknown } | null>(null);
  const [mcpError, setMcpError] = useState<string | null>(null);

  // AI Multi-Factor Research & Prediction (Gemini #1-#3 + Groq Backup #1-#3)
  const [aiHorizon, setAiHorizon] = useState('2–6 Weeks (Swing / Positional)');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiKeyConfigOpen, setAiKeyConfigOpen] = useState(false);
  const [customGeminiKeys, setCustomGeminiKeys] = useState(['', '', '']);
  const [customGroqKeys, setCustomGroqKeys] = useState(['', '', '']);
  const [aiPrediction, setAiPrediction] = useState<{
    symbol: string;
    direction: 'UP' | 'DOWN' | 'SIDEWAYS';
    confidence: number;
    horizon: string;
    summary: string;
    chartAnalysis: string;
    fundamentalAnalysis: string;
    newsAndCatalystsAnalysis: string;
    bullCase: string;
    bearCase: string;
    keyLevels: { support: number; resistance: number; invalidation: number };
    riskFactors: string[];
    providerUsed: string;
    modelUsed: string;
    failoverTrace: Array<{ provider: string; slot: string; status: string; latencyMs: number; error?: string }>;
    disclaimer: string;
  } | null>(null);

  const runAiPrediction = async () => {
    if (!user || !authToken) {
      setAuthModalOpen(true);
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          symbol: activeSymbol,
          horizon: aiHorizon,
          customGeminiKeys: customGeminiKeys.map((k) => k.trim()).filter(Boolean),
          customGroqKeys: customGroqKeys.map((k) => k.trim()).filter(Boolean),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'AI prediction request failed.');
      } else {
        setAiPrediction(data);
      }
    } catch {
      setAiError('Unable to reach AI research endpoint.');
    } finally {
      setAiLoading(false);
    }
  };

  const runSymbolMcpQuery = async (label: string, connectorName: string, toolName: string, args: Record<string, unknown>) => {
    setMcpLoading(true);
    setMcpError(null);
    try {
      const res = await fetch('/api/mcp/tools/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connectorName, toolName, arguments: args }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setMcpError(json.error || `MCP query failed (${toolName})`);
      } else {
        setMcpOutput({ label, data: json.data });
      }
    } catch {
      setMcpError('Failed to reach server MCP proxy.');
    } finally {
      setMcpLoading(false);
    }
  };
  const [chartTf, setChartTf] = useState<Timeframe>('1D');

  // Dedicated company identity search with ambiguity resolution (e.g., NCB) + live NSE ticker lookup
  const [query, setQuery] = useState('');
  const [resolution, setResolution] = useState<SearchResolutionResult | null>(null);
  const [detail, setDetail] = useState<LiveStockDetailPayload | null>(null);
  const [detailLoading, setDetailLoading] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const fallbackProfile = useMemo(
    () => stocks.find((s) => s.symbol === selectedSymbol) ?? null,
    [stocks, selectedSymbol]
  );

  // Fetch live NSE stock detail (quote + live corporate actions from nse-bhavcopy + verified fundamentals)
  useEffect(() => {
    let cancelled = false;
    async function loadDetail() {
      setDetailLoading(true);
      setDetailError(null);
      try {
        const res = await fetch(`/api/market/stock-detail/${encodeURIComponent(selectedSymbol)}`);
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setDetail(null);
          setDetailError(data.error || `No verified NSE listing found for ${selectedSymbol}.`);
        } else {
          setDetail(data as LiveStockDetailPayload);
        }
      } catch {
        if (!cancelled) {
          setDetailError('Unable to reach live stock detail endpoint.');
        }
      } finally {
        if (!cancelled) setDetailLoading(false);
      }
    }
    loadDetail();
    return () => {
      cancelled = true;
    };
  }, [selectedSymbol]);

  const candleFeed = useHistoricalCandles(selectedSymbol, chartTf, 240);
  const candles = candleFeed.candles;

  const company = detail?.profile ?? fallbackProfile;
  const activeSymbol = detail?.symbol ?? company?.symbol ?? selectedSymbol;
  const activePrice = detail?.price ?? company?.price ?? 0;
  const activeChange = detail?.change ?? company?.change ?? 0;
  const activeChangePct = detail?.changePercent ?? company?.changePercent ?? 0;
  const isStarred = workspace.watchlist.includes(activeSymbol);

  // Real-time technical snapshot computed from authentic NSE Bhavcopy candles
  const techSummary = useMemo(() => {
    if (candles.length < 30) return null;
    const closes = candles.map((c) => c.close);
    const ema20 = calcEMA(closes, 20);
    const ema50 = calcEMA(closes, 50);
    const rsi = calcRSI(candles, 14);
    const macd = calcMACD(candles, 12, 26, 9);
    const st = calcSupertrend(candles, 10, 3);
    const lastIdx = candles.length - 1;
    const lastClose = closes[lastIdx];
    const lastEma20 = ema20[lastIdx];
    const lastEma50 = ema50[lastIdx];
    const lastRsi = rsi[lastIdx];
    const lastMacd = macd.macdLine[lastIdx];
    const lastSig = macd.signalLine[lastIdx];
    const lastSt = st[lastIdx];

    const overlays: OverlayLineSpec[] = [
      { id: 'ema20', label: 'EMA 20', color: '#3B82F6', values: ema20 },
      { id: 'ema50', label: 'EMA 50', color: '#F59E0B', values: ema50 },
    ];

    let bullishVotes = 0;
    let bearishVotes = 0;
    if (lastEma20 !== null && lastClose > lastEma20) bullishVotes++; else bearishVotes++;
    if (lastEma50 !== null && lastClose > lastEma50) bullishVotes++; else bearishVotes++;
    if (lastRsi !== null && lastRsi >= 50) bullishVotes++; else bearishVotes++;
    if (lastMacd !== null && lastSig !== null && lastMacd > lastSig) bullishVotes++; else bearishVotes++;
    if (lastSt?.direction === 1) bullishVotes++; else bearishVotes++;

    const bias =
      bullishVotes >= 4 ? 'Bullish Momentum' : bearishVotes >= 4 ? 'Bearish Pressure' : 'Neutral / Consolidating';

    return {
      overlays,
      supertrend: st,
      lastClose,
      lastEma20,
      lastEma50,
      lastRsi,
      lastMacd,
      lastSig,
      lastSt,
      bullishVotes,
      bearishVotes,
      bias,
    };
  }, [candles]);

  // Simulated Black-Scholes Option Chain anchored to live NSE spot
  const derivativesPreview = useMemo(() => {
    if (!activePrice || activePrice <= 0) return null;
    const chain = buildOptionChain(activeSymbol, activePrice, 10, 0.22);
    const atmIdx = chain.rows.findIndex((r) => r.strike >= activePrice);
    const sliceStart = Math.max(0, (atmIdx === -1 ? Math.floor(chain.rows.length / 2) : atmIdx) - 3);
    const nearMoneyRows = chain.rows.slice(sliceStart, sliceStart + 7);
    const futuresFairValue = Number((activePrice * Math.exp(0.068 * (30 / 365))).toFixed(2));
    return {
      spot: activePrice,
      futuresFairValue,
      basis: Number((futuresFairValue - activePrice).toFixed(2)),
      lotSize: company?.lotSize ?? 1,
      isFnO: company?.isFnO ?? false,
      rows: nearMoneyRows,
    };
  }, [activeSymbol, activePrice, company]);

  const relatedNews = useMemo(() => {
    const direct = news.filter((n) => n.relatedSymbols.includes(activeSymbol));
    return direct.length > 0 ? direct : news.slice(0, 4);
  }, [news, activeSymbol]);

  const handleResolveQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (!cleaned) return;

    // 1. Check ambiguity / verified registry resolver first (catches "NCB" safely)
    const res = await fetch(`/api/market/search?q=${encodeURIComponent(cleaned)}`);
    if (res.ok) {
      const data = (await res.json()) as SearchResolutionResult;
      if (data.exactMatch && data.exactMatch.type === 'stock') {
        setSelectedSymbol(data.exactMatch.symbol);
        setResolution(null);
        setQuery('');
        return;
      }
      if (data.ambiguityNotice && data.suggestedSymbols && data.suggestedSymbols.length > 0) {
        setResolution(data);
        return;
      }
      if (data.matches.length === 1 && data.matches[0].type === 'stock') {
        setSelectedSymbol(data.matches[0].symbol);
        setResolution(null);
        setQuery('');
        return;
      }

      // 2. Try dynamic live NSE lookup via /api/market/stock-detail/:symbol for any listed NSE ticker (e.g. TATAMOTORS, WIPRO, ZOMATO)
      const upper = cleaned.toUpperCase();
      if (/^[A-Z0-9&-]{2,20}$/.test(upper)) {
        const liveCheck = await fetch(`/api/market/stock-detail/${encodeURIComponent(upper)}`);
        if (liveCheck.ok) {
          setSelectedSymbol(upper);
          setResolution(null);
          setQuery('');
          return;
        }
      }

      setResolution(data);
    }
  };

  const toggleCompareStock = (sym: string) => {
    setCompareSymbols((prev) =>
      prev.includes(sym) ? (prev.length > 1 ? prev.filter((s) => s !== sym) : prev) : [...prev.slice(0, 3), sym]
    );
  };

  const comparedCompanies = useMemo(
    () => stocks.filter((s) => compareSymbols.includes(s.symbol)),
    [stocks, compareSymbols]
  );

  const marginOfSafetyPct = company
    ? ((company.intrinsicValueEstimate - activePrice) / company.intrinsicValueEstimate) * 100
    : null;

  return (
    <div className="space-y-6">
      {/* Header + Entity Identity Resolver */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Research Studio — Live NSE Stock Detail & Fundamentals
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Search any NSE equity (live quote, Bhavcopy OHLCV & corporate actions via official NSE MCP) or compare benchmark companies side by side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleResolveQuery} className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Any NSE symbol (TCS, TATAMOTORS, NCB)..."
                className="h-9 w-64 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs"
              />
            </div>
            <button
              type="submit"
              className="h-9 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium whitespace-nowrap"
            >
              Lookup
            </button>
          </form>

          <button
            onClick={() => setCompareMode((m) => !m)}
            className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap ${
              compareMode
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827]'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>{compareMode ? 'Single Stock View' : 'Compare Companies'}</span>
          </button>
        </div>
      </div>

      {/* Ambiguity / Disambiguation Resolver Card */}
      {resolution && (
        <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/30 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
              <div>
                <div className="font-semibold">Entity Resolution Required for &ldquo;{resolution.query}&rdquo;</div>
                <p className="mt-0.5">{resolution.ambiguityNotice}</p>
              </div>
            </div>
            <button onClick={() => setResolution(null)} className="text-xs text-slate-500 hover:underline">
              Dismiss
            </button>
          </div>
          {resolution.matches.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {resolution.matches
                .filter((m) => m.type === 'stock')
                .map((m) => (
                  <button
                    key={m.symbol}
                    onClick={() => {
                      setSelectedSymbol(m.symbol);
                      setResolution(null);
                      setQuery('');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs font-medium hover:border-blue-500"
                  >
                    <span className="font-mono font-semibold">{m.symbol}</span> · {m.name} {m.bseCode ? `(BSE ${m.bseCode})` : ''}
                  </button>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Company Switcher Bar */}
      <div className="flex flex-wrap gap-1.5">
        {stocks.map((s) => {
          const active = compareMode ? compareSymbols.includes(s.symbol) : s.symbol === activeSymbol;
          return (
            <button
              key={s.symbol}
              onClick={() => (compareMode ? toggleCompareStock(s.symbol) : setSelectedSymbol(s.symbol))}
              className={`px-2.5 py-1.5 rounded-md text-xs font-mono font-medium border transition-colors ${
                active
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 hover:border-slate-400'
              }`}
            >
              {s.symbol}
            </button>
          );
        })}
        {!stocks.some((s) => s.symbol === activeSymbol) && !compareMode && (
          <span className="px-2.5 py-1.5 rounded-md text-xs font-mono font-semibold border border-blue-600 bg-blue-600 text-white">
            {activeSymbol} (Live NSE Lookup)
          </span>
        )}
      </div>

      {/* COMPARE COMPANIES VIEW */}
      {compareMode ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Side-by-Side Company Comparison</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Select up to 4 NSE companies above to compare valuation, capital efficiency, growth, and balance sheet health.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-3 px-4">Metric</th>
                  {comparedCompanies.map((c) => (
                    <th key={c.symbol} className="py-3 px-4 text-right font-mono text-slate-900 dark:text-slate-100">
                      {c.symbol}
                      <div className="text-[10px] font-sans font-normal text-slate-500">{c.sector}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
                {[
                  { label: 'Share Price (₹)', fn: (c: (typeof stocks)[number]) => formatINR(c.price) },
                  { label: 'Market Cap', fn: (c: (typeof stocks)[number]) => formatCompactINR(c.marketCapCr) },
                  { label: 'P/E Ratio', fn: (c: (typeof stocks)[number]) => `${c.pe.toFixed(1)}×` },
                  { label: 'P/B Ratio', fn: (c: (typeof stocks)[number]) => `${c.pb.toFixed(2)}×` },
                  { label: 'EPS (₹)', fn: (c: (typeof stocks)[number]) => formatINR(c.eps) },
                  { label: 'ROE (%)', fn: (c: (typeof stocks)[number]) => `${c.roe.toFixed(1)}%` },
                  { label: 'ROCE (%)', fn: (c: (typeof stocks)[number]) => `${c.roce.toFixed(1)}%` },
                  { label: 'Debt-to-Equity', fn: (c: (typeof stocks)[number]) => c.debtToEquity.toFixed(2) },
                  { label: 'EBITDA Margin', fn: (c: (typeof stocks)[number]) => `${c.ebitdaMargin.toFixed(1)}%` },
                  { label: '3Y Revenue Growth', fn: (c: (typeof stocks)[number]) => `${c.revenueGrowth3Y.toFixed(1)}%` },
                  { label: '3Y Profit Growth', fn: (c: (typeof stocks)[number]) => `${c.profitGrowth3Y.toFixed(1)}%` },
                  { label: 'Dividend Yield', fn: (c: (typeof stocks)[number]) => `${c.dividendYield.toFixed(2)}%` },
                  { label: 'Free Cash Flow', fn: (c: (typeof stocks)[number]) => formatCompactINR(c.freeCashFlowCr) },
                  { label: 'Promoter Holding', fn: (c: (typeof stocks)[number]) => `${c.shareholding.promoters.toFixed(1)}%` },
                ].map((row) => (
                  <tr key={row.label} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 font-sans font-medium text-slate-700 dark:text-slate-300">{row.label}</td>
                    {comparedCompanies.map((c) => (
                      <td key={c.symbol} className="py-2.5 px-4 text-right text-slate-900 dark:text-slate-100">
                        {row.fn(c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
          {/* Live Provenance Bar */}
          <ProvenanceBar
            symbol={activeSymbol}
            exchange={detail?.exchange ?? 'NSE / BSE'}
            isin={detail?.isin ?? company?.isin}
            dataStatus={detail?.dataStatus ?? company?.dataStatus ?? 'UNAVAILABLE'}
            sourceLabel={detail?.sourceLabel ?? company?.sourceLabel ?? 'NSE Official MCP · cm-market'}
            exchangeTimestamp={detail?.exchangeTimestamp ?? company?.lastUpdated}
            fetchedAt={detail?.fetchedAt}
            loading={detailLoading}
            error={detailError}
          />

          {/* Single Stock Identity Banner & Live Quote Strip */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-5">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                  <span>NSE: {activeSymbol}</span>
                  {(detail?.bseCode || company?.bseCode) && (
                    <>
                      <span>·</span>
                      <span>BSE: {detail?.bseCode || company?.bseCode}</span>
                    </>
                  )}
                  {(detail?.isin || company?.isin) && (
                    <>
                      <span>·</span>
                      <span>ISIN: {detail?.isin || company?.isin}</span>
                    </>
                  )}
                  {company?.capCategory && (
                    <>
                      <span>·</span>
                      <span>{company.capCategory}</span>
                    </>
                  )}
                </div>
                <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {detail?.name ?? company?.name ?? activeSymbol}
                </h2>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {detail?.sector ?? company?.sector ?? 'NSE Equity'} · {detail?.industry ?? company?.industry ?? 'Capital Market'}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="text-right font-mono tabular-nums">
                  <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {activePrice > 0 ? formatINR(activePrice) : 'Unavailable'}
                  </div>
                  <div
                    className={`text-xs font-medium ${
                      activeChangePct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                    }`}
                  >
                    {activeChange >= 0 ? '+' : ''}
                    {activeChange.toFixed(2)} ({formatSignedPct(activeChangePct)})
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleWatchlist(activeSymbol)}
                    className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Star className={`w-3.5 h-3.5 ${isStarred ? 'text-amber-500 fill-current' : 'text-slate-400'}`} />
                    <span>{isStarred ? 'Watching' : 'Watchlist'}</span>
                  </button>
                  <button
                    onClick={() => openStockIn(activeSymbol, 'technical')}
                    className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Technical Chart
                  </button>
                  <button
                    onClick={() => openStockIn(activeSymbol, 'practice')}
                    className="h-9 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                  >
                    Paper Trade
                  </button>
                </div>
              </div>
            </div>

            {/* Live Market Quote Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 font-mono tabular-nums text-xs">
              {[
                { k: 'Prev Close', v: detail ? formatINR(detail.prevClose) : company ? formatINR(company.prevClose) : '—' },
                { k: 'Day High', v: detail ? formatINR(detail.dayHigh) : company ? formatINR(company.dayHigh) : '—' },
                { k: 'Day Low', v: detail ? formatINR(detail.dayLow) : company ? formatINR(company.dayLow) : '—' },
                { k: '52W High', v: detail ? formatINR(detail.week52High) : company ? formatINR(company.week52High) : '—' },
                { k: '52W Low', v: detail ? formatINR(detail.week52Low) : company ? formatINR(company.week52Low) : '—' },
                { k: 'Volume', v: (detail?.volume ?? company?.volume ?? 0).toLocaleString('en-IN') },
                { k: 'P/E Ratio', v: company ? `${company.pe.toFixed(1)}×` : 'N/A' },
                { k: 'Market Cap', v: company ? formatCompactINR(company.marketCapCr) : 'N/A' },
              ].map((m) => (
                <div key={m.k} className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                  <div className="text-[11px] font-sans text-slate-500 dark:text-slate-400">{m.k}</div>
                  <div className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{m.v}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 9 Dedicated Stock Detail Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-3">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === t.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Tab Panels */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {company ? (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Business Overview</h3>
                        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{company.overview}</p>
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Business Model & Economics</h3>
                        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{company.businessModel}</p>
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-rose-600 dark:text-rose-400">Key Business & Regulatory Risks</h3>
                        <ul className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                          {company.risks.map((r) => (
                            <li key={r} className="flex items-start gap-2">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                              <span>{r}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Competitive Moats</h3>
                      <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                        {company.moats.map((m) => (
                          <li key={m} className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs font-mono">
                        <div>ROE: <strong>{company.roe.toFixed(1)}%</strong></div>
                        <div>ROCE: <strong>{company.roce.toFixed(1)}%</strong></div>
                        <div>F&O Eligible: <strong>{company.isFnO ? `Yes (Lot ${company.lotSize})` : 'No'}</strong></div>
                        <div>PEG Ratio: <strong>{company.pegRatio.toFixed(2)}</strong></div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-start gap-3 p-4 rounded-lg border border-sky-500/30 bg-sky-500/5 text-xs">
                      <Building2 className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          Live NSE Equity Loaded: {activeSymbol}
                        </div>
                        <p className="text-slate-600 dark:text-slate-300">
                          Live price, OHLC, volume, 52-week range, historical daily Bhavcopy candles, and official corporate actions are fetched directly from NSE MCP servers. Audited qualitative profiles and multi-year statements are currently bundled for our 14 core benchmark equities and are NOT fabricated for other symbols.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {detail?.unavailableFields && detail.unavailableFields.length > 0 && (
                  <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] text-xs space-y-1">
                    <div className="font-semibold text-slate-700 dark:text-slate-200">Data Transparency & Feed Boundaries</div>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-500 dark:text-slate-400">
                      {detail.unavailableFields.map((u) => (
                        <li key={u}>{u}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: CHART */}
            {activeTab === 'chart' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold">
                    {activeSymbol} Official NSE Price Action ({chartTf})
                  </div>
                  <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                    {(['15m', '1H', '1D', '1W'] as Timeframe[]).map((tf) => (
                      <button
                        key={tf}
                        onClick={() => setChartTf(tf)}
                        className={`px-2.5 py-1 rounded text-xs font-mono ${
                          chartTf === tf ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white' : 'text-slate-500'
                        }`}
                      >
                        {tf}
                      </button>
                    ))}
                  </div>
                </div>
                <ProvenanceBar
                  symbol={activeSymbol}
                  dataStatus={candleFeed.dataStatus}
                  sourceLabel={candleFeed.sourceLabel}
                  exchangeTimestamp={candleFeed.exchangeTimestamp}
                  fetchedAt={candleFeed.fetchedAt}
                  loading={candleFeed.loading}
                  error={candleFeed.error}
                  onRefresh={candleFeed.refresh}
                  compact
                />
                {candles.length > 0 ? (
                  <CandleChart candles={candles} height={410} />
                ) : (
                  <div className="h-64 flex items-center justify-center text-xs text-slate-500 font-mono">
                    {candleFeed.loading ? 'Fetching official NSE Bhavcopy candles...' : 'Official OHLCV candles unavailable for this timeframe.'}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: FUNDAMENTALS */}
            {activeTab === 'fundamentals' && (
              company ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="space-y-3 text-xs font-mono tabular-nums">
                    <h3 className="font-sans text-sm font-semibold">Valuation Multiples & Margin of Safety</h3>
                    <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="flex justify-between"><span>Live / Reference Price</span><span className="font-semibold">{formatINR(activePrice)}</span></div>
                      <div className="flex justify-between"><span>Illustrative Intrinsic Estimate</span><span className="font-semibold text-blue-600 dark:text-blue-400">{formatINR(company.intrinsicValueEstimate)}</span></div>
                      {marginOfSafetyPct !== null && (
                        <div className="flex justify-between">
                          <span>Implied Margin of Safety</span>
                          <span className={`font-semibold ${marginOfSafetyPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}`}>
                            {marginOfSafetyPct >= 0 ? `+${marginOfSafetyPct.toFixed(1)}% Discount` : `${marginOfSafetyPct.toFixed(1)}% Premium`}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between"><span>P/E Ratio / PEG Ratio</span><span>{company.pe.toFixed(1)}× / {company.pegRatio.toFixed(2)}</span></div>
                      <div className="flex justify-between"><span>Price-to-Book (P/B)</span><span>{company.pb.toFixed(2)}×</span></div>
                      <div className="flex justify-between"><span>EPS (TTM)</span><span>{formatINR(company.eps)}</span></div>
                      <div className="flex justify-between"><span>ROE / ROCE</span><span>{company.roe.toFixed(1)}% / {company.roce.toFixed(1)}%</span></div>
                      <div className="flex justify-between"><span>Debt-to-Equity</span><span>{company.debtToEquity.toFixed(2)}</span></div>
                      <div className="flex justify-between"><span>EBITDA Margin</span><span>{company.ebitdaMargin.toFixed(1)}%</span></div>
                      <div className="flex justify-between"><span>Dividend Yield</span><span>{company.dividendYield.toFixed(2)}%</span></div>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold">Growth & Cash Conversion (3Y Rev CAGR: {company.revenueGrowth3Y}% · PAT CAGR: {company.profitGrowth3Y}%)</h3>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={company.financials}>
                          <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                          <XAxis dataKey="fy" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="revenueCr" name="Revenue (₹ Cr)" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="netProfitCr" name="Net Profit (₹ Cr)" fill="#10B981" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-slate-500 space-y-2">
                  <div className="font-semibold text-slate-700 dark:text-slate-200">
                    Fundamental Ratios Unavailable for {activeSymbol}
                  </div>
                  <p>
                    NSE&apos;s free CM/Bhavcopy MCP servers publish live quotes, OHLCV, and corporate actions—not audited P/E, ROE, or balance sheet ratios. Stock Market Studio never fabricates fundamental metrics. Select one of our 14 verified fundamental benchmark stocks above to inspect complete valuation ratios.
                  </p>
                </div>
              )
            )}

            {/* TAB 4: TECHNICAL ANALYSIS */}
            {activeTab === 'technical' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-blue-500" />
                    <h3 className="text-sm font-semibold">Technical Indicator Consensus ({activeSymbol} · {chartTf})</h3>
                  </div>
                  {techSummary && (
                    <span className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                      {techSummary.bias} ({techSummary.bullishVotes}/5 Bullish)
                    </span>
                  )}
                </div>

                {techSummary ? (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono text-xs tabular-nums">
                      <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                        <div className="font-sans text-[11px] text-slate-500">EMA (20)</div>
                        <div className="mt-1 font-semibold">{techSummary.lastEma20 ? formatINR(techSummary.lastEma20) : '—'}</div>
                      </div>
                      <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                        <div className="font-sans text-[11px] text-slate-500">EMA (50)</div>
                        <div className="mt-1 font-semibold">{techSummary.lastEma50 ? formatINR(techSummary.lastEma50) : '—'}</div>
                      </div>
                      <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                        <div className="font-sans text-[11px] text-slate-500">RSI (14)</div>
                        <div className="mt-1 font-semibold">{techSummary.lastRsi ?? '—'}</div>
                      </div>
                      <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                        <div className="font-sans text-[11px] text-slate-500">MACD / Signal</div>
                        <div className="mt-1 font-semibold">
                          {techSummary.lastMacd ?? '—'} / {techSummary.lastSig ?? '—'}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                        <div className="font-sans text-[11px] text-slate-500">Supertrend (10,3)</div>
                        <div className={`mt-1 font-semibold ${techSummary.lastSt?.direction === 1 ? 'text-emerald-500' : 'text-rose-500'}`}>
                          {techSummary.lastSt?.direction === 1 ? 'BULL' : 'BEAR'} {formatINR(techSummary.lastSt?.value ?? 0)}
                        </div>
                      </div>
                    </div>

                    <CandleChart
                      candles={candles}
                      overlays={techSummary.overlays}
                      supertrendOverlay={techSummary.supertrend}
                      height={360}
                    />
                  </>
                ) : (
                  <div className="py-10 text-center text-xs text-slate-500 font-mono">
                    {candleFeed.loading ? 'Computing technical indicators from NSE Bhavcopy...' : 'Insufficient official OHLCV bars to compute technical consensus.'}
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: FINANCIAL STATEMENTS */}
            {activeTab === 'financials' && (
              company ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">4-Year P&L, Balance Sheet & Cash Flow Summary (₹ Crores)</h3>
                    <span className="font-mono text-[11px] text-slate-500">HISTORICAL AUDITED REFERENCE</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                          <th className="py-2.5 px-3 font-sans">Fiscal Year</th>
                          <th className="py-2.5 px-3 text-right">Revenue</th>
                          <th className="py-2.5 px-3 text-right">EBITDA</th>
                          <th className="py-2.5 px-3 text-right">Net Profit</th>
                          <th className="py-2.5 px-3 text-right">EPS (₹)</th>
                          <th className="py-2.5 px-3 text-right">Op. Cash Flow</th>
                          <th className="py-2.5 px-3 text-right">Free Cash Flow</th>
                          <th className="py-2.5 px-3 text-right">Total Debt</th>
                          <th className="py-2.5 px-3 text-right">Equity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {company.financials.map((f) => (
                          <tr key={f.fy}>
                            <td className="py-2.5 px-3 font-semibold">{f.fy}</td>
                            <td className="py-2.5 px-3 text-right">{f.revenueCr.toLocaleString('en-IN')}</td>
                            <td className="py-2.5 px-3 text-right">{f.ebitdaCr.toLocaleString('en-IN')}</td>
                            <td className="py-2.5 px-3 text-right font-semibold">{f.netProfitCr.toLocaleString('en-IN')}</td>
                            <td className="py-2.5 px-3 text-right">{f.eps.toFixed(1)}</td>
                            <td className="py-2.5 px-3 text-right">{f.operatingCashFlowCr.toLocaleString('en-IN')}</td>
                            <td className={`py-2.5 px-3 text-right ${f.freeCashFlowCr >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                              {f.freeCashFlowCr.toLocaleString('en-IN')}
                            </td>
                            <td className="py-2.5 px-3 text-right">{f.totalDebtCr.toLocaleString('en-IN')}</td>
                            <td className="py-2.5 px-3 text-right">{f.equityCr.toLocaleString('en-IN')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={company.financials}>
                        <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                        <XAxis dataKey="fy" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="ebitdaCr" name="EBITDA (₹ Cr)" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="operatingCashFlowCr" name="Op. Cash Flow (₹ Cr)" fill="#10B981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="freeCashFlowCr" name="Free Cash Flow (₹ Cr)" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-slate-500">
                  Audited multi-year financial statements are unavailable via free NSE MCP for {activeSymbol} and are not fabricated.
                </div>
              )
            )}

            {/* TAB 6: SHAREHOLDING */}
            {activeTab === 'shareholding' && (
              company ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Shareholding Pattern ({company.shareholding.quarter})</h3>
                    <span className="font-mono text-xs text-slate-500">
                      Promoter Pledged Shares: <strong className="text-emerald-600 dark:text-emerald-400">{company.shareholding.pledgedPercent}%</strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
                    {[
                      { label: 'Promoters', val: company.shareholding.promoters, color: 'bg-blue-600' },
                      { label: 'FIIs (Foreign Inst.)', val: company.shareholding.fii, color: 'bg-emerald-500' },
                      { label: 'DIIs (Domestic Inst.)', val: company.shareholding.dii, color: 'bg-amber-500' },
                      { label: 'Public / Retail', val: company.shareholding.public, color: 'bg-slate-400' },
                    ].map((sh) => (
                      <div key={sh.label} className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                        <div className="text-xs font-sans text-slate-500">{sh.label}</div>
                        <div className="mt-1 text-xl font-bold">{sh.val.toFixed(2)}%</div>
                        <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div className={`h-full ${sh.color}`} style={{ width: `${sh.val}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-slate-500">
                  Quarterly shareholding pattern is unavailable via free NSE MCP for {activeSymbol} and is not fabricated.
                </div>
              )
            )}

            {/* TAB 7: CORPORATE ACTIONS (LIVE NSE BHAVCOPY MCP) */}
            {activeTab === 'corporate-actions' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-500" />
                    <h3 className="text-sm font-semibold">Official NSE Corporate Actions — {activeSymbol}</h3>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    {detail?.corporateActionsStatus ?? 'UNAVAILABLE'} · {detail?.corporateActionsSource ?? 'NSE Bhavcopy MCP'}
                  </span>
                </div>

                {detail && detail.corporateActions.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                          <th className="py-2.5 px-3 font-mono">Ex-Date</th>
                          <th className="py-2.5 px-3">Action Type</th>
                          <th className="py-2.5 px-3">Official Exchange Purpose</th>
                          <th className="py-2.5 px-3 text-right font-mono">Adj. Factor</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {detail.corporateActions.map((ca, idx) => (
                          <tr key={`${ca.exDate}-${idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                            <td className="py-2.5 px-3 font-mono font-semibold whitespace-nowrap">{ca.exDate}</td>
                            <td className="py-2.5 px-3 font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                              {ca.actionType}
                            </td>
                            <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{ca.purpose}</td>
                            <td className="py-2.5 px-3 text-right font-mono text-slate-500">
                              {ca.adjustmentFactor !== undefined ? ca.adjustmentFactor.toFixed(4) : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-6 text-center text-xs text-slate-500">
                    No recent dividends, bonuses, or stock splits returned by NSE Bhavcopy MCP for {activeSymbol} in the last 24 months.
                  </div>
                )}
              </div>
            )}

            {/* TAB 8: NEWS */}
            {activeTab === 'news' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Newspaper className="w-4 h-4 text-blue-500" />
                    <h3 className="text-sm font-semibold">Market & Sector Context Briefings</h3>
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">CURATED EDUCATIONAL BRIEFINGS (NOT LIVE EXCHANGE FILINGS)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {relatedNews.map((item) => (
                    <article
                      key={item.id}
                      className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] space-y-2"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                        <span>{item.category} · {item.source}</span>
                        <span>{formatIST(item.publishedAt)}</span>
                      </div>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.title}</h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.summary}</p>
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-blue-600 dark:text-blue-400">
                        <strong>Learning Takeaway:</strong> {item.educationalTakeaway}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 9: OPTIONS & FUTURES */}
            {activeTab === 'derivatives' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold">Options & Futures Educational Desk — {activeSymbol}</h3>
                    <p className="text-xs text-slate-500">
                      SIMULATED Black-Scholes-Merton theoretical pricing anchored to live NSE spot ({formatINR(activePrice)}). Live exchange F&O OI/LTP requires a licensed NSE derivatives feed.
                    </p>
                  </div>
                  <button
                    onClick={() => openStockIn(activeSymbol, 'options-lab')}
                    className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                  >
                    Open Full Options Lab
                  </button>
                </div>

                {derivativesPreview && (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
                      <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                        <div className="font-sans text-[11px] text-slate-500">NSE F&O Eligibility</div>
                        <div className="mt-1 font-semibold">
                          {derivativesPreview.isFnO ? `Active (Lot ${derivativesPreview.lotSize})` : 'Cash Segment / Illustrative'}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                        <div className="font-sans text-[11px] text-slate-500">Spot Price (Anchor)</div>
                        <div className="mt-1 font-semibold">{formatINR(derivativesPreview.spot)}</div>
                      </div>
                      <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                        <div className="font-sans text-[11px] text-slate-500">30D Futures Fair Value</div>
                        <div className="mt-1 font-semibold text-blue-600 dark:text-blue-400">
                          {formatINR(derivativesPreview.futuresFairValue)}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                        <div className="font-sans text-[11px] text-slate-500">Cost-of-Carry Basis (6.8%)</div>
                        <div className="mt-1 font-semibold">+{formatINR(derivativesPreview.basis)}</div>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                            <th className="py-2 px-3 text-right">Call LTP (BSM)</th>
                            <th className="py-2 px-3 text-right">Call Δ</th>
                            <th className="py-2 px-3 text-center bg-slate-50 dark:bg-slate-900">Strike (₹)</th>
                            <th className="py-2 px-3 text-right">Put Δ</th>
                            <th className="py-2 px-3 text-right">Put LTP (BSM)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {derivativesPreview.rows.map((r) => (
                            <tr key={r.strike}>
                              <td className="py-2 px-3 text-right text-emerald-600 dark:text-emerald-400">{formatINR(r.call.ltp)}</td>
                              <td className="py-2 px-3 text-right text-slate-500">{r.call.greeks.delta.toFixed(2)}</td>
                              <td className="py-2 px-3 text-center font-bold bg-slate-50 dark:bg-slate-900">{r.strike}</td>
                              <td className="py-2 px-3 text-right text-slate-500">{r.put.greeks.delta.toFixed(2)}</td>
                              <td className="py-2 px-3 text-right text-rose-500">{formatINR(r.put.ltp)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 10: LIVE MCP COPILOT (cm-market, nse-bhavcopy, nse-bse-mcp, tapetide) */}
            {activeTab === 'mcp-copilot' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold">Live MCP Research Copilot — {activeSymbol}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Run 1-click live queries across <span className="font-mono">cm-market</span>,{' '}
                      <span className="font-mono">nse-bhavcopy</span>, and <span className="font-mono">nse-bse-mcp</span> for {activeSymbol}.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { label: `${activeSymbol} Live Quote (cm-market)`, connector: 'cm-market', tool: 'cm_get_stock_quote', args: { symbol: activeSymbol } },
                    { label: `${activeSymbol} 52W High/Low (nse-bhavcopy)`, connector: 'nse-bhavcopy', tool: 'get_52_week_high_low', args: { symbol: activeSymbol } },
                    { label: `${activeSymbol} 6M History (nse-bhavcopy)`, connector: 'nse-bhavcopy', tool: 'get_stock_history', args: { symbol: activeSymbol, months: 6, endDate: '' } },
                    { label: `${activeSymbol} Corporate Actions (nse-bse-mcp)`, connector: 'nse-bse-mcp', tool: 'nse_corporate_actions', args: { symbol: activeSymbol } },
                    { label: `${activeSymbol} BSE Lookup (nse-bse-mcp)`, connector: 'nse-bse-mcp', tool: 'bse_lookup_symbol', args: { query: activeSymbol } },
                  ].map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      disabled={mcpLoading}
                      onClick={() => runSymbolMcpQuery(q.label, q.connector, q.tool, q.args)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] hover:border-blue-500 text-xs font-medium disabled:opacity-50"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>

                {mcpLoading && (
                  <div className="text-xs font-mono text-blue-600 dark:text-blue-400">Querying live MCP server...</div>
                )}
                {mcpError && (
                  <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                    {mcpError}
                  </div>
                )}
                {mcpOutput && (
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="text-xs font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {mcpOutput.label}
                    </div>
                    <pre className="text-[11px] font-mono overflow-x-auto max-h-80 text-slate-700 dark:text-slate-300">
                      {JSON.stringify(mcpOutput.data, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}

            {/* TAB 11: AI MULTI-FACTOR PREDICTION & RESEARCH (GEMINI + GROQ BACKUP) */}
            {activeTab === 'ai-prediction' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold">
                      AI Multi-Factor Research &amp; Directional Outlook — {activeSymbol}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Synthesizes live charts (EMA, RSI, MACD, Supertrend), fundamentals (P/E, P/B, ROE, ROCE, D/E), and news/corporate actions with automatic Gemini → Groq key failover.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={aiHorizon}
                      onChange={(e) => setAiHorizon(e.target.value)}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-xs"
                    >
                      <option value="1–2 Weeks (Short-Term)">1–2 Weeks (Short-Term)</option>
                      <option value="2–6 Weeks (Swing / Positional)">2–6 Weeks (Swing / Positional)</option>
                      <option value="3–6 Months (Medium-Term)">3–6 Months (Medium-Term)</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setAiKeyConfigOpen((v) => !v)}
                      className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {aiKeyConfigOpen ? 'Hide API Keys' : 'API Keys (Gemini / Groq)'}
                    </button>
                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={runAiPrediction}
                      className="h-8 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold"
                    >
                      {aiLoading ? 'Analyzing All Factors...' : `Predict ${activeSymbol} (UP / DOWN)`}
                    </button>
                  </div>
                </div>

                {aiKeyConfigOpen && (
                  <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] space-y-3 text-xs">
                    <div className="font-medium text-slate-700 dark:text-slate-200">
                      Multi-Key Failover Slots (Optional session override — or configure permanently in <span className="font-mono">.env</span>)
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400">Gemini Keys (Primary #1–#3)</div>
                        {customGeminiKeys.map((k, idx) => (
                          <input
                            key={`gem-${idx}`}
                            type="password"
                            value={k}
                            onChange={(e) => {
                              const next = [...customGeminiKeys];
                              next[idx] = e.target.value;
                              setCustomGeminiKeys(next);
                            }}
                            placeholder={`Gemini API Key #${idx + 1} (AIza...)`}
                            className="w-full h-8 px-2.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] font-mono text-xs"
                          />
                        ))}
                      </div>
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">Groq Keys (Backup #1–#3)</div>
                        {customGroqKeys.map((k, idx) => (
                          <input
                            key={`groq-${idx}`}
                            type="password"
                            value={k}
                            onChange={(e) => {
                              const next = [...customGroqKeys];
                              next[idx] = e.target.value;
                              setCustomGroqKeys(next);
                            }}
                            placeholder={`Groq API Key #${idx + 1} (gsk_...)`}
                            className="w-full h-8 px-2.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] font-mono text-xs"
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {aiError && (
                  <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                    {aiError}
                  </div>
                )}

                {aiPrediction && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span
                          className={`px-3.5 py-1.5 rounded-lg font-mono text-sm font-bold ${
                            aiPrediction.direction === 'UP'
                              ? 'bg-emerald-600 text-white'
                              : aiPrediction.direction === 'DOWN'
                                ? 'bg-rose-600 text-white'
                                : 'bg-amber-500 text-white'
                          }`}
                        >
                          OUTLOOK: {aiPrediction.direction} ({aiPrediction.confidence}% Confidence)
                        </span>
                        <div className="text-xs text-slate-600 dark:text-slate-300">
                          <div>Horizon: <span className="font-semibold">{aiPrediction.horizon}</span></div>
                          <div className="font-mono text-[11px] text-slate-500">
                            Engine: {aiPrediction.providerUsed} ({aiPrediction.modelUsed})
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-3 text-xs font-mono">
                        <div>Support: <strong className="text-emerald-600">{formatINR(aiPrediction.keyLevels.support)}</strong></div>
                        <div>Resistance: <strong className="text-blue-600">{formatINR(aiPrediction.keyLevels.resistance)}</strong></div>
                        <div>Invalidation: <strong className="text-rose-600">{formatINR(aiPrediction.keyLevels.invalidation)}</strong></div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
                      {aiPrediction.summary}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] space-y-1">
                        <div className="font-semibold text-blue-600 dark:text-blue-400">Chart &amp; Technical Analysis</div>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{aiPrediction.chartAnalysis}</p>
                      </div>
                      <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] space-y-1">
                        <div className="font-semibold text-emerald-600 dark:text-emerald-400">Fundamentals &amp; Valuation</div>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{aiPrediction.fundamentalAnalysis}</p>
                      </div>
                      <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] space-y-1">
                        <div className="font-semibold text-amber-600 dark:text-amber-400">News &amp; Corporate Catalysts</div>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{aiPrediction.newsAndCatalystsAnalysis}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20">
                        <div className="font-semibold text-emerald-700 dark:text-emerald-400">Bull Case</div>
                        <p className="mt-1 text-slate-700 dark:text-slate-300">{aiPrediction.bullCase}</p>
                      </div>
                      <div className="p-3 rounded-lg border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20">
                        <div className="font-semibold text-rose-700 dark:text-rose-400">Bear Case</div>
                        <p className="mt-1 text-slate-700 dark:text-slate-300">{aiPrediction.bearCase}</p>
                      </div>
                    </div>

                    <div className="text-[11px] font-mono text-slate-500 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                      <span>{aiPrediction.disclaimer}</span>
                      <span>
                        Failover Trace: {aiPrediction.failoverTrace.map((t) => `${t.slot}:${t.status}`).join(' → ')}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

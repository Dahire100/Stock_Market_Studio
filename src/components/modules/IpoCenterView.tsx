import {
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  RefreshCw,
  Rocket,
  Search,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStudio } from '../../context/StudioContext.tsx';
import { cn, formatINR, formatSignedPct } from '../../lib/utils.ts';

interface LiveSegmentStock {
  symbol: string;
  series: string;
  segment: 'SME' | 'CALL_AUCTION';
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  preClosePrice: number;
  lastTradedPrice: number;
  change: number;
  perChange: number;
  volume: number;
  valueCr: number;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  perChange30d?: number;
  latestTimestamp?: string;
}

interface LiveIpoIssue {
  symbol: string;
  companyName: string;
  issueStartDate: string;
  issueEndDate: string;
  issuePrice: string;
  issueSize: string;
  issueType: string;
  series: string;
  status: string;
  bucket: 'CURRENT' | 'UPCOMING';
}

const DRHP_CHECKLIST_ITEMS = [
  {
    id: 'fresh-vs-ofs',
    title: 'Fresh Issue vs. Offer for Sale (OFS) Ratio',
    detail: 'Prefer IPOs where Fresh Issue funds business expansion or debt reduction rather than 100% promoter/PE exit.',
  },
  {
    id: 'ocf-pat',
    title: '3-Year Operating Cash Flow vs. Net Profit',
    detail: 'Verify cumulative OCF ≥ 80% of PAT in the RHP restated financials to ensure earnings are backed by real cash.',
  },
  {
    id: 'peer-pe',
    title: 'Post-Issue P/E vs. Listed Indian Sector Peers',
    detail: 'Calculate P/E on post-issue diluted equity shares, not pre-issue EPS, and compare against NSE peers.',
  },
  {
    id: 'anchor-lockin',
    title: 'Anchor Investor 30-Day & 90-Day Lock-In Expiry',
    detail: 'SEBI mandates 50% of anchor shares unlock at 30 days and 50% at 90 days—watch for supply volatility around those dates.',
  },
  {
    id: 'litigation-contingent',
    title: 'Contingent Liabilities, Related-Party & Promoter Litigations',
    detail: 'Review Section VI (Risk Factors) of the RHP for customer concentration, tax disputes, or related-party loans.',
  },
  {
    id: 'sebi-t3',
    title: 'SEBI T+3 Listing Timeline & Special Pre-Open Call Auction',
    detail: 'Mainboard IPOs list on T+3 after issue close. Listing price discovery runs 09:00–09:45 AM (order entry) and 09:45–10:00 AM (matching) before normal trading at 10:00 AM.',
  },
];

export function IpoCenterView() {
  const { openStockIn } = useStudio();
  const [activeTab, setActiveTab] = useState<'live-boards' | 'analyzer' | 'checklist'>('live-boards');

  // Live NSE-BSE MCP Active/Upcoming IPOs + NSE SME & Call Auction Feed
  const [currentIpos, setCurrentIpos] = useState<LiveIpoIssue[]>([]);
  const [upcomingIpos, setUpcomingIpos] = useState<LiveIpoIssue[]>([]);
  const [smeStocks, setSmeStocks] = useState<LiveSegmentStock[]>([]);
  const [callAuctionStocks, setCallAuctionStocks] = useState<LiveSegmentStock[]>([]);
  const [feedMeta, setFeedMeta] = useState({
    connected: false,
    dataStatus: 'HISTORICAL' as 'DELAYED' | 'HISTORICAL',
    sourceLabel: 'Connecting to NSE-BSE MCP...',
    updatedAt: '',
  });
  const [loadingFeed, setLoadingFeed] = useState(true);
  const [boardSegment, setBoardSegment] = useState<'ACTIVE_IPOS' | 'SME' | 'CALL_AUCTION'>('ACTIVE_IPOS');
  const [boardQuery, setBoardQuery] = useState('');

  // Interactive IPO Valuation & Allotment Calculator State
  const [issuePrice, setIssuePrice] = useState(450);
  const [lotSize, setLotSize] = useState(33);
  const [postIssueSharesCr, setPostIssueSharesCr] = useState(12.5);
  const [fyNetProfitCr, setFyNetProfitCr] = useState(185);
  const [freshIssuePct, setFreshIssuePct] = useState(65);
  const [retailSubscriptionX, setRetailSubscriptionX] = useState(8.5);
  const [expectedListingPct, setExpectedListingPct] = useState(18);

  // Interactive DRHP Checklist
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const fetchIpoFeed = useCallback(async (force = false) => {
    setLoadingFeed(true);
    try {
      const res = await fetch(`/api/market/ipo${force ? '?refresh=1' : ''}`);
      if (res.ok) {
        const data = await res.json();
        setCurrentIpos(Array.isArray(data.currentIpos) ? data.currentIpos : []);
        setUpcomingIpos(Array.isArray(data.upcomingIpos) ? data.upcomingIpos : []);
        setSmeStocks(Array.isArray(data.smeStocks) ? data.smeStocks : []);
        setCallAuctionStocks(Array.isArray(data.callAuctionStocks) ? data.callAuctionStocks : []);
        setFeedMeta({
          connected: Boolean(data.connected),
          dataStatus: data.dataStatus || 'HISTORICAL',
          sourceLabel: data.sourceLabel || 'NSE-BSE MCP',
          updatedAt: data.updatedAt || '',
        });
      }
    } catch {
      // ignore network error
    } finally {
      setLoadingFeed(false);
    }
  }, []);

  useEffect(() => {
    fetchIpoFeed(false);
  }, [fetchIpoFeed]);

  const activeRows = useMemo(() => {
    const source = boardSegment === 'SME' ? smeStocks : callAuctionStocks;
    const q = boardQuery.trim().toUpperCase();
    if (!q) return source;
    return source.filter((r) => r.symbol.includes(q) || r.series.includes(q));
  }, [boardSegment, smeStocks, callAuctionStocks, boardQuery]);

  const filteredIpos = useMemo(() => {
    const combined = [...currentIpos, ...upcomingIpos];
    const q = boardQuery.trim().toUpperCase();
    if (!q) return combined;
    return combined.filter(
      (i) => i.companyName.toUpperCase().includes(q) || i.symbol.toUpperCase().includes(q)
    );
  }, [currentIpos, upcomingIpos, boardQuery]);

  const calc = useMemo(() => {
    const lotInvestment = issuePrice * lotSize;
    const postIssueMcapCr = issuePrice * postIssueSharesCr; // ₹ * Cr shares = ₹ Cr
    const postIssueEps = postIssueSharesCr > 0 ? fyNetProfitCr / postIssueSharesCr : 0;
    const postIssuePe = postIssueEps > 0 ? issuePrice / postIssueEps : 0;
    const allotmentProbPct =
      retailSubscriptionX <= 1 ? 100 : Math.min(100, (1 / retailSubscriptionX) * 100);
    const estListingPrice = issuePrice * (1 + expectedListingPct / 100);
    const estListingGainPerLot = (estListingPrice - issuePrice) * lotSize;
    const maxRetailLots = Math.max(1, Math.floor(200000 / Math.max(1, lotInvestment)));
    return {
      lotInvestment,
      postIssueMcapCr,
      postIssueEps,
      postIssuePe,
      allotmentProbPct,
      estListingPrice,
      estListingGainPerLot,
      maxRetailLots,
    };
  }, [issuePrice, lotSize, postIssueSharesCr, fyNetProfitCr, retailSubscriptionX, expectedListingPct]);

  const checkedCount = Object.values(checkedItems).filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            IPO Center & NSE SME / Call Auction Desk
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Live NSE EMERGE SME and Call Auction exchange boards via official NSE MCP, plus an interactive IPO valuation, allotment odds, and DRHP analyzer.
          </p>
        </div>

        <button
          onClick={() => fetchIpoFeed(true)}
          disabled={loadingFeed}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingFeed ? 'animate-spin' : ''}`} />
          <span>Refresh NSE IPO Boards</span>
        </button>
      </div>

      {/* Data Transparency Banner */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <span className="font-semibold text-slate-900 dark:text-slate-100">IPO Data Provenance: </span>
          Live <span className="font-mono font-semibold">Active &amp; Upcoming Indian IPOs</span> stream via{' '}
          <span className="font-mono font-semibold">nse-bse-mcp (npx nse-bse-mcp)</span> alongside{' '}
          <span className="font-mono font-semibold">NSE EMERGE SME</span> and{' '}
          <span className="font-mono font-semibold">Call Auction</span> boards from official NSE{' '}
          <span className="font-mono">cm-market</span> MCP (<span className="font-mono">{feedMeta.dataStatus}</span>). Stock Market Studio never fabricates grey-market premiums (GMP).
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          onClick={() => setActiveTab('live-boards')}
          className={cn(
            'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors',
            activeTab === 'live-boards'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          )}
        >
          <Rocket className="w-3.5 h-3.5" />
          <span>Live IPOs, SME & Call Auction ({currentIpos.length + upcomingIpos.length + smeStocks.length + callAuctionStocks.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('analyzer')}
          className={cn(
            'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors',
            activeTab === 'analyzer'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          )}
        >
          <Calculator className="w-3.5 h-3.5" />
          <span>IPO Valuation & Allotment Calculator</span>
        </button>
        <button
          onClick={() => setActiveTab('checklist')}
          className={cn(
            'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors',
            activeTab === 'checklist'
              ? 'bg-blue-600 text-white'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          )}
        >
          <ClipboardCheck className="w-3.5 h-3.5" />
          <span>DRHP Due-Diligence & SEBI T+3 Guide ({checkedCount}/{DRHP_CHECKLIST_ITEMS.length})</span>
        </button>
      </div>

      {/* TAB 1: Live NSE-BSE MCP Active IPOs + NSE SME & Call Auction Boards */}
      {activeTab === 'live-boards' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setBoardSegment('ACTIVE_IPOS')}
                className={cn(
                  'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                  boardSegment === 'ACTIVE_IPOS'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                )}
              >
                Live Active & Upcoming IPOs ({currentIpos.length + upcomingIpos.length})
              </button>
              <button
                onClick={() => setBoardSegment('SME')}
                className={cn(
                  'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                  boardSegment === 'SME'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                )}
              >
                NSE EMERGE SME ({smeStocks.length})
              </button>
              <button
                onClick={() => setBoardSegment('CALL_AUCTION')}
                className={cn(
                  'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
                  boardSegment === 'CALL_AUCTION'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                )}
              >
                Call Auction Session ({callAuctionStocks.length})
              </button>
            </div>

            <div className="relative w-full md:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={boardQuery}
                onChange={(e) => setBoardQuery(e.target.value)}
                placeholder="Filter symbol..."
                className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-xs font-mono"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            {boardSegment === 'ACTIVE_IPOS' ? (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-4">Company / Symbol</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Price Band</th>
                    <th className="py-2.5 px-3">Issue Window</th>
                    <th className="py-2.5 px-3 hidden md:table-cell">Issue Type</th>
                    <th className="py-2.5 px-4 text-right">Issue Size (Shares)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {loadingFeed && filteredIpos.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-500 dark:text-slate-400">
                        Loading live Active &amp; Upcoming Indian IPOs via nse-bse-mcp...
                      </td>
                    </tr>
                  ) : filteredIpos.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-500 dark:text-slate-400">
                        No active or upcoming IPO issues returned by NSE right now. Switch to NSE EMERGE SME or Call Auction boards.
                      </td>
                    </tr>
                  ) : (
                    filteredIpos.map((ipo) => (
                      <tr key={`${ipo.bucket}-${ipo.symbol}-${ipo.companyName}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">{ipo.companyName}</div>
                          <div className="text-[11px] font-mono text-slate-500">
                            {ipo.symbol} · Series {ipo.series}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px]">
                          <span
                            className={
                              ipo.bucket === 'CURRENT'
                                ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                                : 'text-blue-600 dark:text-blue-400 font-semibold'
                            }
                          >
                            {ipo.bucket === 'CURRENT' ? 'OPEN NOW' : 'UPCOMING'}
                          </span>
                          <div className="text-slate-400">{ipo.status}</div>
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                          {ipo.issuePrice}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {ipo.issueStartDate} → {ipo.issueEndDate}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300 hidden md:table-cell">
                          {ipo.issueType}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {Number(ipo.issueSize) > 0 ? Number(ipo.issueSize).toLocaleString('en-IN') : ipo.issueSize}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4">Symbol / Series</th>
                  <th className="py-2.5 px-3 text-right">LTP (₹)</th>
                  <th className="py-2.5 px-3 text-right">Change</th>
                  <th className="py-2.5 px-3 text-right hidden sm:table-cell">Day Range</th>
                  <th className="py-2.5 px-3 text-right hidden md:table-cell">52W Range</th>
                  <th className="py-2.5 px-3 text-right">Volume</th>
                  <th className="py-2.5 px-4 text-right">Chart</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {loadingFeed && activeRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400">
                      Loading live NSE MCP {boardSegment === 'SME' ? 'EMERGE SME' : 'Call Auction'} data...
                    </td>
                  </tr>
                ) : activeRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400">
                      No matching stocks found in this NSE segment.
                    </td>
                  </tr>
                ) : (
                  activeRows.slice(0, 40).map((row) => {
                    const up = row.perChange >= 0;
                    return (
                      <tr key={`${row.segment}-${row.symbol}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-4">
                          <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                            {row.symbol}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                            Series {row.series} · {row.latestTimestamp || feedMeta.dataStatus}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                          {formatINR(row.lastTradedPrice)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono tabular-nums font-medium ${
                            up ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1 justify-end">
                            {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            {formatSignedPct(row.perChange)}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 hidden sm:table-cell">
                          {row.lowPrice > 0 ? `${row.lowPrice.toFixed(1)} – ${row.highPrice.toFixed(1)}` : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400 hidden md:table-cell">
                          {row.fiftyTwoWeekLow > 0
                            ? `${row.fiftyTwoWeekLow.toFixed(1)} – ${row.fiftyTwoWeekHigh.toFixed(1)}`
                            : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {row.volume.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            onClick={() => openStockIn(row.symbol, 'technical')}
                            className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-medium"
                          >
                            Bhavcopy Chart
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            )}
          </div>
        </section>
      )}

      {/* TAB 2: Interactive IPO Valuation, Allotment & Listing Gain Analyzer */}
      {activeTab === 'analyzer' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                RHP Parameters (Enter Any Indian IPO)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Plug in official RHP figures to evaluate post-issue valuation, retail allotment odds, and listing scenarios.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-1">Upper Price Band (₹)</label>
                <input
                  type="number"
                  min={10}
                  value={issuePrice}
                  onChange={(e) => setIssuePrice(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-1">Lot Size (Shares)</label>
                <input
                  type="number"
                  min={1}
                  value={lotSize}
                  onChange={(e) => setLotSize(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-1">Post-Issue Shares (Cr)</label>
                <input
                  type="number"
                  step={0.1}
                  min={0.1}
                  value={postIssueSharesCr}
                  onChange={(e) => setPostIssueSharesCr(Math.max(0.1, Number(e.target.value) || 0.1))}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-500 dark:text-slate-400 mb-1">Latest FY PAT (₹ Cr)</label>
                <input
                  type="number"
                  step={5}
                  value={fyNetProfitCr}
                  onChange={(e) => setFyNetProfitCr(Number(e.target.value) || 0)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600 dark:text-slate-300">Fresh Issue Share (vs OFS)</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {freshIssuePct}% Fresh · {100 - freshIssuePct}% OFS
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={freshIssuePct}
                  onChange={(e) => setFreshIssuePct(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600 dark:text-slate-300">Retail Subscription (RII)</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {retailSubscriptionX.toFixed(1)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={80}
                  step={0.5}
                  value={retailSubscriptionX}
                  onChange={(e) => setRetailSubscriptionX(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-600 dark:text-slate-300">Hypothetical Listing Move</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {expectedListingPct >= 0 ? '+' : ''}
                    {expectedListingPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={-30}
                  max={100}
                  step={1}
                  value={expectedListingPct}
                  onChange={(e) => setExpectedListingPct(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">1 Retail Lot Investment</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-100">
                  {formatINR(calc.lotInvestment)}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Max Retail (≤ ₹2,00,000): <span className="font-mono">{calc.maxRetailLots} lots</span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">Implied Post-Issue Market Cap & P/E</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-slate-100">
                  ₹{calc.postIssueMcapCr.toLocaleString('en-IN', { maximumFractionDigits: 0 })} Cr
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono">
                  EPS ₹{calc.postIssueEps.toFixed(2)} · P/E {calc.postIssuePe > 0 ? `${calc.postIssuePe.toFixed(1)}×` : 'Loss-Making'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">Retail Lottery Allotment Odds</div>
                <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {calc.allotmentProbPct.toFixed(1)}%
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Applying for 1 lot via multiple PANs does not raise odds on a single PAN once oversubscribed.
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">Hypothetical Listing P&L (1 Lot)</div>
                <div
                  className={cn(
                    'mt-1 font-mono tabular-nums text-2xl font-bold',
                    calc.estListingGainPerLot >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  )}
                >
                  {calc.estListingGainPerLot >= 0 ? '+' : ''}
                  {formatINR(calc.estListingGainPerLot)}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono">
                  Est. Listing Price: {formatINR(calc.estListingPrice)}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <div className="font-semibold text-slate-900 dark:text-slate-100">Capital Structure Quality Readout</div>
              <p>
                {freshIssuePct >= 50
                  ? `At ${freshIssuePct}% Fresh Issue, most IPO proceeds enter the company’s balance sheet for growth or deleveraging.`
                  : `At ${100 - freshIssuePct}% Offer for Sale (OFS), the majority of proceeds go to exiting promoters/PE funds rather than company expansion—scrutinize valuation carefully.`}
              </p>
              <p>
                {calc.postIssuePe <= 0
                  ? 'The company is currently loss-making on a post-issue basis—evaluate unit economics, cash burn runway, and EV/Sales multiples.'
                  : calc.postIssuePe > 55
                  ? `Post-issue P/E of ${calc.postIssuePe.toFixed(1)}× prices in aggressive multi-year earnings growth; verify whether peer valuations and ROCE justify the premium.`
                  : `Post-issue P/E of ${calc.postIssuePe.toFixed(1)}× is within a reasonable evaluation band—benchmark against listed NSE sector peers.`}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: Interactive DRHP Checklist & SEBI T+3 Timeline */}
      {activeTab === 'checklist' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Indian IPO RHP Due-Diligence Checklist
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Verify every item in the SEBI Red Herring Prospectus before evaluating any mainboard or SME IPO.
              </p>
            </div>
            <span className="font-mono text-xs text-blue-600 dark:text-blue-400">
              {checkedCount}/{DRHP_CHECKLIST_ITEMS.length} verified
            </span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {DRHP_CHECKLIST_ITEMS.map((item) => {
              const checked = !!checkedItems[item.id];
              return (
                <button
                  key={item.id}
                  onClick={() => setCheckedItems((p) => ({ ...p, [item.id]: !p[item.id] }))}
                  className="w-full px-5 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 flex items-start gap-3 transition-colors"
                >
                  <CheckCircle2
                    className={cn(
                      'w-4 h-4 mt-0.5 shrink-0 transition-colors',
                      checked ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'
                    )}
                  />
                  <div>
                    <div
                      className={cn(
                        'text-sm font-medium',
                        checked ? 'text-slate-500 dark:text-slate-400 line-through' : 'text-slate-900 dark:text-slate-100'
                      )}
                    >
                      {item.title}
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

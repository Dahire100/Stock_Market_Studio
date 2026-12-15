import {
  AlertTriangle,
  BookMarked,
  Calendar,
  Pause,
  Play,
  RotateCcw,
  Search,
  Star,
  StepForward,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useStudio } from '../../context/StudioContext.tsx';
import { useHistoricalCandles } from '../../hooks/useHistoricalCandles.ts';
import { calculateIndianOrderCharges, TradeSegment } from '../../lib/quant/charges.ts';
import { calcEMA, calcMACD, calcRSI, calcSupertrend } from '../../lib/quant/indicators.ts';
import { formatINR, formatIST, formatSignedPct } from '../../lib/utils.ts';
import { Timeframe } from '../../types/market.ts';
import { CandleChart, ChartMarkerSpec, OverlayLineSpec } from '../charts/CandleChart.tsx';
import { ProvenanceBar } from '../common/ProvenanceBar.tsx';

type PracticeMode = 'investment' | 'intraday' | 'swing' | 'options' | 'futures';
type BottomDockTab = 'positions' | 'holdings' | 'orders' | 'history' | 'journal';
type ReplaySpeed = 0.5 | 1 | 2 | 4;

interface PlacedChartMarker {
  symbol: string;
  timestamp: number;
  side: 'BUY' | 'SELL';
  price: number;
  qty: number;
}

export function PracticeTradingView() {
  const {
    stocks,
    selectedSymbol,
    setSelectedSymbol,
    workspace,
    toggleWatchlist,
    placeSimulatedOrder,
    resetVirtualPortfolio,
    addJournalEntry,
  } = useStudio();

  const [mode, setMode] = useState<PracticeMode>('investment');
  const [replayMode, setReplayMode] = useState<boolean>(false);
  const [bottomTab, setBottomTab] = useState<BottomDockTab>('positions');
  const [watchlistFilter, setWatchlistFilter] = useState<string>('');

  // Order Ticket State
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT' | 'SL'>('MARKET');
  const [quantity, setQuantity] = useState<number>(10);
  const [limitPrice, setLimitPrice] = useState<string>('');
  const [stopLoss, setStopLoss] = useState<string>('');
  const [target, setTarget] = useState<string>('');
  const [orderMsg, setOrderMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Chart Indicator Toggles
  const [chartTf, setChartTf] = useState<Timeframe>('1D');
  const [showEma20, setShowEma20] = useState(true);
  const [showEma50, setShowEma50] = useState(false);
  const [showSupertrend, setShowSupertrend] = useState(true);
  const [showVolume, setShowVolume] = useState(true);

  // Historical Replay Engine (strictly anti-look-ahead)
  const [replayIdx, setReplayIdx] = useState<number>(80);
  const [replayPlaying, setReplayPlaying] = useState<boolean>(false);
  const [replaySpeed, setReplaySpeed] = useState<ReplaySpeed>(1);
  const [chartMarkers, setChartMarkers] = useState<PlacedChartMarker[]>([]);

  // Trading Journal Form
  const [jSetup, setJSetup] = useState('Supertrend Flip + EMA Pullback');
  const [jEmotion, setJEmotion] = useState<'Disciplined' | 'FOMO' | 'Revenge' | 'Hesitant' | 'Confident'>('Disciplined');
  const [jPnl, setJPnl] = useState<string>('0');
  const [jLesson, setJLesson] = useState('');

  const stock = useMemo(
    () => stocks.find((s) => s.symbol === selectedSymbol) ?? stocks[0],
    [stocks, selectedSymbol]
  );

  // Authentic NSE Bhavcopy MCP candles for 1D/1W; explicit SIMULATED intraday replay for 15m/1H
  const candleFeed = useHistoricalCandles(stock.symbol, chartTf, 240);
  const fullCandles = candleFeed.candles;

  useEffect(() => {
    if (fullCandles.length > 0 && replayIdx > fullCandles.length) {
      setReplayIdx(Math.min(80, fullCandles.length));
    }
  }, [fullCandles.length, replayIdx]);

  // STRICT ANTI-LOOK-AHEAD SLICE: Only candles [0 .. replayIdx] exist during replay
  const visibleCandles = useMemo(() => {
    if (!replayMode) return fullCandles;
    if (fullCandles.length === 0) return [];
    const safeEnd = Math.max(Math.min(30, fullCandles.length), Math.min(fullCandles.length, replayIdx));
    return fullCandles.slice(0, safeEnd);
  }, [fullCandles, replayMode, replayIdx]);

  const activeBar = visibleCandles[visibleCandles.length - 1];

  // Controlled Replay Interval (0.5x = 1300ms, 1x = 650ms, 2x = 325ms, 4x = 165ms)
  useEffect(() => {
    if (!replayMode || !replayPlaying || fullCandles.length === 0) return;
    const ms = Math.round(650 / replaySpeed);
    const id = window.setInterval(() => {
      setReplayIdx((prev) => {
        if (prev >= fullCandles.length) {
          setReplayPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, ms);
    return () => window.clearInterval(id);
  }, [replayMode, replayPlaying, replaySpeed, fullCandles.length]);

  // Compute inline technical overlays strictly on `visibleCandles` (zero look-ahead during replay!)
  const { overlays, supertrend, latestRsi, latestMacd } = useMemo(() => {
    if (visibleCandles.length < 15) {
      return { overlays: [] as OverlayLineSpec[], supertrend: undefined, latestRsi: null, latestMacd: null };
    }
    const closes = visibleCandles.map((c) => c.close);
    const ovs: OverlayLineSpec[] = [];
    if (showEma20) ovs.push({ id: 'ema20', label: 'EMA 20', color: '#3B82F6', values: calcEMA(closes, 20) });
    if (showEma50) ovs.push({ id: 'ema50', label: 'EMA 50', color: '#F59E0B', values: calcEMA(closes, 50) });
    const st = showSupertrend ? calcSupertrend(visibleCandles, 10, 3) : undefined;
    const rsi = calcRSI(visibleCandles, 14);
    const macd = calcMACD(visibleCandles, 12, 26, 9);
    const last = visibleCandles.length - 1;
    return {
      overlays: ovs,
      supertrend: st,
      latestRsi: rsi[last],
      latestMacd: macd.histogram[last],
    };
  }, [visibleCandles, showEma20, showEma50, showSupertrend]);

  // Jump replay cursor to user-selected date
  const handleJumpToDate = (isoDate: string) => {
    if (!isoDate || fullCandles.length === 0) return;
    const idx = fullCandles.findIndex((c) => c.time.slice(0, 10) >= isoDate);
    if (idx !== -1) {
      setReplayPlaying(false);
      setReplayIdx(Math.max(30, idx + 1));
    }
  };

  const baseSpotPrice = replayMode && activeBar ? activeBar.close : stock.price;
  const effectiveLtp =
    mode === 'options'
      ? Number((baseSpotPrice * 0.032).toFixed(2))
      : mode === 'futures'
      ? Number((baseSpotPrice * 1.0055).toFixed(2))
      : baseSpotPrice;

  const orderPrice =
    orderType === 'MARKET' || !limitPrice
      ? effectiveLtp
      : Math.max(0.05, Number(limitPrice) || effectiveLtp);

  const segment: TradeSegment =
    mode === 'investment' || mode === 'swing'
      ? 'equity_delivery'
      : mode === 'intraday'
      ? 'equity_intraday'
      : mode === 'futures'
      ? 'futures'
      : 'options';

  const chargePreview = useMemo(
    () => calculateIndianOrderCharges(segment, side, orderPrice, Math.max(1, quantity)),
    [segment, side, orderPrice, quantity]
  );

  // Portfolio Performance Analytics
  const stats = useMemo(() => {
    let holdingsCost = 0;
    let holdingsMtm = 0;
    for (const h of workspace.holdings) {
      const baseSym = h.symbol.split(' ')[0];
      const s = stocks.find((x) => x.symbol === baseSym);
      const spot = s?.price ?? h.avgPrice;
      const ltp =
        h.mode === 'options'
          ? Number((spot * 0.032).toFixed(2))
          : h.mode === 'futures'
          ? Number((spot * 1.0055).toFixed(2))
          : spot;
      holdingsCost += h.avgPrice * h.quantity;
      holdingsMtm += ltp * h.quantity;
    }
    const unrealized = holdingsMtm - holdingsCost;
    const totalEquity = workspace.virtualBalance + holdingsMtm;
    const closedOrders = workspace.orders.filter((o) => o.side === 'SELL' && o.realizedPnl !== undefined);
    const wins = closedOrders.filter((o) => (o.realizedPnl ?? 0) > 0);
    const winRate = closedOrders.length > 0 ? (wins.length / closedOrders.length) * 100 : 0;
    const avgPnl =
      closedOrders.length > 0
        ? closedOrders.reduce((sum, o) => sum + (o.realizedPnl ?? 0), 0) / closedOrders.length
        : 0;
    return { holdingsCost, holdingsMtm, unrealized, totalEquity, winRate, avgPnl, closedCount: closedOrders.length };
  }, [workspace, stocks]);

  // Risk calculation (₹ & % of total equity)
  const riskMetrics = useMemo(() => {
    const slNum = Number(stopLoss);
    if (!slNum || slNum <= 0 || Math.abs(orderPrice - slNum) < 0.05) {
      return { riskPerUnit: null, totalRiskRupees: null, riskPctEquity: null, suggestedQty: null };
    }
    const riskPerUnit = Math.abs(orderPrice - slNum);
    const totalRiskRupees = riskPerUnit * Math.max(1, quantity);
    const riskPctEquity = (totalRiskRupees / Math.max(1, stats.totalEquity)) * 100;
    const suggestedQty = Math.max(1, Math.floor((stats.totalEquity * 0.01) / riskPerUnit));
    return { riskPerUnit, totalRiskRupees, riskPctEquity, suggestedQty };
  }, [stopLoss, orderPrice, quantity, stats.totalEquity]);

  const activeMarkers: ChartMarkerSpec[] = useMemo(() => {
    return chartMarkers
      .filter((m) => m.symbol === stock.symbol)
      .map((m) => ({
        timestamp: m.timestamp,
        side: m.side,
        text: `${m.side} ${m.qty} @ ₹${m.price.toFixed(0)}`,
      }));
  }, [chartMarkers, stock.symbol]);

  const filteredWatchlistStocks = useMemo(() => {
    const q = watchlistFilter.trim().toUpperCase();
    const sorted = [...stocks].sort((a, b) => {
      const aStar = workspace.watchlist.includes(a.symbol) ? 0 : 1;
      const bStar = workspace.watchlist.includes(b.symbol) ? 0 : 1;
      return aStar - bStar;
    });
    if (!q) return sorted;
    return sorted.filter((s) => s.symbol.includes(q) || s.name.toUpperCase().includes(q) || s.sector.toUpperCase().includes(q));
  }, [stocks, workspace.watchlist, watchlistFilter]);

  const activePositions = useMemo(
    () => workspace.holdings.filter((h) => h.mode !== 'investment'),
    [workspace.holdings]
  );
  const deliveryHoldings = useMemo(
    () => workspace.holdings.filter((h) => h.mode === 'investment'),
    [workspace.holdings]
  );

  const instrumentLabel =
    mode === 'options'
      ? `${stock.symbol} ATM CE`
      : mode === 'futures'
      ? `${stock.symbol} FUT`
      : stock.symbol;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderMsg(null);
    const res = await placeSimulatedOrder({
      symbol: instrumentLabel,
      mode,
      side,
      orderType,
      quantity: Math.max(1, Math.floor(quantity)),
      price: orderPrice,
      stopLoss: stopLoss ? Number(stopLoss) : undefined,
      target: target ? Number(target) : undefined,
    });
    if (res.ok) {
      if (activeBar) {
        setChartMarkers((prev) => [
          ...prev,
          {
            symbol: stock.symbol,
            timestamp: activeBar.timestamp,
            side,
            price: chargePreview.executionPrice,
            qty: Math.max(1, Math.floor(quantity)),
          },
        ]);
      }
      setOrderMsg({
        type: 'ok',
        text: `Simulated ${side} filled: ${quantity} × ${instrumentLabel} @ ${formatINR(chargePreview.executionPrice)} (Charges ${formatINR(chargePreview.totalCharges)}). Marker plotted on chart.`,
      });
    } else {
      setOrderMsg({ type: 'err', text: res.error || 'Simulated order rejected.' });
    }
  };

  const handleJournalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!jLesson.trim()) return;
    addJournalEntry({
      symbol: stock.symbol,
      setup: jSetup,
      side,
      pnl: Number(jPnl) || 0,
      emotion: jEmotion,
      lessonLearned: jLesson.trim(),
    });
    setJLesson('');
    setJPnl('0');
  };

  const renderHoldingRows = (list: typeof workspace.holdings) => {
    if (list.length === 0) {
      return (
        <tr>
          <td colSpan={7} className="py-6 text-center font-sans text-slate-500">
            No matching open entries yet. Place a simulated BUY order from the right order ticket.
          </td>
        </tr>
      );
    }
    return list.map((h) => {
      const baseSym = h.symbol.split(' ')[0];
      const s = stocks.find((x) => x.symbol === baseSym);
      const spot = s?.price ?? h.avgPrice;
      const ltp =
        h.mode === 'options'
          ? Number((spot * 0.032).toFixed(2))
          : h.mode === 'futures'
          ? Number((spot * 1.0055).toFixed(2))
          : spot;
      const pnl = (ltp - h.avgPrice) * h.quantity;
      const pnlPct = ((ltp - h.avgPrice) / Math.max(0.01, h.avgPrice)) * 100;
      return (
        <tr key={`${h.symbol}-${h.mode}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
          <td className="py-2 px-3 font-semibold">{h.symbol}</td>
          <td className="py-2 px-3 font-sans capitalize text-slate-500">{h.mode}</td>
          <td className="py-2 px-3 text-right">{h.quantity}</td>
          <td className="py-2 px-3 text-right">{formatINR(h.avgPrice)}</td>
          <td className="py-2 px-3 text-right">{formatINR(ltp)}</td>
          <td className={`py-2 px-3 text-right font-semibold ${pnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
            {formatINR(pnl)} ({formatSignedPct(pnlPct)})
          </td>
          <td className="py-2 px-3 text-right font-sans">
            <button
              type="button"
              onClick={() =>
                placeSimulatedOrder({
                  symbol: h.symbol,
                  mode: h.mode,
                  side: 'SELL',
                  orderType: 'MARKET',
                  quantity: h.quantity,
                  price: ltp,
                })
              }
              className="px-2 py-0.5 rounded border border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 text-[11px]"
            >
              Square Off
            </button>
          </td>
        </tr>
      );
    });
  };

  return (
    <div className="space-y-5">
      {/* Header + Mode Switch + Reset */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Practice Terminal — Paper Trading & Historical Replay
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            4-zone simulated trading desk powered by official NSE Bhavcopy OHLCV, authentic Indian charges (STT, SEBI, GST, Stamp Duty), BUY/SELL chart markers, and future-hidden candle replay.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setReplayMode((v) => !v);
              setReplayPlaying(false);
            }}
            className={`h-9 px-3 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 ${
              replayMode
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{replayMode ? 'Replay Mode Active' : 'Enable Historical Replay'}</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:border-rose-500 hover:text-rose-500 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset ₹1L</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={async () => {
                  await resetVirtualPortfolio();
                  setChartMarkers([]);
                  setConfirmReset(false);
                  setOrderMsg({ type: 'ok', text: 'Virtual portfolio reset to ₹1,00,000.00.' });
                }}
                className="h-9 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Virtual Account KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 font-mono tabular-nums text-xs">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
          <div className="font-sans text-[11px] text-slate-500">Total Account Equity</div>
          <div className="mt-1 text-base font-bold">{formatINR(stats.totalEquity)}</div>
        </div>
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
          <div className="font-sans text-[11px] text-slate-500">Available Virtual Cash</div>
          <div className="mt-1 text-base font-bold">{formatINR(workspace.virtualBalance)}</div>
        </div>
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
          <div className="font-sans text-[11px] text-slate-500">Unrealized MTM P&L</div>
          <div className={`mt-1 text-base font-bold ${stats.unrealized >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
            {formatINR(stats.unrealized)}
          </div>
        </div>
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
          <div className="font-sans text-[11px] text-slate-500">Realized P&L</div>
          <div className={`mt-1 text-base font-bold ${workspace.realizedPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
            {formatINR(workspace.realizedPnl)}
          </div>
        </div>
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
          <div className="font-sans text-[11px] text-slate-500">Win Rate · Avg Closed</div>
          <div className="mt-1 text-base font-bold">
            {stats.winRate.toFixed(0)}% · {formatINR(stats.avgPnl, 0)}
          </div>
        </div>
      </div>

      {/* Provenance Bar */}
      <ProvenanceBar
        symbol={stock.symbol}
        isin={stock.isin}
        dataStatus={candleFeed.dataStatus}
        sourceLabel={candleFeed.sourceLabel}
        exchangeTimestamp={candleFeed.exchangeTimestamp}
        fetchedAt={candleFeed.fetchedAt}
        loading={candleFeed.loading}
        error={candleFeed.error}
        onRefresh={candleFeed.refresh}
        compact
      />

      {/* 3-COLUMN TERMINAL ROW: LEFT Watchlist (2) | CENTER Chart & Replay (7) | RIGHT Order Ticket (3) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* ZONE 1 (LEFT): Searchable Watchlist */}
        <aside className="xl:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="p-2.5 border-b border-slate-200 dark:border-slate-800">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={watchlistFilter}
                onChange={(e) => setWatchlistFilter(e.target.value)}
                placeholder="Filter NSE..."
                className="w-full h-8 pl-8 pr-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-xs"
              />
            </div>
          </div>
          <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {filteredWatchlistStocks.map((s) => {
              const active = s.symbol === stock.symbol;
              const starred = workspace.watchlist.includes(s.symbol);
              return (
                <div
                  key={s.symbol}
                  onClick={() => setSelectedSymbol(s.symbol)}
                  className={`px-2.5 py-2 cursor-pointer flex items-center justify-between gap-1 text-xs transition-colors ${
                    active
                      ? 'bg-blue-500/10 border-l-2 border-l-blue-600'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWatchlist(s.symbol);
                        }}
                        aria-label={`Watchlist ${s.symbol}`}
                        className="text-slate-400 hover:text-amber-500"
                      >
                        <Star className={`w-3 h-3 ${starred ? 'text-amber-500 fill-current' : ''}`} />
                      </button>
                      <span className="font-mono font-semibold truncate">{s.symbol}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">{s.sector}</div>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="font-semibold">{formatINR(s.price, 1)}</div>
                    <div className={`text-[10px] ${s.changePercent >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {formatSignedPct(s.changePercent)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* ZONE 2 (CENTER): Real NSE Chart + Indicators + Replay Controls */}
        <div className="xl:col-span-7 space-y-3">
          {/* Chart Toolbar */}
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono font-bold text-sm">{stock.symbol}</span>
              <div className="inline-flex p-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                {(['15m', '1H', '1D', '1W'] as Timeframe[]).map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => {
                      setChartTf(tf);
                      setReplayPlaying(false);
                    }}
                    className={`px-2 py-0.5 rounded font-mono text-[11px] ${
                      chartTf === tf ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white font-semibold' : 'text-slate-500'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>

            {/* Inline Indicator Toggles */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {[
                { label: 'EMA 20', active: showEma20, onClick: () => setShowEma20((v) => !v) },
                { label: 'EMA 50', active: showEma50, onClick: () => setShowEma50((v) => !v) },
                { label: 'Supertrend', active: showSupertrend, onClick: () => setShowSupertrend((v) => !v) },
                { label: 'Volume', active: showVolume, onClick: () => setShowVolume((v) => !v) },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={btn.onClick}
                  className={`px-2 py-1 rounded border font-mono ${
                    btn.active
                      ? 'border-blue-500/60 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                      : 'border-slate-200 dark:border-slate-700 text-slate-500'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
              {latestRsi !== null && (
                <span className="font-mono text-slate-500 ml-1">RSI: <strong>{latestRsi}</strong></span>
              )}
              {latestMacd !== null && (
                <span className="font-mono text-slate-500">MACD H: <strong>{latestMacd}</strong></span>
              )}
            </div>
          </div>

          {/* Historical Replay Controls Bar (visible when replayMode enabled) */}
          {replayMode && (
            <div className="p-3 rounded-xl border border-blue-500/40 bg-blue-500/5 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setReplayPlaying((p) => !p)}
                    className="h-8 px-3 rounded-md bg-blue-600 hover:bg-blue-700 text-white font-medium inline-flex items-center gap-1"
                  >
                    {replayPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{replayPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReplayPlaying(false);
                      setReplayIdx((i) => Math.min(fullCandles.length, i + 1));
                    }}
                    className="h-8 px-2.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] font-medium inline-flex items-center gap-1"
                  >
                    <StepForward className="w-3.5 h-3.5" />
                    <span>+1 Candle</span>
                  </button>

                  {/* Playback Speed */}
                  <div className="inline-flex rounded-md border border-slate-300 dark:border-slate-700 overflow-hidden bg-white dark:bg-[#111827]">
                    {([0.5, 1, 2, 4] as ReplaySpeed[]).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setReplaySpeed(sp)}
                        className={`px-2 py-1 font-mono text-[11px] ${
                          replaySpeed === sp ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>
                </div>

                {/* Jump to Historical Date */}
                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <label className="text-slate-500">Jump Date:</label>
                  <input
                    type="date"
                    min={fullCandles[0]?.time.slice(0, 10)}
                    max={fullCandles[fullCandles.length - 1]?.time.slice(0, 10)}
                    value={activeBar?.time.slice(0, 10) || ''}
                    onChange={(e) => handleJumpToDate(e.target.value)}
                    className="h-7 px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-blue-700 dark:text-blue-300">
                  <strong>HISTORICAL REPLAY ({activeBar?.time || '—'})</strong> · Bar {visibleCandles.length}/{fullCandles.length} · Future candles strictly hidden
                </span>
                <input
                  type="range"
                  min={Math.min(30, fullCandles.length)}
                  max={Math.max(30, fullCandles.length)}
                  value={Math.min(replayIdx, fullCandles.length)}
                  onChange={(e) => {
                    setReplayPlaying(false);
                    setReplayIdx(Number(e.target.value));
                  }}
                  className="w-40 accent-blue-600"
                />
              </div>
            </div>
          )}

          {/* Main Candlestick Chart */}
          {candleFeed.loading && visibleCandles.length === 0 ? (
            <div className="h-[460px] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-center justify-center text-xs font-mono text-slate-500">
              Loading official NSE Bhavcopy OHLCV for {stock.symbol}...
            </div>
          ) : visibleCandles.length === 0 ? (
            <div className="h-[400px] rounded-xl border border-rose-500/30 bg-rose-500/5 flex flex-col items-center justify-center gap-2 p-6 text-center text-xs">
              <div className="font-semibold text-rose-500">Exchange OHLCV Unavailable</div>
              <p className="text-slate-500">{candleFeed.error || 'Official NSE Bhavcopy returned no candles.'}</p>
            </div>
          ) : (
            <CandleChart
              candles={visibleCandles}
              overlays={overlays}
              supertrendOverlay={supertrend}
              showVolume={showVolume}
              markers={activeMarkers}
              height={460}
              priceLines={[
                ...(stopLoss && Number(stopLoss) > 0
                  ? [{ price: Number(stopLoss), color: '#EF4444', title: 'Stop Loss' }]
                  : []),
                ...(target && Number(target) > 0
                  ? [{ price: Number(target), color: '#10B981', title: 'Target' }]
                  : []),
              ]}
            />
          )}
        </div>

        {/* ZONE 3 (RIGHT): Order Ticket with 5 Product Modes, Charges & Risk Sizing */}
        <form
          onSubmit={handleSubmitOrder}
          className="xl:col-span-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <div className="font-mono font-bold text-sm">{instrumentLabel}</div>
            <div className="font-mono text-xs text-slate-500">LTP {formatINR(effectiveLtp)}</div>
          </div>

          {/* Product Mode Selector (Delivery, Intraday, Swing, Options, Futures) */}
          <div className="grid grid-cols-5 gap-1 text-[10px] font-mono">
            {(
              [
                { id: 'investment', label: 'CNC' },
                { id: 'intraday', label: 'MIS' },
                { id: 'swing', label: 'SWING' },
                { id: 'futures', label: 'FUT' },
                { id: 'options', label: 'OPT' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`py-1.5 rounded border font-semibold transition-colors ${
                  mode === m.id
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* BUY / SELL Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setSide('BUY')}
              className={`py-2 rounded-md text-xs font-semibold transition-colors ${
                side === 'BUY' ? 'bg-emerald-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              BUY
            </button>
            <button
              type="button"
              onClick={() => setSide('SELL')}
              className={`py-2 rounded-md text-xs font-semibold transition-colors ${
                side === 'SELL' ? 'bg-rose-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              SELL
            </button>
          </div>

          {/* Order Type */}
          <div className="grid grid-cols-3 gap-1.5 text-xs">
            {(['MARKET', 'LIMIT', 'SL'] as const).map((ot) => (
              <button
                key={ot}
                type="button"
                onClick={() => setOrderType(ot)}
                className={`py-1 rounded-md border font-mono text-[11px] ${
                  orderType === ot
                    ? 'border-blue-600 bg-blue-600/10 text-blue-600 dark:text-blue-400 font-semibold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                {ot}
              </button>
            ))}
          </div>

          {/* Quantity & Price */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Quantity</label>
              <input
                type="number"
                min={1}
                max={50000}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">
                {orderType === 'MARKET' ? 'Est. Price' : `${orderType} Price`}
              </label>
              <input
                type="number"
                step="0.05"
                disabled={orderType === 'MARKET'}
                value={orderType === 'MARKET' ? effectiveLtp : limitPrice}
                onChange={(e) => setLimitPrice(e.target.value)}
                placeholder={String(effectiveLtp)}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono disabled:opacity-60"
              />
            </div>
          </div>

          {/* Stop Loss & Target */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Stop Loss (₹)</label>
              <input
                type="number"
                step="0.5"
                value={stopLoss}
                onChange={(e) => setStopLoss(e.target.value)}
                placeholder={(effectiveLtp * 0.98).toFixed(1)}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Target (₹)</label>
              <input
                type="number"
                step="0.5"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder={(effectiveLtp * 1.04).toFixed(1)}
                className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
              />
            </div>
          </div>

          {/* Risk & 1% Sizing Helper */}
          {riskMetrics.totalRiskRupees !== null && (
            <div className="p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/30 text-[11px] space-y-1 font-mono">
              <div className="flex justify-between">
                <span className="font-sans text-slate-600 dark:text-slate-300">Estimated Risk:</span>
                <span className={riskMetrics.riskPctEquity! > 2 ? 'text-rose-500 font-bold' : 'text-emerald-500 font-semibold'}>
                  {formatINR(riskMetrics.totalRiskRupees)} ({riskMetrics.riskPctEquity!.toFixed(2)}%)
                </span>
              </div>
              {riskMetrics.suggestedQty !== null && (
                <div className="flex justify-between items-center">
                  <span className="font-sans text-slate-500">1% Capital Rule:</span>
                  <button
                    type="button"
                    onClick={() => setQuantity(riskMetrics.suggestedQty!)}
                    className="text-blue-600 dark:text-blue-400 underline font-semibold"
                  >
                    Set {riskMetrics.suggestedQty} qty
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Statutory Charges Preview */}
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-1 text-[11px] font-mono tabular-nums">
            <div className="flex justify-between text-slate-500"><span>Turnover (3bps slip)</span><span>{formatINR(chargePreview.turnover)}</span></div>
            <div className="flex justify-between text-slate-500"><span>Brokerage + STT</span><span>{formatINR(chargePreview.brokerage + chargePreview.stt)}</span></div>
            <div className="flex justify-between text-slate-500"><span>NSE + SEBI + Stamp + GST</span><span>{formatINR(chargePreview.exchangeTxnCharge + chargePreview.sebiCharge + chargePreview.stampDuty + chargePreview.gst)}</span></div>
            <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800 font-bold text-slate-900 dark:text-slate-100">
              <span>{side === 'BUY' ? 'Total Debit' : 'Net Credit'}</span>
              <span>{formatINR(chargePreview.netCashImpact)}</span>
            </div>
          </div>

          {orderMsg && (
            <div
              className={`p-2 rounded-lg text-[11px] border ${
                orderMsg.type === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
              }`}
            >
              {orderMsg.text}
            </div>
          )}

          <button
            type="submit"
            className={`w-full h-9 rounded-lg text-white text-xs font-semibold transition-colors ${
              side === 'BUY' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            Place Simulated {side} ({mode.toUpperCase()})
          </button>

          <div className="flex items-center gap-1.5 text-[10px] text-amber-600 dark:text-amber-400">
            <AlertTriangle className="w-3 h-3 shrink-0" />
            <span>Virtual paper simulator only — zero real-money execution</span>
          </div>
        </form>
      </div>

      {/* ZONE 4 (BOTTOM): Always-Visible Positions / Holdings / Orders / Trade History / Journal Dock */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(
              [
                { id: 'positions', label: `Open Positions (${activePositions.length})` },
                { id: 'holdings', label: `Delivery Holdings (${deliveryHoldings.length})` },
                { id: 'orders', label: `All Orders (${workspace.orders.length})` },
                { id: 'history', label: `Closed Trade History (${stats.closedCount})` },
                { id: 'journal', label: `Trading Journal (${workspace.journal.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBottomTab(tab.id)}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
                  bottomTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4">
          {(bottomTab === 'positions' || bottomTab === 'holdings') && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3 font-sans">Instrument</th>
                    <th className="py-2 px-3 font-sans">Product</th>
                    <th className="py-2 px-3 text-right">Qty</th>
                    <th className="py-2 px-3 text-right">Avg Cost</th>
                    <th className="py-2 px-3 text-right">LTP</th>
                    <th className="py-2 px-3 text-right">Unrealized P&L</th>
                    <th className="py-2 px-3 text-right font-sans">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {renderHoldingRows(bottomTab === 'positions' ? activePositions : deliveryHoldings)}
                </tbody>
              </table>
            </div>
          )}

          {(bottomTab === 'orders' || bottomTab === 'history') && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3">Timestamp (IST)</th>
                    <th className="py-2 px-3">Side & Instrument</th>
                    <th className="py-2 px-3">Product</th>
                    <th className="py-2 px-3 text-right">Qty</th>
                    <th className="py-2 px-3 text-right">Fill Price</th>
                    <th className="py-2 px-3 text-right">Charges</th>
                    <th className="py-2 px-3 text-right">Realized P&L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {(bottomTab === 'orders'
                    ? workspace.orders
                    : workspace.orders.filter((o) => o.side === 'SELL' && o.realizedPnl !== undefined)
                  ).map((o) => (
                    <tr key={o.id}>
                      <td className="py-2 px-3 text-slate-500 whitespace-nowrap">{formatIST(o.timestamp)}</td>
                      <td className="py-2 px-3">
                        <span className={o.side === 'BUY' ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                          {o.side}
                        </span>{' '}
                        {o.symbol}
                      </td>
                      <td className="py-2 px-3 uppercase text-slate-500">{o.mode}</td>
                      <td className="py-2 px-3 text-right">{o.quantity}</td>
                      <td className="py-2 px-3 text-right">{formatINR(o.executionPrice)}</td>
                      <td className="py-2 px-3 text-right text-slate-500">{formatINR(o.charges.totalCharges)}</td>
                      <td className="py-2 px-3 text-right">
                        {o.realizedPnl !== undefined ? (
                          <span className={o.realizedPnl >= 0 ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                            {formatINR(o.realizedPnl)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                  {(bottomTab === 'orders'
                    ? workspace.orders
                    : workspace.orders.filter((o) => o.side === 'SELL' && o.realizedPnl !== undefined)
                  ).length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-6 text-center font-sans text-slate-500">
                        No matching trade records yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {bottomTab === 'journal' && (
            <div className="space-y-4">
              {/* Behavioural Tilt & Risk Discipline Monitor */}
              {(() => {
                const emotionalEntries = workspace.journal.filter(
                  (j) => j.emotion === 'FOMO' || j.emotion === 'Revenge' || j.emotion === 'Hesitant'
                ).length;
                const closed = workspace.orders.filter((o) => o.side === 'SELL' && o.realizedPnl !== undefined);
                let losingStreak = 0;
                for (const o of closed) {
                  if ((o.realizedPnl ?? 0) < 0) losingStreak++;
                  else break;
                }
                const disciplineScore = Math.max(
                  20,
                  100 - emotionalEntries * 12 - (losingStreak >= 3 ? 20 : losingStreak * 5)
                );
                return (
                  <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        Behavioural Tilt &amp; Risk Discipline Monitor
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        {losingStreak >= 3
                          ? `Alert: ${losingStreak} consecutive losses detected — avoid revenge sizing (review Seekho Ch 23).`
                          : emotionalEntries > 0
                            ? `${emotionalEntries} emotional journal tag(s) logged (FOMO/Revenge/Hesitant). Stick to fixed 1% risk.`
                            : 'Clean execution discipline — zero tilt or revenge-sizing triggers detected.'}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-sm px-3 py-1 rounded bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700">
                      Discipline:{' '}
                      <span className={disciplineScore >= 80 ? 'text-emerald-600' : disciplineScore >= 60 ? 'text-amber-500' : 'text-rose-600'}>
                        {disciplineScore}%
                      </span>
                    </div>
                  </div>
                );
              })()}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <form onSubmit={handleJournalSubmit} className="lg:col-span-5 space-y-3 text-xs">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <BookMarked className="w-4 h-4 text-blue-500" />
                  <span>Log Trade Psychology & Setup Reflection</span>
                </div>
                <input
                  type="text"
                  value={jSetup}
                  onChange={(e) => setJSetup(e.target.value)}
                  placeholder="Setup tag..."
                  className="w-full h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120]"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={jEmotion}
                    onChange={(e) => setJEmotion(e.target.value as typeof jEmotion)}
                    className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120]"
                  >
                    <option value="Disciplined">Disciplined</option>
                    <option value="Confident">Confident</option>
                    <option value="Hesitant">Hesitant</option>
                    <option value="FOMO">FOMO</option>
                    <option value="Revenge">Revenge</option>
                  </select>
                  <input
                    type="number"
                    value={jPnl}
                    onChange={(e) => setJPnl(e.target.value)}
                    placeholder="P&L (₹)"
                    className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  value={jLesson}
                  onChange={(e) => setJLesson(e.target.value)}
                  placeholder="What went right or wrong in execution and risk sizing?"
                  className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120]"
                />
                <button
                  type="submit"
                  className="h-8 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium"
                >
                  Save Journal Entry
                </button>
              </form>

              <div className="lg:col-span-7 space-y-2 max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {workspace.journal.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    No reflections saved yet. Log setup discipline after closing simulated positions.
                  </p>
                ) : (
                  workspace.journal.map((j) => (
                    <div key={j.id} className="pt-2.5 text-xs space-y-1">
                      <div className="flex justify-between font-mono">
                        <span className="font-semibold">{j.symbol} · {j.setup} · {j.emotion}</span>
                        <span className={j.pnl >= 0 ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                          {formatINR(j.pnl)}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">{j.lessonLearned}</p>
                      <div className="text-[10px] text-slate-400 font-mono">{formatIST(j.createdAt)}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { AlertTriangle, Plus, Play, ShieldCheck, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStudio } from '../../context/StudioContext.tsx';
import { useHistoricalCandles } from '../../hooks/useHistoricalCandles.ts';
import { BacktestRule, BacktestRuleType, runBacktest } from '../../lib/quant/backtester.ts';
import { TradeSegment } from '../../lib/quant/charges.ts';
import { formatINR, formatSignedPct } from '../../lib/utils.ts';
import { ProvenanceBar } from '../common/ProvenanceBar.tsx';

const RULE_TEMPLATES: Record<BacktestRuleType, { label: string; defaultParam1: number; unit: string }> = {
  rsi_below: { label: 'RSI(14) is below', defaultParam1: 42, unit: '' },
  rsi_above: { label: 'RSI(14) is above', defaultParam1: 50, unit: '' },
  price_cross_above_ema: { label: 'Price crosses above EMA', defaultParam1: 20, unit: 'bars' },
  price_above_ema: { label: 'Price is above EMA', defaultParam1: 50, unit: 'bars' },
  volume_above_sma: { label: 'Volume > Vol SMA', defaultParam1: 20, unit: 'bars' },
  macd_bullish: { label: 'MACD Line > Signal Line', defaultParam1: 12, unit: '' },
  supertrend_bullish: { label: 'Supertrend(10,3) is Bullish', defaultParam1: 10, unit: '' },
  close_below_bb_lower: { label: 'Close touches/below Bollinger Lower', defaultParam1: 20, unit: '' },
};

export function BacktestingStudioView() {
  const { stocks, selectedSymbol, setSelectedSymbol } = useStudio();
  const [initialCapital, setInitialCapital] = useState<number>(100000);
  const [segment, setSegment] = useState<TradeSegment>('equity_delivery');
  const [stopLossPct, setStopLossPct] = useState<number>(2.5);
  const [targetPct, setTargetPct] = useState<number>(5.5);
  const [trailingStop, setTrailingStop] = useState<boolean>(false);
  const [positionSizePct, setPositionSizePct] = useState<number>(50);
  const [newRuleType, setNewRuleType] = useState<BacktestRuleType>('rsi_below');

  const [rules, setRules] = useState<BacktestRule[]>([
    { id: 'r1', type: 'price_cross_above_ema', param1: 20, enabled: true },
    { id: 'r2', type: 'volume_above_sma', param1: 20, param2: 1.0, enabled: true },
    { id: 'r3', type: 'rsi_below', param1: 65, param2: 14, enabled: false },
  ]);

  const candleFeed = useHistoricalCandles(selectedSymbol, '1D', 260);
  const candles = candleFeed.candles;

  const result = useMemo(
    () =>
      runBacktest(candles, {
        symbol: selectedSymbol,
        initialCapital,
        segment,
        rules,
        stopLossPct,
        targetPct,
        trailingStop,
        positionSizePct,
      }),
    [candles, selectedSymbol, initialCapital, segment, rules, stopLossPct, targetPct, trailingStop, positionSizePct]
  );

  const addRule = () => {
    const tpl = RULE_TEMPLATES[newRuleType];
    setRules((prev) => [
      ...prev,
      {
        id: `rule-${Date.now()}`,
        type: newRuleType,
        param1: tpl.defaultParam1,
        param2: newRuleType.startsWith('rsi') ? 14 : undefined,
        enabled: true,
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Backtesting Studio — No-Code Quantitative Rule Engine
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Construct IF/THEN strategy rules, test across 1-year historical NSE data with realistic Indian statutory costs, and audit bias risks.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-mono">
          <ShieldCheck className="w-4 h-4" />
          <span>Zero Look-Ahead: Closed bar (t−1) signal → Next bar (t) Open fill</span>
        </div>
      </div>

      <ProvenanceBar
        symbol={selectedSymbol}
        dataStatus={candleFeed.dataStatus}
        sourceLabel={candleFeed.sourceLabel}
        exchangeTimestamp={candleFeed.exchangeTimestamp}
        fetchedAt={candleFeed.fetchedAt}
        loading={candleFeed.loading}
        error={candleFeed.error}
        onRefresh={candleFeed.refresh}
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: No-Code Strategy Rule Builder */}
        <div className="xl:col-span-4 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-5">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-500 mb-1">NSE Stock</label>
              <select
                value={selectedSymbol}
                onChange={(e) => setSelectedSymbol(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono font-semibold"
              >
                {stocks.map((s) => (
                  <option key={s.symbol} value={s.symbol}>
                    {s.symbol}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Segment Charges</label>
              <select
                value={segment}
                onChange={(e) => setSegment(e.target.value as TradeSegment)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120]"
              >
                <option value="equity_delivery">Equity Delivery</option>
                <option value="equity_intraday">Equity Intraday</option>
              </select>
            </div>
          </div>

          {/* IF Entry Conditions */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-blue-600 dark:text-blue-400">IF (All Enabled Conditions True on Bar t−1)</div>
            {rules.map((r) => {
              const meta = RULE_TEMPLATES[r.type];
              return (
                <div
                  key={r.id}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={r.enabled}
                        onChange={() =>
                          setRules((prev) => prev.map((x) => (x.id === r.id ? { ...x, enabled: !x.enabled } : x)))
                        }
                        className="accent-blue-600"
                      />
                      <span>{meta.label}</span>
                    </label>
                    <button
                      onClick={() => setRules((prev) => prev.filter((x) => x.id !== r.id))}
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {r.type !== 'macd_bullish' && r.type !== 'supertrend_bullish' && r.type !== 'close_below_bb_lower' && (
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">Parameter:</span>
                      <input
                        type="number"
                        value={r.param1}
                        onChange={(e) =>
                          setRules((prev) =>
                            prev.map((x) => (x.id === r.id ? { ...x, param1: Number(e.target.value) || 1 } : x))
                          )
                        }
                        className="w-20 h-7 px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] font-mono"
                      />
                      <span className="text-slate-500">{meta.unit}</span>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="flex gap-2">
              <select
                value={newRuleType}
                onChange={(e) => setNewRuleType(e.target.value as BacktestRuleType)}
                className="flex-1 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-xs"
              >
                {Object.entries(RULE_TEMPLATES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
              <button
                onClick={addRule}
                className="h-8 px-3 rounded-lg border border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Rule
              </button>
            </div>
          </div>

          {/* THEN / EXIT Rules */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3 text-xs">
            <div className="font-semibold text-emerald-600 dark:text-emerald-400">THEN Enter Long · EXIT Rules</div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between mb-1">
                  <span>Stop Loss</span>
                  <span className="font-mono text-rose-500">{stopLossPct}%</span>
                </div>
                <input type="range" min={0.5} max={10} step={0.5} value={stopLossPct} onChange={(e) => setStopLossPct(Number(e.target.value))} className="w-full accent-rose-500" />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span>Target Profit</span>
                  <span className="font-mono text-emerald-500">{targetPct}%</span>
                </div>
                <input type="range" min={1} max={20} step={0.5} value={targetPct} onChange={(e) => setTargetPct(Number(e.target.value))} className="w-full accent-emerald-500" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-500 mb-1">Initial Capital (₹)</label>
                <input
                  type="number"
                  min={10000}
                  step={10000}
                  value={initialCapital}
                  onChange={(e) => setInitialCapital(Math.max(10000, Number(e.target.value)))}
                  className="w-full h-8 px-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">Allocation / Trade</label>
                <select
                  value={positionSizePct}
                  onChange={(e) => setPositionSizePct(Number(e.target.value))}
                  className="w-full h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                >
                  <option value={25}>25% of Equity</option>
                  <option value={50}>50% of Equity</option>
                  <option value={80}>80% of Equity</option>
                  <option value={100}>100% of Equity</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={trailingStop}
                onChange={(e) => setTrailingStop(e.target.checked)}
                className="accent-blue-600"
              />
              <span>Enable Trailing Stop Loss (ratchets up with new highs)</span>
            </label>
          </div>

          {/* Preset Quick Strategies */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-[11px] font-medium text-slate-500">Load Quick Template:</div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <button
                onClick={() =>
                  setRules([
                    { id: 'p1', type: 'rsi_below', param1: 35, param2: 14, enabled: true },
                    { id: 'p2', type: 'close_below_bb_lower', param1: 20, enabled: true },
                  ])
                }
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:border-blue-500"
              >
                RSI + BB Mean Reversion
              </button>
              <button
                onClick={() =>
                  setRules([
                    { id: 'p3', type: 'supertrend_bullish', param1: 10, enabled: true },
                    { id: 'p4', type: 'macd_bullish', param1: 12, enabled: true },
                  ])
                }
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:border-blue-500"
              >
                Supertrend + MACD Trend
              </button>
            </div>
          </div>
        </div>

        {/* Right: Performance Metrics, Equity Curve, Drawdown & Trade Log */}
        <div className="xl:col-span-8 space-y-5">
          {/* Warnings */}
          {result.warnings.length > 0 && (
            <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-200 space-y-1">
              {result.warnings.map((w) => (
                <div key={w} className="flex items-center gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* 8-Metric Performance Scorecard */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums text-xs">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
              <div className="font-sans text-[11px] text-slate-500">Strategy Return</div>
              <div className={`mt-1 text-lg font-bold ${result.totalReturnPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {formatSignedPct(result.totalReturnPct)}
              </div>
              <div className="text-[10px] text-slate-500">Final {formatINR(result.finalEquity, 0)}</div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
              <div className="font-sans text-[11px] text-slate-500">CAGR · Benchmark</div>
              <div className="mt-1 text-lg font-bold">{formatSignedPct(result.cagrPct)}</div>
              <div className="text-[10px] text-slate-500">Buy & Hold: {formatSignedPct(result.benchmarkReturnPct)}</div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
              <div className="font-sans text-[11px] text-slate-500">Win Rate · Profit Factor</div>
              <div className="mt-1 text-lg font-bold">
                {result.winRatePct}% · {result.profitFactor.toFixed(2)}
              </div>
              <div className="text-[10px] text-slate-500">{result.totalTrades} closed trades</div>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
              <div className="font-sans text-[11px] text-slate-500">Max Drawdown · Costs</div>
              <div className="mt-1 text-lg font-bold text-rose-500">-{result.maxDrawdownPct.toFixed(2)}%</div>
              <div className="text-[10px] text-slate-500">Charges {formatINR(result.totalCharges, 0)}</div>
            </div>
          </div>

          {/* Equity Curve vs Buy & Hold Benchmark */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold inline-flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5 text-blue-500" />
                Equity Curve vs. {selectedSymbol} Buy-and-Hold Benchmark
              </span>
              <span className="font-mono text-slate-500">Avg Trade: {formatINR(result.avgTradeNetPnl, 0)} ({formatSignedPct(result.avgTradeReturnPct)})</span>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={result.equityCurve}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} minTickGap={30} />
                  <YAxis tick={{ fontSize: 10 }} width={64} domain={['auto', 'auto']} />
                  <Tooltip formatter={(val: unknown) => formatINR(Number(val), 0)} />
                  <Legend />
                  <Line type="monotone" dataKey="strategyEquity" name="Strategy Equity (₹)" stroke="#3B82F6" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="benchmarkEquity" name="Buy & Hold Benchmark (₹)" stroke="#94A3B8" strokeWidth={1.6} strokeDasharray="4 4" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Underwater Drawdown Chart */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
            <div className="text-xs font-semibold mb-2">Underwater Drawdown Curve (%)</div>
            <div className="h-32 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={result.equityCurve}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} minTickGap={30} />
                  <YAxis tick={{ fontSize: 10 }} width={40} />
                  <Tooltip />
                  <Area type="monotone" dataKey="drawdownPct" name="Drawdown %" stroke="#EF4444" fill="#EF4444" fillOpacity={0.18} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Simulated Trade Log */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
              Simulated Backtest Trade Log ({result.trades.length} trades)
            </div>
            <div className="max-h-64 overflow-y-auto overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 px-3">#</th>
                    <th className="py-2 px-3">Entry → Exit</th>
                    <th className="py-2 px-3 text-right">Entry ₹</th>
                    <th className="py-2 px-3 text-right">Exit ₹</th>
                    <th className="py-2 px-3 text-right">Charges</th>
                    <th className="py-2 px-3 text-right">Net P&L</th>
                    <th className="py-2 px-3 text-right font-sans">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {result.trades.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2 px-3 text-slate-500">{t.id}</td>
                      <td className="py-2 px-3">{t.entryDate} → {t.exitDate}</td>
                      <td className="py-2 px-3 text-right">{formatINR(t.entryPrice)}</td>
                      <td className="py-2 px-3 text-right">{formatINR(t.exitPrice)}</td>
                      <td className="py-2 px-3 text-right text-slate-500">{formatINR(t.charges)}</td>
                      <td className={`py-2 px-3 text-right font-semibold ${t.netPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {formatINR(t.netPnl)} ({formatSignedPct(t.returnPct)})
                      </td>
                      <td className="py-2 px-3 text-right font-sans text-slate-500">{t.exitReason}</td>
                    </tr>
                  ))}
                  {result.trades.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center font-sans text-slate-500">
                        No trades triggered under the current combination of strict IF rules. Try disabling one condition or loading a quick template.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

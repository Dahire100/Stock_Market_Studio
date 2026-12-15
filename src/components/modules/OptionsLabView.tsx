import { AlertTriangle, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStudio } from '../../context/StudioContext.tsx';
import {
  buildOptionChain,
  evaluateOptionsStrategy,
  OptionAction,
  OptionStrategyLeg,
  OptionType,
} from '../../lib/quant/optionsMath.ts';
import { formatINR } from '../../lib/utils.ts';

const FNO_UNDERLYINGS = ['NIFTY 50', 'BANK NIFTY', 'RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK', 'SBIN'];

export function OptionsLabView() {
  const { indices, stocks } = useStudio();
  const [underlying, setUnderlying] = useState<string>('NIFTY 50');
  const [expiryDays, setExpiryDays] = useState<number>(10);
  const [baseIvPct, setBaseIvPct] = useState<number>(14.5);

  // Interactive what-if sliders
  const [spotShiftPct, setSpotShiftPct] = useState<number>(0);
  const [simDaysLeft, setSimDaysLeft] = useState<number>(10);
  const [ivShiftPct, setIvShiftPct] = useState<number>(0);

  const spotBase = useMemo(() => {
    const idx = indices.find((i) => i.symbol === underlying);
    if (idx) return idx.value;
    const st = stocks.find((s) => s.symbol === underlying);
    return st?.price ?? 24685.4;
  }, [indices, stocks, underlying]);

  const chain = useMemo(
    () => buildOptionChain(underlying, spotBase, expiryDays, baseIvPct / 100),
    [underlying, spotBase, expiryDays, baseIvPct]
  );

  // Default strategy: NIFTY Bull Call Spread
  const [legs, setLegs] = useState<OptionStrategyLeg[]>(() => {
    const initial = buildOptionChain('NIFTY 50', 24685.4, 10, 0.145);
    const atm = initial.rows.find((r) => r.strike === initial.atmStrike)!;
    const otm = initial.rows.find((r) => r.strike === initial.atmStrike + initial.strikeStep * 4) ?? initial.rows[initial.rows.length - 1];
    return [
      { id: 'leg-1', action: 'BUY', type: 'CE', strike: atm.strike, premium: atm.call.ltp, lots: 1, lotSize: initial.lotSize, iv: atm.call.iv / 100, expiryDays: 10 },
      { id: 'leg-2', action: 'SELL', type: 'CE', strike: otm.strike, premium: otm.call.ltp, lots: 1, lotSize: initial.lotSize, iv: otm.call.iv / 100, expiryDays: 10 },
    ];
  });

  const applyPreset = (preset: 'bull_call' | 'bear_put' | 'iron_condor' | 'long_straddle' | 'short_strangle') => {
    const step = chain.strikeStep;
    const findRow = (offset: number) =>
      chain.rows.find((r) => r.strike === chain.atmStrike + offset * step) ?? chain.rows[Math.floor(chain.rows.length / 2)];

    const atm = findRow(0);
    const up2 = findRow(2);
    const up4 = findRow(4);
    const dn2 = findRow(-2);
    const dn4 = findRow(-4);

    if (preset === 'bull_call') {
      setLegs([
        { id: `l-${Date.now()}-1`, action: 'BUY', type: 'CE', strike: atm.strike, premium: atm.call.ltp, lots: 1, lotSize: chain.lotSize, iv: atm.call.iv / 100, expiryDays },
        { id: `l-${Date.now()}-2`, action: 'SELL', type: 'CE', strike: up4.strike, premium: up4.call.ltp, lots: 1, lotSize: chain.lotSize, iv: up4.call.iv / 100, expiryDays },
      ]);
    } else if (preset === 'bear_put') {
      setLegs([
        { id: `l-${Date.now()}-1`, action: 'BUY', type: 'PE', strike: atm.strike, premium: atm.put.ltp, lots: 1, lotSize: chain.lotSize, iv: atm.put.iv / 100, expiryDays },
        { id: `l-${Date.now()}-2`, action: 'SELL', type: 'PE', strike: dn4.strike, premium: dn4.put.ltp, lots: 1, lotSize: chain.lotSize, iv: dn4.put.iv / 100, expiryDays },
      ]);
    } else if (preset === 'iron_condor') {
      setLegs([
        { id: `l-${Date.now()}-1`, action: 'SELL', type: 'PE', strike: dn2.strike, premium: dn2.put.ltp, lots: 1, lotSize: chain.lotSize, iv: dn2.put.iv / 100, expiryDays },
        { id: `l-${Date.now()}-2`, action: 'BUY', type: 'PE', strike: dn4.strike, premium: dn4.put.ltp, lots: 1, lotSize: chain.lotSize, iv: dn4.put.iv / 100, expiryDays },
        { id: `l-${Date.now()}-3`, action: 'SELL', type: 'CE', strike: up2.strike, premium: up2.call.ltp, lots: 1, lotSize: chain.lotSize, iv: up2.call.iv / 100, expiryDays },
        { id: `l-${Date.now()}-4`, action: 'BUY', type: 'CE', strike: up4.strike, premium: up4.call.ltp, lots: 1, lotSize: chain.lotSize, iv: up4.call.iv / 100, expiryDays },
      ]);
    } else if (preset === 'long_straddle') {
      setLegs([
        { id: `l-${Date.now()}-1`, action: 'BUY', type: 'CE', strike: atm.strike, premium: atm.call.ltp, lots: 1, lotSize: chain.lotSize, iv: atm.call.iv / 100, expiryDays },
        { id: `l-${Date.now()}-2`, action: 'BUY', type: 'PE', strike: atm.strike, premium: atm.put.ltp, lots: 1, lotSize: chain.lotSize, iv: atm.put.iv / 100, expiryDays },
      ]);
    } else {
      setLegs([
        { id: `l-${Date.now()}-1`, action: 'SELL', type: 'CE', strike: up2.strike, premium: up2.call.ltp, lots: 1, lotSize: chain.lotSize, iv: up2.call.iv / 100, expiryDays },
        { id: `l-${Date.now()}-2`, action: 'SELL', type: 'PE', strike: dn2.strike, premium: dn2.put.ltp, lots: 1, lotSize: chain.lotSize, iv: dn2.put.iv / 100, expiryDays },
      ]);
    }
    setSimDaysLeft(expiryDays);
    setSpotShiftPct(0);
    setIvShiftPct(0);
  };

  const addLegFromChain = (strike: number, type: OptionType, action: OptionAction, premium: number, ivPct: number) => {
    setLegs((prev) => [
      ...prev,
      {
        id: `leg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        action,
        type,
        strike,
        premium,
        lots: 1,
        lotSize: chain.lotSize,
        iv: ivPct / 100,
        expiryDays,
      },
    ]);
  };

  const simulatedSpot = Number((spotBase * (1 + spotShiftPct / 100)).toFixed(2));
  const payoff = useMemo(
    () => evaluateOptionsStrategy(legs, simulatedSpot, simDaysLeft, ivShiftPct),
    [legs, simulatedSpot, simDaysLeft, ivShiftPct]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Options Lab — Chain, Black-Scholes Greeks & Strategy Builder
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Click strikes in the option chain to build multi-leg strategies, test Spot / Expiry / IV shocks, and quantify payoff & margin risks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={underlying}
            onChange={(e) => {
              setUnderlying(e.target.value);
              setLegs([]);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] font-mono font-semibold"
          >
            {FNO_UNDERLYINGS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
          <span className="font-mono text-slate-500">
            Spot: <strong className="text-slate-900 dark:text-slate-100">{formatINR(spotBase)}</strong> · Lot Size:{' '}
            <strong>{chain.lotSize}</strong> · SIMULATED BSM Chain
          </span>
        </div>
      </div>

      {/* Strategy Presets */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="text-slate-500 mr-1">Load Strategy Preset:</span>
        {[
          { id: 'bull_call', label: 'Bull Call Spread' },
          { id: 'bear_put', label: 'Bear Put Spread' },
          { id: 'iron_condor', label: 'Iron Condor (Defined Risk)' },
          { id: 'long_straddle', label: 'Long Straddle (Volatility)' },
          { id: 'short_strangle', label: 'Short Strangle (Uncapped Risk)' },
        ].map((p) => (
          <button
            key={p.id}
            onClick={() => applyPreset(p.id as Parameters<typeof applyPreset>[0])}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:border-blue-500 font-medium"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Strategy Payoff Graph + Risk & Greeks Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">Interactive Payoff Diagram (Expiry vs. T+0 Black-Scholes)</h2>
              <p className="text-xs text-slate-500">
                Green solid line = P&L at Expiry · Blue dashed line = Theoretical P&L with {simDaysLeft}d remaining & {ivShiftPct >= 0 ? `+${ivShiftPct}` : ivShiftPct}% IV shift
              </p>
            </div>
            <div className="text-xs font-mono text-slate-500">
              Breakevens:{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {payoff.breakevens.length > 0 ? payoff.breakevens.join(', ') : 'None in range'}
              </strong>
            </div>
          </div>

          {/* Metrics Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums text-xs">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
              <div className="font-sans text-[11px] text-slate-500">Max Profit</div>
              <div className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                {payoff.maxProfit === 'UNLIMITED' ? 'UNLIMITED' : formatINR(payoff.maxProfit, 0)}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
              <div className="font-sans text-[11px] text-slate-500">Max Loss</div>
              <div className="mt-0.5 text-sm font-bold text-rose-500">
                {payoff.maxLoss === 'UNLIMITED' ? 'UNLIMITED' : formatINR(payoff.maxLoss, 0)}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
              <div className="font-sans text-[11px] text-slate-500">Net Premium</div>
              <div className="mt-0.5 text-sm font-bold">
                {payoff.netPremium >= 0 ? `Credit ${formatINR(payoff.netPremium, 0)}` : `Debit ${formatINR(Math.abs(payoff.netPremium), 0)}`}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
              <div className="font-sans text-[11px] text-slate-500">Est. NSE Margin</div>
              <div className="mt-0.5 text-sm font-bold text-amber-600 dark:text-amber-400">
                {formatINR(payoff.estimatedMargin, 0)}
              </div>
            </div>
          </div>

          {/* Payoff Chart */}
          <div className="h-72 w-full">
            {payoff.points.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={payoff.points}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.18} />
                  <XAxis dataKey="spot" tick={{ fontSize: 10 }} minTickGap={30} />
                  <YAxis tick={{ fontSize: 10 }} width={64} />
                  <Tooltip formatter={(val: unknown) => formatINR(Number(val), 0)} />
                  <ReferenceLine y={0} stroke="#64748B" strokeWidth={1.5} />
                  <ReferenceLine x={simulatedSpot} stroke="#F59E0B" strokeDasharray="3 3" />
                  <Line type="monotone" dataKey="expiryPnl" name="Expiry P&L (₹)" stroke="#10B981" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="t0Pnl" name="T+0 Theoretical P&L (₹)" stroke="#3B82F6" strokeWidth={2} strokeDasharray="5 4" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 rounded-lg text-xs text-slate-500">
                Add legs from the Option Chain below or select a strategy preset above to plot payoff curves.
              </div>
            )}
          </div>

          {/* What-If Interactive Sliders: Underlying Spot, Time to Expiry, Implied Volatility */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span>Simulated Spot ({spotShiftPct >= 0 ? `+${spotShiftPct}` : spotShiftPct}%)</span>
                <span className="font-mono font-semibold">{formatINR(simulatedSpot, 0)}</span>
              </div>
              <input type="range" min={-8} max={8} step={0.5} value={spotShiftPct} onChange={(e) => setSpotShiftPct(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span>Days Remaining to Expiry</span>
                <span className="font-mono font-semibold">{simDaysLeft} days</span>
              </div>
              <input type="range" min={0} max={30} step={1} value={simDaysLeft} onChange={(e) => setSimDaysLeft(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span>Implied Volatility Shift</span>
                <span className="font-mono font-semibold">{ivShiftPct >= 0 ? `+${ivShiftPct}%` : `${ivShiftPct}%`}</span>
              </div>
              <input type="range" min={-8} max={15} step={0.5} value={ivShiftPct} onChange={(e) => setIvShiftPct(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>
          </div>
        </div>

        {/* Right: Active Strategy Legs + Net Portfolio Greeks + Margin Risk Disclosure */}
        <div className="xl:col-span-4 space-y-4">
          {/* Active Legs */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold">Strategy Legs ({legs.length})</h3>
              {legs.length > 0 && (
                <button onClick={() => setLegs([])} className="text-[11px] text-rose-500 hover:underline">
                  Clear All
                </button>
              )}
            </div>
            <div className="space-y-2">
              {legs.map((l) => (
                <div
                  key={l.id}
                  className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs font-mono"
                >
                  <div>
                    <span className={l.action === 'BUY' ? 'text-emerald-500 font-bold' : 'text-rose-500 font-bold'}>
                      {l.action}
                    </span>{' '}
                    <span>{l.strike} {l.type}</span>
                    <div className="text-[10px] text-slate-500">
                      Prem ₹{l.premium} · {l.lots} lot ({l.lots * l.lotSize} qty)
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={l.lots}
                      onChange={(e) =>
                        setLegs((prev) =>
                          prev.map((x) => (x.id === l.id ? { ...x, lots: Math.max(1, Number(e.target.value)) } : x))
                        )
                      }
                      className="w-12 h-7 px-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] text-center"
                    />
                    <button
                      onClick={() => setLegs((prev) => prev.filter((x) => x.id !== l.id))}
                      className="p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {legs.length === 0 && (
                <div className="text-xs text-slate-500 py-4 text-center">
                  Click B (Buy) or S (Sell) on any strike in the Option Chain below.
                </div>
              )}
            </div>
          </div>

          {/* Net Portfolio Greeks */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-2.5">
            <h3 className="text-xs font-semibold">Net Strategy Greeks (at Simulated Spot)</h3>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
              <div className="p-2 rounded bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 flex justify-between">
                <span className="text-slate-500">Delta</span>
                <span className="font-semibold">{payoff.netGreeks.delta}</span>
              </div>
              <div className="p-2 rounded bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 flex justify-between">
                <span className="text-slate-500">Gamma</span>
                <span className="font-semibold">{payoff.netGreeks.gamma}</span>
              </div>
              <div className="p-2 rounded bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 flex justify-between">
                <span className="text-slate-500">Theta/day</span>
                <span className={`font-semibold ${payoff.netGreeks.theta >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  {formatINR(payoff.netGreeks.theta, 0)}
                </span>
              </div>
              <div className="p-2 rounded bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 flex justify-between">
                <span className="text-slate-500">Vega/+1%</span>
                <span className="font-semibold">{formatINR(payoff.netGreeks.vega, 0)}</span>
              </div>
            </div>
          </div>

          {/* Mandatory Derivatives Risk & Margin Warning */}
          <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-50/60 dark:bg-amber-950/25 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>SEBI Derivatives & Option Selling Risk Notice</span>
            </div>
            <p className="text-amber-900/90 dark:text-amber-200/85 leading-relaxed">
              Option selling requires substantial NSE SPAN + Exposure margin and carries <strong>potentially unlimited loss</strong> when unhedged (e.g., naked short Calls or Strangles). Hedged spreads (Iron Condor / Vertical Spreads) cap worst-case tail risk and reduce margin requirements.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Option Chain Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">{underlying} Interactive Option Chain</h2>
            <p className="text-xs text-slate-500">
              Click <strong>B</strong> (Buy) or <strong>S</strong> (Sell) on any Call or Put strike to add it to your strategy above.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <label className="flex items-center gap-2">
              <span className="text-slate-500">Expiry:</span>
              <select
                value={expiryDays}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  setExpiryDays(d);
                  setSimDaysLeft(d);
                }}
                className="h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
              >
                <option value={3}>3D Weekly</option>
                <option value={10}>10D Next Weekly</option>
                <option value={25}>25D Monthly</option>
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span className="text-slate-500">Base IV:</span>
              <input
                type="number"
                min={8}
                max={45}
                step={0.5}
                value={baseIvPct}
                onChange={(e) => setBaseIvPct(Math.max(5, Number(e.target.value)))}
                className="w-16 h-8 px-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
              />
              <span>%</span>
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse text-xs font-mono tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
                <th className="py-2 px-2">CE OI</th>
                <th className="py-2 px-2 hidden md:table-cell">Chg OI</th>
                <th className="py-2 px-2 hidden sm:table-cell">IV%</th>
                <th className="py-2 px-2">Delta</th>
                <th className="py-2 px-2">Call LTP</th>
                <th className="py-2 px-2">Add CE</th>
                <th className="py-2 px-3 bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 font-bold">STRIKE</th>
                <th className="py-2 px-2">Add PE</th>
                <th className="py-2 px-2">Put LTP</th>
                <th className="py-2 px-2">Delta</th>
                <th className="py-2 px-2 hidden sm:table-cell">IV%</th>
                <th className="py-2 px-2 hidden md:table-cell">Chg OI</th>
                <th className="py-2 px-2">PE OI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {chain.rows.map((r) => {
                const isAtm = r.strike === chain.atmStrike;
                return (
                  <tr
                    key={r.strike}
                    className={isAtm ? 'bg-blue-500/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'}
                  >
                    <td className="py-2 px-2 text-slate-500">{(r.call.oi / 100000).toFixed(1)}L</td>
                    <td className={`py-2 px-2 hidden md:table-cell ${r.call.changeOi >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {(r.call.changeOi / 100000).toFixed(1)}L
                    </td>
                    <td className="py-2 px-2 hidden sm:table-cell text-slate-500">{r.call.iv.toFixed(1)}</td>
                    <td className="py-2 px-2">{r.call.greeks.delta.toFixed(2)}</td>
                    <td className="py-2 px-2 font-semibold text-emerald-600 dark:text-emerald-400">₹{r.call.ltp.toFixed(1)}</td>
                    <td className="py-2 px-2">
                      <div className="inline-flex gap-1">
                        <button
                          onClick={() => addLegFromChain(r.strike, 'CE', 'BUY', r.call.ltp, r.call.iv)}
                          className="w-6 h-6 rounded bg-emerald-600/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white font-bold"
                          title="Buy Call"
                        >
                          B
                        </button>
                        <button
                          onClick={() => addLegFromChain(r.strike, 'CE', 'SELL', r.call.ltp, r.call.iv)}
                          className="w-6 h-6 rounded bg-rose-600/15 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white font-bold"
                          title="Sell Call"
                        >
                          S
                        </button>
                      </div>
                    </td>

                    <td className="py-2 px-3 bg-slate-100/80 dark:bg-slate-800/60 font-bold text-slate-900 dark:text-slate-100">
                      {r.strike}
                      {isAtm && <span className="block text-[9px] text-blue-600 dark:text-blue-400">ATM</span>}
                    </td>

                    <td className="py-2 px-2">
                      <div className="inline-flex gap-1">
                        <button
                          onClick={() => addLegFromChain(r.strike, 'PE', 'BUY', r.put.ltp, r.put.iv)}
                          className="w-6 h-6 rounded bg-emerald-600/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-600 hover:text-white font-bold"
                          title="Buy Put"
                        >
                          B
                        </button>
                        <button
                          onClick={() => addLegFromChain(r.strike, 'PE', 'SELL', r.put.ltp, r.put.iv)}
                          className="w-6 h-6 rounded bg-rose-600/15 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white font-bold"
                          title="Sell Put"
                        >
                          S
                        </button>
                      </div>
                    </td>
                    <td className="py-2 px-2 font-semibold text-rose-500">₹{r.put.ltp.toFixed(1)}</td>
                    <td className="py-2 px-2">{r.put.greeks.delta.toFixed(2)}</td>
                    <td className="py-2 px-2 hidden sm:table-cell text-slate-500">{r.put.iv.toFixed(1)}</td>
                    <td className={`py-2 px-2 hidden md:table-cell ${r.put.changeOi >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                      {(r.put.changeOi / 100000).toFixed(1)}L
                    </td>
                    <td className="py-2 px-2 text-slate-500">{(r.put.oi / 100000).toFixed(1)}L</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

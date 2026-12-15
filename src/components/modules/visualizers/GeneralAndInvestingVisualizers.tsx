import { useMemo, useState } from 'react';
import {
  computeFinancialRatioSuite,
  computeTwoStageDcf,
  type CorporateActionKind,
  simulateCorporateAction,
  simulateStopLossExecution,
} from '../../../lib/quant/academySimMath.ts';
import { calculateIndianOrderCharges, type TradeSegment } from '../../../lib/quant/charges.ts';
import { formatINR } from '../../../lib/utils.ts';
import { VisualizerExplainerFooter } from './VisualizerExplainerFooter.tsx';

export interface VisualizerProps {
  frame: number;
  stage?: number;
  mode?: 'guided' | 'explore';
}

// 1. SL-M vs SL-L Order Execution Simulator
export function SlmVsSllVisualizer({ frame }: VisualizerProps) {
  const [entryPrice, setEntryPrice] = useState(1000);
  const [triggerPrice, setTriggerPrice] = useState(970);
  const [limitPrice, setLimitPrice] = useState(965);
  const [gapDropPrice, setGapDropPrice] = useState(956);
  const [qty, setQty] = useState(100);

  // Animated live tick descending from entryPrice toward gapDropPrice
  const livePrice = useMemo(() => {
    const progress = Math.min(1, Math.max(0, frame / 100));
    return Number((entryPrice - (entryPrice - gapDropPrice) * progress).toFixed(2));
  }, [entryPrice, gapDropPrice, frame]);

  const sim = useMemo(
    () =>
      simulateStopLossExecution({
        entryPrice,
        triggerPrice,
        limitPrice: Math.min(triggerPrice, limitPrice),
        gapOpenPrice: gapDropPrice,
        qty,
      }),
    [entryPrice, triggerPrice, limitPrice, gapDropPrice, qty]
  );

  const minP = Math.min(gapDropPrice, limitPrice, triggerPrice) - 12;
  const maxP = entryPrice + 12;
  const yOf = (p: number) => 16 + ((maxP - p) / Math.max(1, maxP - minP)) * 138;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
        <span>NSE Stop-Loss Execution Lab · SL-M (Market) vs SL-L (Limit Buffer)</span>
        <span>
          Simulated Tick: <strong className="text-slate-900 dark:text-slate-100">{formatINR(livePrice)}</strong>
        </span>
      </div>

      <svg viewBox="0 0 600 170" className="w-full h-44 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
        <line x1="28" y1={yOf(entryPrice)} x2="572" y2={yOf(entryPrice)} stroke="#3B82F6" strokeDasharray="4 4" />
        <text x="34" y={yOf(entryPrice) - 4} fontSize="9.5" fill="#3B82F6" className="font-mono">
          Entry {formatINR(entryPrice, 0)}
        </text>

        <line x1="28" y1={yOf(triggerPrice)} x2="572" y2={yOf(triggerPrice)} stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="5 3" />
        <text x="34" y={yOf(triggerPrice) - 4} fontSize="9.5" fill="#F59E0B" className="font-mono">
          Trigger {formatINR(triggerPrice, 0)}
        </text>

        <line x1="28" y1={yOf(Math.min(triggerPrice, limitPrice))} x2="572" y2={yOf(Math.min(triggerPrice, limitPrice))} stroke="#EF4444" strokeWidth="1.5" />
        <text x="34" y={yOf(Math.min(triggerPrice, limitPrice)) + 12} fontSize="9.5" fill="#EF4444" className="font-mono">
          SL-L Floor {formatINR(Math.min(triggerPrice, limitPrice), 0)}
        </text>

        {/* Price trajectory */}
        <polyline
          fill="none"
          stroke="#10B981"
          strokeWidth="2.5"
          points={`60,${yOf(entryPrice)} 260,${yOf((entryPrice + triggerPrice) / 2)} 340,${yOf(triggerPrice)} 520,${yOf(livePrice)}`}
        />
        <circle cx="520" cy={yOf(livePrice)} r="5.5" fill={livePrice <= triggerPrice ? '#EF4444' : '#3B82F6'} />
        <text x="410" y={Math.max(20, yOf(livePrice) - 8)} fontSize="10" fontWeight="700" fill={livePrice <= triggerPrice ? '#EF4444' : '#3B82F6'} className="font-mono">
          LTP {formatINR(livePrice)}
        </text>
      </svg>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono tabular-nums">
        <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="font-sans font-semibold text-slate-900 dark:text-slate-100">SL-M (Stop-Loss Market)</div>
          <div>Status: <strong className={sim.triggered ? 'text-emerald-500' : 'text-slate-400'}>{sim.triggered ? 'EXECUTED AT MARKET' : 'WAITING'}</strong></div>
          <div>Fill Price: <strong>{sim.triggered ? formatINR(sim.slmFillPrice) : '—'}</strong> (Slippage: ₹{sim.slmSlippagePerShare})</div>
          <div>Realized P&amp;L: <strong className="text-rose-500">{sim.triggered ? formatINR(sim.slmLossRupees, 0) : '—'}</strong></div>
        </div>
        <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="font-sans font-semibold text-slate-900 dark:text-slate-100">SL-L (Stop-Loss Limit)</div>
          <div>
            Status:{' '}
            <strong className={sim.sllStatus === 'FILLED' ? 'text-emerald-500' : sim.sllStatus === 'UNFILLED_SKIPPED' ? 'text-rose-500' : 'text-slate-400'}>
              {sim.sllStatus === 'FILLED' ? 'FILLED INSIDE BUFFER' : sim.sllStatus === 'UNFILLED_SKIPPED' ? 'SKIPPED — OPEN RISK!' : 'WAITING'}
            </strong>
          </div>
          <div>Fill Price: <strong>{sim.sllFillPrice !== null ? formatINR(sim.sllFillPrice) : 'Unfilled (Gapped Below Limit)'}</strong></div>
          <div>Realized P&amp;L: <strong className="text-rose-500">{sim.sllLossRupees !== null ? formatINR(sim.sllLossRupees, 0) : 'Position Still Open'}</strong></div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Entry</span><span className="font-mono">₹{entryPrice}</span></div>
          <input type="range" min={800} max={1200} step={10} value={entryPrice} onChange={(e) => setEntryPrice(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>SL Trigger</span><span className="font-mono">₹{triggerPrice}</span></div>
          <input type="range" min={750} max={1180} step={5} value={triggerPrice} onChange={(e) => setTriggerPrice(Number(e.target.value))} className="w-full accent-amber-500" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>SL-L Limit</span><span className="font-mono">₹{Math.min(triggerPrice, limitPrice)}</span></div>
          <input type="range" min={720} max={triggerPrice} step={1} value={Math.min(triggerPrice, limitPrice)} onChange={(e) => setLimitPrice(Number(e.target.value))} className="w-full accent-rose-500" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Market Drop / Gap</span><span className="font-mono">₹{gapDropPrice}</span></div>
          <input type="range" min={700} max={entryPrice} step={2} value={gapDropPrice} onChange={(e) => setGapDropPrice(Number(e.target.value))} className="w-full accent-rose-500" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Qty</span><span className="font-mono">{qty} sh</span></div>
          <input type="range" min={10} max={500} step={10} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="SL-M triggers at TriggerPrice and fills at best Bid (Slippage = Trigger − Fill). SL-L fills only if MarketPrice ≥ LimitPrice."
        assumptions="Long position exit with instant order-book sweep at Gap/Drop price; ignores partial fills across multiple bid rungs."
        limitations="NSE discontinued SL-M on equity & index options (only SL-L allowed) to stop freak trades; tight SL-L buffers risk skipping during sharp gaps."
      />
    </div>
  );
}

// 2. Corporate Action Ex-Date & Price-Adjustment Simulator
export function CorporateActionsVisualizer({ frame }: VisualizerProps) {
  const [kind, setKind] = useState<CorporateActionKind>('BONUS');
  const [cumPrice, setCumPrice] = useState(1200);
  const [shares, setShares] = useState(100);
  const [dividend, setDividend] = useState(35);
  const [bonusNum, setBonusNum] = useState(1);
  const [splitRatio, setSplitRatio] = useState(5);

  const res = useMemo(
    () =>
      simulateCorporateAction({
        kind,
        cumPrice,
        shares,
        faceValue: 10,
        dividendPerShare: dividend,
        bonusNumerator: bonusNum,
        bonusDenominator: 1,
        splitRatio,
      }),
    [kind, cumPrice, shares, dividend, bonusNum, splitRatio]
  );

  const stageIdx = frame < 34 ? 0 : frame < 68 ? 1 : 2;
  const stageLabels = ['T-1 Cum-Date (Must Buy By Today)', 'T0 Ex-Date / Record Date (Price Adjusts)', 'T+1 Payout / Demat Credit'];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
          {(['DIVIDEND', 'BONUS', 'SPLIT'] as CorporateActionKind[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                kind === k ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {k === 'DIVIDEND' ? 'Cash Dividend' : k === 'BONUS' ? 'Bonus Issue' : 'Stock Split'}
            </button>
          ))}
        </div>
        <span className="text-xs font-mono text-blue-600 dark:text-blue-400 font-semibold">{stageLabels[stageIdx]}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono tabular-nums">
        <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="font-sans text-xs font-semibold text-slate-500">Before Ex-Date (Cum-Date Close)</div>
          <div className="flex justify-between"><span>Reference Share Price</span><strong>{formatINR(cumPrice)}</strong></div>
          <div className="flex justify-between"><span>Shares Held</span><strong>{shares.toLocaleString('en-IN')}</strong></div>
          <div className="flex justify-between"><span>Face Value</span><strong>₹10.00</strong></div>
          <div className="flex justify-between pt-1.5 border-t border-slate-200 dark:border-slate-800">
            <span>Total Portfolio Wealth</span><strong className="text-blue-600 dark:text-blue-400">{formatINR(res.preTotalValue, 0)}</strong>
          </div>
        </div>
        <div className="p-3.5 rounded-lg bg-emerald-500/5 border border-emerald-500/30 space-y-1.5">
          <div className="font-sans text-xs font-semibold text-emerald-700 dark:text-emerald-400">On Ex-Date (Exchange Adjusted Open)</div>
          <div className="flex justify-between"><span>Adjusted Reference Price</span><strong>{formatINR(res.exPrice)}</strong></div>
          <div className="flex justify-between"><span>Adjusted Shares Held</span><strong>{res.newShares.toLocaleString('en-IN')}</strong></div>
          <div className="flex justify-between"><span>New Face Value / Cash</span><strong>₹{res.newFaceValue.toFixed(2)} / {formatINR(res.cashReceived, 0)}</strong></div>
          <div className="flex justify-between pt-1.5 border-t border-emerald-500/20">
            <span>Post-Adjustment Wealth</span><strong className="text-emerald-600 dark:text-emerald-400">{formatINR(res.postTotalValue, 0)}</strong>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Cum-Date Price</span><span className="font-mono">₹{cumPrice}</span></div>
          <input type="range" min={200} max={5000} step={50} value={cumPrice} onChange={(e) => setCumPrice(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Shares Owned</span><span className="font-mono">{shares}</span></div>
          <input type="range" min={10} max={1000} step={10} value={shares} onChange={(e) => setShares(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        {kind === 'DIVIDEND' && (
          <div>
            <div className="flex justify-between mb-1"><span>Dividend / Share</span><span className="font-mono">₹{dividend}</span></div>
            <input type="range" min={5} max={200} step={5} value={dividend} onChange={(e) => setDividend(Number(e.target.value))} className="w-full accent-emerald-600" />
          </div>
        )}
        {kind === 'BONUS' && (
          <div>
            <div className="flex justify-between mb-1"><span>Bonus Ratio</span><span className="font-mono">{bonusNum} : 1</span></div>
            <input type="range" min={1} max={4} step={1} value={bonusNum} onChange={(e) => setBonusNum(Number(e.target.value))} className="w-full accent-emerald-600" />
          </div>
        )}
        {kind === 'SPLIT' && (
          <div>
            <div className="flex justify-between mb-1"><span>Split Ratio (₹10 → ₹{(10 / splitRatio).toFixed(1)})</span><span className="font-mono">1 : {splitRatio}</span></div>
            <input type="range" min={2} max={10} step={1} value={splitRatio} onChange={(e) => setSplitRatio(Number(e.target.value))} className="w-full accent-emerald-600" />
          </div>
        )}
      </div>

      <VisualizerExplainerFooter
        formula="Ex-Dividend = CumPrice − Dividend. Ex-Bonus = CumPrice / (1 + BonusRatio). Ex-Split = CumPrice / SplitRatio; FaceValue_new = FaceValue / SplitRatio."
        assumptions="India T+1 settlement cycle (effective Jan 27, 2023) aligns Ex-Date with Record Date; theoretical wealth parity before live market demand."
        limitations="Actual Ex-Date market open may trade above or below the theoretical reference due to sentiment; dividends are taxed at investor income slab in India."
      />
    </div>
  );
}

// 3. Indian Brokerage, STT, GST & Statutory Charges Calculator
export function ChargesCalculatorVisualizer() {
  const [segment, setSegment] = useState<TradeSegment>('equity_intraday');
  const [buyPrice, setBuyPrice] = useState(1000);
  const [sellPrice, setSellPrice] = useState(1012);
  const [qty, setQty] = useState(100);

  const calc = useMemo(() => {
    const zeroSlip = {
      deliveryBrokerageFlat: 0,
      intradayBrokeragePct: 0.0003,
      intradayBrokerageCap: 20,
      fnoBrokerageFlat: 20,
      gstRate: 0.18,
      sebiTurnoverRate: 0.000001,
      slippageBps: 0,
    };
    const buy = calculateIndianOrderCharges(segment, 'BUY', buyPrice, qty, zeroSlip);
    const sell = calculateIndianOrderCharges(segment, 'SELL', sellPrice, qty, zeroSlip);
    const totalCharges = Number((buy.totalCharges + sell.totalCharges).toFixed(2));
    const grossPnl = Number(((sellPrice - buyPrice) * qty).toFixed(2));
    const netPnl = Number((grossPnl - totalCharges).toFixed(2));
    const breakevenPts = Number((totalCharges / Math.max(1, qty)).toFixed(2));
    return { buy, sell, totalCharges, grossPnl, netPnl, breakevenPts };
  }, [segment, buyPrice, sellPrice, qty]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['equity_delivery', 'Equity Delivery'],
            ['equity_intraday', 'Equity Intraday (MIS)'],
            ['futures', 'NSE Futures'],
            ['options', 'NSE Options'],
          ] as Array<[TradeSegment, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSegment(id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium border whitespace-nowrap ${
              segment === id ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Gross P&amp;L</div>
          <div className={`mt-0.5 text-sm font-bold ${calc.grossPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{formatINR(calc.grossPnl)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Total Charges &amp; Taxes</div>
          <div className="mt-0.5 text-sm font-bold text-amber-500">{formatINR(calc.totalCharges)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Net Credited P&amp;L</div>
          <div className={`mt-0.5 text-sm font-bold ${calc.netPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{formatINR(calc.netPnl)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Points to Breakeven</div>
          <div className="mt-0.5 text-sm font-bold text-blue-600 dark:text-blue-400">₹{calc.breakevenPts.toFixed(2)} / sh</div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-[11px] font-mono tabular-nums">
        {[
          ['Brokerage', calc.buy.brokerage + calc.sell.brokerage],
          ['STT', calc.buy.stt + calc.sell.stt],
          ['Exchange Txn', calc.buy.exchangeTxnCharge + calc.sell.exchangeTxnCharge],
          ['SEBI Fee', calc.buy.sebiCharge + calc.sell.sebiCharge],
          ['Stamp Duty', calc.buy.stampDuty + calc.sell.stampDuty],
          ['GST (18%)', calc.buy.gst + calc.sell.gst],
        ].map(([lbl, val]) => (
          <div key={lbl as string} className="p-2 rounded bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500 font-sans">{lbl}</div>
            <div className="font-semibold mt-0.5">{formatINR(val as number)}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Buy Price</span><span className="font-mono">₹{buyPrice}</span></div>
          <input type="range" min={50} max={3000} step={10} value={buyPrice} onChange={(e) => setBuyPrice(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Sell Price</span><span className="font-mono">₹{sellPrice}</span></div>
          <input type="range" min={50} max={3100} step={10} value={sellPrice} onChange={(e) => setSellPrice(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Quantity</span><span className="font-mono">{qty}</span></div>
          <input type="range" min={10} max={1000} step={10} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="Net P&L = (Sell − Buy)×Qty − (Brokerage + STT + Exchange + SEBI + StampDuty + 18% GST). Breakeven = TotalCharges / Qty."
        assumptions="Standard Indian discount-broker schedule (₹0 delivery, ₹20 cap intraday/F&O) + Oct 2024 F&O STT schedule (0.1% option sell, 0.02% futures sell)."
        limitations="Excludes CDSL/NSDL DP debit charge (~₹15.93/scrip on delivery sell), IPFT, and live bid-ask slippage."
        label="NSE/SEBI Statutory Fee Model"
      />
    </div>
  );
}

// 4. Financial Ratios, Book Value & Interest Coverage Calculator
export function RatioInterestCoverageVisualizer() {
  const [sharePrice, setSharePrice] = useState(520);
  const [sharesCr, setSharesCr] = useState(10);
  const [ebitCr, setEbitCr] = useState(380);
  const [interestCr, setInterestCr] = useState(25);
  const [netProfitCr, setNetProfitCr] = useState(260);
  const [equityCr, setEquityCr] = useState(1200);
  const [debtCr, setDebtCr] = useState(360);
  const [epsGrowth, setEpsGrowth] = useState(16);

  const suite = useMemo(
    () =>
      computeFinancialRatioSuite({
        sharePrice,
        sharesCr,
        ebitCr,
        interestCr,
        netProfitCr,
        equityCr,
        debtCr,
        epsGrowthPct: epsGrowth,
      }),
    [sharePrice, sharesCr, ebitCr, interestCr, netProfitCr, equityCr, debtCr, epsGrowth]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
        <span>Balance Sheet Solvency &amp; Valuation Ratio Analyzer</span>
        <span
          className={`font-semibold ${
            suite.solvencyGrade === 'FORTRESS' || suite.solvencyGrade === 'HEALTHY'
              ? 'text-emerald-500'
              : suite.solvencyGrade === 'WATCH'
              ? 'text-amber-500'
              : 'text-rose-500'
          }`}
        >
          Solvency Status: {suite.solvencyGrade}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
        {[
          ['EPS / Book Value', `₹${suite.eps} / ₹${suite.bookValuePerShare}`],
          ['P/E · P/B · PEG', `${suite.pe}× · ${suite.pb}× · ${suite.peg}`],
          ['ROE / ROCE', `${suite.roePct}% / ${suite.rocePct}%`],
          ['D/E · Int. Coverage', `${suite.debtToEquity}× · ${suite.interestCoverage}×`],
        ].map(([label, val]) => (
          <div key={label} className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-sans text-slate-500">{label}</div>
            <div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-slate-100">{val}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Share Price</span><span className="font-mono">₹{sharePrice}</span></div>
          <input type="range" min={100} max={2000} step={20} value={sharePrice} onChange={(e) => setSharePrice(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>EBIT (₹ Cr)</span><span className="font-mono">{ebitCr}</span></div>
          <input type="range" min={50} max={1000} step={10} value={ebitCr} onChange={(e) => setEbitCr(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Interest (₹ Cr)</span><span className="font-mono">{interestCr}</span></div>
          <input type="range" min={1} max={250} step={5} value={interestCr} onChange={(e) => setInterestCr(Number(e.target.value))} className="w-full accent-rose-500" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Net Profit (₹ Cr)</span><span className="font-mono">{netProfitCr}</span></div>
          <input type="range" min={20} max={800} step={10} value={netProfitCr} onChange={(e) => setNetProfitCr(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Equity (₹ Cr)</span><span className="font-mono">{equityCr}</span></div>
          <input type="range" min={200} max={4000} step={50} value={equityCr} onChange={(e) => setEquityCr(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Total Debt (₹ Cr)</span><span className="font-mono">{debtCr}</span></div>
          <input type="range" min={0} max={3000} step={30} value={debtCr} onChange={(e) => setDebtCr(Number(e.target.value))} className="w-full accent-amber-500" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Shares (Cr)</span><span className="font-mono">{sharesCr}</span></div>
          <input type="range" min={2} max={50} step={1} value={sharesCr} onChange={(e) => setSharesCr(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>EPS Growth</span><span className="font-mono">{epsGrowth}%</span></div>
          <input type="range" min={4} max={35} step={1} value={epsGrowth} onChange={(e) => setEpsGrowth(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="ROE = PAT/Equity; ROCE = EBIT/(Equity+Debt); D/E = Debt/Equity; Interest Coverage = EBIT/Interest; Book Value = Equity/Shares; PEG = (P/E)/Growth%."
        assumptions="Non-financial corporate balance sheet; uses closing capital employed and positive EBIT."
        limitations="Debt-to-Equity and Interest Coverage thresholds do NOT apply to Banks/NBFCs where customer deposits and borrowings are raw inventory."
      />
    </div>
  );
}

// 5. DCF Sensitivity Table (WACC x Terminal Growth)
export function DcfSensitivityVisualizer() {
  const [baseFcf, setBaseFcf] = useState(120);
  const [growthPct, setGrowthPct] = useState(14);
  const [waccPct, setWaccPct] = useState(12);
  const [termGrowthPct, setTermGrowthPct] = useState(4.5);
  const [marketPrice, setMarketPrice] = useState(195);

  const base = useMemo(
    () =>
      computeTwoStageDcf({
        baseFcfCr: baseFcf,
        growthPct,
        waccPct,
        terminalGrowthPct: termGrowthPct,
        netDebtCr: 150,
        sharesCr: 10,
        marketPrice,
      }),
    [baseFcf, growthPct, waccPct, termGrowthPct, marketPrice]
  );

  const waccGrid = [waccPct - 2, waccPct - 1, waccPct, waccPct + 1, waccPct + 2].map((w) => Math.max(7, Number(w.toFixed(1))));
  const tgGrid = [termGrowthPct - 1, termGrowthPct - 0.5, termGrowthPct, termGrowthPct + 0.5, termGrowthPct + 1].map((g) =>
    Math.max(2, Number(g.toFixed(1)))
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">PV of 5Y FCF</div>
          <div className="mt-0.5 font-bold">₹{base.pvCashFlows.toFixed(0)} Cr</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">PV of Terminal Value</div>
          <div className="mt-0.5 font-bold">₹{base.pvTerminalValue.toFixed(0)} Cr ({base.terminalSharePct}%)</div>
        </div>
        <div className="p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/30">
          <div className="text-[11px] font-sans text-blue-600 dark:text-blue-400">Intrinsic Fair Value</div>
          <div className="mt-0.5 text-sm font-bold text-blue-600 dark:text-blue-400">{formatINR(base.intrinsicPerShare)}</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Margin of Safety vs ₹{marketPrice}</div>
          <div className={`mt-0.5 text-sm font-bold ${base.marginOfSafetyPct >= 20 ? 'text-emerald-500' : base.marginOfSafetyPct >= 0 ? 'text-amber-500' : 'text-rose-500'}`}>
            {base.marginOfSafetyPct >= 0 ? '+' : ''}{base.marginOfSafetyPct}%
          </div>
        </div>
      </div>

      {/* WACC x Terminal Growth Sensitivity Matrix */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs font-mono tabular-nums border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <th className="py-1.5 px-2 text-left font-sans">WACC \ Term g</th>
              {tgGrid.map((tg) => (
                <th key={tg} className="py-1.5 px-2 text-right">g = {tg}%</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {waccGrid.map((w) => (
              <tr key={w} className="border-b border-slate-100 dark:border-slate-800/70">
                <td className="py-1.5 px-2 font-semibold text-slate-600 dark:text-slate-300">WACC {w}%</td>
                {tgGrid.map((tg) => {
                  const cell = computeTwoStageDcf({
                    baseFcfCr: baseFcf,
                    growthPct,
                    waccPct: w,
                    terminalGrowthPct: tg,
                    netDebtCr: 150,
                    sharesCr: 10,
                    marketPrice,
                  });
                  const isCenter = w === waccPct && tg === termGrowthPct;
                  const cheap = cell.intrinsicPerShare >= marketPrice * 1.2;
                  const pricey = cell.intrinsicPerShare < marketPrice;
                  return (
                    <td
                      key={`${w}-${tg}`}
                      className={`py-1.5 px-2 text-right ${
                        isCenter
                          ? 'bg-blue-600/15 font-bold text-blue-700 dark:text-blue-300 ring-1 ring-blue-500/40'
                          : cheap
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : pricey
                          ? 'text-rose-500'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      ₹{cell.intrinsicPerShare.toFixed(0)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Base FCF</span><span className="font-mono">₹{baseFcf} Cr</span></div>
          <input type="range" min={30} max={400} step={10} value={baseFcf} onChange={(e) => setBaseFcf(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>5Y FCF Growth</span><span className="font-mono">{growthPct}%</span></div>
          <input type="range" min={4} max={28} step={1} value={growthPct} onChange={(e) => setGrowthPct(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>WACC</span><span className="font-mono">{waccPct}%</span></div>
          <input type="range" min={8} max={18} step={0.5} value={waccPct} onChange={(e) => setWaccPct(Number(e.target.value))} className="w-full accent-amber-500" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Terminal g</span><span className="font-mono">{termGrowthPct}%</span></div>
          <input type="range" min={2.5} max={6.5} step={0.5} value={termGrowthPct} onChange={(e) => setTermGrowthPct(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Market Price</span><span className="font-mono">₹{marketPrice}</span></div>
          <input type="range" min={80} max={500} step={5} value={marketPrice} onChange={(e) => setMarketPrice(Number(e.target.value))} className="w-full accent-rose-500" />
        </div>
      </div>

      <VisualizerExplainerFooter
        formula="EV = Σ[FCF_t/(1+WACC)^t] + [FCF_5(1+g)/(WACC−g)]/(1+WACC)^5. EquityValue = EV − NetDebt; FairPrice = EquityValue / Shares."
        assumptions="10 Cr shares, ₹150 Cr Net Debt, constant 5-year FCF growth, perpetual g strictly below WACC and nominal GDP."
        limitations="Often 65–80% of DCF value sits in Terminal Value; small changes in WACC or g swing fair value by 20–40%, making a Margin of Safety essential."
      />
    </div>
  );
}

// 6. DRHP/RHP IPO Red-Flag Checklist Evaluator
const DRHP_CHECKS = [
  { id: 'ofs', label: 'Fresh Issue ≥ 50% (Not predominantly Promoter/PE Offer-for-Sale exit)', weight: 20, redFlag: 'High OFS means funds go to exiting investors rather than company growth.' },
  { id: 'cfo', label: '3-Year Cumulative Operating Cash Flow (CFO) ≥ 80% of Net Profit (PAT)', weight: 20, redFlag: 'Weak CFO/PAT warns of aggressive pre-IPO revenue booking or sticky receivables.' },
  { id: 'val', label: 'IPO Upper-Band P/E is ≤ 1.25× Listed Sector Peer Median P/E', weight: 20, redFlag: 'Expensive relative pricing leaves zero margin of safety post-listing.' },
  { id: 'rpt', label: 'Related Party Transactions (RPT) & Contingent Liabilities are clean (<5% rev)', weight: 20, redFlag: 'Heavy RPTs or promoter guarantees can leak minority shareholder value.' },
  { id: 'auditor', label: 'No sudden CFO/Auditor resignations or qualified CARO audit remarks', weight: 20, redFlag: 'Governance exits before an IPO are one of India’s strongest red flags.' },
];

export function DrhpChecklistVisualizer() {
  const [passed, setPassed] = useState<Record<string, boolean>>({ ofs: true, cfo: true, val: false, rpt: true, auditor: true });
  const score = DRHP_CHECKS.reduce((sum, c) => sum + (passed[c.id] ? c.weight : 0), 0);
  const verdict = score >= 80 ? 'PASS — WORTH DEEP VALUATION' : score >= 60 ? 'CAUTION — VERIFY FLAGS' : 'AVOID — MULTIPLE RED FLAGS';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <span className="text-slate-500">SEBI DRHP/RHP Forensic Audit Interactive Checklist</span>
        <span className={score >= 80 ? 'text-emerald-500 font-bold' : score >= 60 ? 'text-amber-500 font-bold' : 'text-rose-500 font-bold'}>
          Audit Score: {score}/100 · {verdict}
        </span>
      </div>

      <div className="space-y-2">
        {DRHP_CHECKS.map((item) => {
          const ok = !!passed[item.id];
          return (
            <label
              key={item.id}
              className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors text-xs ${
                ok
                  ? 'border-emerald-500/30 bg-emerald-500/5'
                  : 'border-rose-500/30 bg-rose-500/5'
              }`}
            >
              <input
                type="checkbox"
                checked={ok}
                onChange={() => setPassed((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                className="mt-0.5 accent-emerald-600"
              />
              <div className="space-y-0.5">
                <div className="font-medium text-slate-900 dark:text-slate-100">{item.label}</div>
                {!ok && <div className="text-[11px] text-rose-600 dark:text-rose-400">Red Flag: {item.redFlag}</div>}
              </div>
            </label>
          );
        })}
      </div>

      <VisualizerExplainerFooter
        formula="DRHP Governance Score = Σ (Passed Check Weights), where each of 5 core SEBI ICDR prospectus pillars carries 20 points."
        assumptions="Mainboard Indian IPO evaluated using audited 3-year restated financials and Basis of Issue Price disclosures."
        limitations="Checklist filters governance & valuation traps; it does NOT predict listing-day grey-market pops or short-term subscription momentum."
        label="SEBI ICDR Prospectus Audit Framework"
      />
    </div>
  );
}

// 7. Long-Term Portfolio Earnings Tracker & Sell-Discipline Exercise
const SAMPLE_HOLDINGS = [
  { name: 'Compounder Core (IT)', revGrowth: 13, roce: 34, thesisBroken: false, weightPct: 18, peNow: 26, peHist: 24 },
  { name: 'Cyclical Turnaround', revGrowth: -6, roce: 8, thesisBroken: true, weightPct: 14, peNow: 44, peHist: 18 },
  { name: 'Over-Extended Winner', revGrowth: 15, roce: 22, thesisBroken: false, weightPct: 31, peNow: 68, peHist: 32 },
];

export function PortfolioMonitoringVisualizer() {
  const [selectedIdx, setSelectedIdx] = useState(1);
  const [maxWeightCap, setMaxWeightCap] = useState(20);
  const [minRoceFloor, setMinRoceFloor] = useState(14);
  const [decision, setDecision] = useState<'HOLD' | 'TRIM' | 'EXIT' | null>(null);

  const h = SAMPLE_HOLDINGS[selectedIdx];
  const recommendedAction: 'HOLD' | 'TRIM' | 'EXIT' =
    h.thesisBroken || h.roce < minRoceFloor ? 'EXIT' : h.weightPct > maxWeightCap || h.peNow > h.peHist * 1.8 ? 'TRIM' : 'HOLD';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {SAMPLE_HOLDINGS.map((item, idx) => (
          <button
            key={item.name}
            type="button"
            onClick={() => {
              setSelectedIdx(idx);
              setDecision(null);
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-medium border whitespace-nowrap ${
              selectedIdx === idx ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs font-mono tabular-nums">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">4Q Rev Growth</div>
          <div className={`mt-0.5 font-bold ${h.revGrowth >= 10 ? 'text-emerald-500' : 'text-rose-500'}`}>{h.revGrowth}%</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">ROCE (Floor {minRoceFloor}%)</div>
          <div className={`mt-0.5 font-bold ${h.roce >= minRoceFloor ? 'text-emerald-500' : 'text-rose-500'}`}>{h.roce}%</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Weight (Cap {maxWeightCap}%)</div>
          <div className={`mt-0.5 font-bold ${h.weightPct <= maxWeightCap ? 'text-slate-900 dark:text-slate-100' : 'text-amber-500'}`}>{h.weightPct}%</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">P/E vs 5Y Median</div>
          <div className="mt-0.5 font-bold">{h.peNow}× / {h.peHist}×</div>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-sans text-slate-500">Thesis Integrity</div>
          <div className={`mt-0.5 font-bold ${h.thesisBroken ? 'text-rose-500' : 'text-emerald-500'}`}>{h.thesisBroken ? 'BROKEN' : 'INTACT'}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <div className="flex justify-between mb-1"><span>Max Single-Stock Weight Cap</span><span className="font-mono">{maxWeightCap}%</span></div>
          <input type="range" min={10} max={35} step={5} value={maxWeightCap} onChange={(e) => setMaxWeightCap(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1"><span>Minimum ROCE Quality Floor</span><span className="font-mono">{minRoceFloor}%</span></div>
          <input type="range" min={8} max={24} step={2} value={minRoceFloor} onChange={(e) => setMinRoceFloor(Number(e.target.value))} className="w-full accent-emerald-600" />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-500">Your Quarterly Review Action:</span>
        {(['HOLD', 'TRIM', 'EXIT'] as const).map((act) => (
          <button
            key={act}
            type="button"
            onClick={() => setDecision(act)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold border ${
              decision === act ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            {act}
          </button>
        ))}
        {decision && (
          <span className={`text-xs font-medium ${decision === recommendedAction ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
            {decision === recommendedAction
              ? `Correct — Rules recommend ${recommendedAction} for this holding.`
              : `Rule Engine recommends ${recommendedAction} (check ROCE floor, weight cap, and thesis integrity).`}
          </span>
        )}
      </div>

      <VisualizerExplainerFooter
        formula="Sell Rule: EXIT if ThesisBroken OR ROCE < Floor; TRIM if PositionWeight > Cap OR P/E > 1.8× Median; otherwise HOLD."
        assumptions="Quarterly SEBI LODR results review; ignores short-term stock price noise unless fundamentals deteriorate."
        limitations="Temporary capex cycles can depress ROCE for 2–4 quarters in quality businesses—always inspect management capex guidance before selling."
      />
    </div>
  );
}

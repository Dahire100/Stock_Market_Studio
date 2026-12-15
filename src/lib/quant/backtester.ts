import { Candle } from '../../types/market.ts';
import { calculateIndianOrderCharges, TradeSegment } from './charges.ts';
import { calcBollingerBands, calcEMA, calcMACD, calcRSI, calcSMA, calcSupertrend } from './indicators.ts';

export type BacktestRuleType =
  | 'rsi_below'
  | 'rsi_above'
  | 'price_cross_above_ema'
  | 'price_above_ema'
  | 'volume_above_sma'
  | 'macd_bullish'
  | 'supertrend_bullish'
  | 'close_below_bb_lower';

export interface BacktestRule {
  id: string;
  type: BacktestRuleType;
  param1: number;
  param2?: number;
  enabled: boolean;
}

export interface BacktestConfig {
  symbol: string;
  initialCapital: number;
  segment: TradeSegment;
  rules: BacktestRule[];
  stopLossPct: number;
  targetPct: number;
  trailingStop: boolean;
  positionSizePct: number; // % of equity deployed per trade
}

export interface BacktestTrade {
  id: number;
  entryDate: string;
  exitDate: string;
  entryPrice: number;
  exitPrice: number;
  quantity: number;
  grossPnl: number;
  charges: number;
  netPnl: number;
  returnPct: number;
  exitReason: 'Target Hit' | 'Stop Loss' | 'Trailing Stop' | 'End of Data';
  holdingBars: number;
}

export interface BacktestResult {
  trades: BacktestTrade[];
  equityCurve: Array<{
    date: string;
    strategyEquity: number;
    benchmarkEquity: number;
    drawdownPct: number;
  }>;
  finalEquity: number;
  totalReturnPct: number;
  benchmarkReturnPct: number;
  cagrPct: number;
  winRatePct: number;
  profitFactor: number;
  maxDrawdownPct: number;
  avgTradeNetPnl: number;
  avgTradeReturnPct: number;
  totalCharges: number;
  totalTrades: number;
  warnings: string[];
}

/**
 * Zero-Look-Ahead Backtesting Engine:
 * - Entry rules are evaluated strictly on CLOSED bar (i - 1).
 * - Order fills occur at bar (i) OPEN plus slippage and Indian statutory charges.
 * - Intrabar exit checks Stop Loss BEFORE Target when both lie inside a bar's High-Low range
 *   (conservative assumption to prevent optimistic bias).
 */
export function runBacktest(candles: Candle[], config: BacktestConfig): BacktestResult {
  const activeRules = config.rules.filter((r) => r.enabled);
  const warnings: string[] = [];

  if (candles.length < 40) {
    warnings.push('Dataset has fewer than 40 candles; results may lack statistical significance.');
  }
  if (activeRules.length === 0) {
    warnings.push('Enable at least one entry condition to run the simulation.');
  }

  const closes = candles.map((c) => c.close);
  const volumes = candles.map((c) => c.volume);

  // Precompute indicator series needed by active rules
  const rsiCache = new Map<number, (number | null)[]>();
  const emaCache = new Map<number, (number | null)[]>();
  const volSmaCache = new Map<number, (number | null)[]>();
  const bb = calcBollingerBands(candles, 20, 2);
  const macd = calcMACD(candles, 12, 26, 9);
  const supertrend = calcSupertrend(candles, 10, 3);

  for (const r of activeRules) {
    if (r.type === 'rsi_below' || r.type === 'rsi_above') {
      const p = r.param2 ?? 14;
      if (!rsiCache.has(p)) rsiCache.set(p, calcRSI(candles, p));
    }
    if (r.type === 'price_cross_above_ema' || r.type === 'price_above_ema') {
      if (!emaCache.has(r.param1)) emaCache.set(r.param1, calcEMA(closes, r.param1));
    }
    if (r.type === 'volume_above_sma') {
      if (!volSmaCache.has(r.param1)) volSmaCache.set(r.param1, calcSMA(volumes, r.param1));
    }
  }

  const checkEntrySignalAtClosedBar = (idx: number): boolean => {
    if (activeRules.length === 0 || idx < 2) return false;
    for (const rule of activeRules) {
      if (rule.type === 'rsi_below') {
        const series = rsiCache.get(rule.param2 ?? 14)!;
        if (series[idx] === null || series[idx]! >= rule.param1) return false;
      } else if (rule.type === 'rsi_above') {
        const series = rsiCache.get(rule.param2 ?? 14)!;
        if (series[idx] === null || series[idx]! <= rule.param1) return false;
      } else if (rule.type === 'price_cross_above_ema') {
        const ema = emaCache.get(rule.param1)!;
        if (ema[idx] === null || ema[idx - 1] === null) return false;
        if (!(closes[idx - 1] <= ema[idx - 1]! && closes[idx] > ema[idx]!)) return false;
      } else if (rule.type === 'price_above_ema') {
        const ema = emaCache.get(rule.param1)!;
        if (ema[idx] === null || closes[idx] <= ema[idx]!) return false;
      } else if (rule.type === 'volume_above_sma') {
        const vsma = volSmaCache.get(rule.param1)!;
        if (vsma[idx] === null || volumes[idx] <= vsma[idx]! * (rule.param2 ?? 1)) return false;
      } else if (rule.type === 'macd_bullish') {
        if (macd.macdLine[idx] === null || macd.signalLine[idx] === null) return false;
        if (macd.macdLine[idx]! <= macd.signalLine[idx]!) return false;
      } else if (rule.type === 'supertrend_bullish') {
        if (supertrend[idx].direction !== 1) return false;
      } else if (rule.type === 'close_below_bb_lower') {
        if (bb.lower[idx] === null || closes[idx] >= bb.lower[idx]!) return false;
      }
    }
    return true;
  };

  let cash = config.initialCapital;
  let peakEquity = config.initialCapital;
  let maxDrawdownPct = 0;
  let totalCharges = 0;

  let openPos: {
    entryIdx: number;
    entryDate: string;
    entryPrice: number;
    quantity: number;
    entryCharges: number;
    stopLossPrice: number;
    targetPrice: number;
    highestSinceEntry: number;
  } | null = null;

  const trades: BacktestTrade[] = [];
  const equityCurve: BacktestResult['equityCurve'] = [];
  const startBar = Math.min(28, Math.max(2, candles.length - 1));
  const benchStartPrice = candles[startBar]?.close ?? 1;

  for (let i = startBar; i < candles.length; i++) {
    const bar = candles[i];

    // 1. If flat, evaluate closed bar (i - 1) signal and fill at bar[i].open (ZERO look-ahead!)
    if (!openPos && i < candles.length - 1 && checkEntrySignalAtClosedBar(i - 1)) {
      const deployCapital = cash * (Math.min(100, Math.max(10, config.positionSizePct)) / 100);
      const estQty = Math.floor(deployCapital / (bar.open * 1.003));
      if (estQty >= 1) {
        const buyCalc = calculateIndianOrderCharges(config.segment, 'BUY', bar.open, estQty);
        if (buyCalc.netCashImpact <= cash) {
          cash -= buyCalc.netCashImpact;
          totalCharges += buyCalc.totalCharges;
          openPos = {
            entryIdx: i,
            entryDate: bar.time,
            entryPrice: buyCalc.executionPrice,
            quantity: estQty,
            entryCharges: buyCalc.totalCharges,
            stopLossPrice: Number((buyCalc.executionPrice * (1 - config.stopLossPct / 100)).toFixed(2)),
            targetPrice: Number((buyCalc.executionPrice * (1 + config.targetPct / 100)).toFixed(2)),
            highestSinceEntry: bar.high,
          };
        }
      }
    }

    // 2. If in position, evaluate stop-loss (first, conservatively) and target on current bar
    if (openPos) {
      if (config.trailingStop && bar.high > openPos.highestSinceEntry) {
        openPos.highestSinceEntry = bar.high;
        const trailed = Number((openPos.highestSinceEntry * (1 - config.stopLossPct / 100)).toFixed(2));
        if (trailed > openPos.stopLossPrice) openPos.stopLossPrice = trailed;
      }

      let exitPrice: number | null = null;
      let exitReason: BacktestTrade['exitReason'] | null = null;

      if (bar.low <= openPos.stopLossPrice) {
        exitPrice = Math.min(bar.open, openPos.stopLossPrice);
        exitReason = config.trailingStop && openPos.stopLossPrice > openPos.entryPrice ? 'Trailing Stop' : 'Stop Loss';
      } else if (bar.high >= openPos.targetPrice) {
        exitPrice = Math.max(bar.open, openPos.targetPrice);
        exitReason = 'Target Hit';
      } else if (i === candles.length - 1) {
        exitPrice = bar.close;
        exitReason = 'End of Data';
      }

      if (exitPrice !== null && exitReason !== null) {
        const sellCalc = calculateIndianOrderCharges(config.segment, 'SELL', exitPrice, openPos.quantity);
        cash += sellCalc.netCashImpact;
        totalCharges += sellCalc.totalCharges;
        const grossPnl = (sellCalc.executionPrice - openPos.entryPrice) * openPos.quantity;
        const roundCharges = openPos.entryCharges + sellCalc.totalCharges;
        const netPnl = grossPnl - roundCharges;
        const invested = openPos.entryPrice * openPos.quantity;

        trades.push({
          id: trades.length + 1,
          entryDate: openPos.entryDate,
          exitDate: bar.time,
          entryPrice: openPos.entryPrice,
          exitPrice: sellCalc.executionPrice,
          quantity: openPos.quantity,
          grossPnl: Number(grossPnl.toFixed(2)),
          charges: Number(roundCharges.toFixed(2)),
          netPnl: Number(netPnl.toFixed(2)),
          returnPct: Number(((netPnl / invested) * 100).toFixed(2)),
          exitReason,
          holdingBars: i - openPos.entryIdx + 1,
        });
        openPos = null;
      }
    }

    const markToMarket = openPos ? openPos.quantity * bar.close : 0;
    const equity = Number((cash + markToMarket).toFixed(2));
    if (equity > peakEquity) peakEquity = equity;
    const dd = peakEquity > 0 ? ((peakEquity - equity) / peakEquity) * 100 : 0;
    if (dd > maxDrawdownPct) maxDrawdownPct = dd;

    const benchmarkEquity = Number((config.initialCapital * (bar.close / benchStartPrice)).toFixed(2));
    equityCurve.push({
      date: bar.time,
      strategyEquity: equity,
      benchmarkEquity,
      drawdownPct: Number((-dd).toFixed(2)),
    });
  }

  const finalEquity = equityCurve.length > 0 ? equityCurve[equityCurve.length - 1].strategyEquity : config.initialCapital;
  const totalReturnPct = ((finalEquity - config.initialCapital) / config.initialCapital) * 100;
  const benchmarkFinal = equityCurve.length > 0 ? equityCurve[equityCurve.length - 1].benchmarkEquity : config.initialCapital;
  const benchmarkReturnPct = ((benchmarkFinal - config.initialCapital) / config.initialCapital) * 100;

  const tradingDays = Math.max(1, candles.length - startBar);
  const years = Math.max(0.1, tradingDays / 252);
  const cagrPct = (Math.pow(Math.max(0.01, finalEquity / config.initialCapital), 1 / years) - 1) * 100;

  const winners = trades.filter((t) => t.netPnl > 0);
  const losers = trades.filter((t) => t.netPnl <= 0);
  const grossWin = winners.reduce((s, t) => s + t.netPnl, 0);
  const grossLoss = Math.abs(losers.reduce((s, t) => s + t.netPnl, 0));
  const profitFactor = grossLoss === 0 ? (grossWin > 0 ? 99 : 0) : grossWin / grossLoss;

  if (trades.length > 0 && trades.length < 10) {
    warnings.push(`Only ${trades.length} simulated trades triggered — small sample sizes carry high overfitting risk.`);
  }

  return {
    trades,
    equityCurve,
    finalEquity: Number(finalEquity.toFixed(2)),
    totalReturnPct: Number(totalReturnPct.toFixed(2)),
    benchmarkReturnPct: Number(benchmarkReturnPct.toFixed(2)),
    cagrPct: Number(cagrPct.toFixed(2)),
    winRatePct: trades.length > 0 ? Number(((winners.length / trades.length) * 100).toFixed(1)) : 0,
    profitFactor: Number(profitFactor.toFixed(2)),
    maxDrawdownPct: Number(maxDrawdownPct.toFixed(2)),
    avgTradeNetPnl: trades.length > 0 ? Number((trades.reduce((s, t) => s + t.netPnl, 0) / trades.length).toFixed(2)) : 0,
    avgTradeReturnPct: trades.length > 0 ? Number((trades.reduce((s, t) => s + t.returnPct, 0) / trades.length).toFixed(2)) : 0,
    totalCharges: Number(totalCharges.toFixed(2)),
    totalTrades: trades.length,
    warnings,
  };
}

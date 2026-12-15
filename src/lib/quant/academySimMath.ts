import { blackScholes } from './optionsMath.ts';

// 1. SL-M vs SL-L Order Execution Simulator
export interface StopLossSimResult {
  triggered: boolean;
  slmFillPrice: number;
  slmSlippagePerShare: number;
  sllStatus: 'FILLED' | 'UNFILLED_SKIPPED' | 'NOT_TRIGGERED';
  sllFillPrice: number | null;
  sllSlippagePerShare: number | null;
  slmLossRupees: number;
  sllLossRupees: number | null;
}

export function simulateStopLossExecution(params: {
  entryPrice: number;
  triggerPrice: number;
  limitPrice: number;
  gapOpenPrice: number;
  qty: number;
  side?: 'LONG_EXIT' | 'SHORT_EXIT';
}): StopLossSimResult {
  const { entryPrice, triggerPrice, limitPrice, gapOpenPrice, qty } = params;
  const triggered = gapOpenPrice <= triggerPrice;
  if (!triggered) {
    return {
      triggered: false,
      slmFillPrice: gapOpenPrice,
      slmSlippagePerShare: 0,
      sllStatus: 'NOT_TRIGGERED',
      sllFillPrice: null,
      sllSlippagePerShare: null,
      slmLossRupees: 0,
      sllLossRupees: null,
    };
  }
  const slmFillPrice = Number(gapOpenPrice.toFixed(2));
  const slmSlippagePerShare = Number(Math.max(0, triggerPrice - slmFillPrice).toFixed(2));
  const sllFilled = gapOpenPrice >= limitPrice;
  const sllFillPrice = sllFilled ? slmFillPrice : null;
  const sllSlippagePerShare = sllFilled ? slmSlippagePerShare : null;

  return {
    triggered: true,
    slmFillPrice,
    slmSlippagePerShare,
    sllStatus: sllFilled ? 'FILLED' : 'UNFILLED_SKIPPED',
    sllFillPrice,
    sllSlippagePerShare,
    slmLossRupees: Number(((slmFillPrice - entryPrice) * qty).toFixed(2)),
    sllLossRupees: sllFillPrice !== null ? Number(((sllFillPrice - entryPrice) * qty).toFixed(2)) : null,
  };
}

// 2. Corporate Action Ex-Date & Price Adjustment Simulator
export type CorporateActionKind = 'DIVIDEND' | 'BONUS' | 'SPLIT';

export interface CorporateActionResult {
  exPrice: number;
  newShares: number;
  cashReceived: number;
  preTotalValue: number;
  postTotalValue: number;
  newFaceValue: number;
  adjustmentFactor: number;
}

export function simulateCorporateAction(params: {
  kind: CorporateActionKind;
  cumPrice: number;
  shares: number;
  faceValue: number;
  dividendPerShare?: number;
  bonusNumerator?: number; // e.g., 1 for 1:1, 2 for 2:1
  bonusDenominator?: number; // e.g., 1 for 1:1, 2 for 1:2
  splitRatio?: number; // e.g., 5 for ₹10 -> ₹2
}): CorporateActionResult {
  const { kind, cumPrice, shares, faceValue } = params;
  const preTotalValue = Number((cumPrice * shares).toFixed(2));

  if (kind === 'DIVIDEND') {
    const div = Math.max(0, params.dividendPerShare ?? 20);
    const exPrice = Number(Math.max(0.05, cumPrice - div).toFixed(2));
    const cashReceived = Number((div * shares).toFixed(2));
    return {
      exPrice,
      newShares: shares,
      cashReceived,
      preTotalValue,
      postTotalValue: Number((exPrice * shares + cashReceived).toFixed(2)),
      newFaceValue: faceValue,
      adjustmentFactor: Number((exPrice / Math.max(0.01, cumPrice)).toFixed(4)),
    };
  }

  if (kind === 'BONUS') {
    const num = Math.max(1, params.bonusNumerator ?? 1);
    const den = Math.max(1, params.bonusDenominator ?? 1);
    const factor = 1 + num / den;
    const exPrice = Number((cumPrice / factor).toFixed(2));
    const newShares = Math.floor(shares * factor);
    return {
      exPrice,
      newShares,
      cashReceived: 0,
      preTotalValue,
      postTotalValue: Number((exPrice * newShares).toFixed(2)),
      newFaceValue: faceValue,
      adjustmentFactor: Number((1 / factor).toFixed(4)),
    };
  }

  const ratio = Math.max(2, params.splitRatio ?? 5);
  const exPrice = Number((cumPrice / ratio).toFixed(2));
  const newShares = shares * ratio;
  return {
    exPrice,
    newShares,
    cashReceived: 0,
    preTotalValue,
    postTotalValue: Number((exPrice * newShares).toFixed(2)),
    newFaceValue: Number((faceValue / ratio).toFixed(2)),
    adjustmentFactor: Number((1 / ratio).toFixed(4)),
  };
}

// 3. Financial Ratios & Interest Coverage Calculator
export interface FinancialRatioSuite {
  eps: number;
  pe: number;
  bookValuePerShare: number;
  pb: number;
  roePct: number;
  rocePct: number;
  debtToEquity: number;
  interestCoverage: number;
  peg: number;
  solvencyGrade: 'FORTRESS' | 'HEALTHY' | 'WATCH' | 'STRESSED';
}

export function computeFinancialRatioSuite(params: {
  sharePrice: number;
  sharesCr: number;
  ebitCr: number;
  interestCr: number;
  netProfitCr: number;
  equityCr: number;
  debtCr: number;
  epsGrowthPct: number;
}): FinancialRatioSuite {
  const { sharePrice, sharesCr, ebitCr, interestCr, netProfitCr, equityCr, debtCr, epsGrowthPct } = params;
  const safeShares = Math.max(0.1, sharesCr);
  const safeEquity = Math.max(1, equityCr);
  const eps = netProfitCr / safeShares;
  const pe = eps > 0 ? sharePrice / eps : 0;
  const bookValuePerShare = equityCr / safeShares;
  const pb = bookValuePerShare > 0 ? sharePrice / bookValuePerShare : 0;
  const roePct = (netProfitCr / safeEquity) * 100;
  const capitalEmployed = Math.max(1, equityCr + debtCr);
  const rocePct = (ebitCr / capitalEmployed) * 100;
  const debtToEquity = debtCr / safeEquity;
  const interestCoverage = interestCr > 0 ? ebitCr / interestCr : 99;
  const peg = epsGrowthPct > 0 ? pe / epsGrowthPct : 99;

  let solvencyGrade: FinancialRatioSuite['solvencyGrade'] = 'HEALTHY';
  if (interestCoverage >= 8 && debtToEquity <= 0.35) solvencyGrade = 'FORTRESS';
  else if (interestCoverage < 2.5 || debtToEquity > 1.5) solvencyGrade = 'STRESSED';
  else if (interestCoverage < 4.5 || debtToEquity > 0.9) solvencyGrade = 'WATCH';

  return {
    eps: Number(eps.toFixed(2)),
    pe: Number(pe.toFixed(2)),
    bookValuePerShare: Number(bookValuePerShare.toFixed(2)),
    pb: Number(pb.toFixed(2)),
    roePct: Number(roePct.toFixed(2)),
    rocePct: Number(rocePct.toFixed(2)),
    debtToEquity: Number(debtToEquity.toFixed(2)),
    interestCoverage: Number(interestCoverage.toFixed(2)),
    peg: Number(peg.toFixed(2)),
    solvencyGrade,
  };
}

// 4. 2-Stage DCF Valuation & Sensitivity Matrix (WACC x Terminal Growth)
export interface DcfValuationResult {
  pvCashFlows: number;
  terminalValue: number;
  pvTerminalValue: number;
  enterpriseValue: number;
  equityValue: number;
  intrinsicPerShare: number;
  marginOfSafetyPct: number;
  terminalSharePct: number;
}

export function computeTwoStageDcf(params: {
  baseFcfCr: number;
  growthPct: number;
  waccPct: number;
  terminalGrowthPct: number;
  years?: number;
  netDebtCr: number;
  sharesCr: number;
  marketPrice: number;
}): DcfValuationResult {
  const {
    baseFcfCr,
    growthPct,
    waccPct,
    terminalGrowthPct,
    years = 5,
    netDebtCr,
    sharesCr,
    marketPrice,
  } = params;
  const g = growthPct / 100;
  const wacc = Math.max(0.02, waccPct / 100);
  const tg = Math.min(wacc - 0.01, terminalGrowthPct / 100); // guard against wacc <= tg singularity

  let pvCashFlows = 0;
  let fcf = baseFcfCr;
  for (let t = 1; t <= years; t++) {
    fcf = fcf * (1 + g);
    pvCashFlows += fcf / Math.pow(1 + wacc, t);
  }
  const terminalValue = (fcf * (1 + tg)) / (wacc - tg);
  const pvTerminalValue = terminalValue / Math.pow(1 + wacc, years);
  const enterpriseValue = pvCashFlows + pvTerminalValue;
  const equityValue = Math.max(0, enterpriseValue - netDebtCr);
  const intrinsicPerShare = equityValue / Math.max(0.1, sharesCr);
  const marginOfSafetyPct =
    intrinsicPerShare > 0 ? ((intrinsicPerShare - marketPrice) / intrinsicPerShare) * 100 : -100;

  return {
    pvCashFlows: Number(pvCashFlows.toFixed(2)),
    terminalValue: Number(terminalValue.toFixed(2)),
    pvTerminalValue: Number(pvTerminalValue.toFixed(2)),
    enterpriseValue: Number(enterpriseValue.toFixed(2)),
    equityValue: Number(equityValue.toFixed(2)),
    intrinsicPerShare: Number(intrinsicPerShare.toFixed(2)),
    marginOfSafetyPct: Number(marginOfSafetyPct.toFixed(1)),
    terminalSharePct: Number(((pvTerminalValue / Math.max(1, enterpriseValue)) * 100).toFixed(1)),
  };
}

// 5. Daily Loss Limit & Hard Kill-Switch Simulator
export interface DailyKillSwitchSummary {
  maxDailyLossRupees: number;
  triggeredAtTrade: number | null;
  lockedPnl: number;
  unconstrainedPnl: number;
  capitalSaved: number;
  tradesBlocked: number;
}

export function simulateDailyKillSwitch(
  capital: number,
  maxDailyLossPct: number,
  tradePnls: number[]
): DailyKillSwitchSummary {
  const maxDailyLossRupees = Number(((capital * maxDailyLossPct) / 100).toFixed(2));
  let cum = 0;
  let lockedPnl = 0;
  let triggeredAtTrade: number | null = null;
  let tradesBlocked = 0;

  for (let i = 0; i < tradePnls.length; i++) {
    cum += tradePnls[i];
    if (triggeredAtTrade === null) {
      lockedPnl += tradePnls[i];
      if (lockedPnl <= -maxDailyLossRupees) {
        triggeredAtTrade = i + 1;
      }
    } else {
      tradesBlocked += 1;
    }
  }

  return {
    maxDailyLossRupees,
    triggeredAtTrade,
    lockedPnl: Number(lockedPnl.toFixed(2)),
    unconstrainedPnl: Number(cum.toFixed(2)),
    capitalSaved: Number(Math.max(0, lockedPnl - cum).toFixed(2)),
    tradesBlocked,
  };
}

// 6. Option Chain OI, PCR & Max Pain Calculator
export interface SimOptionChainRow {
  strike: number;
  callOi: number;
  callChgOi: number;
  putOi: number;
  putChgOi: number;
}

export interface OptionChainAnalytics {
  totalCallOi: number;
  totalPutOi: number;
  pcr: number;
  maxCallWall: number;
  maxPutWall: number;
  maxPainStrike: number;
  sentiment: 'BULLISH_SUPPORT' | 'NEUTRAL_RANGE' | 'BEARISH_CAP';
}

export function analyzeOptionChainOi(rows: SimOptionChainRow[]): OptionChainAnalytics {
  let totalCallOi = 0;
  let totalPutOi = 0;
  let maxCallWall = rows[0]?.strike ?? 0;
  let maxCallVal = -1;
  let maxPutWall = rows[0]?.strike ?? 0;
  let maxPutVal = -1;

  for (const r of rows) {
    totalCallOi += r.callOi;
    totalPutOi += r.putOi;
    if (r.callOi > maxCallVal) {
      maxCallVal = r.callOi;
      maxCallWall = r.strike;
    }
    if (r.putOi > maxPutVal) {
      maxPutVal = r.putOi;
      maxPutWall = r.strike;
    }
  }

  let bestStrike = rows[0]?.strike ?? 0;
  let minPain = Number.POSITIVE_INFINITY;
  for (const candidate of rows) {
    let pain = 0;
    for (const r of rows) {
      pain += Math.max(0, candidate.strike - r.strike) * r.callOi;
      pain += Math.max(0, r.strike - candidate.strike) * r.putOi;
    }
    if (pain < minPain) {
      minPain = pain;
      bestStrike = candidate.strike;
    }
  }

  const pcr = totalCallOi > 0 ? totalPutOi / totalCallOi : 0;
  const sentiment: OptionChainAnalytics['sentiment'] =
    pcr >= 1.15 ? 'BULLISH_SUPPORT' : pcr <= 0.8 ? 'BEARISH_CAP' : 'NEUTRAL_RANGE';

  return {
    totalCallOi,
    totalPutOi,
    pcr: Number(pcr.toFixed(2)),
    maxCallWall,
    maxPutWall,
    maxPainStrike: bestStrike,
    sentiment,
  };
}

// 7. IV Crush Event Simulator (Black-Scholes pre-event vs post-event)
export interface IvCrushResult {
  prePrice: number;
  postPrice: number;
  netChangePerUnit: number;
  netPnlPerLot: number;
  deltaContribution: number;
  vegaShockContribution: number;
  thetaContribution: number;
}

export function simulateIvCrushEvent(params: {
  spotPre: number;
  spotMovePts: number;
  strike: number;
  optionType: 'CE' | 'PE';
  dtePre: number;
  ivPrePct: number;
  ivPostPct: number;
  lotSize: number;
}): IvCrushResult {
  const { spotPre, spotMovePts, strike, optionType, dtePre, ivPrePct, ivPostPct, lotSize } = params;
  const r = 0.068;
  const pre = blackScholes(spotPre, strike, Math.max(1, dtePre) / 365, r, ivPrePct / 100, optionType);
  const postDte = Math.max(0.5, dtePre - 1);
  const post = blackScholes(spotPre + spotMovePts, strike, postDte / 365, r, ivPostPct / 100, optionType);

  const netChangePerUnit = post.price - pre.price;
  const deltaContribution = pre.delta * spotMovePts + 0.5 * pre.gamma * spotMovePts * spotMovePts;
  const vegaShockContribution = pre.vega * (ivPostPct - ivPrePct);
  const thetaContribution = pre.theta;

  return {
    prePrice: Number(pre.price.toFixed(2)),
    postPrice: Number(post.price.toFixed(2)),
    netChangePerUnit: Number(netChangePerUnit.toFixed(2)),
    netPnlPerLot: Number((netChangePerUnit * lotSize).toFixed(0)),
    deltaContribution: Number(deltaContribution.toFixed(2)),
    vegaShockContribution: Number(vegaShockContribution.toFixed(2)),
    thetaContribution: Number(thetaContribution.toFixed(2)),
  };
}

// 8. SPAN Margin & Physical Settlement / Pin Risk Educational Estimator
export interface SpanPinRiskResult {
  contractNotional: number;
  nakedMarginEst: number;
  hedgedMarginEst: number;
  marginSavedPct: number;
  physicalMarginAtExpiry: number;
  isItmAtExpiry: boolean;
  pinDistancePct: number;
  pinRiskLevel: 'HIGH_PIN_RISK' | 'MODERATE' | 'LOW';
}

export function estimateSpanAndPinRisk(params: {
  spot: number;
  shortStrike: number;
  hedgeWingWidth: number;
  lotSize: number;
  ivPct: number;
  isSingleStock: boolean;
  daysToExpiry: number;
}): SpanPinRiskResult {
  const { spot, shortStrike, hedgeWingWidth, lotSize, ivPct, isSingleStock, daysToExpiry } = params;
  const contractNotional = spot * lotSize;
  const volFactor = Math.max(0.11, Math.min(0.28, (ivPct / 100) * 1.05));
  const nakedMarginEst = Math.round(contractNotional * volFactor);
  const maxWingLoss = Math.max(0, hedgeWingWidth) * lotSize;
  const hedgedMarginEst = hedgeWingWidth > 0 ? Math.min(nakedMarginEst, Math.round(maxWingLoss * 1.18 + contractNotional * 0.02)) : nakedMarginEst;
  const marginSavedPct = nakedMarginEst > 0 ? Number((((nakedMarginEst - hedgedMarginEst) / nakedMarginEst) * 100).toFixed(1)) : 0;

  // SEBI E-4 to E-day physical delivery margin escalation for single-stock ITM options
  const isItmAtExpiry = spot > shortStrike; // modeling short Call assignment
  const physicalEscalation = !isSingleStock
    ? 0
    : daysToExpiry <= 1
    ? 1.0
    : daysToExpiry <= 2
    ? 0.65
    : daysToExpiry <= 4
    ? 0.4
    : 0;
  const physicalMarginAtExpiry = isSingleStock && isItmAtExpiry ? Math.round(contractNotional * physicalEscalation) : 0;

  const pinDistancePct = Number(((Math.abs(spot - shortStrike) / Math.max(1, spot)) * 100).toFixed(2));
  const pinRiskLevel: SpanPinRiskResult['pinRiskLevel'] =
    pinDistancePct <= 0.35 && daysToExpiry <= 1
      ? 'HIGH_PIN_RISK'
      : pinDistancePct <= 1.0 && daysToExpiry <= 2
      ? 'MODERATE'
      : 'LOW';

  return {
    contractNotional: Math.round(contractNotional),
    nakedMarginEst,
    hedgedMarginEst,
    marginSavedPct,
    physicalMarginAtExpiry,
    isItmAtExpiry,
    pinDistancePct,
    pinRiskLevel,
  };
}

// 9. Indian Capital Gains Tax Estimator (Configurable Finance Act 2024 Baseline)
export interface IndianTaxResult {
  taxableLtcg: number;
  ltcgTax: number;
  stcgTax: number;
  intradayTax: number;
  fnoTax: number;
  baseTax: number;
  cess: number;
  totalTax: number;
  effectiveRatePct: number;
}

export function estimateIndianMarketTax(params: {
  stcgGain: number;
  ltcgGain: number;
  intradayProfit: number;
  fnoProfit: number;
  stcgRatePct: number; // default 20% Sec 111A (post July 23, 2024)
  ltcgRatePct: number; // default 12.5% Sec 112A
  ltcgExemption: number; // default 125000
  slabRatePct: number; // default 30%
  cessRatePct?: number; // default 4%
}): IndianTaxResult {
  const {
    stcgGain,
    ltcgGain,
    intradayProfit,
    fnoProfit,
    stcgRatePct,
    ltcgRatePct,
    ltcgExemption,
    slabRatePct,
    cessRatePct = 4,
  } = params;

  const posStcg = Math.max(0, stcgGain);
  const taxableLtcg = Math.max(0, ltcgGain - ltcgExemption);
  const posIntraday = Math.max(0, intradayProfit);
  const posFno = Math.max(0, fnoProfit);

  const stcgTax = posStcg * (stcgRatePct / 100);
  const ltcgTax = taxableLtcg * (ltcgRatePct / 100);
  const intradayTax = posIntraday * (slabRatePct / 100);
  const fnoTax = posFno * (slabRatePct / 100);
  const baseTax = stcgTax + ltcgTax + intradayTax + fnoTax;
  const cess = baseTax * (cessRatePct / 100);
  const totalTax = baseTax + cess;
  const totalPositiveIncome = posStcg + Math.max(0, ltcgGain) + posIntraday + posFno;
  const effectiveRatePct = totalPositiveIncome > 0 ? (totalTax / totalPositiveIncome) * 100 : 0;

  return {
    taxableLtcg: Math.round(taxableLtcg),
    ltcgTax: Math.round(ltcgTax),
    stcgTax: Math.round(stcgTax),
    intradayTax: Math.round(intradayTax),
    fnoTax: Math.round(fnoTax),
    baseTax: Math.round(baseTax),
    cess: Math.round(cess),
    totalTax: Math.round(totalTax),
    effectiveRatePct: Number(effectiveRatePct.toFixed(2)),
  };
}

// 10. Futures MTM, Margin & Cost-of-Carry Rollover Simulator
export interface FuturesMtmResult {
  contractNotional: number;
  initialMargin: number;
  leverageMultiple: number;
  fairFuturePrice: number;
  basisPts: number;
  dailyMtms: Array<{ day: number; close: number; dailyMtm: number; cumPnl: number; marginLeft: number; marginCall: boolean }>;
  rolloverCostPerLot: number;
}

export function simulateFuturesMtm(params: {
  spotPrice: number;
  riskFreePct: number;
  daysToExpiry: number;
  lotSize: number;
  marginPct: number;
  dailyCloses: number[];
  nextMonthSpreadPts: number;
}): FuturesMtmResult {
  const { spotPrice, riskFreePct, daysToExpiry, lotSize, marginPct, dailyCloses, nextMonthSpreadPts } = params;
  const fairFuturePrice = Number((spotPrice * Math.exp((riskFreePct / 100) * (daysToExpiry / 365))).toFixed(2));
  const basisPts = Number((fairFuturePrice - spotPrice).toFixed(2));
  const entry = dailyCloses[0] ?? fairFuturePrice;
  const contractNotional = Math.round(entry * lotSize);
  const initialMargin = Math.round((contractNotional * marginPct) / 100);
  const maintenanceThreshold = initialMargin * 0.7;

  let prev = entry;
  let cumPnl = 0;
  const dailyMtms = dailyCloses.map((close, idx) => {
    const dailyMtm = idx === 0 ? 0 : Math.round((close - prev) * lotSize);
    cumPnl += dailyMtm;
    prev = close;
    const marginLeft = initialMargin + cumPnl;
    return {
      day: idx + 1,
      close,
      dailyMtm,
      cumPnl,
      marginLeft,
      marginCall: marginLeft < maintenanceThreshold,
    };
  });

  return {
    contractNotional,
    initialMargin,
    leverageMultiple: Number((100 / Math.max(1, marginPct)).toFixed(2)),
    fairFuturePrice,
    basisPts,
    dailyMtms,
    rolloverCostPerLot: Math.round(nextMonthSpreadPts * lotSize),
  };
}

// 11. Walk-Forward Efficiency & Overfitting Decay Model
export interface WalkForwardResult {
  inSampleCagr: number;
  outOfSampleCagr: number;
  wfeRatio: number;
  overfitRisk: 'ROBUST' | 'MODERATE_FIT' | 'SEVERE_OVERFIT';
}

export function computeWalkForwardRobustness(params: {
  paramCount: number;
  lookbackYears: number;
  txCostBps: number;
}): WalkForwardResult {
  const { paramCount, lookbackYears, txCostBps } = params;
  // Educational model showing how excess degrees-of-freedom inflate In-Sample return while degrading Out-of-Sample return
  const inSampleCagr = Number((13.5 + Math.min(28, paramCount * 2.4) - txCostBps * 0.04).toFixed(1));
  const complexityPenalty = Math.max(0, paramCount - 2) * (2.6 / Math.max(0.7, lookbackYears / 5));
  const outOfSampleCagr = Number((12.2 + Math.min(2.4, lookbackYears * 0.25) - complexityPenalty - txCostBps * 0.12).toFixed(1));
  const wfeRatio = inSampleCagr > 0 ? Number((outOfSampleCagr / inSampleCagr).toFixed(2)) : 0;
  const overfitRisk: WalkForwardResult['overfitRisk'] =
    wfeRatio >= 0.55 && paramCount <= 4 ? 'ROBUST' : wfeRatio >= 0.3 ? 'MODERATE_FIT' : 'SEVERE_OVERFIT';

  return { inSampleCagr, outOfSampleCagr, wfeRatio, overfitRisk };
}

// 12. Fibonacci Retracement Levels Calculator
export function computeFibonacciLevels(swingLow: number, swingHigh: number, direction: 'UPTREND' | 'DOWNTREND') {
  const span = Math.max(1, swingHigh - swingLow);
  const ratios = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1.0, 1.272, 1.618];
  return ratios.map((r) => ({
    ratio: r,
    label: `${(r * 100).toFixed(1)}%`,
    price: Number((direction === 'UPTREND' ? swingHigh - span * r : swingLow + span * r).toFixed(2)),
    isGoldenZone: r === 0.382 || r === 0.5 || r === 0.618,
  }));
}

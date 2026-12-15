import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { getHistoricalCandles } from '../../data/indianStocks.ts';
import { LessonVisualType } from '../../data/seekhoCurriculum.ts';
import { calcEMA, calcMACD, calcRSI, calcSupertrend } from '../../lib/quant/indicators.ts';
import { blackScholes, evaluateOptionsStrategy, OptionStrategyLeg } from '../../lib/quant/optionsMath.ts';
import { formatINR } from '../../lib/utils.ts';
import {
  ChargesCalculatorVisualizer,
  CorporateActionsVisualizer,
  DcfSensitivityVisualizer,
  DrhpChecklistVisualizer,
  PortfolioMonitoringVisualizer,
  RatioInterestCoverageVisualizer,
  SlmVsSllVisualizer,
} from './visualizers/GeneralAndInvestingVisualizers.tsx';
import {
  CreditSpreadsVisualizer,
  DailyLossKillSwitchVisualizer,
  FalseBreakoutRetestVisualizer,
  GapSimulatorVisualizer,
  IvCrushVisualizer,
  OptionChainOiPcrVisualizer,
  SmaEmaCrossoverVisualizer,
  SpanMarginPinRiskVisualizer,
} from './visualizers/IntradayAndOptionsVisualizers.tsx';
import {
  AdxStochasticAtrVisualizer,
  BollingerLabVisualizer,
  FibonacciLabVisualizer,
  FuturesMtmVisualizer,
  IndianTaxEstimatorVisualizer,
  VolumeProfileLabVisualizer,
  WalkForwardOverfitVisualizer,
} from './visualizers/OtherConceptsVisualizers.tsx';
import {
  CashFlowWaterfallVisualizer,
  ClearingSettlementVisualizer,
  IronCondorVisualizer,
  MarketStructureSrVisualizer,
  PsychologyBiasesVisualizer,
  QuantTimeSeriesMlVisualizer,
  ValuationMultiplesVisualizer,
  VolatilityStraddleVisualizer,
} from './visualizers/MissingAndFixedVisualizers.tsx';

interface SeekhoVisualStageProps {
  visualType: LessonVisualType | (string & {});
  stage: number;
  frame: number; // animated frame 0..100 driven by Play/Pause/Speed/Scrubber
  mode: 'guided' | 'explore';
}

const PORTFOLIO_CYCLE_PHASES = [
  { label: 'Bull Expansion (+28%)', eqRet: 0.28, debtRet: 0.07, goldRet: 0.06 },
  { label: 'Market Crash (-34% Equity)', eqRet: -0.34, debtRet: 0.05, goldRet: 0.16 },
  { label: 'Annual Rebalance Shift', eqRet: 0.12, debtRet: 0.04, goldRet: -0.02 },
  { label: 'Recovery New High (+32%)', eqRet: 0.32, debtRet: 0.07, goldRet: 0.08 },
] as const;

const CANDLE_PATTERNS: Array<{
  name: string;
  bias: 'Bullish' | 'Bearish' | 'Neutral';
  candles: Array<{ o: number; h: number; l: number; c: number }>;
  rule: string;
}> = [
  {
    name: 'Doji',
    bias: 'Neutral',
    candles: [
      { o: 65, h: 72, l: 55, c: 58 },
      { o: 58, h: 61, l: 48, c: 50 },
      { o: 50, h: 60, l: 40, c: 50.4 },
    ],
    rule: 'Open ≈ Close with upper and lower wicks showing equilibrium and potential trend pause.',
  },
  {
    name: 'Hammer',
    bias: 'Bullish',
    candles: [
      { o: 76, h: 78, l: 64, c: 66 },
      { o: 66, h: 68, l: 55, c: 57 },
      { o: 55, h: 58, l: 34, c: 57.5 },
      { o: 58, h: 72, l: 57, c: 70 },
    ],
    rule: 'After decline: long lower shadow (≥2× real body) rejects lows; confirmed by green follow-through.',
  },
  {
    name: 'Hanging Man',
    bias: 'Bearish',
    candles: [
      { o: 42, h: 54, l: 40, c: 52 },
      { o: 52, h: 66, l: 50, c: 64 },
      { o: 66, h: 68, l: 46, c: 64.5 },
      { o: 63, h: 64, l: 48, c: 50 },
    ],
    rule: 'Same shape as Hammer, but appearing AFTER an uptrend—warns of hidden supply if next candle breaks low.',
  },
  {
    name: 'Shooting Star',
    bias: 'Bearish',
    candles: [
      { o: 40, h: 52, l: 39, c: 50 },
      { o: 50, h: 62, l: 49, c: 60 },
      { o: 61, h: 84, l: 58, c: 59 },
      { o: 58, h: 60, l: 44, c: 46 },
    ],
    rule: 'Long upper wick (≥2× body) at rally peak shows fierce overhead supply rejection.',
  },
  {
    name: 'Bullish Engulfing',
    bias: 'Bullish',
    candles: [
      { o: 72, h: 74, l: 60, c: 62 },
      { o: 62, h: 64, l: 52, c: 54 },
      { o: 52, h: 70, l: 50, c: 68 },
    ],
    rule: 'Strong green body completely engulfs prior red real body on expanding volume.',
  },
  {
    name: 'Morning Star',
    bias: 'Bullish',
    candles: [
      { o: 76, h: 78, l: 56, c: 58 },
      { o: 54, h: 57, l: 49, c: 52 },
      { o: 55, h: 75, l: 54, c: 73 },
    ],
    rule: '3-candle bottom: steep red → small indecision star → strong green closing >50% into candle 1.',
  },
  {
    name: 'Evening Star',
    bias: 'Bearish',
    candles: [
      { o: 40, h: 62, l: 39, c: 60 },
      { o: 63, h: 69, l: 61, c: 65 },
      { o: 62, h: 63, l: 42, c: 44 },
    ],
    rule: '3-candle top: strong green → small star near highs → heavy red closing deep into candle 1.',
  },
  {
    name: 'Marubozu',
    bias: 'Bullish',
    candles: [
      { o: 48, h: 52, l: 46, c: 50 },
      { o: 50, h: 78, l: 50, c: 78 },
      { o: 78, h: 85, l: 75, c: 83 },
    ],
    rule: 'Full-body candle with zero/minimal wicks—Open = Low and Close = High signals total buyer dominance.',
  },
  {
    name: 'Three White Soldiers',
    bias: 'Bullish',
    candles: [
      { o: 58, h: 60, l: 44, c: 46 },
      { o: 47, h: 58, l: 46, c: 57 },
      { o: 54, h: 68, l: 53, c: 67 },
      { o: 64, h: 80, l: 63, c: 79 },
    ],
    rule: 'Three consecutive strong green candles opening within prior body and closing near session highs.',
  },
  {
    name: 'Three Black Crows',
    bias: 'Bearish',
    candles: [
      { o: 64, h: 78, l: 63, c: 76 },
      { o: 75, h: 76, l: 62, c: 63 },
      { o: 65, h: 66, l: 51, c: 52 },
      { o: 54, h: 55, l: 38, c: 39 },
    ],
    rule: 'Three consecutive strong red candles closing near lows, confirming sustained institutional selling.',
  },
];

const CHART_PATTERNS: Array<{
  name: string;
  type: 'Reversal' | 'Continuation';
  points: number[];
  neckline: number;
  note: string;
}> = [
  {
    name: 'Head & Shoulders',
    type: 'Reversal',
    points: [32, 58, 42, 82, 42, 60, 38, 22],
    neckline: 42,
    note: 'Bearish breakdown when price closes below the neckline (42); measured target = Head − Neckline.',
  },
  {
    name: 'Double Bottom (W)',
    type: 'Reversal',
    points: [72, 34, 56, 35, 58, 78],
    neckline: 56,
    note: 'Two demand tests at support (34–35) followed by high-volume breakout above middle peak (56).',
  },
  {
    name: 'Bull Flag',
    type: 'Continuation',
    points: [22, 45, 70, 62, 66, 58, 62, 84],
    neckline: 66,
    note: 'Sharp impulse flagpole followed by tight downward-sloping rest on low volume before breakout.',
  },
  {
    name: 'Ascending Triangle',
    type: 'Continuation',
    points: [34, 66, 44, 66, 52, 66, 58, 82],
    neckline: 66,
    note: 'Higher lows pressing steadily into flat horizontal resistance (66) until sellers exhaust.',
  },
  {
    name: 'Cup & Handle',
    type: 'Continuation',
    points: [68, 52, 38, 34, 38, 52, 68, 60, 63, 84],
    neckline: 68,
    note: 'Rounded multi-week base + shallow right-side handle shakeout before breakout on ≥1.5× volume.',
  },
  {
    name: 'Falling Wedge',
    type: 'Continuation',
    points: [30, 74, 52, 66, 46, 58, 42, 78],
    neckline: 58,
    note: 'Converging downward channel where selling momentum shrinks before an upside break.',
  },
];

// Deterministic intraday session candles (09:15 IST to 15:15 IST) for animated ORB + VWAP teaching
const INTRADAY_BULL_ORB: Array<{ t: string; o: number; h: number; l: number; c: number; v: number }> = [
  { t: '09:15', o: 1412, h: 1420, l: 1409, c: 1417, v: 420 },
  { t: '09:30', o: 1417, h: 1421, l: 1411, c: 1415, v: 360 },
  { t: '09:45', o: 1415, h: 1419, l: 1413, c: 1418, v: 290 },
  { t: '10:00', o: 1418, h: 1426, l: 1417, c: 1425, v: 580 }, // ORB Breakout above 1421!
  { t: '10:15', o: 1425, h: 1431, l: 1423, c: 1429, v: 510 },
  { t: '10:30', o: 1429, h: 1430, l: 1422, c: 1424, v: 310 }, // VWAP pullback test
  { t: '10:45', o: 1424, h: 1434, l: 1423, c: 1433, v: 490 },
  { t: '11:15', o: 1433, h: 1439, l: 1431, c: 1437, v: 440 },
  { t: '11:45', o: 1437, h: 1442, l: 1434, c: 1440, v: 390 },
  { t: '12:15', o: 1440, h: 1444, l: 1436, c: 1438, v: 260 },
  { t: '13:00', o: 1438, h: 1447, l: 1437, c: 1446, v: 470 },
  { t: '13:30', o: 1446, h: 1451, l: 1444, c: 1449, v: 530 },
  { t: '14:00', o: 1449, h: 1454, l: 1445, c: 1452, v: 490 },
  { t: '14:30', o: 1452, h: 1455, l: 1448, c: 1450, v: 410 },
  { t: '15:00', o: 1450, h: 1458, l: 1449, c: 1456, v: 620 },
  { t: '15:15', o: 1456, h: 1457, l: 1452, c: 1454, v: 540 }, // MIS Auto Square-Off
];

const INTRADAY_BEAR_VWAP: Array<{ t: string; o: number; h: number; l: number; c: number; v: number }> = [
  { t: '09:15', o: 1448, h: 1454, l: 1442, c: 1445, v: 450 },
  { t: '09:30', o: 1445, h: 1451, l: 1441, c: 1443, v: 380 },
  { t: '09:45', o: 1443, h: 1447, l: 1439, c: 1440, v: 350 },
  { t: '10:00', o: 1440, h: 1442, l: 1432, c: 1434, v: 610 }, // Breakdown below ORB Low 1441 & VWAP
  { t: '10:15', o: 1434, h: 1438, l: 1431, c: 1432, v: 460 },
  { t: '10:30', o: 1432, h: 1440, l: 1431, c: 1436, v: 320 }, // VWAP rejection retest
  { t: '10:45', o: 1436, h: 1437, l: 1426, c: 1428, v: 540 },
  { t: '11:15', o: 1428, h: 1430, l: 1421, c: 1423, v: 480 },
  { t: '11:45', o: 1423, h: 1426, l: 1418, c: 1420, v: 420 },
  { t: '12:15', o: 1420, h: 1424, l: 1417, c: 1422, v: 290 },
  { t: '13:00', o: 1422, h: 1423, l: 1413, c: 1415, v: 510 },
  { t: '13:30', o: 1415, h: 1417, l: 1409, c: 1411, v: 560 },
  { t: '14:00', o: 1411, h: 1414, l: 1406, c: 1408, v: 520 },
  { t: '14:30', o: 1408, h: 1412, l: 1405, c: 1410, v: 390 },
  { t: '15:00', o: 1410, h: 1411, l: 1404, c: 1406, v: 590 },
  { t: '15:15', o: 1406, h: 1409, l: 1405, c: 1408, v: 480 },
];

type OptionPresetId = 'long_call' | 'long_put' | 'bull_call_spread' | 'iron_condor' | 'short_straddle';

const OPTION_PRESETS: Record<OptionPresetId, { label: string; legs: OptionStrategyLeg[]; summary: string }> = {
  long_call: {
    label: 'Long Call (Bullish)',
    summary: 'Limited loss (premium paid), uncapped upside above Strike + Premium.',
    legs: [
      { id: 'lc1', action: 'BUY', type: 'CE', strike: 24700, premium: 215, lots: 1, lotSize: 75, iv: 0.145, expiryDays: 10 },
    ],
  },
  long_put: {
    label: 'Long Put (Bearish)',
    summary: 'Profits when NIFTY drops sharply; acts as portfolio crash hedge.',
    legs: [
      { id: 'lp1', action: 'BUY', type: 'PE', strike: 24700, premium: 185, lots: 1, lotSize: 75, iv: 0.145, expiryDays: 10 },
    ],
  },
  bull_call_spread: {
    label: 'Bull Call Spread',
    summary: 'Buy 24700 CE + Sell 24900 CE — cuts debit cost & caps both risk and reward.',
    legs: [
      { id: 'bc1', action: 'BUY', type: 'CE', strike: 24700, premium: 215, lots: 1, lotSize: 75, iv: 0.145, expiryDays: 10 },
      { id: 'bc2', action: 'SELL', type: 'CE', strike: 24900, premium: 115, lots: 1, lotSize: 75, iv: 0.145, expiryDays: 10 },
    ],
  },
  iron_condor: {
    label: 'Iron Condor (Range)',
    summary: 'Sell 24500 PE & 24900 CE + buy outer wings — earns Theta when NIFTY stays sideways.',
    legs: [
      { id: 'ic1', action: 'BUY', type: 'PE', strike: 24300, premium: 48, lots: 1, lotSize: 75, iv: 0.145, expiryDays: 10 },
      { id: 'ic2', action: 'SELL', type: 'PE', strike: 24500, premium: 98, lots: 1, lotSize: 75, iv: 0.145, expiryDays: 10 },
      { id: 'ic3', action: 'SELL', type: 'CE', strike: 24900, premium: 115, lots: 1, lotSize: 75, iv: 0.145, expiryDays: 10 },
      { id: 'ic4', action: 'BUY', type: 'CE', strike: 25100, premium: 52, lots: 1, lotSize: 75, iv: 0.145, expiryDays: 10 },
    ],
  },
  short_straddle: {
    label: 'Short Straddle (Theta)',
    summary: 'Sell ATM 24700 CE + PE — max Theta decay near 24700, UNLIMITED risk on huge breakout.',
    legs: [
      { id: 'ss1', action: 'SELL', type: 'CE', strike: 24700, premium: 215, lots: 1, lotSize: 75, iv: 0.145, expiryDays: 10 },
      { id: 'ss2', action: 'SELL', type: 'PE', strike: 24700, premium: 185, lots: 1, lotSize: 75, iv: 0.145, expiryDays: 10 },
    ],
  },
};

export function SeekhoVisualStage({ visualType, stage, frame, mode }: SeekhoVisualStageProps) {
  // Interactive experiment states
  const [stPeriod, setStPeriod] = useState(10);
  const [stMult, setStMult] = useState(3);
  const [selectedPatternIdx, setSelectedPatternIdx] = useState(1);
  const [selectedChartPatternIdx, setSelectedChartPatternIdx] = useState(0);

  // Investment: Compounding sliders
  const [sipMonthly, setSipMonthly] = useState(10000);
  const [cagrPct, setCagrPct] = useState(12);
  const [years, setYears] = useState(20);
  const [inflationPct, setInflationPct] = useState(6);

  // Investment: Fundamental Ratios interactive company simulator
  const [fundEps, setFundEps] = useState(85);
  const [fundPe, setFundPe] = useState(24);
  const [fundGrowth, setFundGrowth] = useState(16);
  const [fundRoe, setFundRoe] = useState(21);
  const [fundDebtEq, setFundDebtEq] = useState(0.35);

  // Order book simulator state
  const [lastExecNote, setLastExecNote] = useState('Click Market Buy or Limit Buy to simulate NSE Price-Time matching.');
  const [orderBookAction, setOrderBookAction] = useState<'IDLE' | 'MARKET_BUY' | 'LIMIT_BUY' | 'SL_ARMED'>('IDLE');

  // Intraday VWAP + ORB simulator state
  const [intradayScenario, setIntradayScenario] = useState<'BULL_ORB' | 'BEAR_VWAP'>('BULL_ORB');
  const [showOrbZone, setShowOrbZone] = useState(true);
  const [showVwapLine, setShowVwapLine] = useState(true);
  const [showSlTarget, setShowSlTarget] = useState(true);
  const [intradayQty, setIntradayQty] = useState(50);

  // Options Payoff interactive state
  const [optionPreset, setOptionPreset] = useState<OptionPresetId>('bull_call_spread');
  const [payoffDte, setPayoffDte] = useState(10);

  // Greeks simulator sliders
  const [gSpot, setGSpot] = useState(24700);
  const [gDays, setGDays] = useState(10);
  const [gIv, setGIv] = useState(15);
  const [autoSweepGreeks, setAutoSweepGreeks] = useState(true);

  // Quant & Portfolio sliders
  const [winRate, setWinRate] = useState(48);
  const [rrRatio, setRrRatio] = useState(2.2);
  const [mcSeed, setMcSeed] = useState(7);
  const [eqWeight, setEqWeight] = useState(70);
  const [debtWeight, setDebtWeight] = useState(20);

  // RSI / MACD Quant Lab sliders (Ch 16)
  const [rsiPeriod, setRsiPeriod] = useState(14);
  const [macdFast, setMacdFast] = useState(12);
  const [macdSlow, setMacdSlow] = useState(26);

  // FinTech Pipeline Architecture sliders (Ch 17)
  const [reqPerSec, setReqPerSec] = useState(400);
  const [cacheTtlSec, setCacheTtlSec] = useState(45);

  const supertrendData = useMemo(() => {
    const raw = getHistoricalCandles('RELIANCE', '1D', 75);
    const st = calcSupertrend(raw, stPeriod, stMult);
    return { candles: raw.slice(18), st: st.slice(18) };
  }, [stPeriod, stMult]);

  // Unconditional hooks hoisted strictly before any conditional returns (React Rules of Hooks)
  const quantRiskPerTrade = 1000;
  const quantPWin = winRate / 100;
  const quantTotalTrades = 30;
  const equitySeries = useMemo(() => {
    let eq = 100000;
    let seed = mcSeed * 9301 + 49297;
    const arr = [eq];
    for (let i = 0; i < quantTotalTrades; i++) {
      seed = (seed * 16807) % 2147483647;
      const u = (seed - 1) / 2147483646;
      if (u < quantPWin) eq += quantRiskPerTrade * rrRatio;
      else eq -= quantRiskPerTrade;
      arr.push(Math.round(eq));
    }
    return arr;
  }, [mcSeed, quantPWin, rrRatio]);

  const goldWeight = Math.max(0, 100 - eqWeight - debtWeight);
  const phaseCurve = useMemo(() => {
    let portVal = 100000;
    let eqOnlyVal = 100000;
    const out = [{ label: 'Start', port: portVal, eqOnly: eqOnlyVal }];
    for (const p of PORTFOLIO_CYCLE_PHASES) {
      const portRet = (eqWeight * p.eqRet + debtWeight * p.debtRet + goldWeight * p.goldRet) / 100;
      portVal = Math.round(portVal * (1 + portRet));
      eqOnlyVal = Math.round(eqOnlyVal * (1 + p.eqRet));
      out.push({ label: p.label, port: portVal, eqOnly: eqOnlyVal });
    }
    return out;
  }, [eqWeight, debtWeight, goldWeight]);

  // ==================== NEW GRANULAR INTERACTIVE VISUALIZERS (22 LABS) ====================
  if (visualType === 'slm_vs_sll') return <SlmVsSllVisualizer frame={frame} />;
  if (visualType === 'corporate_actions_sim') return <CorporateActionsVisualizer frame={frame} />;
  if (visualType === 'charges_calculator') return <ChargesCalculatorVisualizer />;
  if (visualType === 'ratio_interest_coverage') return <RatioInterestCoverageVisualizer />;
  if (visualType === 'dcf_sensitivity') return <DcfSensitivityVisualizer />;
  if (visualType === 'drhp_checklist') return <DrhpChecklistVisualizer />;
  if (visualType === 'portfolio_monitoring') return <PortfolioMonitoringVisualizer />;
  if (visualType === 'sma_ema_crossover') return <SmaEmaCrossoverVisualizer frame={frame} />;
  if (visualType === 'false_breakout_retest') return <FalseBreakoutRetestVisualizer frame={frame} />;
  if (visualType === 'gap_simulator') return <GapSimulatorVisualizer />;
  if (visualType === 'daily_loss_killswitch') return <DailyLossKillSwitchVisualizer />;
  if (visualType === 'option_chain_oi_pcr') return <OptionChainOiPcrVisualizer />;
  if (visualType === 'iv_crush_sim') return <IvCrushVisualizer />;
  if (visualType === 'credit_spreads_lab') return <CreditSpreadsVisualizer frame={frame} />;
  if (visualType === 'span_margin_pin_risk') return <SpanMarginPinRiskVisualizer />;
  if (visualType === 'fibonacci_lab') return <FibonacciLabVisualizer />;
  if (visualType === 'bollinger_lab') return <BollingerLabVisualizer frame={frame} />;
  if (visualType === 'adx_stochastic_lab') return <AdxStochasticAtrVisualizer frame={frame} />;
  if (visualType === 'volume_profile_lab') return <VolumeProfileLabVisualizer />;
  if (visualType === 'walk_forward_overfit') return <WalkForwardOverfitVisualizer />;
  if (visualType === 'indian_tax_estimator') return <IndianTaxEstimatorVisualizer />;
  if (visualType === 'futures_mtm_sim') return <FuturesMtmVisualizer frame={frame} />;
  if (visualType === 'market_structure_sr') return <MarketStructureSrVisualizer frame={frame} />;
  if (visualType === 'cash_flow_waterfall') return <CashFlowWaterfallVisualizer frame={frame} />;
  if (visualType === 'valuation_multiples_lab') return <ValuationMultiplesVisualizer frame={frame} />;
  if (visualType === 'volatility_straddle_lab') return <VolatilityStraddleVisualizer frame={frame} />;
  if (visualType === 'iron_condor_lab') return <IronCondorVisualizer frame={frame} />;
  if (visualType === 'quant_timeseries_ml') return <QuantTimeSeriesMlVisualizer frame={frame} />;
  if (visualType === 'clearing_settlement_lab') return <ClearingSettlementVisualizer frame={frame} />;
  if (visualType === 'psychology_biases_lab') return <PsychologyBiasesVisualizer frame={frame} />;

  // 1. SUPERTREND 10-STEP INTERACTIVE ANIMATED STAGE (Ch 08)
  if (visualType === 'supertrend_steps') {
    const { candles, st } = supertrendData;
    const totalBars = candles.length;
    const visibleCount = Math.max(10, Math.min(totalBars, Math.round((frame / 100) * totalBars)));
    const slice = candles.slice(0, visibleCount);
    const stSlice = st.slice(0, visibleCount);

    const prices = candles.flatMap((c) => [c.high, c.low]);
    const stVals = st.map((s) => s.value).filter((v): v is number => v !== null);
    const minP = Math.min(...prices, ...stVals) * 0.992;
    const maxP = Math.max(...prices, ...stVals) * 1.008;
    const W = 720;
    const H = 310;
    const padX = 28;
    const padY = 24;
    const xOf = (i: number) => padX + (i / Math.max(1, totalBars - 1)) * (W - padX * 2);
    const yOf = (p: number) => padY + ((maxP - p) / Math.max(1, maxP - minP)) * (H - padY * 2);

    const showBasic = stage === 2 || stage === 3;
    const showFinal = stage >= 3;
    const showSignals = stage >= 5;
    const lastIdx = slice.length - 1;
    const lastCandle = slice[lastIdx];
    const lastSt = stSlice[lastIdx];
    const flipCount = stSlice.filter((s) => s.signal !== null).length;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono">
          <span>RELIANCE · Animated Daily Playback · Supertrend({stPeriod}, {stMult})</span>
          <span>
            Bar {visibleCount}/{totalBars} · Flips: {flipCount} · Trend:{' '}
            <strong className={lastSt?.direction === 1 ? 'text-emerald-500' : 'text-rose-500'}>
              {lastSt?.direction === 1 ? 'BULLISH (+1)' : 'BEARISH (-1)'}
            </strong>
          </span>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          {[0.2, 0.4, 0.6, 0.8].map((frac) => {
            const p = minP + frac * (maxP - minP);
            const y = yOf(p);
            return (
              <g key={frac}>
                <line x1={padX} y1={y} x2={W - padX} y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeDasharray="3 4" />
                <text x={W - padX + 4} y={y + 3} fontSize="9" className="fill-slate-400 font-mono">
                  {Math.round(p)}
                </text>
              </g>
            );
          })}

          {showBasic && (
            <>
              <polyline
                fill="none"
                stroke="#94A3B8"
                strokeWidth="1"
                strokeDasharray="4 4"
                points={stSlice
                  .map((s, i) => (s.basicUpper ? `${xOf(i)},${yOf(s.basicUpper)}` : ''))
                  .filter(Boolean)
                  .join(' ')}
              />
              <polyline
                fill="none"
                stroke="#94A3B8"
                strokeWidth="1"
                strokeDasharray="4 4"
                points={stSlice
                  .map((s, i) => (s.basicLower ? `${xOf(i)},${yOf(s.basicLower)}` : ''))
                  .filter(Boolean)
                  .join(' ')}
              />
            </>
          )}

          {slice.map((c, i) => {
            const x = xOf(i);
            const up = c.close >= c.open;
            const yTop = yOf(Math.max(c.open, c.close));
            const yBot = yOf(Math.min(c.open, c.close));
            return (
              <g key={c.time}>
                <line x1={x} y1={yOf(c.high)} x2={x} y2={yOf(c.low)} stroke={up ? '#10B981' : '#EF4444'} strokeWidth="1.2" />
                <rect x={x - 3} y={yTop} width="6" height={Math.max(2, yBot - yTop)} fill={up ? '#10B981' : '#EF4444'} rx="1" />
              </g>
            );
          })}

          {showFinal &&
            stSlice.map((s, i) => {
              if (i === 0 || !s.value || !stSlice[i - 1].value) return null;
              if (s.direction !== stSlice[i - 1].direction) return null;
              return (
                <line
                  key={`st-${i}`}
                  x1={xOf(i - 1)}
                  y1={yOf(stSlice[i - 1].value!)}
                  x2={xOf(i)}
                  y2={yOf(s.value)}
                  stroke={s.direction === 1 ? '#10B981' : '#EF4444'}
                  strokeWidth="2.4"
                />
              );
            })}

          {showSignals &&
            stSlice.map((s, i) => {
              if (!s.signal) return null;
              const cx = xOf(i);
              const cy = s.signal === 'BUY' ? yOf(slice[i].low) + 14 : yOf(slice[i].high) - 14;
              return (
                <g key={`sig-${i}`}>
                  <circle cx={cx} cy={cy} r="5" fill={s.signal === 'BUY' ? '#10B981' : '#EF4444'} />
                  <text
                    x={cx}
                    y={s.signal === 'BUY' ? cy + 14 : cy - 8}
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="700"
                    fill={s.signal === 'BUY' ? '#10B981' : '#EF4444'}
                  >
                    {s.signal}
                  </text>
                </g>
              );
            })}

          {/* Animated active playhead line */}
          {lastCandle && (
            <line
              x1={xOf(lastIdx)}
              y1={padY}
              x2={xOf(lastIdx)}
              y2={H - padY}
              stroke="#3B82F6"
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.7"
            />
          )}
        </svg>

        {lastCandle && lastSt && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Close Price</div>
              <div className="mt-0.5 font-semibold">{formatINR(lastCandle.close)}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">ATR({stPeriod})</div>
              <div className="mt-0.5 font-semibold">₹{lastSt.atr?.toFixed(2) ?? '--'}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Active Supertrend</div>
              <div className="mt-0.5 font-semibold">{lastSt.value ? formatINR(lastSt.value) : '--'}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] text-slate-500">Stop Distance</div>
              <div className="mt-0.5 font-semibold">
                {lastSt.value ? `${((Math.abs(lastCandle.close - lastSt.value) / lastCandle.close) * 100).toFixed(2)}%` : '--'}
              </div>
            </div>
          </div>
        )}

        {(mode === 'explore' || stage >= 8) && (
          <div className="p-3.5 rounded-lg border border-blue-500/30 bg-blue-500/5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <div className="flex justify-between font-medium mb-1">
                <span>ATR Period</span>
                <span className="font-mono">{stPeriod} bars</span>
              </div>
              <input type="range" min={5} max={20} step={1} value={stPeriod} onChange={(e) => setStPeriod(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>
            <div>
              <div className="flex justify-between font-medium mb-1">
                <span>ATR Multiplier (m)</span>
                <span className="font-mono">{stMult.toFixed(1)}×</span>
              </div>
              <input type="range" min={1.5} max={5} step={0.5} value={stMult} onChange={(e) => setStMult(Number(e.target.value))} className="w-full accent-blue-600" />
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2. ANIMATED EXCHANGE & DEMAT PACKET FLOW ARCHITECTURE (Ch 01 — Investment Foundation)
  if (visualType === 'exchange_flow') {
    const activeNode = Math.min(4, Math.floor((frame / 100) * 5));
    const packetX = 56 + (frame / 100) * (640 - 112);
    const nodes = [
      { label: 'Retail Investor', sub: 'Places Order', x: 56 },
      { label: 'SEBI Broker', sub: 'Risk & Margin', x: 188 },
      { label: 'NSE / BSE Engine', sub: 'Price-Time Match', x: 320 },
      { label: 'Clearing Corp', sub: 'NCL Guarantee', x: 452 },
      { label: 'CDSL / NSDL', sub: 'T+1 Demat Locker', x: 584 },
    ];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
          <span>Animated Order Lifecycle · SEBI Regulated T+1 Settlement Pipeline</span>
          <span>Hop {activeNode + 1}/5</span>
        </div>

        {/* Animated SVG Data Rail with Moving Packet */}
        <svg viewBox="0 0 640 104" className="w-full h-28 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <line x1="56" y1="44" x2="584" y2="44" stroke="currentColor" className="text-slate-300 dark:text-slate-700" strokeWidth="3" strokeDasharray="6 6" />
          <line x1="56" y1="44" x2={packetX} y2="44" stroke="#3B82F6" strokeWidth="3.5" />
          {/* Animated Order Packet */}
          <circle cx={packetX} cy="44" r="9" fill="#3B82F6" opacity="0.22" />
          <circle cx={packetX} cy="44" r="4.5" fill="#60A5FA" />
          {nodes.map((n, i) => {
            const lit = i <= activeNode;
            const current = i === activeNode;
            return (
              <g key={n.label}>
                <circle
                  cx={n.x}
                  cy="44"
                  r={current ? 14 : 11}
                  fill={current ? '#2563EB' : lit ? '#10B981' : '#334155'}
                  stroke={current ? '#93C5FD' : 'transparent'}
                  strokeWidth="3"
                />
                <text x={n.x} y="48" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF" className="font-mono">
                  0{i + 1}
                </text>
                <text x={n.x} y="76" textAnchor="middle" fontSize="10" fontWeight="600" className="fill-slate-700 dark:fill-slate-200">
                  {n.label}
                </text>
                <text x={n.x} y="90" textAnchor="middle" fontSize="8.5" className="fill-slate-400 font-mono">
                  {n.sub}
                </text>
              </g>
            );
          })}
        </svg>

        <motion.div
          key={activeNode}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 rounded-lg bg-blue-600/5 dark:bg-blue-500/10 border border-blue-500/30 text-xs text-slate-700 dark:text-slate-200"
        >
          <strong className="text-blue-700 dark:text-blue-300">Stage 0{activeNode + 1} · {nodes[activeNode].label}:</strong>{' '}
          {activeNode === 0 && 'You enter BUY 10 RELIANCE @ Limit ₹1,340 inside your SEBI-registered broker terminal.'}
          {activeNode === 1 && 'Broker RMS checks available virtual/cash margin, assigns a unique order ID, and routes via leased line to NSE.'}
          {activeNode === 2 && 'NSE NEAT matching engine pairs your Bid against the best Ask using strict Price-Time priority in microseconds.'}
          {activeNode === 3 && 'NSE Clearing Limited (NCL) acts as central counterparty, eliminating default risk between buyer and seller.'}
          {activeNode === 4 && 'Shares settle electronically into your CDSL/NSDL Demat locker on T+1 morning — safely segregated from the broker.'}
        </motion.div>
      </div>
    );
  }

  // 3. ANIMATED LIVE ORDER BOOK & DEPTH MATCHING SIMULATOR (Ch 02)
  if (visualType === 'order_book') {
    const pulse = Math.sin((frame / 100) * Math.PI * 4);
    const bids = [
      { price: 1312.2, qty: Math.round(840 + pulse * 180) + (orderBookAction === 'LIMIT_BUY' ? 10 : 0) },
      { price: 1312.0, qty: Math.round(1420 - pulse * 210) },
      { price: 1311.85, qty: Math.round(2150 + pulse * 140) },
      { price: 1311.5, qty: 3200 },
    ];
    const asks = [
      { price: 1312.45, qty: Math.max(120, Math.round(620 - pulse * 150) - (orderBookAction === 'MARKET_BUY' ? 100 : 0)) },
      { price: 1312.6, qty: Math.round(1180 + pulse * 190) },
      { price: 1312.85, qty: Math.round(1940 - pulse * 120) },
      { price: 1313.1, qty: 2750 },
    ];
    const maxQty = 3400;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
          <span>RELIANCE · Animated Level-2 Depth of Market</span>
          <span>
            Best Bid ₹1,312.20 · Best Ask ₹1,312.45 · Spread: <strong>₹0.25 (0.019%)</strong>
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono tabular-nums">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-[#0B1120]">
            <div className="px-3 py-2 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold flex justify-between">
              <span>BID (Buy Queue)</span>
              <span>Depth Qty</span>
            </div>
            {bids.map((b, i) => (
              <div key={b.price} className="relative px-3 py-2 flex justify-between border-t border-slate-100 dark:border-slate-800/80">
                <div
                  className="absolute inset-y-0 right-0 bg-emerald-500/15 transition-all duration-200"
                  style={{ width: `${Math.min(100, (b.qty / maxQty) * 100)}%` }}
                />
                <span className="relative text-emerald-600 dark:text-emerald-400 font-semibold">
                  {formatINR(b.price)} {i === 0 && orderBookAction === 'LIMIT_BUY' ? '← YOU' : ''}
                </span>
                <span className="relative">{b.qty.toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-[#0B1120]">
            <div className="px-3 py-2 bg-rose-500/10 text-rose-700 dark:text-rose-400 font-semibold flex justify-between">
              <span>ASK (Sell Queue)</span>
              <span>Depth Qty</span>
            </div>
            {asks.map((a, i) => (
              <div key={a.price} className="relative px-3 py-2 flex justify-between border-t border-slate-100 dark:border-slate-800/80">
                <div
                  className="absolute inset-y-0 left-0 bg-rose-500/15 transition-all duration-200"
                  style={{ width: `${Math.min(100, (a.qty / maxQty) * 100)}%` }}
                />
                <span className="relative text-rose-600 dark:text-rose-400 font-semibold">
                  {formatINR(a.price)} {i === 0 && orderBookAction === 'MARKET_BUY' ? '⚡ HIT' : ''}
                </span>
                <span className="relative">{a.qty.toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setOrderBookAction('MARKET_BUY');
              setLastExecNote('MARKET BUY swept Best Ask at ₹1,312.45 instantly (crossed ₹0.25 spread for immediate execution).');
            }}
            className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
          >
            Fire Market Buy (100 Qty)
          </button>
          <button
            onClick={() => {
              setOrderBookAction('LIMIT_BUY');
              setLastExecNote('LIMIT BUY added to Best Bid queue at ₹1,312.20 (zero spread cost — waits for an incoming market seller).');
            }}
            className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Queue Limit Buy @ ₹1,312.20
          </button>
          <button
            onClick={() => {
              setOrderBookAction('SL_ARMED');
              setLastExecNote('STOP-LOSS SELL armed at Trigger ₹1,295.00 (dormant on NSE server until LTP touches ₹1,295, then fires exit).');
            }}
            className="px-3 py-1.5 rounded-md border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-medium hover:bg-rose-500/10"
          >
            Arm Stop-Loss @ ₹1,295
          </button>
        </div>
        <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
          {lastExecNote}
        </div>
      </div>
    );
  }

  // 4. ANIMATED INVESTMENT MODULE: SIP COMPOUNDING CURVE & INFLATION EROSION (Ch 03)
  if (visualType === 'compounding') {
    const rMonthly = cagrPct / 100 / 12;
    const yearlyPoints = Array.from({ length: years + 1 }, (_, y) => {
      const m = y * 12;
      const inv = sipMonthly * m;
      const nom =
        m === 0 ? 0 : rMonthly === 0 ? inv : sipMonthly * ((Math.pow(1 + rMonthly, m) - 1) / rMonthly) * (1 + rMonthly);
      const real = nom / Math.pow(1 + inflationPct / 100, y);
      return { y, inv, nom, real };
    });

    const animYear = Math.max(1, Math.min(years, Math.round((frame / 100) * years)));
    const visiblePts = yearlyPoints.slice(0, animYear + 1);
    const cur = visiblePts[visiblePts.length - 1] ?? yearlyPoints[yearlyPoints.length - 1];
    const maxVal = Math.max(1, yearlyPoints[yearlyPoints.length - 1].nom);

    const W = 680;
    const H = 220;
    const padX = 34;
    const padY = 22;
    const xOf = (y: number) => padX + (y / Math.max(1, years)) * (W - padX * 2);
    const yOf = (v: number) => H - padY - (v / maxVal) * (H - padY * 2);

    const nomPath = visiblePts.map((p) => `${xOf(p.y)},${yOf(p.nom)}`).join(' ');
    const realPath = visiblePts.map((p) => `${xOf(p.y)},${yOf(p.real)}`).join(' ');
    const invPath = visiblePts.map((p) => `${xOf(p.y)},${yOf(p.inv)}`).join(' ');
    const nomArea = `${xOf(0)},${yOf(0)} ${nomPath} ${xOf(cur.y)},${yOf(0)}`;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap justify-between text-xs font-mono text-slate-500">
          <span>Investment Module · Animated SIP Exponential Compounding Curve</span>
          <span>
            Year <strong>{cur.y}</strong> of {years} · Wealth Gain: <strong className="text-emerald-500">{formatINR(cur.nom - cur.inv, 0)}</strong>
          </span>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          {[0.25, 0.5, 0.75, 1].map((frac) => {
            const y = yOf(maxVal * frac);
            return (
              <line key={frac} x1={padX} y1={y} x2={W - padX} y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeDasharray="3 4" />
            );
          })}
          <polygon points={nomArea} fill="#10B981" opacity="0.12" />
          <polyline fill="none" stroke="#94A3B8" strokeWidth="2" strokeDasharray="5 4" points={invPath} />
          <polyline fill="none" stroke="#3B82F6" strokeWidth="2.2" points={realPath} />
          <polyline fill="none" stroke="#10B981" strokeWidth="3" points={nomPath} />

          {/* Glowing Active Year Markers */}
          <line x1={xOf(cur.y)} y1={padY} x2={xOf(cur.y)} y2={H - padY} stroke="#64748B" strokeDasharray="3 3" />
          <circle cx={xOf(cur.y)} cy={yOf(cur.nom)} r="5.5" fill="#10B981" />
          <circle cx={xOf(cur.y)} cy={yOf(cur.real)} r="4.5" fill="#3B82F6" />
          <circle cx={xOf(cur.y)} cy={yOf(cur.inv)} r="4" fill="#94A3B8" />
          <text x={Math.min(W - 110, xOf(cur.y) + 8)} y={Math.max(20, yOf(cur.nom) - 6)} fontSize="10" fontWeight="700" fill="#10B981" className="font-mono">
            Yr {cur.y}: {formatINR(cur.nom, 0)}
          </text>
        </svg>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono tabular-nums">
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500">Invested by Year {cur.y} (Dashed)</div>
            <div className="mt-1 text-base font-bold">{formatINR(cur.inv, 0)}</div>
          </div>
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
            <div className="text-[11px] text-emerald-700 dark:text-emerald-400">Nominal Corpus (Emerald)</div>
            <div className="mt-1 text-base font-bold text-emerald-700 dark:text-emerald-300">{formatINR(cur.nom, 0)}</div>
          </div>
          <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/30">
            <div className="text-[11px] text-blue-700 dark:text-blue-400">Inflation-Adjusted Real (Blue)</div>
            <div className="mt-1 text-base font-bold text-blue-700 dark:text-blue-300">{formatINR(cur.real, 0)}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <div className="flex justify-between mb-1"><span>Monthly SIP</span><span className="font-mono">{formatINR(sipMonthly, 0)}</span></div>
            <input type="range" min={1000} max={100000} step={1000} value={sipMonthly} onChange={(e) => setSipMonthly(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>CAGR</span><span className="font-mono">{cagrPct}%</span></div>
            <input type="range" min={6} max={20} step={0.5} value={cagrPct} onChange={(e) => setCagrPct(Number(e.target.value))} className="w-full accent-emerald-600" />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>Horizon</span><span className="font-mono">{years} Yrs</span></div>
            <input type="range" min={5} max={35} step={1} value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>Inflation</span><span className="font-mono">{inflationPct}%</span></div>
            <input type="range" min={3} max={9} step={0.5} value={inflationPct} onChange={(e) => setInflationPct(Number(e.target.value))} className="w-full accent-amber-500" />
          </div>
        </div>
      </div>
    );
  }

  // 4B. NEW DEDICATED INVESTMENT MODULE: FUNDAMENTAL RATIOS & INTRINSIC VALUE ANIMATOR (Ch 04)
  if (visualType === 'financial_ratios') {
    const marketPrice = Math.round(fundEps * fundPe);
    const peg = fundGrowth > 0 ? fundPe / fundGrowth : 99;
    // Animated 5-year EPS compounding projection driven by frame
    const animYr = Math.max(1, Math.min(5, Math.ceil((frame / 100) * 5)));
    const projectedBars = Array.from({ length: 5 }, (_, idx) => {
      const y = idx + 1;
      const epsY = fundEps * Math.pow(1 + fundGrowth / 100, y);
      const fairPrice = epsY * Math.min(28, Math.max(12, fundRoe * 0.95));
      return { y, epsY, fairPrice, active: y <= animYr };
    });
    const intrinsicNow = Math.round(fundEps * (8.5 + 1.4 * Math.min(20, fundGrowth)));
    const marginOfSafetyPct = ((intrinsicNow - marketPrice) / Math.max(1, intrinsicNow)) * 100;
    const qualityScore = Math.min(
      100,
      Math.round(
        (fundRoe >= 18 ? 35 : fundRoe * 1.6) +
          (fundDebtEq <= 0.5 ? 25 : Math.max(0, 25 - fundDebtEq * 15)) +
          (peg <= 1.2 ? 25 : Math.max(5, 25 - (peg - 1.2) * 10)) +
          (fundGrowth >= 12 ? 15 : fundGrowth)
      )
    );

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap justify-between text-xs font-mono text-slate-500">
          <span>Fundamental Investing Lab · Animated 5-Year Earnings &amp; Valuation Engine</span>
          <span>
            Quality Score: <strong className={qualityScore >= 70 ? 'text-emerald-500' : 'text-amber-500'}>{qualityScore}/100</strong> · PEG {peg.toFixed(2)}
          </span>
        </div>

        {/* Animated 5-Year EPS Growth & Valuation Bars */}
        <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="grid grid-cols-5 gap-3 items-end h-36 pt-4">
            {projectedBars.map((b) => {
              const maxFair = projectedBars[4].fairPrice;
              const hPct = Math.max(15, (b.fairPrice / Math.max(1, maxFair)) * 100);
              return (
                <div key={b.y} className="flex flex-col items-center justify-end h-full gap-1">
                  <div className="text-[10px] font-mono text-slate-500">
                    {b.active ? `₹${Math.round(b.epsY)}` : '—'}
                  </div>
                  <div className="w-full max-w-[54px] h-full flex items-end">
                    <motion.div
                      animate={{ height: b.active ? `${hPct}%` : '8%', opacity: b.active ? 1 : 0.25 }}
                      transition={{ duration: 0.3 }}
                      className={`w-full rounded-t-md ${b.y === animYr ? 'bg-blue-600' : 'bg-emerald-500/80'}`}
                    />
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">FY+{b.y}</div>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono tabular-nums pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <span className="text-slate-500 block text-[10px]">Market Price (EPS × P/E)</span>
              <strong>{formatINR(marketPrice, 0)}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">Graham Intrinsic Est.</span>
              <strong className="text-blue-600 dark:text-blue-400">{formatINR(intrinsicNow, 0)}</strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">Margin of Safety</span>
              <strong className={marginOfSafetyPct >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                {marginOfSafetyPct >= 0 ? '+' : ''}{marginOfSafetyPct.toFixed(1)}%
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block text-[10px]">FY+{animYr} Projected EPS</span>
              <strong>₹{projectedBars[animYr - 1].epsY.toFixed(1)}</strong>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <div>
            <div className="flex justify-between mb-1"><span>Current EPS</span><span className="font-mono">₹{fundEps}</span></div>
            <input type="range" min={20} max={200} step={5} value={fundEps} onChange={(e) => setFundEps(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>P/E Multiple</span><span className="font-mono">{fundPe}×</span></div>
            <input type="range" min={8} max={60} step={1} value={fundPe} onChange={(e) => setFundPe(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>EPS Growth</span><span className="font-mono">{fundGrowth}%</span></div>
            <input type="range" min={4} max={30} step={1} value={fundGrowth} onChange={(e) => setFundGrowth(Number(e.target.value))} className="w-full accent-emerald-600" />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>ROE</span><span className="font-mono">{fundRoe}%</span></div>
            <input type="range" min={6} max={40} step={1} value={fundRoe} onChange={(e) => setFundRoe(Number(e.target.value))} className="w-full accent-emerald-600" />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>Debt / Equity</span><span className="font-mono">{fundDebtEq.toFixed(2)}</span></div>
            <input type="range" min={0} max={2} step={0.05} value={fundDebtEq} onChange={(e) => setFundDebtEq(Number(e.target.value))} className="w-full accent-amber-500" />
          </div>
        </div>
      </div>
    );
  }

  // 4C. NEW DEDICATED INTRADAY TRADING MODULE: ANIMATED 09:15–15:15 IST ORB + VWAP + SL SESSION (Ch 09)
  if (visualType === 'intraday_vwap') {
    const series = intradayScenario === 'BULL_ORB' ? INTRADAY_BULL_ORB : INTRADAY_BEAR_VWAP;
    const visibleCount = Math.max(2, Math.min(series.length, Math.round((frame / 100) * series.length)));
    const slice = series.slice(0, visibleCount);

    // Compute exact running intraday VWAP
    let cumPV = 0;
    let cumV = 0;
    const vwapArr = series.map((c) => {
      const tp = (c.h + c.l + c.c) / 3;
      cumPV += tp * c.v;
      cumV += c.v;
      return cumPV / cumV;
    });

    const orbHigh = Math.max(series[0].h, series[1].h);
    const orbLow = Math.min(series[0].l, series[1].l);
    const entryBarIdx = 3; // 10:00 IST breakout candle
    const entryPrice = intradayScenario === 'BULL_ORB' ? orbHigh + 1 : orbLow - 1;
    const stopPrice = intradayScenario === 'BULL_ORB' ? orbLow : orbHigh;
    const targetPrice = intradayScenario === 'BULL_ORB' ? entryPrice + (entryPrice - stopPrice) * 2.2 : entryPrice - (stopPrice - entryPrice) * 2.2;

    const lastBar = slice[slice.length - 1];
    const inTrade = visibleCount > entryBarIdx;
    const signedMove = intradayScenario === 'BULL_ORB' ? lastBar.c - entryPrice : entryPrice - lastBar.c;
    const runningPnl = inTrade ? signedMove * intradayQty : 0;
    const riskAmount = Math.abs(entryPrice - stopPrice) * intradayQty;

    const allP = series.flatMap((c) => [c.h, c.l]).concat([stopPrice, targetPrice]);
    const minP = Math.min(...allP) - 3;
    const maxP = Math.max(...allP) + 3;
    const W = 720;
    const H = 260;
    const padX = 32;
    const padY = 20;
    const xOf = (i: number) => padX + (i / (series.length - 1)) * (W - padX * 2);
    const yOf = (p: number) => padY + ((maxP - p) / Math.max(1, maxP - minP)) * (H - padY * 2);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setIntradayScenario('BULL_ORB')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border ${
                intradayScenario === 'BULL_ORB'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Bullish ORB + VWAP Long
            </button>
            <button
              onClick={() => setIntradayScenario('BEAR_VWAP')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border ${
                intradayScenario === 'BEAR_VWAP'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              Bearish VWAP Breakdown Short
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input type="checkbox" checked={showOrbZone} onChange={(e) => setShowOrbZone(e.target.checked)} className="accent-blue-600" />
              ORB Box
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input type="checkbox" checked={showVwapLine} onChange={(e) => setShowVwapLine(e.target.checked)} className="accent-amber-500" />
              VWAP
            </label>
            <label className="inline-flex items-center gap-1 cursor-pointer">
              <input type="checkbox" checked={showSlTarget} onChange={(e) => setShowSlTarget(e.target.checked)} className="accent-emerald-600" />
              SL / Target
            </label>
          </div>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-64 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          {/* Opening Range 09:15–09:30 Shaded Zone */}
          {showOrbZone && (
            <rect
              x={padX}
              y={yOf(orbHigh)}
              width={W - padX * 2}
              height={Math.max(4, yOf(orbLow) - yOf(orbHigh))}
              fill="#3B82F6"
              opacity="0.09"
            />
          )}

          {/* SL & Target Horizontal Lines */}
          {showSlTarget && inTrade && (
            <>
              <line x1={xOf(entryBarIdx)} y1={yOf(stopPrice)} x2={W - padX} y2={yOf(stopPrice)} stroke="#EF4444" strokeWidth="1.5" strokeDasharray="5 4" />
              <text x={W - padX - 88} y={yOf(stopPrice) - 4} fontSize="9" fill="#EF4444" className="font-mono font-bold">
                STOP LOSS ₹{stopPrice}
              </text>
              <line x1={xOf(entryBarIdx)} y1={yOf(targetPrice)} x2={W - padX} y2={yOf(targetPrice)} stroke="#10B981" strokeWidth="1.5" strokeDasharray="5 4" />
              <text x={W - padX - 96} y={yOf(targetPrice) - 4} fontSize="9" fill="#10B981" className="font-mono font-bold">
                TARGET 2.2R ₹{targetPrice.toFixed(0)}
              </text>
            </>
          )}

          {/* Intraday Candlesticks */}
          {slice.map((c, i) => {
            const x = xOf(i);
            const up = c.c >= c.o;
            const yTop = yOf(Math.max(c.o, c.c));
            const yBot = yOf(Math.min(c.o, c.c));
            return (
              <g key={c.t}>
                <line x1={x} y1={yOf(c.h)} x2={x} y2={yOf(c.l)} stroke={up ? '#10B981' : '#EF4444'} strokeWidth="2" />
                <rect x={x - 7} y={yTop} width="14" height={Math.max(3, yBot - yTop)} fill={up ? '#10B981' : '#EF4444'} rx="1.5" />
                {i % 3 === 0 && (
                  <text x={x} y={H - 4} textAnchor="middle" fontSize="9" className="fill-slate-400 font-mono">
                    {c.t}
                  </text>
                )}
              </g>
            );
          })}

          {/* Animated Running VWAP Curve */}
          {showVwapLine && (
            <polyline
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2.4"
              points={slice.map((_, i) => `${xOf(i)},${yOf(vwapArr[i])}`).join(' ')}
            />
          )}

          {/* Entry Signal Marker */}
          {inTrade && (
            <g>
              <circle cx={xOf(entryBarIdx)} cy={yOf(entryPrice)} r="6" fill={intradayScenario === 'BULL_ORB' ? '#10B981' : '#EF4444'} />
              <text
                x={xOf(entryBarIdx)}
                y={yOf(entryPrice) - 10}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="700"
                fill={intradayScenario === 'BULL_ORB' ? '#10B981' : '#EF4444'}
                className="font-mono"
              >
                {intradayScenario === 'BULL_ORB' ? 'BUY BREAKOUT' : 'SHORT VWAP'}
              </text>
            </g>
          )}

          {/* 15:15 MIS Square-Off Pin */}
          {visibleCount === series.length && (
            <text x={xOf(series.length - 1) - 54} y={yOf(lastBar.c) - 10} fontSize="9" fontWeight="700" fill="#3B82F6" className="font-mono">
              15:15 MIS EXIT
            </text>
          )}
        </svg>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-sans text-slate-500">NSE Clock / LTP</div>
            <div className="mt-0.5 font-semibold">{lastBar.t} IST · {formatINR(lastBar.c)}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-sans text-slate-500">Live Session VWAP</div>
            <div className="mt-0.5 font-semibold text-amber-500">{formatINR(vwapArr[slice.length - 1])}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-sans text-slate-500">Defined Stop Risk ({intradayQty} sh)</div>
            <div className="mt-0.5 font-semibold text-rose-500">-{formatINR(riskAmount, 0)}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-sans text-slate-500">Live Intraday MTM P&amp;L</div>
            <div className={`mt-0.5 font-bold ${runningPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {inTrade ? `${runningPnl >= 0 ? '+' : ''}${formatINR(runningPnl, 0)}` : 'Waiting for ORB...'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <span className="text-slate-500 whitespace-nowrap">Position Size:</span>
          <input type="range" min={10} max={200} step={10} value={intradayQty} onChange={(e) => setIntradayQty(Number(e.target.value))} className="flex-1 accent-blue-600" />
          <span className="font-mono font-semibold">{intradayQty} shares (MIS)</span>
        </div>
      </div>
    );
  }

  // 5. ANIMATED 10 CANDLESTICK PATTERNS STAGE (Ch 05 & Ch 06)
  if (visualType === 'candlestick_patterns') {
    const active = CANDLE_PATTERNS[selectedPatternIdx] ?? CANDLE_PATTERNS[0];
    const showN = Math.max(1, Math.ceil((frame / 100) * active.candles.length));
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {CANDLE_PATTERNS.map((p, idx) => (
            <button
              key={p.name}
              onClick={() => setSelectedPatternIdx(idx)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                idx === selectedPatternIdx
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>

        <svg viewBox="0 0 420 200" className="w-full h-56 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          {[40, 80, 120, 160].map((y) => (
            <line key={y} x1="20" y1={y} x2="400" y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeDasharray="3 4" />
          ))}
          {active.candles.slice(0, showN).map((c, i) => {
            const cx = 90 + i * 78;
            const yOf = (v: number) => 185 - v * 1.8;
            const up = c.c >= c.o;
            const top = yOf(Math.max(c.o, c.c));
            const bot = yOf(Math.min(c.o, c.c));
            return (
              <g key={i}>
                <line x1={cx} y1={yOf(c.h)} x2={cx} y2={yOf(c.l)} stroke={up ? '#10B981' : '#EF4444'} strokeWidth="2.5" />
                <rect x={cx - 16} y={top} width="32" height={Math.max(3, bot - top)} fill={up ? '#10B981' : '#EF4444'} rx="2" />
                <text x={cx} y="194" textAnchor="middle" fontSize="10" className="fill-slate-400 font-mono">
                  Bar {i + 1}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-xs">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {active.name} ({active.bias}):{' '}
          </span>
          <span className="text-slate-600 dark:text-slate-300">{active.rule}</span>
        </div>
      </div>
    );
  }

  // 6. CHART PATTERNS ANIMATED GEOMETRY STAGE (Ch 07)
  if (visualType === 'chart_patterns') {
    const pat = CHART_PATTERNS[selectedChartPatternIdx] ?? CHART_PATTERNS[0];
    const ptsCount = Math.max(2, Math.ceil((frame / 100) * pat.points.length));
    const visiblePts = pat.points.slice(0, ptsCount);
    const W = 500;
    const H = 200;
    const xOf = (i: number) => 36 + (i / (pat.points.length - 1)) * (W - 72);
    const yOf = (v: number) => H - 20 - v * 1.7;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {CHART_PATTERNS.map((p, idx) => (
            <button
              key={p.name}
              onClick={() => setSelectedChartPatternIdx(idx)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                idx === selectedChartPatternIdx
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <line x1="25" y1={yOf(pat.neckline)} x2={W - 25} y2={yOf(pat.neckline)} stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="5 5" />
          <text x={W - 115} y={yOf(pat.neckline) - 6} fontSize="10" fill="#F59E0B" className="font-mono">
            Neckline / Trigger
          </text>
          <polyline
            fill="none"
            stroke="#3B82F6"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={visiblePts.map((v, i) => `${xOf(i)},${yOf(v)}`).join(' ')}
          />
          {visiblePts.map((v, i) => (
            <circle key={i} cx={xOf(i)} cy={yOf(v)} r={i === visiblePts.length - 1 ? 5.5 : 4} fill={i === visiblePts.length - 1 ? '#10B981' : '#3B82F6'} />
          ))}
        </svg>
        <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
          <strong className="text-slate-900 dark:text-slate-100">{pat.name} ({pat.type}):</strong> {pat.note}
        </div>
      </div>
    );
  }

  // 7. ANIMATED OPTIONS GREEKS & THETA TIME-DECAY CURVE LAB (Ch 12)
  if (visualType === 'greeks_lab') {
    const strike = 24700;
    // When autoSweepGreeks is active, animate Days-to-Expiry countdown from 30d -> 1d using frame!
    const effectiveDays = autoSweepGreeks ? Math.max(1, Math.round(30 - (frame / 100) * 29)) : gDays;
    const ce = blackScholes(gSpot, strike, effectiveDays / 365, 0.068, gIv / 100, 'CE');
    const pe = blackScholes(gSpot, strike, effectiveDays / 365, 0.068, gIv / 100, 'PE');

    // Plot 30-day non-linear Theta time-value decay curve
    const decayPts = Array.from({ length: 30 }, (_, idx) => {
      const d = 30 - idx;
      const val = blackScholes(gSpot, strike, d / 365, 0.068, gIv / 100, 'CE');
      return { d, timeVal: val.timeValue, total: val.price };
    });
    const maxTimeVal = Math.max(10, decayPts[0].timeVal);
    const W = 540;
    const H = 130;
    const xOf = (d: number) => 28 + ((30 - d) / 29) * (W - 56);
    const yOf = (v: number) => H - 20 - (v / maxTimeVal) * (H - 36);
    const totalPrem = Math.max(1, ce.price);
    const intrPct = Math.min(100, (ce.intrinsicValue / totalPrem) * 100);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
          <span>Options Greeks Animator · NIFTY 24,700 CE/PE · {effectiveDays}D to Expiry</span>
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-blue-600 dark:text-blue-400">
            <input
              type="checkbox"
              checked={autoSweepGreeks}
              onChange={(e) => setAutoSweepGreeks(e.target.checked)}
              className="accent-blue-600"
            />
            Animate 30d → Expiry Theta Decay
          </label>
        </div>

        {/* Non-Linear Theta Decay Curve */}
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-36 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <polyline
            fill="none"
            stroke="#F43F5E"
            strokeWidth="2.5"
            points={decayPts.map((p) => `${xOf(p.d)},${yOf(p.timeVal)}`).join(' ')}
          />
          <circle cx={xOf(effectiveDays)} cy={yOf(ce.timeValue)} r="5.5" fill="#F43F5E" />
          <line x1={xOf(effectiveDays)} y1="14" x2={xOf(effectiveDays)} y2={H - 18} stroke="#F43F5E" strokeDasharray="3 3" opacity="0.6" />
          <text x={Math.min(W - 150, xOf(effectiveDays) + 8)} y={Math.max(22, yOf(ce.timeValue) - 6)} fontSize="9.5" fontWeight="700" fill="#F43F5E" className="font-mono">
            {effectiveDays}d left · Time Val ₹{ce.timeValue.toFixed(1)}
          </text>
          <text x="28" y={H - 5} fontSize="8.5" className="fill-slate-400 font-mono">30 Days Left</text>
          <text x={W - 76} y={H - 5} fontSize="8.5" className="fill-slate-400 font-mono">Expiry (0d)</text>
        </svg>

        {/* Intrinsic vs Time Value Decomposition Bar */}
        <div className="space-y-1 text-xs">
          <div className="flex justify-between font-mono text-[11px]">
            <span className="text-emerald-600 dark:text-emerald-400">Intrinsic Value: ₹{ce.intrinsicValue.toFixed(1)}</span>
            <span className="text-rose-500">Time Value (Theta Risk): ₹{ce.timeValue.toFixed(1)}</span>
          </div>
          <div className="h-2.5 rounded-full overflow-hidden flex bg-rose-500/30">
            <div className="bg-emerald-500 transition-all duration-200" style={{ width: `${intrPct}%` }} />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono tabular-nums text-xs">
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500">Call Premium</div>
            <div className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">₹{ce.price}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500">Delta (Δ)</div>
            <div className="mt-0.5 text-sm font-bold">CE {ce.delta.toFixed(2)}</div>
            <div className="text-[10px] text-slate-500">PE {pe.delta.toFixed(2)}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500">Gamma (Γ)</div>
            <div className="mt-0.5 text-sm font-bold">{ce.gamma.toFixed(5)}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500">Theta (Θ/day)</div>
            <div className="mt-0.5 text-sm font-bold text-rose-500">₹{ce.theta.toFixed(2)}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500">Vega (+1% IV)</div>
            <div className="mt-0.5 text-sm font-bold text-blue-500">₹{ce.vega.toFixed(2)}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <div className="flex justify-between mb-1"><span>NIFTY Spot</span><span className="font-mono">{gSpot}</span></div>
            <input type="range" min={23800} max={25600} step={25} value={gSpot} onChange={(e) => setGSpot(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>Manual Days to Expiry</span><span className="font-mono">{effectiveDays} d</span></div>
            <input
              type="range"
              min={1}
              max={45}
              step={1}
              value={effectiveDays}
              onChange={(e) => {
                setAutoSweepGreeks(false);
                setGDays(Number(e.target.value));
              }}
              className="w-full accent-rose-500"
            />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>Implied Volatility (IV)</span><span className="font-mono">{gIv}%</span></div>
            <input type="range" min={8} max={40} step={1} value={gIv} onChange={(e) => setGIv(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>
        </div>
      </div>
    );
  }

  // 8. ANIMATED OPTIONS STRATEGY PAYOFF STUDIO WITH SPOT CURSOR SWEEP (Ch 10 & Ch 11)
  if (visualType === 'option_payoff') {
    const preset = OPTION_PRESETS[optionPreset];
    const evalRes = evaluateOptionsStrategy(
      preset.legs.map((l) => ({ ...l, expiryDays: payoffDte })),
      24700,
      payoffDte
    );
    const pts = evalRes.points;
    const cursorIdx = Math.min(pts.length - 1, Math.max(0, Math.round((frame / 100) * (pts.length - 1))));
    const activePt = pts[cursorIdx] ?? pts[0];

    const minY = Math.min(...pts.map((p) => Math.min(p.expiryPnl, p.t0Pnl)), -6000);
    const maxY = Math.max(...pts.map((p) => Math.max(p.expiryPnl, p.t0Pnl)), 6000);
    const W = 620;
    const H = 220;
    const xOf = (i: number) => 30 + (i / Math.max(1, pts.length - 1)) * (W - 60);
    const yOf = (v: number) => 18 + ((maxY - v) / Math.max(1, maxY - minY)) * (H - 36);
    const zeroY = yOf(0);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(OPTION_PRESETS) as OptionPresetId[]).map((id) => (
            <button
              key={id}
              onClick={() => setOptionPreset(id)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                optionPreset === id
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-slate-600 dark:text-slate-300'
              }`}
            >
              {OPTION_PRESETS[id].label}
            </button>
          ))}
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          {/* Zero Profit/Loss Axis */}
          <line x1="20" y1={zeroY} x2={W - 20} y2={zeroY} stroke="#64748B" strokeDasharray="4 4" />
          {/* T+0 Curved Black-Scholes Value */}
          <polyline
            fill="none"
            stroke="#3B82F6"
            strokeWidth="2"
            strokeDasharray="4 4"
            points={pts.map((p, i) => `${xOf(i)},${yOf(p.t0Pnl)}`).join(' ')}
          />
          {/* Solid Expiry Payoff Hockey Stick */}
          <polyline
            fill="none"
            stroke="#10B981"
            strokeWidth="2.8"
            points={pts.map((p, i) => `${xOf(i)},${yOf(p.expiryPnl)}`).join(' ')}
          />

          {/* Animated Spot Sweep Cursor */}
          <line x1={xOf(cursorIdx)} y1="14" x2={xOf(cursorIdx)} y2={H - 14} stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx={xOf(cursorIdx)} cy={yOf(activePt.expiryPnl)} r="5.5" fill={activePt.expiryPnl >= 0 ? '#10B981' : '#EF4444'} />
          <circle cx={xOf(cursorIdx)} cy={yOf(activePt.t0Pnl)} r="4" fill="#3B82F6" />
          <text
            x={Math.min(W - 145, Math.max(32, xOf(cursorIdx) + 8))}
            y={Math.max(24, yOf(activePt.expiryPnl) - 8)}
            fontSize="10"
            fontWeight="700"
            fill={activePt.expiryPnl >= 0 ? '#10B981' : '#EF4444'}
            className="font-mono"
          >
            Spot {activePt.spot}: {activePt.expiryPnl >= 0 ? '+' : ''}{formatINR(activePt.expiryPnl, 0)}
          </text>
        </svg>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-sans text-slate-500">Animated Spot</div>
            <div className="mt-0.5 font-bold text-amber-500">{activePt.spot.toLocaleString('en-IN')}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-sans text-slate-500">Expiry P&amp;L / T+0 P&amp;L</div>
            <div className={`mt-0.5 font-bold ${activePt.expiryPnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {formatINR(activePt.expiryPnl, 0)} / {formatINR(activePt.t0Pnl, 0)}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-sans text-slate-500">Max Profit</div>
            <div className="mt-0.5 font-bold text-emerald-500">
              {evalRes.maxProfit === 'UNLIMITED' ? 'UNLIMITED' : formatINR(evalRes.maxProfit, 0)}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-sans text-slate-500">Max Loss</div>
            <div className="mt-0.5 font-bold text-rose-500">
              {evalRes.maxLoss === 'UNLIMITED' ? 'UNLIMITED' : formatINR(evalRes.maxLoss, 0)}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <span className="text-slate-600 dark:text-slate-300">{preset.summary}</span>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-slate-500">T+0 Days Left:</span>
            <input type="range" min={1} max={30} value={payoffDte} onChange={(e) => setPayoffDte(Number(e.target.value))} className="w-28 accent-blue-600" />
            <span className="font-mono font-semibold">{payoffDte}d</span>
          </div>
        </div>
      </div>
    );
  }

  // 9. ANIMATED QUANT EXPECTANCY & 30-TRADE MONTE CARLO EQUITY CURVE (Ch 13 & Ch 14)
  if (visualType === 'quant_distribution') {
    const riskPerTrade = quantRiskPerTrade;
    const pWin = quantPWin;
    const expectancy = pWin * (riskPerTrade * rrRatio) - (1 - pWin) * riskPerTrade;
    const drawdowns = [10, 20, 30, 50, 75];
    const totalTrades = quantTotalTrades;

    const visibleTrades = Math.max(2, Math.min(totalTrades, Math.round((frame / 100) * totalTrades)));
    const visEq = equitySeries.slice(0, visibleTrades + 1);
    const minEq = Math.min(...equitySeries, 95000);
    const maxEq = Math.max(...equitySeries, 105000);
    const W = 620;
    const H = 165;
    const xOf = (i: number) => 26 + (i / totalTrades) * (W - 52);
    const yOf = (v: number) => 16 + ((maxEq - v) / Math.max(1, maxEq - minEq)) * (H - 32);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
          <span>Quant Risk Lab · Animated 30-Trade Equity Path (Trade {visibleTrades}/{totalTrades})</span>
          <button
            onClick={() => setMcSeed((s) => s + 1)}
            className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Resimulate 30 Trades
          </button>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-44 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <line x1="20" y1={yOf(100000)} x2={W - 20} y2={yOf(100000)} stroke="#64748B" strokeDasharray="4 4" />
          <polyline
            fill="none"
            stroke={visEq[visEq.length - 1] >= 100000 ? '#10B981' : '#EF4444'}
            strokeWidth="2.6"
            points={visEq.map((v, i) => `${xOf(i)},${yOf(v)}`).join(' ')}
          />
          <circle
            cx={xOf(visEq.length - 1)}
            cy={yOf(visEq[visEq.length - 1])}
            r="5"
            fill={visEq[visEq.length - 1] >= 100000 ? '#10B981' : '#EF4444'}
          />
          <text x={Math.min(W - 125, xOf(visEq.length - 1) + 8)} y={Math.max(20, yOf(visEq[visEq.length - 1]) - 6)} fontSize="10" fontWeight="700" className="fill-slate-700 dark:fill-slate-200 font-mono">
            {formatINR(visEq[visEq.length - 1], 0)}
          </text>
        </svg>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <div className="flex justify-between mb-1"><span>System Win Rate</span><span className="font-mono">{winRate}%</span></div>
            <input type="range" min={20} max={80} step={1} value={winRate} onChange={(e) => setWinRate(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>Reward-to-Risk Ratio</span><span className="font-mono">1 : {rrRatio.toFixed(1)}</span></div>
            <input type="range" min={0.5} max={4} step={0.1} value={rrRatio} onChange={(e) => setRrRatio(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>
        </div>

        <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] flex items-center justify-between font-mono tabular-nums">
          <span className="text-xs text-slate-500">Mathematical Expectancy per ₹1,000 Risk</span>
          <span className={`text-base font-bold ${expectancy >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
            {expectancy >= 0 ? '+' : ''}{formatINR(expectancy, 0)} / trade
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2 text-center font-mono tabular-nums text-[11px]">
          {drawdowns.map((dd) => {
            const req = (dd / (100 - dd)) * 100;
            return (
              <div key={dd} className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
                <div className="text-rose-500 font-semibold">-{dd}% DD</div>
                <div className="mt-0.5 text-slate-500">Needs</div>
                <div className="font-bold text-slate-900 dark:text-slate-100">+{req.toFixed(0)}%</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 9B. INTERACTIVE RSI / MACD / EMA QUANT FORMULA ANIMATOR (Ch 16)
  if (visualType === 'rsi_macd_lab') {
    const baseCandles = getHistoricalCandles('TCS', '1D', 90);
    const closes = baseCandles.map((c) => c.close);
    const emaFast = calcEMA(closes, macdFast);
    const emaSlow = calcEMA(closes, Math.max(macdFast + 4, macdSlow));
    const rsiArr = calcRSI(baseCandles, rsiPeriod);
    const macdObj = calcMACD(baseCandles, macdFast, Math.max(macdFast + 4, macdSlow), 9);

    const visibleN = Math.max(30, Math.min(baseCandles.length, Math.round((frame / 100) * baseCandles.length)));
    const slice = baseCandles.slice(0, visibleN);
    const lastIdx = visibleN - 1;
    const minP = Math.min(...slice.map((c) => c.low)) * 0.995;
    const maxP = Math.max(...slice.map((c) => c.high)) * 1.005;
    const W = 680;
    const H = 190;
    const xOf = (i: number) => 24 + (i / Math.max(1, baseCandles.length - 1)) * (W - 48);
    const yOf = (p: number) => 16 + ((maxP - p) / Math.max(1, maxP - minP)) * (H - 32);

    const curRsi = rsiArr[lastIdx];
    const curMacd = macdObj.macdLine[lastIdx];
    const curSig = macdObj.signalLine[lastIdx];
    const curHist = macdObj.histogram[lastIdx];

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap justify-between text-xs font-mono text-slate-500">
          <span>TCS · Vectorized EMA({macdFast}/{Math.max(macdFast + 4, macdSlow)}) + Wilder RSI({rsiPeriod}) + MACD</span>
          <span>Bar {visibleN}/{baseCandles.length}</span>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-48 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <polyline fill="none" stroke="#94A3B8" strokeWidth="1.5" points={slice.map((c, i) => `${xOf(i)},${yOf(c.close)}`).join(' ')} />
          <polyline
            fill="none"
            stroke="#3B82F6"
            strokeWidth="2"
            points={slice.map((_, i) => (emaFast[i] !== null ? `${xOf(i)},${yOf(emaFast[i]!)}` : '')).filter(Boolean).join(' ')}
          />
          <polyline
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2"
            points={slice.map((_, i) => (emaSlow[i] !== null ? `${xOf(i)},${yOf(emaSlow[i]!)}` : '')).filter(Boolean).join(' ')}
          />
        </svg>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums text-xs">
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-sans text-slate-500">Close / EMA({macdFast})</div>
            <div className="mt-0.5 font-semibold">{formatINR(slice[lastIdx].close)} / {emaFast[lastIdx] ? formatINR(emaFast[lastIdx]!) : '—'}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-sans text-slate-500">Wilder RSI({rsiPeriod})</div>
            <div className={`mt-0.5 font-semibold ${curRsi !== null && curRsi > 70 ? 'text-rose-500' : curRsi !== null && curRsi < 30 ? 'text-emerald-500' : ''}`}>
              {curRsi ?? 'Warm-up'}
            </div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-sans text-slate-500">MACD / Signal</div>
            <div className="mt-0.5 font-semibold">{curMacd ?? '—'} / {curSig ?? '—'}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] font-sans text-slate-500">MACD Histogram</div>
            <div className={`mt-0.5 font-semibold ${(curHist ?? 0) >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {curHist ?? '—'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <div className="flex justify-between mb-1"><span>RSI Period</span><span className="font-mono">{rsiPeriod}</span></div>
            <input type="range" min={5} max={28} step={1} value={rsiPeriod} onChange={(e) => setRsiPeriod(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>Fast EMA</span><span className="font-mono">{macdFast}</span></div>
            <input type="range" min={5} max={20} step={1} value={macdFast} onChange={(e) => setMacdFast(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>Slow EMA</span><span className="font-mono">{Math.max(macdFast + 4, macdSlow)}</span></div>
            <input type="range" min={14} max={45} step={1} value={macdSlow} onChange={(e) => setMacdSlow(Number(e.target.value))} className="w-full accent-amber-500" />
          </div>
        </div>
      </div>
    );
  }

  // 9C. FINTECH MARKET DATA PIPELINE & OMS ARCHITECTURE ANIMATION (Ch 17)
  if (visualType === 'pipeline_architecture') {
    const activeStage = Math.min(5, Math.floor((frame / 100) * 6));
    const upstreamCallsPerMin = Math.max(1, Math.round(60 / Math.max(5, cacheTtlSec)));
    const cacheHitPct = Math.min(99.9, Number((((reqPerSec * 60 - upstreamCallsPerMin) / Math.max(1, reqPerSec * 60)) * 100).toFixed(2)));
    const estP95Ms = cacheTtlSec >= 15 ? Math.round(8 + reqPerSec * 0.025) : Math.round(65 + reqPerSec * 0.14);

    const stages = [
      { id: '01', name: 'NSE-BSE MCP', role: 'Official NSE + BSE Feed', latency: '~180ms' },
      { id: '02', name: 'Ingestion Guard', role: 'Allowlist + Zod Schema', latency: '~2ms' },
      { id: '03', name: 'TTL Cache Shield', role: `${cacheTtlSec}s Snapshot Cache`, latency: '~1.5ms' },
      { id: '04', name: 'Time-Series Store', role: 'OHLCV + Order Ledger', latency: '~4ms' },
      { id: '05', name: 'OMS & Risk Engine', role: 'Balance + Indian STT', latency: '~3ms' },
      { id: '06', name: 'Client Terminal UI', role: 'IST Provenance + Charts', latency: '~6ms' },
    ];

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap justify-between text-xs font-mono text-slate-500">
          <span>FinTech System Architecture · Live Packet Flow Simulation</span>
          <span>Stage {activeStage + 1}/6 · Cache Hit {cacheHitPct}% · Est. P95 {estP95Ms}ms</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {stages.map((st, idx) => {
            const lit = idx <= activeStage;
            const current = idx === activeStage;
            return (
              <div
                key={st.id}
                className={`p-3 rounded-lg border transition-all ${
                  current
                    ? 'border-blue-500 bg-blue-500/15 ring-1 ring-blue-500/40 scale-[1.02]'
                    : lit
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] opacity-60'
                }`}
              >
                <div className="flex justify-between font-mono text-[10px] text-slate-500">
                  <span>{st.id}</span>
                  <span>{st.latency}</span>
                </div>
                <div className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">{st.name}</div>
                <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">{st.role}</div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <div className="flex justify-between mb-1"><span>Concurrent Traffic (req/sec)</span><span className="font-mono">{reqPerSec} rps</span></div>
            <input type="range" min={50} max={2000} step={50} value={reqPerSec} onChange={(e) => setReqPerSec(Number(e.target.value))} className="w-full accent-blue-600" />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>Cache TTL (seconds)</span><span className="font-mono">{cacheTtlSec}s ({upstreamCallsPerMin} upstream/min)</span></div>
            <input type="range" min={5} max={120} step={5} value={cacheTtlSec} onChange={(e) => setCacheTtlSec(Number(e.target.value))} className="w-full accent-emerald-600" />
          </div>
        </div>
      </div>
    );
  }

  // 10. ANIMATED PORTFOLIO REBALANCING & MARKET CRASH STRESS TEST (Ch 15)
  if (visualType === 'portfolio_rebalance') {
    const estCagr = (eqWeight * 12.5 + debtWeight * 7.0 + goldWeight * 9.0) / 100;
    const estMaxDd = (eqWeight * 34 + debtWeight * 3 + goldWeight * 14) / 100;
    const activeCycleIdx = Math.min(3, Math.floor((frame / 100) * 4));

    const visibleCycle = phaseCurve.slice(0, activeCycleIdx + 2);
    const minV = Math.min(...phaseCurve.flatMap((x) => [x.port, x.eqOnly])) * 0.96;
    const maxV = Math.max(...phaseCurve.flatMap((x) => [x.port, x.eqOnly])) * 1.04;
    const W = 580;
    const H = 155;
    const xOf = (i: number) => 36 + (i / 4) * (W - 72);
    const yOf = (v: number) => 16 + ((maxV - v) / Math.max(1, maxV - minV)) * (H - 34);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap justify-between text-xs font-mono text-slate-500">
          <span>Portfolio Rebalancing Animator · Crash &amp; Recovery Stress Test</span>
          <span className="text-blue-600 dark:text-blue-400 font-semibold">{PORTFOLIO_CYCLE_PHASES[activeCycleIdx].label}</span>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-40 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <polyline fill="none" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 4" points={visibleCycle.map((p, i) => `${xOf(i)},${yOf(p.eqOnly)}`).join(' ')} />
          <polyline fill="none" stroke="#10B981" strokeWidth="3" points={visibleCycle.map((p, i) => `${xOf(i)},${yOf(p.port)}`).join(' ')} />
          {visibleCycle.map((p, i) => (
            <g key={p.label}>
              <circle cx={xOf(i)} cy={yOf(p.port)} r="4.5" fill="#10B981" />
              <text x={xOf(i)} y={H - 4} textAnchor="middle" fontSize="8.5" className="fill-slate-400 font-mono">
                {i === 0 ? 'Start' : `Ph ${i}`}
              </text>
            </g>
          ))}
        </svg>

        <div className="grid grid-cols-3 gap-3 font-mono tabular-nums text-xs">
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500">Equities (NIFTY)</div>
            <div className="mt-1 text-lg font-bold text-blue-600 dark:text-blue-400">{eqWeight}%</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500">Debt / G-Sec</div>
            <div className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400">{debtWeight}%</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500">Gold Hedge</div>
            <div className="mt-1 text-lg font-bold text-amber-500">{goldWeight}%</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <div className="flex justify-between mb-1"><span>Equity Allocation</span><span className="font-mono">{eqWeight}%</span></div>
            <input
              type="range"
              min={20}
              max={90}
              step={5}
              value={eqWeight}
              onChange={(e) => {
                const nextEq = Number(e.target.value);
                setEqWeight(nextEq);
                if (nextEq + debtWeight > 100) setDebtWeight(100 - nextEq);
              }}
              className="w-full accent-blue-600"
            />
          </div>
          <div>
            <div className="flex justify-between mb-1"><span>Debt Allocation</span><span className="font-mono">{debtWeight}%</span></div>
            <input
              type="range"
              min={0}
              max={100 - eqWeight}
              step={5}
              value={debtWeight}
              onChange={(e) => setDebtWeight(Number(e.target.value))}
              className="w-full accent-emerald-600"
            />
          </div>
        </div>

        <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span>Balanced Value: <strong className="text-emerald-500">{formatINR(visibleCycle[visibleCycle.length - 1].port, 0)}</strong> (vs 100% Equity: {formatINR(visibleCycle[visibleCycle.length - 1].eqOnly, 0)})</span>
          <span className="text-amber-600 dark:text-amber-400">Est. CAGR ~{estCagr.toFixed(1)}% · Max DD ~-{estMaxDd.toFixed(1)}%</span>
        </div>
      </div>
    );
  }

  // SAFE EXPLICIT FALLBACK FOR UNRECOGNIZED VISUAL TYPES (never silently render portfolio_rebalance)
  return (
    <div
      data-testid="seekho-visual-fallback"
      className="p-5 rounded-xl border border-amber-500/35 bg-amber-500/5 text-xs space-y-2"
    >
      <div className="font-semibold text-amber-700 dark:text-amber-300">
        Interactive Visualizer Unavailable
      </div>
      <p className="text-slate-600 dark:text-slate-300">
        No registered simulation module matches visual type{' '}
        <code className="font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100">
          {String(visualType)}
        </code>
        . Switch to the Interactive Canvas or continue through the lesson steps and formulas below.
      </p>
    </div>
  );
}


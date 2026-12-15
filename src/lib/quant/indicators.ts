import { Candle } from '../../types/market.ts';

export type IndicatorCategory = 'Trend' | 'Momentum' | 'Volume' | 'Volatility';

export type IndicatorId =
  | 'sma'
  | 'ema'
  | 'supertrend'
  | 'macd'
  | 'adx'
  | 'ichimoku'
  | 'psar'
  | 'rsi'
  | 'stochastic'
  | 'cci'
  | 'roc'
  | 'williamsR'
  | 'vwap'
  | 'obv'
  | 'volumeProfile'
  | 'mfi'
  | 'adLine'
  | 'bollinger'
  | 'atr'
  | 'keltner'
  | 'donchian';

export interface IndicatorParamDef {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface IndicatorMeta {
  id: IndicatorId;
  name: string;
  shortName: string;
  category: IndicatorCategory;
  overlay: boolean; // true = plots on price chart, false = oscillator sub-pane
  formula: string;
  mathExplanation: string;
  bullishSignal: string;
  bearishSignal: string;
  trendingBehavior: string;
  sidewaysBehavior: string;
  falseSignals: string;
  limitations: string;
  combinations: string[];
  params: IndicatorParamDef[];
}

export interface TradeSignalPoint {
  index: number;
  time: string;
  price: number;
  type: 'BULLISH' | 'BEARISH';
  reason: string;
}

export const INDICATOR_CATALOG: IndicatorMeta[] = [
  {
    id: 'sma',
    name: 'Simple Moving Average (SMA)',
    shortName: 'SMA',
    category: 'Trend',
    overlay: true,
    formula: 'SMA_n(t) = (1 / n) * Σ_{i=0}^{n-1} Close(t - i)',
    mathExplanation:
      'Computes the unweighted arithmetic mean of the previous n closing prices, giving equal weight (1/n) to every bar inside the lookback window.',
    bullishSignal: 'Price closes above SMA, or faster SMA (e.g., 20) crosses above slower SMA (50/200) — Golden Cross.',
    bearishSignal: 'Price closes below SMA, or faster SMA crosses below slower SMA — Death Cross.',
    trendingBehavior: 'Acts as dynamic support in uptrends and dynamic resistance in downtrends.',
    sidewaysBehavior: 'Flattens out and gets sliced repeatedly by price, generating whipsaw crossovers.',
    falseSignals: 'Late crossover entries during sharp V-shaped reversals or narrow range consolidations.',
    limitations: 'Inherently lagging because old prices carry identical weight to the newest candle.',
    combinations: ['SMA 50 + SMA 200 (Regime Filter)', 'SMA 20 + RSI 14', 'SMA 20 + Volume Surge'],
    params: [{ key: 'period', label: 'Period (n)', min: 5, max: 200, step: 1, defaultValue: 20 }],
  },
  {
    id: 'ema',
    name: 'Exponential Moving Average (EMA)',
    shortName: 'EMA',
    category: 'Trend',
    overlay: true,
    formula: 'EMA(t) = Close(t) * k + EMA(t-1) * (1 - k),  where k = 2 / (n + 1)',
    mathExplanation:
      'Applies exponentially decaying weights using smoothing factor k = 2/(n+1), reacting significantly faster to recent price impulses than SMA.',
    bullishSignal: 'Price reclaims EMA with rising slope, or EMA 9 crosses above EMA 21.',
    bearishSignal: 'Price breaks below EMA with falling slope, or EMA 9 crosses below EMA 21.',
    trendingBehavior: 'Hugs momentum trends closely (EMA 9/20 in swing & intraday moves).',
    sidewaysBehavior: 'Frequent cross-backs cause small stop-outs unless filtered by ADX > 20.',
    falseSignals: 'Single news-spike candles can prematurely flip short EMAs.',
    limitations: 'Faster sensitivity increases noise in choppy markets.',
    combinations: ['EMA 9 + EMA 21 + VWAP', 'EMA 20 + RSI Pullback', 'EMA 50 + Supertrend'],
    params: [{ key: 'period', label: 'Period (n)', min: 5, max: 200, step: 1, defaultValue: 20 }],
  },
  {
    id: 'supertrend',
    name: 'Supertrend',
    shortName: 'Supertrend',
    category: 'Trend',
    overlay: true,
    formula: 'BasicUpper = (H+L)/2 + m·ATR(n);  BasicLower = (H+L)/2 - m·ATR(n)',
    mathExplanation:
      'Combines median price (H+L)/2 with Wilder’s Average True Range (ATR) scaled by multiplier m. Final bands ratchet monotonically (Lower Band never steps down in uptrends; Upper Band never steps up in downtrends) until price closes beyond the active trailing stop.',
    bullishSignal: 'Close crosses above Final Upper Band → trend flips Bullish (+1) and Lower Band becomes trailing stop.',
    bearishSignal: 'Close crosses below Final Lower Band → trend flips Bearish (-1) and Upper Band becomes trailing stop.',
    trendingBehavior: 'Excels at riding extended Indian equity & NIFTY directional moves while locking profits dynamically.',
    sidewaysBehavior: 'Alternates Buy/Sell flips near range boundaries (classic whipsaw zone).',
    falseSignals: 'Opening gap reversals and low-ADX horizontal ranges trigger consecutive losing flips.',
    limitations: 'Does not predict reversals; it reacts only after a candle closes past the volatility band.',
    combinations: ['Supertrend(10,3) + EMA 200 Filter', 'Supertrend + ADX(>25)', 'Supertrend + VWAP'],
    params: [
      { key: 'period', label: 'ATR Period', min: 5, max: 30, step: 1, defaultValue: 10 },
      { key: 'multiplier', label: 'Multiplier (m)', min: 1, max: 6, step: 0.5, defaultValue: 3 },
    ],
  },
  {
    id: 'macd',
    name: 'MACD (Moving Average Convergence Divergence)',
    shortName: 'MACD',
    category: 'Trend',
    overlay: false,
    formula: 'MACD = EMA(12) - EMA(26);  Signal = EMA_9(MACD);  Hist = MACD - Signal',
    mathExplanation:
      'Measures trend momentum by taking the spread between a fast and slow EMA, then smoothing that spread with a 9-period Signal EMA. The histogram visualizes acceleration or deceleration.',
    bullishSignal: 'MACD line crosses above Signal line, ideally near/above zero line or after bullish divergence.',
    bearishSignal: 'MACD line crosses below Signal line, especially after negative histogram divergence.',
    trendingBehavior: 'Expands cleanly away from zero, confirming sustained institutional trend strength.',
    sidewaysBehavior: 'Hovers tightly around zero with frequent meaningless micro-crossovers.',
    falseSignals: 'Counter-trend crossovers inside a strong primary trend often fade quickly.',
    limitations: 'Unbounded oscillator (not fixed 0–100) and inherits EMA lag.',
    combinations: ['MACD + Price Action Support/Resistance', 'MACD + EMA 200', 'MACD + RSI'],
    params: [
      { key: 'fast', label: 'Fast EMA', min: 5, max: 25, step: 1, defaultValue: 12 },
      { key: 'slow', label: 'Slow EMA', min: 15, max: 50, step: 1, defaultValue: 26 },
      { key: 'signal', label: 'Signal EMA', min: 3, max: 20, step: 1, defaultValue: 9 },
    ],
  },
  {
    id: 'adx',
    name: 'Average Directional Index (ADX)',
    shortName: 'ADX',
    category: 'Trend',
    overlay: false,
    formula: 'DX = 100 · |+DI - -DI| / (+DI + -DI);  ADX = WilderEMA_n(DX)',
    mathExplanation:
      'Developed by J. Welles Wilder, ADX quantifies trend strength regardless of direction (0–100) using smoothed Positive (+DI) and Negative (-DI) Directional Indicators normalized by True Range.',
    bullishSignal: '+DI crosses above -DI while ADX rises above 20–25.',
    bearishSignal: '-DI crosses above +DI while ADX rises above 20–25.',
    trendingBehavior: 'ADX climbs steadily above 25 (strong trend) and >40 (extended trend).',
    sidewaysBehavior: 'ADX drops below 20, warning traders to disable breakout/trend systems.',
    falseSignals: 'High ADX (>45) can signal trend exhaustion rather than fresh entry opportunity.',
    limitations: 'ADX alone does not tell direction—you must inspect +DI vs -DI or price structure.',
    combinations: ['ADX(>25) + Supertrend', 'ADX(<20) + Bollinger Mean Reversion', 'ADX + Donchian Breakout'],
    params: [{ key: 'period', label: 'Period', min: 7, max: 30, step: 1, defaultValue: 14 }],
  },
  {
    id: 'ichimoku',
    name: 'Ichimoku Kinko Hyo (Cloud)',
    shortName: 'Ichimoku',
    category: 'Trend',
    overlay: true,
    formula: 'Tenkan=(H9+L9)/2; Kijun=(H26+L26)/2; SpanA=(T+K)/2; SpanB=(H52+L52)/2',
    mathExplanation:
      'All-in-one equilibrium system computing midpoint ranges across short (9), medium (26), and long (52) horizons to plot dynamic support/resistance clouds (Kumo).',
    bullishSignal: 'Price breaks above Kumo cloud with Tenkan > Kijun and Span A > Span B.',
    bearishSignal: 'Price falls below Kumo cloud with Tenkan < Kijun and Span A < Span B.',
    trendingBehavior: 'Thick cloud provides high-conviction macro trend filter and pullback zones.',
    sidewaysBehavior: 'Price trades inside the Kumo cloud (explicit no-trade equilibrium zone).',
    falseSignals: 'Thin cloud twists allow easy whipsaws during range-bound weeks.',
    limitations: 'Visually dense; requires patience as cloud breakouts confirm after initial move.',
    combinations: ['Ichimoku Cloud + Volume Confirmation', 'Kijun Pullback + RSI'],
    params: [
      { key: 'tenkan', label: 'Tenkan (Conv)', min: 5, max: 20, step: 1, defaultValue: 9 },
      { key: 'kijun', label: 'Kijun (Base)', min: 15, max: 40, step: 1, defaultValue: 26 },
      { key: 'senkouB', label: 'Senkou B', min: 30, max: 80, step: 1, defaultValue: 52 },
    ],
  },
  {
    id: 'psar',
    name: 'Parabolic SAR (Stop and Reverse)',
    shortName: 'Parabolic SAR',
    category: 'Trend',
    overlay: true,
    formula: 'SAR(t) = SAR(t-1) + AF · (EP - SAR(t-1)),  AF ∈ [step, maxAF]',
    mathExplanation:
      'Wilder’s time-and-price trailing stop accelerates closer to price each time a new Extreme Point (EP) is made by incrementing the Acceleration Factor (AF).',
    bullishSignal: 'SAR dots flip beneath candles after price exceeds prior bearish SAR level.',
    bearishSignal: 'SAR dots flip above candles after price breaches prior bullish SAR level.',
    trendingBehavior: 'Accelerating trail locks in profits aggressively during parabolic surges.',
    sidewaysBehavior: 'Very high whipsaw frequency in horizontal ranges.',
    falseSignals: 'Choppy intraday sessions cause rapid flip-flops.',
    limitations: 'Should never be used standalone without a higher-timeframe trend filter.',
    combinations: ['Parabolic SAR + ADX(>25)', 'Parabolic SAR + EMA 50'],
    params: [
      { key: 'step', label: 'AF Step', min: 0.01, max: 0.05, step: 0.01, defaultValue: 0.02 },
      { key: 'max', label: 'Max AF', min: 0.1, max: 0.5, step: 0.05, defaultValue: 0.2 },
    ],
  },
  {
    id: 'rsi',
    name: 'Relative Strength Index (RSI)',
    shortName: 'RSI',
    category: 'Momentum',
    overlay: false,
    formula: 'RSI = 100 - [100 / (1 + RS)],  where RS = AvgGain_n / AvgLoss_n',
    mathExplanation:
      'Bounded momentum oscillator (0–100) comparing Wilder-smoothed average upward closes against average downward closes over n periods.',
    bullishSignal: 'RSI rebounds above 30 (oversold), holds 40–50 support in uptrend, or prints bullish divergence.',
    bearishSignal: 'RSI crosses down below 70 (overbought), rejects 55–60 in downtrend, or prints bearish divergence.',
    trendingBehavior: 'In strong bull trends RSI stays pinned between 40 and 85 ("overbought can stay overbought").',
    sidewaysBehavior: 'Highly effective mean-reversion signal between 30 and 70 extremes.',
    falseSignals: 'Shorting simply because RSI hits 70 during an earnings breakout causes severe losses.',
    limitations: 'Extreme readings do not time tops/bottoms in trending regimes.',
    combinations: ['RSI(14) + EMA 200 Trend Filter', 'RSI + Bollinger Bands', 'RSI + Support/Resistance'],
    params: [{ key: 'period', label: 'Period (n)', min: 5, max: 30, step: 1, defaultValue: 14 }],
  },
  {
    id: 'stochastic',
    name: 'Stochastic Oscillator (%K / %D)',
    shortName: 'Stochastic',
    category: 'Momentum',
    overlay: false,
    formula: '%K = 100 · (Close - Low_n) / (High_n - Low_n);  %D = SMA_d(%K)',
    mathExplanation:
      'Measures where the latest close sits relative to the n-period high-low price range, reflecting closing conviction near period highs or lows.',
    bullishSignal: '%K crosses above %D while below 20 (oversold zone).',
    bearishSignal: '%K crosses below %D while above 80 (overbought zone).',
    trendingBehavior: 'Stays pinned >80 in strong uptrends; best used for pullback entries in direction of trend.',
    sidewaysBehavior: 'Precisely identifies range swing turns.',
    falseSignals: 'Early overbought crosses in breakout runs.',
    limitations: 'Highly sensitive to single-bar range expansion.',
    combinations: ['Stochastic + EMA 50', 'Stochastic + Key Demand/Supply Zones'],
    params: [
      { key: 'kPeriod', label: '%K Period', min: 5, max: 30, step: 1, defaultValue: 14 },
      { key: 'dPeriod', label: '%D Smoothing', min: 2, max: 10, step: 1, defaultValue: 3 },
    ],
  },
  {
    id: 'cci',
    name: 'Commodity Channel Index (CCI)',
    shortName: 'CCI',
    category: 'Momentum',
    overlay: false,
    formula: 'CCI = (TP - SMA_n(TP)) / (0.015 · MeanDeviation_n),  TP = (H+L+C)/3',
    mathExplanation:
      'Measures statistical deviation of Typical Price from its n-period moving average scaled by 0.015 so roughly 70–80% of values fall between -100 and +100.',
    bullishSignal: 'CCI breaks above +100 (momentum surge) or rebounds above -100 (mean reversion).',
    bearishSignal: 'CCI drops below -100 (breakdown) or falls back below +100.',
    trendingBehavior: 'Sustained moves above +100 signal strong directional impulse.',
    sidewaysBehavior: 'Oscillates reliably between +100 and -100 extremes.',
    falseSignals: 'Volatile gap days can spike CCI beyond ±200 without follow-through.',
    limitations: 'Unbounded scale requires regime context (+100 can mean breakout OR overextension).',
    combinations: ['CCI + EMA 20', 'CCI + ADX'],
    params: [{ key: 'period', label: 'Period', min: 10, max: 40, step: 1, defaultValue: 20 }],
  },
  {
    id: 'roc',
    name: 'Rate of Change (ROC)',
    shortName: 'ROC',
    category: 'Momentum',
    overlay: false,
    formula: 'ROC_n(t) = ((Close(t) - Close(t - n)) / Close(t - n)) × 100',
    mathExplanation:
      'Pure percentage velocity measuring how fast price has appreciated or declined compared to exactly n bars ago.',
    bullishSignal: 'ROC crosses above 0% with expanding volume.',
    bearishSignal: 'ROC crosses below 0% or makes lower highs while price makes higher highs.',
    trendingBehavior: 'Positive and steady in healthy trends; spikes before climax tops.',
    sidewaysBehavior: 'Oscillates narrowly around zero.',
    falseSignals: 'Drop-off effect: an old price spike leaving the n-bar window alters ROC even if today’s price is flat.',
    limitations: 'Equal sensitivity to current bar and the exact bar n periods earlier.',
    combinations: ['ROC(12) + SMA 50', 'Relative Strength Ranking'],
    params: [{ key: 'period', label: 'Lookback (n)', min: 5, max: 30, step: 1, defaultValue: 12 }],
  },
  {
    id: 'williamsR',
    name: 'Williams %R',
    shortName: 'Williams %R',
    category: 'Momentum',
    overlay: false,
    formula: '%R = -100 · (High_n - Close) / (High_n - Low_n)  ∈ [-100, 0]',
    mathExplanation:
      'Inverted fast stochastic measuring closing position relative to the highest high of the last n periods (-20 to 0 overbought; -80 to -100 oversold).',
    bullishSignal: 'Rebounds above -80 after testing -90/-100 oversold zone.',
    bearishSignal: 'Breaks down below -20 after overbought stalling.',
    trendingBehavior: 'Remains between 0 and -20 during strong momentum rallies.',
    sidewaysBehavior: 'Sharp swing timing between range extremes.',
    falseSignals: 'Fast unsmoothed calculation whipsaws frequently.',
    limitations: 'No built-in signal line smoothing like Stochastic %D.',
    combinations: ['Williams %R + EMA 20', 'Williams %R + VWAP'],
    params: [{ key: 'period', label: 'Period', min: 5, max: 30, step: 1, defaultValue: 14 }],
  },
  {
    id: 'vwap',
    name: 'VWAP (Volume Weighted Average Price)',
    shortName: 'VWAP',
    category: 'Volume',
    overlay: true,
    formula: 'VWAP = Σ(TypicalPrice_i × Volume_i) / Σ(Volume_i)',
    mathExplanation:
      'Institutional execution benchmark weighting each candle’s Typical Price (H+L+C)/3 by its traded volume. Shows the true average price paid per share.',
    bullishSignal: 'Price holds above VWAP and bounces off VWAP on rising volume.',
    bearishSignal: 'Price fails below VWAP and rejects VWAP from beneath.',
    trendingBehavior: 'Acts as institutional magnet and dynamic trend guardrail in intraday/anchored moves.',
    sidewaysBehavior: 'Price oscillates symmetrically around a flat VWAP line.',
    falseSignals: 'Late-session VWAP becomes sluggish as cumulative denominator grows large.',
    limitations: 'Strictly anchored (intraday resets daily at 09:15 IST; multi-day requires explicit anchor date).',
    combinations: ['VWAP + Opening Range Breakout (ORB)', 'VWAP + EMA 9', 'VWAP + RSI'],
    params: [{ key: 'anchorBars', label: 'Anchor Window', min: 20, max: 260, step: 10, defaultValue: 60 }],
  },
  {
    id: 'obv',
    name: 'On-Balance Volume (OBV)',
    shortName: 'OBV',
    category: 'Volume',
    overlay: false,
    formula: 'OBV(t) = OBV(t-1) + sign(Close(t) - Close(t-1)) × Volume(t)',
    mathExplanation:
      'Cumulative running total adding volume on up-close days and subtracting volume on down-close days to uncover silent institutional accumulation or distribution.',
    bullishSignal: 'OBV breaks to new highs ahead of price (accumulation) or bullish divergence.',
    bearishSignal: 'OBV breaks lower while price stalls near highs (distribution).',
    trendingBehavior: 'Confirms trend health when OBV slope matches price slope.',
    sidewaysBehavior: 'Rising OBV inside a flat price base often precedes an upward breakout.',
    falseSignals: 'A single block-deal volume day can skew OBV levels permanently.',
    limitations: 'Ignores intraday price magnitude (a +0.05% close adds the same volume as a +8% close).',
    combinations: ['OBV + Chart Pattern Breakouts', 'OBV + SMA 20 of OBV'],
    params: [{ key: 'signalPeriod', label: 'OBV MA Period', min: 5, max: 50, step: 1, defaultValue: 20 }],
  },
  {
    id: 'volumeProfile',
    name: 'Volume Profile (POC & Value Area)',
    shortName: 'Vol Profile',
    category: 'Volume',
    overlay: true,
    formula: 'VolumeBin(p) = Σ Volume_i for candles intersecting price bucket p; POC = argmax(VolumeBin)',
    mathExplanation:
      'Aggregates traded volume horizontally across price levels rather than time, revealing Point of Control (POC — highest volume price) and 70% Value Area High/Low.',
    bullishSignal: 'Breakout above Value Area High (VAH) with strong volume expansion.',
    bearishSignal: 'Breakdown below Value Area Low (VAL) rejecting POC from below.',
    trendingBehavior: 'Low-volume nodes act as rapid price air-pockets; high-volume nodes act as magnets.',
    sidewaysBehavior: 'Price rotates repeatedly around the Point of Control (fair value).',
    falseSignals: 'Profile levels shift when lookback range changes.',
    limitations: 'Requires sufficient historical bars to form statistically meaningful volume clusters.',
    combinations: ['Volume Profile POC + VWAP', 'VAH/VAL + Price Action'],
    params: [{ key: 'bins', label: 'Price Buckets', min: 12, max: 40, step: 2, defaultValue: 20 }],
  },
  {
    id: 'mfi',
    name: 'Money Flow Index (MFI)',
    shortName: 'MFI',
    category: 'Volume',
    overlay: false,
    formula: 'MFI = 100 - [100 / (1 + PosMoneyFlow / NegMoneyFlow)],  MF = TP × Vol',
    mathExplanation:
      'Volume-weighted RSI measuring buying vs. selling rupee money flow across n periods (0–100 scale, oversold <20, overbought >80).',
    bullishSignal: 'MFI rebounds from <20 or prints bullish divergence with rising volume.',
    bearishSignal: 'MFI falls below 80 or diverges negatively at new price highs.',
    trendingBehavior: 'Confirms institutional capital inflow during breakouts.',
    sidewaysBehavior: 'Cleanly spots accumulation/exhaustion near range edges.',
    falseSignals: 'Low-liquidity small-cap spikes can distort money flow.',
    limitations: 'Requires reliable volume data (less meaningful on cash indices without futures volume).',
    combinations: ['MFI + Support/Resistance', 'MFI + Bollinger Bands'],
    params: [{ key: 'period', label: 'Period', min: 7, max: 30, step: 1, defaultValue: 14 }],
  },
  {
    id: 'adLine',
    name: 'Accumulation / Distribution Line',
    shortName: 'A/D Line',
    category: 'Volume',
    overlay: false,
    formula: 'CLV = [(C - L) - (H - C)] / (H - L);  AD(t) = AD(t-1) + CLV × Volume',
    mathExplanation:
      'Refines OBV by multiplying volume by the Close Location Value (CLV ∈ [-1, +1]), measuring whether bulls or bears won the close inside the candle range.',
    bullishSignal: 'Rising A/D line while price consolidates signals stealth institutional buying.',
    bearishSignal: 'Falling A/D line during a rally warns of distribution into strength.',
    trendingBehavior: 'Steady upward slope validates healthy high-closing candles.',
    sidewaysBehavior: 'Reveals directional bias before range resolution.',
    falseSignals: 'Ignores overnight gaps between prior close and today’s open.',
    limitations: 'Gap-up limit days with narrow intraday range may understate true demand.',
    combinations: ['A/D Line + EMA 50', 'A/D Line + MACD'],
    params: [{ key: 'smooth', label: 'Signal EMA', min: 5, max: 30, step: 1, defaultValue: 14 }],
  },
  {
    id: 'bollinger',
    name: 'Bollinger Bands',
    shortName: 'Bollinger',
    category: 'Volatility',
    overlay: true,
    formula: 'Mid = SMA_n(C);  Upper = Mid + k·σ_n;  Lower = Mid - k·σ_n',
    mathExplanation:
      'Plots a moving average flanked by ±k sample standard deviations of closing price, dynamically widening in high volatility and pinching ("Squeeze") before explosive breakouts.',
    bullishSignal: 'Volatility squeeze breakout above Upper Band with volume, or W-bottom bounce off Lower Band.',
    bearishSignal: 'Squeeze breakdown below Lower Band, or M-top failure at Upper Band.',
    trendingBehavior: 'Price "walks the band" along the upper/lower envelope during strong trends.',
    sidewaysBehavior: 'Mean reversion between outer bands and middle SMA works cleanly.',
    falseSignals: 'Treating Upper Band touch as an automatic sell in a breakout trend.',
    limitations: 'Does not forecast breakout direction after a volatility squeeze.',
    combinations: ['Bollinger Squeeze + Keltner Channels', 'Bollinger + RSI Divergence'],
    params: [
      { key: 'period', label: 'Period (n)', min: 10, max: 50, step: 1, defaultValue: 20 },
      { key: 'stdDev', label: 'Std Dev (k)', min: 1, max: 3.5, step: 0.25, defaultValue: 2 },
    ],
  },
  {
    id: 'atr',
    name: 'Average True Range (ATR)',
    shortName: 'ATR',
    category: 'Volatility',
    overlay: false,
    formula: 'TR = max(H-L, |H-C_prev|, |L-C_prev|);  ATR = WilderEMA_n(TR)',
    mathExplanation:
      'Wilder’s pure volatility measure capturing both intraday range and overnight gap expansion in rupee terms—the backbone of position sizing and volatility stop-losses.',
    bullishSignal: 'Not directional; expanding ATR confirms breakout energy, while 1.5x–2x ATR sets rational stop-loss distance.',
    bearishSignal: 'Spiking ATR during selloffs warns of panic volatility requiring smaller position size.',
    trendingBehavior: 'Gradually expands during impulses and contracts during healthy flags.',
    sidewaysBehavior: 'Declines to multi-week lows signaling imminent range expansion.',
    falseSignals: 'High ATR indicates risk/movement size, NOT bullish or bearish bias.',
    limitations: 'Absolute rupee value cannot be compared across stocks of different prices without dividing by Close (ATR%).',
    combinations: ['ATR Position Sizing (Risk / 2·ATR)', 'ATR + Donchian Breakout'],
    params: [{ key: 'period', label: 'Period', min: 5, max: 30, step: 1, defaultValue: 14 }],
  },
  {
    id: 'keltner',
    name: 'Keltner Channels',
    shortName: 'Keltner',
    category: 'Volatility',
    overlay: true,
    formula: 'Mid = EMA_n(C);  Upper = Mid + m·ATR(n);  Lower = Mid - m·ATR(n)',
    mathExplanation:
      'Volatility envelope using EMA and ATR instead of standard deviation, producing smoother channels less distorted by isolated price outliers.',
    bullishSignal: 'Candle closes decisively above Upper Keltner Channel with expanding ATR.',
    bearishSignal: 'Candle closes below Lower Keltner Channel.',
    trendingBehavior: 'Midline EMA serves as clean pullback zone inside steady uptrends.',
    sidewaysBehavior: 'Bollinger Bands contracting inside Keltner Channels defines the classic TTM Squeeze.',
    falseSignals: 'Narrow breakout pops in low-volume afternoon trade.',
    limitations: 'Needs volume or momentum confirmation on channel breaks.',
    combinations: ['Keltner + Bollinger Bands (Squeeze)', 'Keltner + RSI'],
    params: [
      { key: 'period', label: 'Period', min: 10, max: 40, step: 1, defaultValue: 20 },
      { key: 'multiplier', label: 'ATR Mult', min: 1, max: 4, step: 0.5, defaultValue: 2 },
    ],
  },
  {
    id: 'donchian',
    name: 'Donchian Channels',
    shortName: 'Donchian',
    category: 'Volatility',
    overlay: true,
    formula: 'Upper = max(High_{t-n..t});  Lower = min(Low_{t-n..t});  Mid = (U+L)/2',
    mathExplanation:
      'Classic Turtle Trading channel tracking the exact n-period highest high and lowest low, providing objective breakout levels with zero smoothing lag.',
    bullishSignal: 'Price breaks above 20-day Donchian Upper Channel (Turtle Entry).',
    bearishSignal: 'Price breaks below 20-day Lower Channel (or 10-day Lower Channel exit).',
    trendingBehavior: 'Captures every major multi-month trend by design.',
    sidewaysBehavior: 'Suffers false range breakouts; requires strict 1–2% risk management.',
    falseSignals: 'Stop-hunts just above multi-week highs that close back inside channel.',
    limitations: 'Lower win rate (~35–42%) compensated only by high reward-to-risk winners.',
    combinations: ['Donchian 20 Entry + Donchian 10 Exit', 'Donchian + ATR Sizing + ADX'],
    params: [{ key: 'period', label: 'Lookback (n)', min: 5, max: 55, step: 1, defaultValue: 20 }],
  },
];

// ======================== PURE MATHEMATICAL ENGINE ========================

export function calcSMA(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (period <= 0) return out;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = Number((sum / period).toFixed(4));
  }
  return out;
}

export function calcEMA(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (period <= 0 || values.length < period) return out;
  const k = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < period; i++) sum += values[i];
  let prev = sum / period;
  out[period - 1] = Number(prev.toFixed(4));
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = Number(prev.toFixed(4));
  }
  return out;
}

export function calcTrueRange(candles: Candle[]): number[] {
  return candles.map((c, i) => {
    if (i === 0) return c.high - c.low;
    const prevClose = candles[i - 1].close;
    return Math.max(c.high - c.low, Math.abs(c.high - prevClose), Math.abs(c.low - prevClose));
  });
}

export function calcATR(candles: Candle[], period = 14): (number | null)[] {
  const tr = calcTrueRange(candles);
  const out: (number | null)[] = new Array(candles.length).fill(null);
  if (candles.length < period) return out;
  let sum = 0;
  for (let i = 0; i < period; i++) sum += tr[i];
  let prev = sum / period;
  out[period - 1] = Number(prev.toFixed(4));
  for (let i = period; i < candles.length; i++) {
    prev = (prev * (period - 1) + tr[i]) / period;
    out[i] = Number(prev.toFixed(4));
  }
  return out;
}

export interface SupertrendPoint {
  atr: number | null;
  basicUpper: number | null;
  basicLower: number | null;
  finalUpper: number | null;
  finalLower: number | null;
  value: number | null;
  direction: 1 | -1 | null; // 1 = bullish, -1 = bearish
  signal: 'BUY' | 'SELL' | null;
}

export function calcSupertrend(candles: Candle[], period = 10, multiplier = 3): SupertrendPoint[] {
  const atr = calcATR(candles, period);
  const result: SupertrendPoint[] = [];

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const a = atr[i];
    if (a === null) {
      result.push({
        atr: null,
        basicUpper: null,
        basicLower: null,
        finalUpper: null,
        finalLower: null,
        value: null,
        direction: null,
        signal: null,
      });
      continue;
    }

    const hl2 = (c.high + c.low) / 2;
    const basicUpper = hl2 + multiplier * a;
    const basicLower = hl2 - multiplier * a;
    const prev = result[i - 1];

    let finalUpper = basicUpper;
    let finalLower = basicLower;

    if (prev && prev.finalUpper !== null && prev.finalLower !== null) {
      const prevClose = candles[i - 1].close;
      finalUpper = basicUpper < prev.finalUpper || prevClose > prev.finalUpper ? basicUpper : prev.finalUpper;
      finalLower = basicLower > prev.finalLower || prevClose < prev.finalLower ? basicLower : prev.finalLower;
    }

    let direction: 1 | -1;
    if (!prev || prev.direction === null) {
      direction = c.close >= finalUpper ? 1 : -1;
    } else if (prev.direction === -1) {
      direction = c.close > finalUpper ? 1 : -1;
    } else {
      direction = c.close < finalLower ? -1 : 1;
    }

    const value = direction === 1 ? finalLower : finalUpper;
    let signal: 'BUY' | 'SELL' | null = null;
    if (prev && prev.direction !== null && prev.direction !== direction) {
      signal = direction === 1 ? 'BUY' : 'SELL';
    }

    result.push({
      atr: Number(a.toFixed(2)),
      basicUpper: Number(basicUpper.toFixed(2)),
      basicLower: Number(basicLower.toFixed(2)),
      finalUpper: Number(finalUpper.toFixed(2)),
      finalLower: Number(finalLower.toFixed(2)),
      value: Number(value.toFixed(2)),
      direction,
      signal,
    });
  }
  return result;
}

export function calcMACD(candles: Candle[], fast = 12, slow = 26, signal = 9) {
  const closes = candles.map((c) => c.close);
  const fastEma = calcEMA(closes, fast);
  const slowEma = calcEMA(closes, slow);
  const macdLine: (number | null)[] = closes.map((_, i) =>
    fastEma[i] !== null && slowEma[i] !== null ? Number((fastEma[i]! - slowEma[i]!).toFixed(4)) : null
  );

  // Compute signal EMA only over valid macd values
  const validStart = macdLine.findIndex((v) => v !== null);
  const signalLine: (number | null)[] = new Array(candles.length).fill(null);
  const histogram: (number | null)[] = new Array(candles.length).fill(null);

  if (validStart !== -1) {
    const validMacd = macdLine.slice(validStart) as number[];
    const sigSlice = calcEMA(validMacd, signal);
    for (let i = 0; i < sigSlice.length; i++) {
      const idx = validStart + i;
      signalLine[idx] = sigSlice[i];
      if (sigSlice[i] !== null && macdLine[idx] !== null) {
        histogram[idx] = Number((macdLine[idx]! - sigSlice[i]!).toFixed(4));
      }
    }
  }
  return { macdLine, signalLine, histogram };
}

export function calcRSI(candles: Candle[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(candles.length).fill(null);
  if (candles.length <= period) return out;
  let gainSum = 0;
  let lossSum = 0;

  for (let i = 1; i <= period; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    if (diff >= 0) gainSum += diff;
    else lossSum += -diff;
  }

  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;
  out[period] = avgLoss === 0 ? 100 : Number((100 - 100 / (1 + avgGain / avgLoss)).toFixed(2));

  for (let i = period + 1; i < candles.length; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = avgLoss === 0 ? 100 : Number((100 - 100 / (1 + avgGain / avgLoss)).toFixed(2));
  }
  return out;
}

export function calcADX(candles: Candle[], period = 14) {
  const len = candles.length;
  const adx: (number | null)[] = new Array(len).fill(null);
  const plusDI: (number | null)[] = new Array(len).fill(null);
  const minusDI: (number | null)[] = new Array(len).fill(null);
  if (len <= period * 2) return { adx, plusDI, minusDI };

  const tr = calcTrueRange(candles);
  const plusDM: number[] = new Array(len).fill(0);
  const minusDM: number[] = new Array(len).fill(0);

  for (let i = 1; i < len; i++) {
    const up = candles[i].high - candles[i - 1].high;
    const down = candles[i - 1].low - candles[i].low;
    plusDM[i] = up > down && up > 0 ? up : 0;
    minusDM[i] = down > up && down > 0 ? down : 0;
  }

  let smoothTR = 0;
  let smoothPlus = 0;
  let smoothMinus = 0;
  for (let i = 1; i <= period; i++) {
    smoothTR += tr[i];
    smoothPlus += plusDM[i];
    smoothMinus += minusDM[i];
  }

  const dxArr: number[] = [];
  for (let i = period; i < len; i++) {
    if (i > period) {
      smoothTR = smoothTR - smoothTR / period + tr[i];
      smoothPlus = smoothPlus - smoothPlus / period + plusDM[i];
      smoothMinus = smoothMinus - smoothMinus / period + minusDM[i];
    }
    const pdi = smoothTR > 0 ? (100 * smoothPlus) / smoothTR : 0;
    const mdi = smoothTR > 0 ? (100 * smoothMinus) / smoothTR : 0;
    plusDI[i] = Number(pdi.toFixed(2));
    minusDI[i] = Number(mdi.toFixed(2));
    const dx = pdi + mdi > 0 ? (100 * Math.abs(pdi - mdi)) / (pdi + mdi) : 0;
    dxArr.push(dx);

    if (dxArr.length === period) {
      const firstAdx = dxArr.reduce((a, b) => a + b, 0) / period;
      adx[i] = Number(firstAdx.toFixed(2));
    } else if (dxArr.length > period && adx[i - 1] !== null) {
      adx[i] = Number(((adx[i - 1]! * (period - 1) + dx) / period).toFixed(2));
    }
  }
  return { adx, plusDI, minusDI };
}

export function calcBollingerBands(candles: Candle[], period = 20, stdDev = 2) {
  const closes = candles.map((c) => c.close);
  const middle = calcSMA(closes, period);
  const upper: (number | null)[] = new Array(candles.length).fill(null);
  const lower: (number | null)[] = new Array(candles.length).fill(null);

  for (let i = period - 1; i < candles.length; i++) {
    const mean = middle[i]!;
    let variance = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = closes[j] - mean;
      variance += diff * diff;
    }
    const sd = Math.sqrt(variance / period);
    upper[i] = Number((mean + stdDev * sd).toFixed(2));
    lower[i] = Number((mean - stdDev * sd).toFixed(2));
  }
  return { upper, middle, lower };
}

export function calcKeltnerChannels(candles: Candle[], period = 20, multiplier = 2) {
  const middle = calcEMA(candles.map((c) => c.close), period);
  const atr = calcATR(candles, period);
  const upper = middle.map((m, i) => (m !== null && atr[i] !== null ? Number((m + multiplier * atr[i]!).toFixed(2)) : null));
  const lower = middle.map((m, i) => (m !== null && atr[i] !== null ? Number((m - multiplier * atr[i]!).toFixed(2)) : null));
  return { upper, middle, lower };
}

export function calcDonchianChannels(candles: Candle[], period = 20) {
  const upper: (number | null)[] = new Array(candles.length).fill(null);
  const lower: (number | null)[] = new Array(candles.length).fill(null);
  const middle: (number | null)[] = new Array(candles.length).fill(null);

  for (let i = period - 1; i < candles.length; i++) {
    let hh = -Infinity;
    let ll = Infinity;
    for (let j = i - period + 1; j <= i; j++) {
      if (candles[j].high > hh) hh = candles[j].high;
      if (candles[j].low < ll) ll = candles[j].low;
    }
    upper[i] = Number(hh.toFixed(2));
    lower[i] = Number(ll.toFixed(2));
    middle[i] = Number(((hh + ll) / 2).toFixed(2));
  }
  return { upper, middle, lower };
}

export function calcIchimoku(candles: Candle[], tenkanP = 9, kijunP = 26, senkouBP = 52) {
  const midpoint = (endIdx: number, p: number): number | null => {
    if (endIdx < p - 1) return null;
    let hh = -Infinity;
    let ll = Infinity;
    for (let j = endIdx - p + 1; j <= endIdx; j++) {
      if (candles[j].high > hh) hh = candles[j].high;
      if (candles[j].low < ll) ll = candles[j].low;
    }
    return Number(((hh + ll) / 2).toFixed(2));
  };

  const tenkan = candles.map((_, i) => midpoint(i, tenkanP));
  const kijun = candles.map((_, i) => midpoint(i, kijunP));
  const spanA = candles.map((_, i) =>
    tenkan[i] !== null && kijun[i] !== null ? Number(((tenkan[i]! + kijun[i]!) / 2).toFixed(2)) : null
  );
  const spanB = candles.map((_, i) => midpoint(i, senkouBP));
  return { tenkan, kijun, spanA, spanB };
}

export function calcParabolicSAR(candles: Candle[], step = 0.02, maxAF = 0.2): (number | null)[] {
  const out: (number | null)[] = new Array(candles.length).fill(null);
  if (candles.length < 2) return out;

  let isUp = candles[1].close >= candles[0].close;
  let af = step;
  let ep = isUp ? candles[0].high : candles[0].low;
  let sar = isUp ? candles[0].low : candles[0].high;
  out[0] = Number(sar.toFixed(2));

  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    sar = sar + af * (ep - sar);

    if (isUp) {
      sar = Math.min(sar, candles[i - 1].low, i > 1 ? candles[i - 2].low : candles[i - 1].low);
      if (c.low < sar) {
        isUp = false;
        sar = ep;
        ep = c.low;
        af = step;
      } else if (c.high > ep) {
        ep = c.high;
        af = Math.min(maxAF, af + step);
      }
    } else {
      sar = Math.max(sar, candles[i - 1].high, i > 1 ? candles[i - 2].high : candles[i - 1].high);
      if (c.high > sar) {
        isUp = true;
        sar = ep;
        ep = c.high;
        af = step;
      } else if (c.low < ep) {
        ep = c.low;
        af = Math.min(maxAF, af + step);
      }
    }
    out[i] = Number(sar.toFixed(2));
  }
  return out;
}

export function calcStochastic(candles: Candle[], kPeriod = 14, dPeriod = 3) {
  const kLine: (number | null)[] = new Array(candles.length).fill(null);
  for (let i = kPeriod - 1; i < candles.length; i++) {
    let hh = -Infinity;
    let ll = Infinity;
    for (let j = i - kPeriod + 1; j <= i; j++) {
      if (candles[j].high > hh) hh = candles[j].high;
      if (candles[j].low < ll) ll = candles[j].low;
    }
    kLine[i] = hh === ll ? 50 : Number((((candles[i].close - ll) / (hh - ll)) * 100).toFixed(2));
  }
  const dLine: (number | null)[] = new Array(candles.length).fill(null);
  for (let i = kPeriod - 1 + dPeriod - 1; i < candles.length; i++) {
    let sum = 0;
    for (let j = i - dPeriod + 1; j <= i; j++) sum += kLine[j] ?? 50;
    dLine[i] = Number((sum / dPeriod).toFixed(2));
  }
  return { kLine, dLine };
}

export function calcCCI(candles: Candle[], period = 20): (number | null)[] {
  const tp = candles.map((c) => (c.high + c.low + c.close) / 3);
  const smaTp = calcSMA(tp, period);
  const out: (number | null)[] = new Array(candles.length).fill(null);

  for (let i = period - 1; i < candles.length; i++) {
    const mean = smaTp[i]!;
    let md = 0;
    for (let j = i - period + 1; j <= i; j++) md += Math.abs(tp[j] - mean);
    md /= period;
    out[i] = md === 0 ? 0 : Number(((tp[i] - mean) / (0.015 * md)).toFixed(2));
  }
  return out;
}

export function calcROC(candles: Candle[], period = 12): (number | null)[] {
  return candles.map((c, i) => {
    if (i < period || candles[i - period].close === 0) return null;
    return Number((((c.close - candles[i - period].close) / candles[i - period].close) * 100).toFixed(2));
  });
}

export function calcWilliamsR(candles: Candle[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(candles.length).fill(null);
  for (let i = period - 1; i < candles.length; i++) {
    let hh = -Infinity;
    let ll = Infinity;
    for (let j = i - period + 1; j <= i; j++) {
      if (candles[j].high > hh) hh = candles[j].high;
      if (candles[j].low < ll) ll = candles[j].low;
    }
    out[i] = hh === ll ? -50 : Number((-100 * ((hh - candles[i].close) / (hh - ll))).toFixed(2));
  }
  return out;
}

export function calcVWAP(candles: Candle[], anchorBars = 60): (number | null)[] {
  const out: (number | null)[] = new Array(candles.length).fill(null);
  const start = Math.max(0, candles.length - anchorBars);
  let cumPV = 0;
  let cumVol = 0;
  for (let i = start; i < candles.length; i++) {
    const tp = (candles[i].high + candles[i].low + candles[i].close) / 3;
    cumPV += tp * candles[i].volume;
    cumVol += candles[i].volume;
    out[i] = cumVol > 0 ? Number((cumPV / cumVol).toFixed(2)) : null;
  }
  return out;
}

export function calcOBV(candles: Candle[]): number[] {
  const out: number[] = new Array(candles.length).fill(0);
  for (let i = 1; i < candles.length; i++) {
    if (candles[i].close > candles[i - 1].close) out[i] = out[i - 1] + candles[i].volume;
    else if (candles[i].close < candles[i - 1].close) out[i] = out[i - 1] - candles[i].volume;
    else out[i] = out[i - 1];
  }
  return out;
}

export function calcMFI(candles: Candle[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(candles.length).fill(null);
  if (candles.length <= period) return out;
  const tp = candles.map((c) => (c.high + c.low + c.close) / 3);
  const mf = candles.map((c, i) => tp[i] * c.volume);

  for (let i = period; i < candles.length; i++) {
    let pos = 0;
    let neg = 0;
    for (let j = i - period + 1; j <= i; j++) {
      if (tp[j] > tp[j - 1]) pos += mf[j];
      else if (tp[j] < tp[j - 1]) neg += mf[j];
    }
    if (neg === 0) out[i] = 100;
    else out[i] = Number((100 - 100 / (1 + pos / neg)).toFixed(2));
  }
  return out;
}

export function calcADLine(candles: Candle[]): number[] {
  const out: number[] = new Array(candles.length).fill(0);
  let running = 0;
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const range = c.high - c.low;
    const clv = range === 0 ? 0 : ((c.close - c.low) - (c.high - c.close)) / range;
    running += clv * c.volume;
    out[i] = Math.round(running);
  }
  return out;
}

export interface VolumeProfileBucket {
  priceLow: number;
  priceHigh: number;
  priceMid: number;
  volume: number;
  buyVolume: number;
  sellVolume: number;
  isPOC: boolean;
}

export function calcVolumeProfile(candles: Candle[], bins = 20): {
  buckets: VolumeProfileBucket[];
  pocPrice: number;
  vahPrice: number;
  valPrice: number;
} {
  if (candles.length === 0) {
    return { buckets: [], pocPrice: 0, vahPrice: 0, valPrice: 0 };
  }
  let minP = Infinity;
  let maxP = -Infinity;
  for (const c of candles) {
    if (c.low < minP) minP = c.low;
    if (c.high > maxP) maxP = c.high;
  }
  const step = Math.max(0.01, (maxP - minP) / bins);
  const buckets: VolumeProfileBucket[] = Array.from({ length: bins }, (_, idx) => ({
    priceLow: Number((minP + idx * step).toFixed(2)),
    priceHigh: Number((minP + (idx + 1) * step).toFixed(2)),
    priceMid: Number((minP + (idx + 0.5) * step).toFixed(2)),
    volume: 0,
    buyVolume: 0,
    sellVolume: 0,
    isPOC: false,
  }));

  for (const c of candles) {
    const tp = (c.high + c.low + c.close) / 3;
    const idx = Math.min(bins - 1, Math.max(0, Math.floor((tp - minP) / step)));
    buckets[idx].volume += c.volume;
    if (c.close >= c.open) buckets[idx].buyVolume += c.volume;
    else buckets[idx].sellVolume += c.volume;
  }

  let pocIdx = 0;
  let totalVol = 0;
  for (let i = 0; i < buckets.length; i++) {
    totalVol += buckets[i].volume;
    if (buckets[i].volume > buckets[pocIdx].volume) pocIdx = i;
  }
  buckets[pocIdx].isPOC = true;

  // Expand 70% Value Area around POC
  let vaVol = buckets[pocIdx].volume;
  let lowIdx = pocIdx;
  let highIdx = pocIdx;
  while (vaVol < totalVol * 0.7 && (lowIdx > 0 || highIdx < bins - 1)) {
    const downVol = lowIdx > 0 ? buckets[lowIdx - 1].volume : -1;
    const upVol = highIdx < bins - 1 ? buckets[highIdx + 1].volume : -1;
    if (upVol >= downVol && highIdx < bins - 1) {
      highIdx++;
      vaVol += buckets[highIdx].volume;
    } else if (lowIdx > 0) {
      lowIdx--;
      vaVol += buckets[lowIdx].volume;
    } else {
      break;
    }
  }

  return {
    buckets,
    pocPrice: buckets[pocIdx].priceMid,
    vahPrice: buckets[highIdx].priceHigh,
    valPrice: buckets[lowIdx].priceLow,
  };
}

/**
 * Extracts deterministic mathematical signal events for any indicator on historical candles.
 */
export function extractIndicatorSignals(
  indicatorId: IndicatorId,
  candles: Candle[],
  params: Record<string, number>
): TradeSignalPoint[] {
  const signals: TradeSignalPoint[] = [];
  if (candles.length < 30) return signals;

  if (indicatorId === 'supertrend') {
    const st = calcSupertrend(candles, params.period ?? 10, params.multiplier ?? 3);
    st.forEach((pt, i) => {
      if (pt.signal === 'BUY') {
        signals.push({ index: i, time: candles[i].time, price: candles[i].close, type: 'BULLISH', reason: `Supertrend flipped Bullish above ₹${pt.finalUpper}` });
      } else if (pt.signal === 'SELL') {
        signals.push({ index: i, time: candles[i].time, price: candles[i].close, type: 'BEARISH', reason: `Supertrend flipped Bearish below ₹${pt.finalLower}` });
      }
    });
  } else if (indicatorId === 'rsi') {
    const rsi = calcRSI(candles, params.period ?? 14);
    for (let i = 1; i < rsi.length; i++) {
      if (rsi[i - 1] !== null && rsi[i] !== null) {
        if (rsi[i - 1]! < 30 && rsi[i]! >= 30) {
          signals.push({ index: i, time: candles[i].time, price: candles[i].close, type: 'BULLISH', reason: `RSI(${params.period ?? 14}) exited oversold (<30 → ${rsi[i]})` });
        } else if (rsi[i - 1]! > 70 && rsi[i]! <= 70) {
          signals.push({ index: i, time: candles[i].time, price: candles[i].close, type: 'BEARISH', reason: `RSI(${params.period ?? 14}) exited overbought (>70 → ${rsi[i]})` });
        }
      }
    }
  } else if (indicatorId === 'macd') {
    const { macdLine, signalLine } = calcMACD(candles, params.fast ?? 12, params.slow ?? 26, params.signal ?? 9);
    for (let i = 1; i < candles.length; i++) {
      if (macdLine[i - 1] !== null && signalLine[i - 1] !== null && macdLine[i] !== null && signalLine[i] !== null) {
        if (macdLine[i - 1]! <= signalLine[i - 1]! && macdLine[i]! > signalLine[i]!) {
          signals.push({ index: i, time: candles[i].time, price: candles[i].close, type: 'BULLISH', reason: 'MACD crossed above Signal line' });
        } else if (macdLine[i - 1]! >= signalLine[i - 1]! && macdLine[i]! < signalLine[i]!) {
          signals.push({ index: i, time: candles[i].time, price: candles[i].close, type: 'BEARISH', reason: 'MACD crossed below Signal line' });
        }
      }
    }
  } else if (indicatorId === 'sma' || indicatorId === 'ema') {
    const p = params.period ?? 20;
    const ma = indicatorId === 'sma' ? calcSMA(candles.map((c) => c.close), p) : calcEMA(candles.map((c) => c.close), p);
    for (let i = 1; i < candles.length; i++) {
      if (ma[i - 1] !== null && ma[i] !== null) {
        if (candles[i - 1].close <= ma[i - 1]! && candles[i].close > ma[i]!) {
          signals.push({ index: i, time: candles[i].time, price: candles[i].close, type: 'BULLISH', reason: `Close crossed above ${indicatorId.toUpperCase()}(${p})` });
        } else if (candles[i - 1].close >= ma[i - 1]! && candles[i].close < ma[i]!) {
          signals.push({ index: i, time: candles[i].time, price: candles[i].close, type: 'BEARISH', reason: `Close crossed below ${indicatorId.toUpperCase()}(${p})` });
        }
      }
    }
  } else if (indicatorId === 'bollinger') {
    const bb = calcBollingerBands(candles, params.period ?? 20, params.stdDev ?? 2);
    for (let i = 1; i < candles.length; i++) {
      if (bb.lower[i] !== null && bb.upper[i] !== null) {
        if (candles[i - 1].close < bb.lower[i - 1]! && candles[i].close >= bb.lower[i]!) {
          signals.push({ index: i, time: candles[i].time, price: candles[i].close, type: 'BULLISH', reason: 'Price re-entered inside Lower Bollinger Band' });
        } else if (candles[i - 1].close > bb.upper[i - 1]! && candles[i].close <= bb.upper[i]!) {
          signals.push({ index: i, time: candles[i].time, price: candles[i].close, type: 'BEARISH', reason: 'Price rejected Upper Bollinger Band' });
        }
      }
    }
  }

  return signals.slice(-14);
}

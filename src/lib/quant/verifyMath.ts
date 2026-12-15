import assert from 'node:assert/strict';
import { getHistoricalCandles } from '../../data/indianStocks.ts';
import { runBacktest } from './backtester.ts';
import { calculateIndianOrderCharges } from './charges.ts';
import {
  calcADLine,
  calcADX,
  calcATR,
  calcBollingerBands,
  calcCCI,
  calcDonchianChannels,
  calcEMA,
  calcIchimoku,
  calcKeltnerChannels,
  calcMACD,
  calcMFI,
  calcOBV,
  calcParabolicSAR,
  calcROC,
  calcRSI,
  calcSMA,
  calcStochastic,
  calcSupertrend,
  calcVolumeProfile,
  calcVWAP,
  calcWilliamsR,
  INDICATOR_CATALOG,
} from './indicators.ts';
import { blackScholes, evaluateOptionsStrategy } from './optionsMath.ts';

function assertAllFinite(series: (number | null)[], label: string, minValidCount: number) {
  let validCount = 0;
  for (const v of series) {
    if (v !== null) {
      assert.ok(Number.isFinite(v), `${label} produced non-finite value: ${v}`);
      validCount += 1;
    }
  }
  assert.ok(validCount >= minValidCount, `${label} had only ${validCount} valid points (expected >= ${minValidCount})`);
}

function runMathVerificationSuite() {
  console.log('Running Stock Market Studio Complete Financial Math Verification Suite (21 Indicators + Options + Charges + Zero-Look-Ahead)...');

  assert.equal(INDICATOR_CATALOG.length, 21, 'Expected exactly 21 indicators in catalog');

  const candles = getHistoricalCandles('RELIANCE', '1D', 140);
  const closes = candles.map((c) => c.close);

  // 1. SMA & EMA exact closed-form verification
  const smaExact = calcSMA([10, 20, 30, 40, 50], 3);
  assert.deepEqual(smaExact, [null, null, 20, 30, 40]);

  const emaExact = calcEMA([10, 20, 30, 40, 50], 3);
  assert.deepEqual(emaExact, [null, null, 20, 30, 40]);

  assertAllFinite(calcSMA(closes, 20), 'SMA(20)', 120);
  assertAllFinite(calcEMA(closes, 20), 'EMA(20)', 120);

  // 2. Trend Indicators: Supertrend, MACD, ADX, Ichimoku, Parabolic SAR
  const st = calcSupertrend(candles, 10, 3);
  assert.equal(st.length, candles.length);
  for (let i = 10; i < st.length; i++) {
    assert.ok(st[i].direction === 1 || st[i].direction === -1);
    assert.ok(st[i].value !== null && Number.isFinite(st[i].value!));
  }

  const macd = calcMACD(candles, 12, 26, 9);
  assertAllFinite(macd.macdLine, 'MACD Line', 110);
  assertAllFinite(macd.signalLine, 'MACD Signal', 100);
  assertAllFinite(macd.histogram, 'MACD Histogram', 100);
  for (let i = 0; i < candles.length; i++) {
    if (macd.macdLine[i] !== null && macd.signalLine[i] !== null && macd.histogram[i] !== null) {
      assert.ok(Math.abs(macd.macdLine[i]! - macd.signalLine[i]! - macd.histogram[i]!) < 0.002);
    }
  }

  const adx = calcADX(candles, 14);
  assertAllFinite(adx.adx, 'ADX(14)', 100);
  assertAllFinite(adx.plusDI, '+DI(14)', 110);
  assertAllFinite(adx.minusDI, '-DI(14)', 110);
  for (const v of adx.adx) {
    if (v !== null) assert.ok(v >= 0 && v <= 100, `ADX out of bounds: ${v}`);
  }

  const ichimoku = calcIchimoku(candles, 9, 26, 52);
  assertAllFinite(ichimoku.tenkan, 'Ichimoku Tenkan', 130);
  assertAllFinite(ichimoku.kijun, 'Ichimoku Kijun', 110);
  assertAllFinite(ichimoku.spanA, 'Ichimoku SpanA', 110);
  assertAllFinite(ichimoku.spanB, 'Ichimoku SpanB', 85);

  const psar = calcParabolicSAR(candles, 0.02, 0.2);
  assertAllFinite(psar, 'Parabolic SAR', 135);

  // 3. Momentum Indicators: RSI, Stochastic, CCI, ROC, Williams %R
  const rsi = calcRSI(candles, 14);
  assertAllFinite(rsi, 'RSI(14)', 120);
  for (const v of rsi) {
    if (v !== null) assert.ok(v >= 0 && v <= 100, `RSI out of bounds: ${v}`);
  }

  const stoch = calcStochastic(candles, 14, 3);
  assertAllFinite(stoch.kLine, 'Stochastic %K', 120);
  assertAllFinite(stoch.dLine, 'Stochastic %D', 115);
  for (const v of stoch.kLine) {
    if (v !== null) assert.ok(v >= 0 && v <= 100, `Stochastic %K out of bounds: ${v}`);
  }

  const cci = calcCCI(candles, 20);
  assertAllFinite(cci, 'CCI(20)', 115);

  const roc = calcROC(candles, 12);
  assertAllFinite(roc, 'ROC(12)', 120);

  const williams = calcWilliamsR(candles, 14);
  assertAllFinite(williams, 'Williams %R', 120);
  for (const v of williams) {
    if (v !== null) assert.ok(v >= -100 && v <= 0, `Williams %R out of bounds: ${v}`);
  }

  // 4. Volume Indicators: VWAP, OBV, Volume Profile, MFI, A/D Line
  const vwap = calcVWAP(candles, 60);
  assertAllFinite(vwap, 'VWAP(60)', 60);

  const obv = calcOBV(candles);
  assertAllFinite(obv, 'OBV', 140);

  const vp = calcVolumeProfile(candles, 20);
  assert.equal(vp.buckets.length, 20);
  assert.ok(vp.pocPrice > 0 && vp.vahPrice >= vp.valPrice, 'Volume Profile VAH >= VAL invariant failed');
  assert.equal(vp.buckets.filter((b) => b.isPOC).length, 1);

  const mfi = calcMFI(candles, 14);
  assertAllFinite(mfi, 'MFI(14)', 120);
  for (const v of mfi) {
    if (v !== null) assert.ok(v >= 0 && v <= 100, `MFI out of bounds: ${v}`);
  }

  const adLine = calcADLine(candles);
  assertAllFinite(adLine, 'A/D Line', 140);

  // 5. Volatility Indicators: Bollinger Bands, ATR, Keltner Channels, Donchian Channels
  const bb = calcBollingerBands(candles, 20, 2);
  assertAllFinite(bb.upper, 'BB Upper', 120);
  for (let i = 19; i < bb.middle.length; i++) {
    assert.ok(bb.upper[i]! >= bb.middle[i]! && bb.middle[i]! >= bb.lower[i]!);
  }

  const atr = calcATR(candles, 14);
  assertAllFinite(atr, 'ATR(14)', 120);
  for (const v of atr) {
    if (v !== null) assert.ok(v > 0, `ATR must be positive: ${v}`);
  }

  const kc = calcKeltnerChannels(candles, 20, 2);
  assertAllFinite(kc.upper, 'Keltner Upper', 120);
  for (let i = 20; i < kc.middle.length; i++) {
    if (kc.upper[i] !== null && kc.middle[i] !== null && kc.lower[i] !== null) {
      assert.ok(kc.upper[i]! >= kc.middle[i]! && kc.middle[i]! >= kc.lower[i]!);
    }
  }

  const dc = calcDonchianChannels(candles, 20);
  assertAllFinite(dc.upper, 'Donchian Upper', 120);
  for (let i = 19; i < dc.middle.length; i++) {
    assert.ok(dc.upper[i]! >= dc.middle[i]! && dc.middle[i]! >= dc.lower[i]!);
  }

  // 6. Black-Scholes Put-Call Parity & Greeks
  const S = 24700;
  const K = 24700;
  const T = 30 / 365;
  const r = 0.068;
  const sigma = 0.15;
  const call = blackScholes(S, K, T, r, sigma, 'CE');
  const put = blackScholes(S, K, T, r, sigma, 'PE');
  const lhs = call.price - put.price;
  const rhs = S - K * Math.exp(-r * T);
  assert.ok(Math.abs(lhs - rhs) < 0.15, `Put-Call Parity mismatch: LHS=${lhs}, RHS=${rhs}`);
  assert.ok(call.delta > 0.45 && call.delta < 0.65);
  assert.ok(Math.abs(call.delta - put.delta - 1) < 0.005);
  assert.ok(call.theta < 0 && call.vega > 0 && call.gamma > 0);
  assert.ok(Math.abs(call.gamma - put.gamma) < 0.0005);
  assert.ok(Math.abs(call.vega - put.vega) < 0.05);

  // 7. Options Strategy Payoffs
  const bullSpread = evaluateOptionsStrategy(
    [
      { id: '1', action: 'BUY', type: 'CE', strike: 24700, premium: 220, lots: 1, lotSize: 75, iv: 0.14, expiryDays: 14 },
      { id: '2', action: 'SELL', type: 'CE', strike: 24900, premium: 120, lots: 1, lotSize: 75, iv: 0.14, expiryDays: 14 },
    ],
    24700,
    14
  );
  assert.equal(bullSpread.netPremium, -7500);
  assert.equal(bullSpread.maxProfit, 7500);
  assert.equal(bullSpread.maxLoss, -7500);
  assert.ok(bullSpread.breakevens.some((b) => Math.abs(b - 24800) < 25));

  const nakedShortCall = evaluateOptionsStrategy(
    [{ id: '1', action: 'SELL', type: 'CE', strike: 25000, premium: 100, lots: 1, lotSize: 75, iv: 0.14, expiryDays: 7 }],
    24700,
    7
  );
  assert.equal(nakedShortCall.maxLoss, 'UNLIMITED');

  // 8. Indian Statutory Charges across ALL 4 Segments (zero slippage for exact check)
  const zeroSlip = {
    deliveryBrokerageFlat: 0,
    intradayBrokeragePct: 0.0003,
    intradayBrokerageCap: 20,
    fnoBrokerageFlat: 20,
    gstRate: 0.18,
    sebiTurnoverRate: 0.000001,
    slippageBps: 0,
  };
  const delBuy = calculateIndianOrderCharges('equity_delivery', 'BUY', 1000, 10, zeroSlip);
  assert.equal(delBuy.brokerage, 0);
  assert.equal(delBuy.stt, 10);
  assert.equal(delBuy.stampDuty, 1.5);

  const misSell = calculateIndianOrderCharges('equity_intraday', 'SELL', 1000, 100, zeroSlip);
  assert.equal(misSell.brokerage, 20); // capped at ₹20 on ₹1,00,000 turnover (0.03% = ₹30)
  assert.equal(misSell.stt, 25); // 0.025% sell-side STT
  assert.equal(misSell.stampDuty, 0);

  const futSell = calculateIndianOrderCharges('futures', 'SELL', 2000, 50, zeroSlip);
  assert.equal(futSell.brokerage, 20);
  assert.equal(futSell.stt, 20); // 0.02% sell-side STT on ₹1,00,000
  assert.equal(futSell.stampDuty, 0);

  const optSell = calculateIndianOrderCharges('options', 'SELL', 100, 75, zeroSlip);
  assert.equal(optSell.brokerage, 20);
  assert.equal(optSell.stt, 7.5); // 0.1% sell-side STT on ₹7,500 premium

  // 9. Zero-Look-Ahead Backtesting Invariance Proof
  const btConfig = {
    symbol: 'RELIANCE',
    initialCapital: 100000,
    segment: 'equity_delivery' as const,
    rules: [{ id: 'r1', type: 'supertrend_bullish' as const, param1: 10, enabled: true }],
    stopLossPct: 3,
    targetPct: 6,
    trailingStop: false,
    positionSizePct: 50,
  };
  const btOriginal = runBacktest(candles, btConfig);
  assert.ok(btOriginal.equityCurve.length > 50);
  assert.ok(btOriginal.finalEquity > 0);
  assert.ok(btOriginal.maxDrawdownPct >= 0);

  // Mutate the last 25 bars drastically: any trade that exited BEFORE the cutoff MUST be bit-for-bit identical!
  const cutoffIdx = candles.length - 25;
  const cutoffDate = candles[cutoffIdx].time;
  const mutatedCandles = candles.map((c, idx) =>
    idx >= cutoffIdx
      ? {
          ...c,
          open: c.open * 1.45,
          high: c.high * 1.55,
          low: c.low * 1.35,
          close: c.close * 1.5,
          volume: c.volume * 3,
        }
      : { ...c }
  );
  const btMutated = runBacktest(mutatedCandles, btConfig);
  const earlyOrig = btOriginal.trades.filter((t) => t.exitDate < cutoffDate);
  const earlyMut = btMutated.trades.filter((t) => t.exitDate < cutoffDate);
  assert.deepEqual(
    earlyOrig,
    earlyMut,
    'LOOK-AHEAD BIAS DETECTED: Mutating future candles altered historical trades prior to the cutoff!'
  );

  console.log(
    `ALL 21 INDICATORS, OPTIONS GREEKS/PARITY, 4-SEGMENT INDIAN CHARGES & ZERO-LOOK-AHEAD BACKTEST ASSERTIONS PASSED! (${earlyOrig.length} pre-cutoff trades verified invariant)`
  );
}

runMathVerificationSuite();

export type OptionType = 'CE' | 'PE';
export type OptionAction = 'BUY' | 'SELL';

export interface OptionGreeks {
  price: number;
  intrinsicValue: number;
  timeValue: number;
  delta: number;
  gamma: number;
  theta: number; // per calendar day
  vega: number;  // per 1% IV change
  rho: number;   // per 1% interest rate change
}

export interface OptionChainRow {
  strike: number;
  moneynessCE: 'ITM' | 'ATM' | 'OTM';
  moneynessPE: 'ITM' | 'ATM' | 'OTM';
  call: {
    ltp: number;
    iv: number;
    oi: number;
    changeOi: number;
    volume: number;
    greeks: OptionGreeks;
  };
  put: {
    ltp: number;
    iv: number;
    oi: number;
    changeOi: number;
    volume: number;
    greeks: OptionGreeks;
  };
}

export interface OptionStrategyLeg {
  id: string;
  action: OptionAction;
  type: OptionType;
  strike: number;
  premium: number;
  lots: number;
  lotSize: number;
  iv: number; // in decimal e.g. 0.145 for 14.5%
  expiryDays: number;
}

export interface StrategyPayoffSummary {
  points: Array<{
    spot: number;
    expiryPnl: number;
    t0Pnl: number;
  }>;
  netPremium: number; // positive = net credit, negative = net debit
  maxProfit: number | 'UNLIMITED';
  maxLoss: number | 'UNLIMITED';
  breakevens: number[];
  estimatedMargin: number;
  hasShortOptions: boolean;
  netGreeks: {
    delta: number;
    gamma: number;
    theta: number;
    vega: number;
    rho: number;
  };
}

// Standard Normal PDF
export function normPDF(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

// Standard Normal CDF (Abramowitz & Stegun formula 7.1.26, error < 7.5e-8)
export function normCDF(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x) / Math.sqrt(2);
  const t = 1 / (1 + 0.3275911 * ax);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf = 1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-ax * ax);
  return 0.5 * (1 + sign * erf);
}

/**
 * Exact Black-Scholes-Merton European option valuation and analytical Greeks.
 * @param spot Underlying spot price (₹)
 * @param strike Strike price (₹)
 * @param timeYears Time to expiry in years (days / 365)
 * @param riskFreeRate Annualized risk-free rate (e.g. 0.068 for 6.8% Indian RBI T-bill yield)
 * @param sigma Implied Volatility in decimal (e.g. 0.14 for 14%)
 * @param type 'CE' (Call) or 'PE' (Put)
 */
export function blackScholes(
  spot: number,
  strike: number,
  timeYears: number,
  riskFreeRate: number,
  sigma: number,
  type: OptionType
): OptionGreeks {
  const intrinsic = type === 'CE' ? Math.max(0, spot - strike) : Math.max(0, strike - spot);

  if (timeYears <= 1e-6 || sigma <= 1e-6) {
    return {
      price: Number(intrinsic.toFixed(2)),
      intrinsicValue: Number(intrinsic.toFixed(2)),
      timeValue: 0,
      delta: type === 'CE' ? (spot > strike ? 1 : 0) : spot < strike ? -1 : 0,
      gamma: 0,
      theta: 0,
      vega: 0,
      rho: 0,
    };
  }

  const sqrtT = Math.sqrt(timeYears);
  const d1 = (Math.log(spot / strike) + (riskFreeRate + 0.5 * sigma * sigma) * timeYears) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;
  const nd1 = normCDF(d1);
  const nd2 = normCDF(d2);
  const nNegD1 = normCDF(-d1);
  const nNegD2 = normCDF(-d2);
  const pdfD1 = normPDF(d1);
  const disc = Math.exp(-riskFreeRate * timeYears);

  let price: number;
  let delta: number;
  let thetaAnnual: number;
  let rhoAnnual: number;

  if (type === 'CE') {
    price = spot * nd1 - strike * disc * nd2;
    delta = nd1;
    thetaAnnual = -(spot * pdfD1 * sigma) / (2 * sqrtT) - riskFreeRate * strike * disc * nd2;
    rhoAnnual = strike * timeYears * disc * nd2;
  } else {
    price = strike * disc * nNegD2 - spot * nNegD1;
    delta = nd1 - 1;
    thetaAnnual = -(spot * pdfD1 * sigma) / (2 * sqrtT) + riskFreeRate * strike * disc * nNegD2;
    rhoAnnual = -strike * timeYears * disc * nNegD2;
  }

  const gamma = pdfD1 / (spot * sigma * sqrtT);
  const vegaPerPoint = (spot * pdfD1 * sqrtT) / 100; // per +1% IV
  const thetaDaily = thetaAnnual / 365;
  const rhoPerPct = rhoAnnual / 100; // per +1% interest rate

  return {
    price: Number(Math.max(0.05, price).toFixed(2)),
    intrinsicValue: Number(intrinsic.toFixed(2)),
    timeValue: Number(Math.max(0, price - intrinsic).toFixed(2)),
    delta: Number(delta.toFixed(4)),
    gamma: Number(gamma.toFixed(6)),
    theta: Number(thetaDaily.toFixed(2)),
    vega: Number(vegaPerPoint.toFixed(2)),
    rho: Number(rhoPerPct.toFixed(2)),
  };
}

/**
 * Generates a realistic NSE-style Option Chain anchored to underlying spot price, strike step,
 * skew-adjusted Implied Volatility smile, and deterministic OI/Volume distribution.
 */
export function buildOptionChain(
  symbol: string,
  spot: number,
  expiryDays = 7,
  baseIv = 0.145,
  riskFreeRate = 0.068
): {
  symbol: string;
  spot: number;
  atmStrike: number;
  strikeStep: number;
  lotSize: number;
  expiryDays: number;
  rows: OptionChainRow[];
} {
  const upper = symbol.toUpperCase();
  const strikeStep =
    upper === 'BANK NIFTY'
      ? 100
      : upper === 'NIFTY 50' || upper === 'NIFTY'
      ? 50
      : spot > 5000
      ? 100
      : spot > 1500
      ? 20
      : 10;

  const lotSizeMap: Record<string, number> = {
    'NIFTY 50': 75,
    NIFTY: 75,
    'BANK NIFTY': 30,
    RELIANCE: 250,
    TCS: 175,
    HDFCBANK: 550,
    INFY: 400,
    ICICIBANK: 700,
    SBIN: 750,
    ITC: 1600,
    BAJFINANCE: 125,
    TATAMOTORS: 550,
    LT: 150,
  };
  const lotSize = lotSizeMap[upper] ?? 250;
  const atmStrike = Math.round(spot / strikeStep) * strikeStep;
  const timeYears = Math.max(1 / 365, expiryDays / 365);

  const rows: OptionChainRow[] = [];
  for (let offset = -7; offset <= 7; offset++) {
    const strike = atmStrike + offset * strikeStep;
    // Volatility smile: OTM puts carry slightly higher skew in Indian index options
    const moneynessDist = (strike - spot) / spot;
    const smileAdj = Math.abs(moneynessDist) * 0.45 + (moneynessDist < 0 ? Math.abs(moneynessDist) * 0.28 : 0);
    const callIv = Number((baseIv + smileAdj).toFixed(4));
    const putIv = Number((baseIv + smileAdj + (moneynessDist < 0 ? 0.008 : 0.002)).toFixed(4));

    const callGreeks = blackScholes(spot, strike, timeYears, riskFreeRate, callIv, 'CE');
    const putGreeks = blackScholes(spot, strike, timeYears, riskFreeRate, putIv, 'PE');

    // Realistic bell-shaped OI concentrated at round psychological strikes (e.g., 24500, 25000)
    const distDecay = Math.exp(-0.18 * offset * offset);
    const roundBonus = strike % (strikeStep * 5) === 0 ? 1.85 : strike % (strikeStep * 2) === 0 ? 1.25 : 1;
    const baseOi = upper.includes('NIFTY') ? 4200000 : 850000;

    const callOi = Math.round(baseOi * distDecay * roundBonus * (offset >= 0 ? 1.25 : 0.72));
    const putOi = Math.round(baseOi * distDecay * roundBonus * (offset <= 0 ? 1.28 : 0.68));

    const callChangeOi = Math.round(callOi * ((offset > 0 ? 0.11 : -0.06) + ((offset * 17) % 5) * 0.01));
    const putChangeOi = Math.round(putOi * ((offset < 0 ? 0.13 : -0.05) + ((offset * 13) % 5) * 0.01));

    rows.push({
      strike,
      moneynessCE: offset < 0 ? 'ITM' : offset === 0 ? 'ATM' : 'OTM',
      moneynessPE: offset > 0 ? 'ITM' : offset === 0 ? 'ATM' : 'OTM',
      call: {
        ltp: callGreeks.price,
        iv: Number((callIv * 100).toFixed(2)),
        oi: callOi,
        changeOi: callChangeOi,
        volume: Math.round(callOi * 2.4),
        greeks: callGreeks,
      },
      put: {
        ltp: putGreeks.price,
        iv: Number((putIv * 100).toFixed(2)),
        oi: putOi,
        changeOi: putChangeOi,
        volume: Math.round(putOi * 2.2),
        greeks: putGreeks,
      },
    });
  }

  return { symbol: upper, spot, atmStrike, strikeStep, lotSize, expiryDays, rows };
}

/**
 * Evaluates a multi-leg Indian Options Strategy across underlying prices,
 * computing Expiry Payoff, T+0 Black-Scholes Payoff, Breakevens, Max Profit/Loss,
 * Estimated SPAN+Exposure Margin, and Net Strategy Greeks.
 */
export function evaluateOptionsStrategy(
  legs: OptionStrategyLeg[],
  currentSpot: number,
  simulatedDaysRemaining: number,
  ivShiftPct = 0, // e.g. +2 means +2% IV increase
  riskFreeRate = 0.068
): StrategyPayoffSummary {
  if (legs.length === 0) {
    return {
      points: [],
      netPremium: 0,
      maxProfit: 0,
      maxLoss: 0,
      breakevens: [],
      estimatedMargin: 0,
      hasShortOptions: false,
      netGreeks: { delta: 0, gamma: 0, theta: 0, vega: 0, rho: 0 },
    };
  }

  const strikes = legs.map((l) => l.strike);
  const minStrike = Math.min(...strikes, currentSpot);
  const maxStrike = Math.max(...strikes, currentSpot);
  const span = Math.max(currentSpot * 0.12, (maxStrike - minStrike) * 1.35);
  const lowSpot = Math.max(1, Math.round(minStrike - span * 0.6));
  const highSpot = Math.round(maxStrike + span * 0.6);
  const steps = 80;
  const stepSize = (highSpot - lowSpot) / steps;

  const tYears = Math.max(0, simulatedDaysRemaining / 365);

  const calcExpiryPnlAt = (s: number) => {
    let total = 0;
    for (const leg of legs) {
      const qty = leg.lots * leg.lotSize;
      const intrinsic = leg.type === 'CE' ? Math.max(0, s - leg.strike) : Math.max(0, leg.strike - s);
      const legPnl = leg.action === 'BUY' ? (intrinsic - leg.premium) * qty : (leg.premium - intrinsic) * qty;
      total += legPnl;
    }
    return Number(total.toFixed(2));
  };

  const calcT0PnlAt = (s: number) => {
    let total = 0;
    for (const leg of legs) {
      const qty = leg.lots * leg.lotSize;
      const effIv = Math.max(0.03, leg.iv + ivShiftPct / 100);
      const bs = blackScholes(s, leg.strike, tYears, riskFreeRate, effIv, leg.type);
      const legPnl = leg.action === 'BUY' ? (bs.price - leg.premium) * qty : (leg.premium - bs.price) * qty;
      total += legPnl;
    }
    return Number(total.toFixed(2));
  };

  const points: StrategyPayoffSummary['points'] = [];
  for (let i = 0; i <= steps; i++) {
    const s = Number((lowSpot + i * stepSize).toFixed(2));
    points.push({
      spot: s,
      expiryPnl: calcExpiryPnlAt(s),
      t0Pnl: calcT0PnlAt(s),
    });
  }

  // Exact Breakeven detection by linear interpolation across zero-crossings
  const breakevens: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    if ((prev.expiryPnl < 0 && curr.expiryPnl >= 0) || (prev.expiryPnl > 0 && curr.expiryPnl <= 0)) {
      const ratio = Math.abs(prev.expiryPnl) / (Math.abs(prev.expiryPnl) + Math.abs(curr.expiryPnl));
      const be = Number((prev.spot + ratio * (curr.spot - prev.spot)).toFixed(1));
      if (!breakevens.some((b) => Math.abs(b - be) < 1)) breakevens.push(be);
    }
  }

  // Analytical tail slope check for Unlimited Profit / Unlimited Loss as Spot -> infinity
  let upsideSlope = 0;
  let hasShortOptions = false;
  let netPremium = 0;

  for (const leg of legs) {
    const qty = leg.lots * leg.lotSize;
    if (leg.action === 'SELL') {
      hasShortOptions = true;
      netPremium += leg.premium * qty;
      if (leg.type === 'CE') upsideSlope -= qty;
    } else {
      netPremium -= leg.premium * qty;
      if (leg.type === 'CE') upsideSlope += qty;
    }
  }

  const allExpiry = points.map((p) => p.expiryPnl);
  const zeroPnl = calcExpiryPnlAt(0);
  const gridMax = Math.max(...allExpiry, zeroPnl);
  const gridMin = Math.min(...allExpiry, zeroPnl);

  const maxProfit: number | 'UNLIMITED' = upsideSlope > 0 ? 'UNLIMITED' : Number(gridMax.toFixed(2));
  const maxLoss: number | 'UNLIMITED' = upsideSlope < 0 ? 'UNLIMITED' : Number(gridMin.toFixed(2));

  // Net Greeks at current spot
  const netGreeks = { delta: 0, gamma: 0, theta: 0, vega: 0, rho: 0 };
  for (const leg of legs) {
    const sign = leg.action === 'BUY' ? 1 : -1;
    const qty = leg.lots * leg.lotSize;
    const effIv = Math.max(0.03, leg.iv + ivShiftPct / 100);
    const g = blackScholes(currentSpot, leg.strike, tYears, riskFreeRate, effIv, leg.type);
    netGreeks.delta += sign * g.delta * qty;
    netGreeks.gamma += sign * g.gamma * qty;
    netGreeks.theta += sign * g.theta * qty;
    netGreeks.vega += sign * g.vega * qty;
    netGreeks.rho += sign * g.rho * qty;
  }

  // Realistic Indian SPAN + Exposure Margin estimation
  let estimatedMargin = 0;
  if (!hasShortOptions) {
    // Option buying requires only upfront debit premium
    estimatedMargin = Math.max(0, -netPremium);
  } else {
    const shortLegs = legs.filter((l) => l.action === 'SELL');
    const longLegs = legs.filter((l) => l.action === 'BUY');
    const isHedged = longLegs.length > 0 && maxLoss !== 'UNLIMITED';
    for (const sl of shortLegs) {
      const notional = currentSpot * sl.lots * sl.lotSize;
      // Indian NSE SPAN+Exposure ~12-15% of notional for naked short, ~30-40% lower when hedged spread
      estimatedMargin += notional * (isHedged ? 0.045 : 0.135);
    }
    if (isHedged && typeof maxLoss === 'number') {
      estimatedMargin = Math.max(estimatedMargin, Math.abs(maxLoss) * 1.15);
    }
  }

  return {
    points,
    netPremium: Number(netPremium.toFixed(2)),
    maxProfit,
    maxLoss,
    breakevens,
    estimatedMargin: Math.round(estimatedMargin),
    hasShortOptions,
    netGreeks: {
      delta: Number(netGreeks.delta.toFixed(2)),
      gamma: Number(netGreeks.gamma.toFixed(4)),
      theta: Number(netGreeks.theta.toFixed(2)),
      vega: Number(netGreeks.vega.toFixed(2)),
      rho: Number(netGreeks.rho.toFixed(2)),
    },
  };
}

import {
  AlertTriangle,
  Bell,
  BellOff,
  BookMarked,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useStudio } from '../../context/StudioContext.tsx';
import { calculateIndianOrderCharges, DEFAULT_INDIAN_CHARGES, TradeSegment } from '../../lib/quant/charges.ts';
import { cn, formatINR, formatIST, formatSignedPct } from '../../lib/utils.ts';
import { CorporateActionItem, DataProvenanceStatus } from '../../types/market.ts';
import { ProvenanceBar } from '../common/ProvenanceBar.tsx';

type ToolsTab = 'calculators' | 'calendars' | 'glossary' | 'alerts';
type CalcId =
  | 'sip'
  | 'lumpsum'
  | 'cagr'
  | 'position_sizing'
  | 'brokerage'
  | 'tax'
  | 'dividend'
  | 'diversification';

interface GlossaryTerm {
  term: string;
  category: 'Market Structure' | 'Fundamental' | 'Technical' | 'Derivatives' | 'Quant & Risk' | 'Tax & Regulation';
  definition: string;
  indianContext: string;
}

const FINANCIAL_GLOSSARY: GlossaryTerm[] = [
  {
    term: 'SEBI (Securities and Exchange Board of India)',
    category: 'Tax & Regulation',
    definition: 'The statutory regulatory authority governing securities markets, exchanges, brokers, mutual funds, and investor protection in India.',
    indianContext: 'Enforces T+1 settlement, ASBA IPO rules, circuit limits, and F&O margin norms.',
  },
  {
    term: 'Demat Account (NSDL / CDSL)',
    category: 'Market Structure',
    definition: 'Dematerialized account that holds electronic equity shares, ETFs, and bonds safely with a central depository.',
    indianContext: 'Every Indian equity investor needs a Demat account linked to a Trading account to take CNC delivery.',
  },
  {
    term: 'ASBA (Application Supported by Blocked Amount)',
    category: 'Market Structure',
    definition: 'SEBI-mandated IPO application workflow where funds stay blocked in the investor bank account and are debited only upon allotment.',
    indianContext: 'Available via UPI mandates and NetBanking for Mainboard and SME IPOs.',
  },
  {
    term: 'T+1 Settlement',
    category: 'Market Structure',
    definition: 'Trade date plus one business day settlement cycle for transferring shares to Demat and funds to bank accounts.',
    indianContext: 'NSE and BSE migrated all equities to T+1 settlement, reducing counterparty risk and freeing capital faster.',
  },
  {
    term: 'Circuit Breaker / Price Band',
    category: 'Market Structure',
    definition: 'Automated upper and lower daily price limits (2%, 5%, 10%, 20% for stocks; 10%, 15%, 20% for indices) that pause extreme volatility.',
    indianContext: 'F&O-eligible stocks have dynamic price bands that relax after cooling-off periods.',
  },
  {
    term: 'STT (Securities Transaction Tax)',
    category: 'Tax & Regulation',
    definition: 'Direct statutory tax levied on the value of equities and derivatives traded on recognized Indian stock exchanges.',
    indianContext: '0.1% on both sides for Equity Delivery, 0.025% sell-side for Intraday, 0.02% sell-side for Futures, and 0.1% sell-side on Option premium.',
  },
  {
    term: 'STCG & LTCG (Capital Gains Tax)',
    category: 'Tax & Regulation',
    definition: 'Short-Term Capital Gains (<12 months holding for listed equity) and Long-Term Capital Gains (≥12 months holding).',
    indianContext: 'Under current Indian tax rules: Listed Equity STCG is taxed at 20%; LTCG is taxed at 12.5% above ₹1.25 Lakh annual exemption, plus 4% cess.',
  },
  {
    term: 'P/E Ratio (Price-to-Earnings)',
    category: 'Fundamental',
    definition: 'Market price per share divided by Earnings Per Share (EPS), measuring how many rupees investors pay per ₹1 of annual profit.',
    indianContext: 'Always compare P/E against sector peers (e.g., IT vs PSU Banks) and historical 5-year median P/E.',
  },
  {
    term: 'ROE & ROCE',
    category: 'Fundamental',
    definition: 'Return on Equity (Net Profit / Shareholders Equity) and Return on Capital Employed (EBIT / Capital Employed).',
    indianContext: 'Quality Indian compounders typically sustain ROCE > 18%–20% without excessive debt.',
  },
  {
    term: 'EV / EBITDA',
    category: 'Fundamental',
    definition: 'Enterprise Value divided by Earnings Before Interest, Tax, Depreciation, and Amortization — capital-structure neutral valuation multiple.',
    indianContext: 'Preferred over P/E for capital-intensive Indian sectors like telecom, steel, cement, and power.',
  },
  {
    term: 'Free Cash Flow (FCF)',
    category: 'Fundamental',
    definition: 'Operating Cash Flow minus Capital Expenditure (CapEx) — actual cash left over for dividends, buybacks, or debt reduction.',
    indianContext: 'Comparing Operating Cash Flow to Net Profit exposes aggressive accounting or stretched receivables.',
  },
  {
    term: 'Promoter Holding & Pledging',
    category: 'Fundamental',
    definition: 'Percentage of equity owned by founders/promoters and any portion pledged as collateral for loans.',
    indianContext: 'High promoter pledging (>20%) creates forced-liquidation risk during market drawdowns.',
  },
  {
    term: 'Margin of Safety',
    category: 'Fundamental',
    definition: 'Discount between a stock’s estimated intrinsic value and its market price to absorb forecasting errors.',
    indianContext: 'Core value-investing safeguard against earnings cyclicality and macro shocks.',
  },
  {
    term: 'Corporate Action (Dividend, Bonus, Split)',
    category: 'Fundamental',
    definition: 'Board-approved events affecting shareholders, tracked with Ex-Date and Record Date on NSE/BSE.',
    indianContext: 'Buy before the Ex-Date (T-1) to be eligible for dividends, bonus shares, or stock splits.',
  },
  {
    term: 'OHLCV Candle',
    category: 'Technical',
    definition: 'Open, High, Low, Close prices and Traded Volume summarized over a fixed time interval (5m, 1H, 1D, 1W).',
    indianContext: 'Official NSE Bhavcopy files publish end-of-day OHLCV across all EQ series securities.',
  },
  {
    term: 'EMA (Exponential Moving Average)',
    category: 'Technical',
    definition: 'Weighted moving average applying smoothing multiplier k = 2/(n+1) so recent candles react faster than SMA.',
    indianContext: 'EMA 20 / EMA 50 / EMA 200 are widely tracked across NIFTY 50 swing setups.',
  },
  {
    term: 'RSI (Relative Strength Index)',
    category: 'Technical',
    definition: 'Wilder-smoothed momentum oscillator bounded between 0 and 100 measuring average gains vs average losses.',
    indianContext: 'Values >70 indicate overbought momentum (or strong uptrend); <30 indicates oversold zones.',
  },
  {
    term: 'MACD (Moving Average Convergence Divergence)',
    category: 'Technical',
    definition: 'Trend-momentum indicator tracking EMA(12) minus EMA(26), a 9-period Signal EMA, and their Histogram difference.',
    indianContext: 'Histogram turning positive above the zero line confirms trend acceleration.',
  },
  {
    term: 'Supertrend',
    category: 'Technical',
    definition: 'ATR-based trailing trend band that flips bullish or bearish only when a candle closes beyond the active band.',
    indianContext: 'Popular among Indian equity and NIFTY/BANKNIFTY trend followers using (10, 3) parameters.',
  },
  {
    term: 'VWAP (Volume Weighted Average Price)',
    category: 'Technical',
    definition: 'Cumulative (Typical Price × Volume) / Cumulative Volume — the benchmark execution price for institutional desks.',
    indianContext: 'Intraday traders treat price above VWAP as institutional accumulation and below VWAP as distribution.',
  },
  {
    term: 'ATR (Average True Range)',
    category: 'Technical',
    definition: 'Wilder-smoothed measure of absolute price volatility accounting for overnight gaps between sessions.',
    indianContext: 'Used to size volatility-adjusted stop losses (e.g., 1.5× or 2× ATR below entry).',
  },
  {
    term: 'Bollinger Bands',
    category: 'Technical',
    definition: 'SMA(20) flanked by ±2 standard deviation bands that expand during volatility bursts and contract during squeezes.',
    indianContext: 'Narrow bandwidth squeezes frequently precede directional breakouts.',
  },
  {
    term: 'ADX (Average Directional Index)',
    category: 'Technical',
    definition: 'Measures trend strength (0–100) regardless of direction; >25 signals a strong trend, <20 indicates sideways range.',
    indianContext: 'Combining ADX > 25 with Supertrend filters out sideways whipsaws.',
  },
  {
    term: 'Call Option (CE) & Put Option (PE)',
    category: 'Derivatives',
    definition: 'European-style contracts granting the buyer the right (not obligation) to buy (CE) or sell (PE) the underlying at a strike price on expiry.',
    indianContext: 'NSE index options (NIFTY, BANKNIFTY) are European cash-settled contracts.',
  },
  {
    term: 'Black-Scholes-Merton Model',
    category: 'Derivatives',
    definition: 'Closed-form pricing model estimating European option fair value from Spot, Strike, Time to Expiry, Risk-Free Rate, and Implied Volatility.',
    indianContext: 'Provides analytical sensitivities (Delta, Gamma, Theta, Vega, Rho) for hedging portfolios.',
  },
  {
    term: 'Delta, Gamma, Theta, Vega',
    category: 'Derivatives',
    definition: 'Option Greeks measuring sensitivity to underlying price (Delta), Delta curvature (Gamma), daily time decay (Theta), and IV shifts (Vega).',
    indianContext: 'Option buyers fight negative Theta decay every calendar day, especially in expiry week.',
  },
  {
    term: 'Put-Call Parity',
    category: 'Derivatives',
    definition: 'No-arbitrage identity linking European calls and puts of identical strike and expiry: C − P = S − K·e^(−rT).',
    indianContext: 'Ensures synthetic futures and option spreads remain consistently priced.',
  },
  {
    term: 'Implied Volatility (IV) & India VIX',
    category: 'Derivatives',
    definition: 'Forward-looking annualized volatility embedded in option premiums; India VIX tracks 30-day expected NIFTY 50 volatility.',
    indianContext: 'IV typically spikes ahead of RBI policy, Union Budget, or quarterly results and collapses afterward (IV Crush).',
  },
  {
    term: 'Open Interest (OI) & Put-Call Ratio (PCR)',
    category: 'Derivatives',
    definition: 'Total outstanding open futures/options contracts; PCR compares Put OI to Call OI to gauge hedging sentiment.',
    indianContext: 'Heavy Call OI often marks perceived near-term resistance; heavy Put OI marks support.',
  },
  {
    term: 'CAGR (Compound Annual Growth Rate)',
    category: 'Quant & Risk',
    definition: 'Smoothed annualized return rate: (Ending Value / Starting Value)^(1/n) − 1.',
    indianContext: 'Essential for comparing multi-year SIP/Lump-Sum equity performance against FD and inflation.',
  },
  {
    term: 'Sharpe & Sortino Ratio',
    category: 'Quant & Risk',
    definition: 'Excess return over risk-free rate divided by total volatility (Sharpe) or downside-only volatility (Sortino).',
    indianContext: 'In India, the 91-day T-Bill / 10Y G-Sec yield (~6.5%–7%) serves as the risk-free benchmark.',
  },
  {
    term: 'Maximum Drawdown (MDD)',
    category: 'Quant & Risk',
    definition: 'Largest peak-to-trough percentage drop in portfolio equity before a new peak is achieved.',
    indianContext: 'A 50% drawdown requires a +100% gain just to recover to breakeven.',
  },
  {
    term: 'Look-Ahead Bias',
    category: 'Quant & Risk',
    definition: 'Critical backtesting flaw where a strategy accidentally uses future price/close data before it was known in real time.',
    indianContext: 'Prevented by evaluating signals on bar t−1 close and filling orders at bar t open.',
  },
  {
    term: 'Survivorship Bias',
    category: 'Quant & Risk',
    definition: 'Distortion from testing strategies only on today’s surviving NIFTY 50 stocks while ignoring delisted or demoted firms.',
    indianContext: 'Inflates historical backtest returns if delisted constituents are excluded.',
  },
  {
    term: 'Slippage & Impact Cost',
    category: 'Quant & Risk',
    definition: 'Difference between expected signal price and actual fill price caused by bid-ask spread and order-book depth.',
    indianContext: 'Higher in mid/small-cap stocks and illiquid far-OTM options than NIFTY 50 futures.',
  },
  {
    term: 'Herfindahl-Hirschman Index (HHI)',
    category: 'Quant & Risk',
    definition: 'Sum of squared portfolio weights (Σ w_i²), measuring concentration risk (1/HHI gives effective equal-weighted holdings).',
    indianContext: 'Helps retail investors detect hidden over-concentration in a single sector like BFSI or IT.',
  },
];

const NSE_HOLIDAYS_REFERENCE = [
  { date: '26 Jan', occasion: 'Republic Day', segment: 'NSE / BSE Equity & F&O Closed' },
  { date: 'Feb / Mar', occasion: 'Mahashivratri & Holi', segment: 'NSE / BSE Equity & F&O Closed' },
  { date: 'Mar / Apr', occasion: 'Id-Ul-Fitr / Shri Ram Navami / Mahavir Jayanti', segment: 'NSE / BSE Equity & F&O Closed' },
  { date: 'Apr', occasion: 'Good Friday & Dr. Baba Saheb Ambedkar Jayanti', segment: 'NSE / BSE Equity & F&O Closed' },
  { date: '01 May', occasion: 'Maharashtra Day', segment: 'NSE / BSE Equity & F&O Closed' },
  { date: '15 Aug', occasion: 'Independence Day', segment: 'NSE / BSE Equity & F&O Closed' },
  { date: '02 Oct', occasion: 'Mahatma Gandhi Jayanti', segment: 'NSE / BSE Equity & F&O Closed' },
  { date: 'Oct / Nov', occasion: 'Diwali Laxmi Pujan (Muhurat Trading) & Balipratipada', segment: 'Special 1-hr Muhurat Session Only' },
  { date: 'Nov', occasion: 'Prakash Gurpurb Sri Guru Nanak Dev', segment: 'NSE / BSE Equity & F&O Closed' },
  { date: '25 Dec', occasion: 'Christmas', segment: 'NSE / BSE Equity & F&O Closed' },
];

const EARNINGS_WINDOWS = [
  { quarter: 'Q1 (Apr–Jun)', window: 'Mid Jul – Mid Aug', highlights: 'IT bellwethers (TCS, INFY, HCLTECH) kick off filings, followed by HDFC/ICICI Bank & Reliance.' },
  { quarter: 'Q2 (Jul–Sep)', window: 'Mid Oct – Mid Nov', highlights: 'Half-yearly Balance Sheet & Cash Flow statements disclosed alongside festive demand commentary.' },
  { quarter: 'Q3 (Oct–Dec)', window: 'Mid Jan – Mid Feb', highlights: 'Post-festive retail/auto margins, winter power/cement volumes, and pre-Budget sector positioning.' },
  { quarter: 'Q4 (Jan–Mar)', window: 'Mid Apr – End May', highlights: 'Full-year audited FY results, final dividend declarations, and next-year CapEx / revenue guidance.' },
];

interface CorporateActionsCalendarPayload {
  dataStatus: DataProvenanceStatus;
  sourceLabel: string;
  fetchedAt: string;
  actions: CorporateActionItem[];
  error?: string;
}

export function ToolsCalculatorsView() {
  const { workspace, stocks, addPriceAlert, removePriceAlert, togglePriceAlert, openStockIn } = useStudio();
  const [activeTab, setActiveTab] = useState<ToolsTab>('calculators');
  const [activeCalc, setActiveCalc] = useState<CalcId>('sip');

  // --- 1. SIP Calculator ---
  const [sipMonthly, setSipMonthly] = useState(15000);
  const [sipRate, setSipRate] = useState(12);
  const [sipYears, setSipYears] = useState(15);
  const [sipInflation, setSipInflation] = useState(6);

  const sipStats = useMemo(() => {
    const n = Math.max(1, sipYears * 12);
    const i = sipRate / 100 / 12;
    const invested = sipMonthly * n;
    const futureValue = i > 0 ? sipMonthly * ((Math.pow(1 + i, n) - 1) / i) * (1 + i) : invested;
    const gain = futureValue - invested;
    const realValue = futureValue / Math.pow(1 + sipInflation / 100, sipYears);
    return { invested, futureValue, gain, realValue };
  }, [sipMonthly, sipRate, sipYears, sipInflation]);

  // --- 2. Lump Sum Calculator ---
  const [lumpPrincipal, setLumpPrincipal] = useState(500000);
  const [lumpRate, setLumpRate] = useState(13);
  const [lumpYears, setLumpYears] = useState(10);
  const [lumpInflation, setLumpInflation] = useState(6);

  const lumpStats = useMemo(() => {
    const fv = lumpPrincipal * Math.pow(1 + lumpRate / 100, lumpYears);
    const gain = fv - lumpPrincipal;
    const realValue = fv / Math.pow(1 + lumpInflation / 100, lumpYears);
    const multiple = lumpPrincipal > 0 ? fv / lumpPrincipal : 0;
    return { fv, gain, realValue, multiple };
  }, [lumpPrincipal, lumpRate, lumpYears, lumpInflation]);

  // --- 3. CAGR Calculator ---
  const [cagrStart, setCagrStart] = useState(100000);
  const [cagrEnd, setCagrEnd] = useState(310585);
  const [cagrYears, setCagrYears] = useState(10);

  const cagrStats = useMemo(() => {
    const safeStart = Math.max(1, cagrStart);
    const safeEnd = Math.max(1, cagrEnd);
    const safeYears = Math.max(0.1, cagrYears);
    const cagrPct = (Math.pow(safeEnd / safeStart, 1 / safeYears) - 1) * 100;
    const absPct = ((safeEnd - safeStart) / safeStart) * 100;
    return { cagrPct, absPct, multiple: safeEnd / safeStart };
  }, [cagrStart, cagrEnd, cagrYears]);

  // --- 4. Risk/Reward & Position Sizing ---
  const [posCapital, setPosCapital] = useState(100000);
  const [posRiskPct, setPosRiskPct] = useState(1);
  const [posEntry, setPosEntry] = useState(1450);
  const [posStop, setPosStop] = useState(1410);
  const [posTarget, setPosTarget] = useState(1550);

  const posStats = useMemo(() => {
    const riskPerShare = Math.abs(posEntry - posStop);
    const rewardPerShare = Math.abs(posTarget - posEntry);
    const maxRiskAmount = (posCapital * posRiskPct) / 100;
    const qtyByRisk = riskPerShare > 0 ? Math.floor(maxRiskAmount / riskPerShare) : 0;
    const qtyByCapital = posEntry > 0 ? Math.floor(posCapital / posEntry) : 0;
    const recommendedQty = Math.min(qtyByRisk, qtyByCapital);
    const capitalUsed = recommendedQty * posEntry;
    const actualRisk = recommendedQty * riskPerShare;
    const potentialReward = recommendedQty * rewardPerShare;
    const rrRatio = riskPerShare > 0 ? rewardPerShare / riskPerShare : 0;
    const breakevenWinRate = rrRatio > 0 ? (1 / (1 + rrRatio)) * 100 : 100;
    return {
      riskPerShare,
      rewardPerShare,
      maxRiskAmount,
      recommendedQty,
      capitalUsed,
      actualRisk,
      potentialReward,
      rrRatio,
      breakevenWinRate,
    };
  }, [posCapital, posRiskPct, posEntry, posStop, posTarget]);

  // --- 5. Indian Brokerage & Statutory Charges ---
  const [brkSegment, setBrkSegment] = useState<TradeSegment>('equity_delivery');
  const [brkBuyPrice, setBrkBuyPrice] = useState(1400);
  const [brkSellPrice, setBrkSellPrice] = useState(1440);
  const [brkQty, setBrkQty] = useState(100);
  const [brkSlippageBps, setBrkSlippageBps] = useState(0);

  const brkStats = useMemo(() => {
    const cfg = { ...DEFAULT_INDIAN_CHARGES, slippageBps: brkSlippageBps };
    const buy = calculateIndianOrderCharges(brkSegment, 'BUY', brkBuyPrice, brkQty, cfg);
    const sell = calculateIndianOrderCharges(brkSegment, 'SELL', brkSellPrice, brkQty, cfg);
    const grossPnl = (sell.executionPrice - buy.executionPrice) * brkQty;
    const totalCharges = Number((buy.totalCharges + sell.totalCharges).toFixed(2));
    const netPnl = Number((grossPnl - totalCharges).toFixed(2));
    const breakevenPts = brkQty > 0 ? totalCharges / brkQty : 0;
    return { buy, sell, grossPnl, totalCharges, netPnl, breakevenPts };
  }, [brkSegment, brkBuyPrice, brkSellPrice, brkQty, brkSlippageBps]);

  // --- 6. Indian Capital Gains Tax Estimator ---
  const [taxGainType, setTaxGainType] = useState<'STCG' | 'LTCG'>('LTCG');
  const [taxBuyVal, setTaxBuyVal] = useState(500000);
  const [taxSellVal, setTaxSellVal] = useState(820000);
  const [taxPrevLtcgUsed, setTaxPrevLtcgUsed] = useState(0);

  const taxStats = useMemo(() => {
    const grossGain = Math.max(0, taxSellVal - taxBuyVal);
    const exemptionLimit = taxGainType === 'LTCG' ? Math.max(0, 125000 - taxPrevLtcgUsed) : 0;
    const exemptApplied = Math.min(grossGain, exemptionLimit);
    const taxableGain = Math.max(0, grossGain - exemptApplied);
    const baseRate = taxGainType === 'STCG' ? 0.2 : 0.125;
    const baseTax = taxableGain * baseRate;
    const cess = baseTax * 0.04;
    const totalTax = baseTax + cess;
    const postTaxGain = grossGain - totalTax;
    const effectiveRate = grossGain > 0 ? (totalTax / grossGain) * 100 : 0;
    return { grossGain, exemptApplied, taxableGain, baseRate, baseTax, cess, totalTax, postTaxGain, effectiveRate };
  }, [taxGainType, taxBuyVal, taxSellVal, taxPrevLtcgUsed]);

  // --- 7. Dividend Income & Yield-on-Cost ---
  const [divShares, setDivShares] = useState(200);
  const [divBuyPrice, setDivBuyPrice] = useState(400);
  const [divCurrPrice, setDivCurrPrice] = useState(460);
  const [divPerShare, setDivPerShare] = useState(14);
  const [divGrowthPct, setDivGrowthPct] = useState(7);
  const [divYears, setDivYears] = useState(10);

  const divStats = useMemo(() => {
    const annualIncome = divShares * divPerShare;
    const yoc = divBuyPrice > 0 ? (divPerShare / divBuyPrice) * 100 : 0;
    const currentYield = divCurrPrice > 0 ? (divPerShare / divCurrPrice) * 100 : 0;
    const futureDps = divPerShare * Math.pow(1 + divGrowthPct / 100, divYears);
    const futureAnnualIncome = divShares * futureDps;
    const futureYoc = divBuyPrice > 0 ? (futureDps / divBuyPrice) * 100 : 0;
    return { annualIncome, yoc, currentYield, futureAnnualIncome, futureYoc };
  }, [divShares, divBuyPrice, divCurrPrice, divPerShare, divGrowthPct, divYears]);

  // --- 8. Portfolio Diversification & Concentration Risk ---
  const [allocations, setAllocations] = useState([
    { id: '1', name: 'HDFCBANK', sector: 'BFSI', weight: 22 },
    { id: '2', name: 'RELIANCE', sector: 'Energy & Retail', weight: 20 },
    { id: '3', name: 'TCS', sector: 'IT Services', weight: 18 },
    { id: '4', name: 'SUNPHARMA', sector: 'Healthcare', weight: 15 },
    { id: '5', name: 'ITC', sector: 'FMCG', weight: 15 },
    { id: '6', name: 'LT', sector: 'Infrastructure', weight: 10 },
  ]);

  const divRiskStats = useMemo(() => {
    const totalWeight = allocations.reduce((s, a) => s + Math.max(0, a.weight), 0) || 1;
    const normalized = allocations.map((a) => ({ ...a, pct: (Math.max(0, a.weight) / totalWeight) * 100 }));
    const hhi = normalized.reduce((s, a) => s + Math.pow(a.pct / 100, 2), 0);
    const effectiveHoldings = hhi > 0 ? 1 / hhi : 0;
    const sectorMap = new Map<string, number>();
    normalized.forEach((a) => sectorMap.set(a.sector, (sectorMap.get(a.sector) ?? 0) + a.pct));
    const sectors = Array.from(sectorMap.entries())
      .map(([sector, pct]) => ({ sector, pct }))
      .sort((a, b) => b.pct - a.pct);
    const maxStock = Math.max(...normalized.map((a) => a.pct), 0);
    const maxSector = sectors[0]?.pct ?? 0;
    const riskLevel =
      maxStock > 30 || maxSector > 45
        ? 'High Concentration'
        : maxStock > 20 || maxSector > 35
          ? 'Moderate Concentration'
          : 'Well Diversified';
    return { totalWeight, normalized, hhi, effectiveHoldings, sectors, maxStock, maxSector, riskLevel };
  }, [allocations]);

  // --- Live NSE Corporate Actions Calendar ---
  const [corpCalendar, setCorpCalendar] = useState<CorporateActionsCalendarPayload | null>(null);
  const [corpLoading, setCorpLoading] = useState(false);
  const [corpQuery, setCorpQuery] = useState('');

  const loadCorporateActions = useCallback(async () => {
    setCorpLoading(true);
    try {
      const res = await fetch('/api/market/corporate-actions');
      const data = (await res.json()) as CorporateActionsCalendarPayload;
      setCorpCalendar(data);
    } catch (e) {
      setCorpCalendar({
        dataStatus: 'UNAVAILABLE',
        sourceLabel: 'NSE Bhavcopy MCP (nse-bhavcopy)',
        fetchedAt: new Date().toISOString(),
        actions: [],
        error: e instanceof Error ? e.message : 'Unable to reach corporate actions endpoint.',
      });
    } finally {
      setCorpLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'calendars' && !corpCalendar && !corpLoading) {
      void loadCorporateActions();
    }
  }, [activeTab, corpCalendar, corpLoading, loadCorporateActions]);

  const filteredCorpActions = useMemo(() => {
    const list = corpCalendar?.actions ?? [];
    const q = corpQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (a) =>
        a.symbol.toLowerCase().includes(q) ||
        a.purpose.toLowerCase().includes(q) ||
        a.exDate.toLowerCase().includes(q)
    );
  }, [corpCalendar, corpQuery]);

  // --- Glossary Search ---
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [glossaryCategory, setGlossaryCategory] = useState<string>('ALL');
  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase();
    return FINANCIAL_GLOSSARY.filter((g) => {
      if (glossaryCategory !== 'ALL' && g.category !== glossaryCategory) return false;
      if (!q) return true;
      return (
        g.term.toLowerCase().includes(q) ||
        g.definition.toLowerCase().includes(q) ||
        g.indianContext.toLowerCase().includes(q)
      );
    });
  }, [glossaryQuery, glossaryCategory]);

  // --- Watchlist Price Alerts ---
  const [alertSymbol, setAlertSymbol] = useState(stocks[0]?.symbol || 'RELIANCE');
  const [alertCondition, setAlertCondition] = useState<'ABOVE' | 'BELOW'>('ABOVE');
  const [alertTarget, setAlertTarget] = useState('');
  const [alertNote, setAlertNote] = useState('');

  const priceMap = useMemo(() => new Map(stocks.map((s) => [s.symbol, s])), [stocks]);
  const selectedAlertStock = priceMap.get(alertSymbol);

  const evaluatedAlerts = useMemo(() => {
    return workspace.priceAlerts.map((alert) => {
      const stock = priceMap.get(alert.symbol);
      const currentPrice = stock?.price ?? null;
      const triggered =
        alert.active &&
        currentPrice !== null &&
        (alert.condition === 'ABOVE' ? currentPrice >= alert.targetPrice : currentPrice <= alert.targetPrice);
      const distPct =
        currentPrice && currentPrice > 0 ? ((alert.targetPrice - currentPrice) / currentPrice) * 100 : null;
      return { alert, currentPrice, triggered, distPct };
    });
  }, [workspace.priceAlerts, priceMap]);

  const triggeredCount = evaluatedAlerts.filter((e) => e.triggered).length;

  const handleCreateAlert = (e: React.FormEvent) => {
    e.preventDefault();
    const numericTarget = Number(alertTarget);
    if (!alertSymbol || !Number.isFinite(numericTarget) || numericTarget <= 0) return;
    addPriceAlert({
      symbol: alertSymbol,
      condition: alertCondition,
      targetPrice: numericTarget,
      note: alertNote.trim() || undefined,
    });
    setAlertTarget('');
    setAlertNote('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Financial Calculators, Live NSE Calendars, Glossary & Alerts
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Precision Indian market math calculators, live NSE corporate action ex-dates, 36-term financial dictionary, and watchlist price alerts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'calculators', label: 'Calculators (8)', icon: Calculator },
              { id: 'calendars', label: 'NSE Calendars', icon: Calendar },
              { id: 'glossary', label: 'Glossary (36)', icon: BookMarked },
              {
                id: 'alerts',
                label: triggeredCount > 0 ? `Price Alerts (${triggeredCount} Hit)` : `Price Alerts (${workspace.priceAlerts.length})`,
                icon: Bell,
              },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors',
                  activeTab === t.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: FINANCIAL CALCULATORS */}
      {activeTab === 'calculators' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Calculator Selector */}
          <div className="lg:col-span-3 space-y-1.5">
            {(
              [
                { id: 'sip', title: 'SIP Wealth Calculator', sub: 'Monthly SIP + inflation' },
                { id: 'lumpsum', title: 'Lump Sum Compounding', sub: 'One-time compounding' },
                { id: 'cagr', title: 'CAGR Calculator', sub: 'Annualized return rate' },
                { id: 'position_sizing', title: 'Position Sizing & R:R', sub: 'Risk-controlled quantity' },
                { id: 'brokerage', title: 'Indian Brokerage & STT', sub: 'Delivery, MIS, FUT, OPT' },
                { id: 'tax', title: 'Indian Capital Gains Tax', sub: 'STCG 20% · LTCG 12.5%' },
                { id: 'dividend', title: 'Dividend & Yield-on-Cost', sub: 'Compounding dividend yield' },
                { id: 'diversification', title: 'Diversification & HHI Lab', sub: 'Concentration risk audit' },
              ] as const
            ).map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveCalc(c.id)}
                className={cn(
                  'w-full text-left px-3.5 py-3 rounded-xl border transition-colors',
                  activeCalc === c.id
                    ? 'border-blue-600 bg-blue-600/10 text-blue-700 dark:text-blue-400'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                )}
              >
                <div className="text-sm font-semibold">{c.title}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{c.sub}</div>
              </button>
            ))}
          </div>

          {/* Calculator Workspace */}
          <div className="lg:col-span-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
            {activeCalc === 'sip' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    SIP Wealth & Inflation-Adjusted Calculator
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Formula: FV = P × [((1 + r)^n − 1) / r] × (1 + r), discounted by Indian CPI inflation to show real purchasing power.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="text-xs">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">Monthly SIP (₹)</span>
                    <input
                      type="number"
                      min={500}
                      step={500}
                      value={sipMonthly}
                      onChange={(e) => setSipMonthly(Math.max(0, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">Expected Annual Return (%)</span>
                    <input
                      type="number"
                      min={1}
                      max={35}
                      step={0.5}
                      value={sipRate}
                      onChange={(e) => setSipRate(Math.max(0, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">Time Horizon (Years)</span>
                    <input
                      type="number"
                      min={1}
                      max={45}
                      value={sipYears}
                      onChange={(e) => setSipYears(Math.max(1, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="text-slate-600 dark:text-slate-300 font-medium">Expected Inflation (% p.a.)</span>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      step={0.5}
                      value={sipInflation}
                      onChange={(e) => setSipInflation(Math.max(0, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Total Invested</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold">{formatINR(sipStats.invested, 0)}</div>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Compounded Gain</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatINR(sipStats.gain, 0)}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-blue-600/10 border border-blue-500/30">
                    <div className="text-xs text-blue-700 dark:text-blue-300">Nominal Corpus</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-blue-700 dark:text-blue-300">
                      {formatINR(sipStats.futureValue, 0)}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Today&apos;s Purchasing Power</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold">{formatINR(sipStats.realValue, 0)}</div>
                  </div>
                </div>
              </div>
            )}

            {activeCalc === 'lumpsum' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold">Lump Sum Investment Calculator</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Computes multi-year compounding for a single capital deployment alongside inflation-adjusted real wealth.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Initial Investment (₹)</span>
                    <input
                      type="number"
                      min={1000}
                      step={10000}
                      value={lumpPrincipal}
                      onChange={(e) => setLumpPrincipal(Math.max(0, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Annual Return (%)</span>
                    <input
                      type="number"
                      min={1}
                      max={40}
                      step={0.5}
                      value={lumpRate}
                      onChange={(e) => setLumpRate(Math.max(0, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Duration (Years)</span>
                    <input
                      type="number"
                      min={1}
                      max={45}
                      value={lumpYears}
                      onChange={(e) => setLumpYears(Math.max(1, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Inflation Rate (%)</span>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      step={0.5}
                      value={lumpInflation}
                      onChange={(e) => setLumpInflation(Math.max(0, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                  <div className="p-4 rounded-lg bg-blue-600/10 border border-blue-500/30">
                    <div className="text-xs text-blue-700 dark:text-blue-300">Future Value</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-blue-700 dark:text-blue-300">
                      {formatINR(lumpStats.fv, 0)}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Wealth Created</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatINR(lumpStats.gain, 0)}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Wealth Multiple</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold">{lumpStats.multiple.toFixed(2)}×</div>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Real Value (Post-Inflation)</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold">{formatINR(lumpStats.realValue, 0)}</div>
                  </div>
                </div>
              </div>
            )}

            {activeCalc === 'cagr' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold">CAGR (Compound Annual Growth Rate) Calculator</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    CAGR = (Ending Value / Beginning Value)^(1 / Years) − 1.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Initial Value (₹)</span>
                    <input
                      type="number"
                      min={1}
                      value={cagrStart}
                      onChange={(e) => setCagrStart(Math.max(1, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Final Value (₹)</span>
                    <input
                      type="number"
                      min={1}
                      value={cagrEnd}
                      onChange={(e) => setCagrEnd(Math.max(1, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Holding Period (Years)</span>
                    <input
                      type="number"
                      min={0.25}
                      step={0.5}
                      value={cagrYears}
                      onChange={(e) => setCagrYears(Math.max(0.1, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-lg bg-blue-600/10 border border-blue-500/30">
                    <div className="text-xs text-blue-700 dark:text-blue-300">Exact CAGR</div>
                    <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-blue-700 dark:text-blue-300">
                      {formatSignedPct(cagrStats.cagrPct)}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Absolute Return</div>
                    <div className="mt-1 font-mono tabular-nums text-2xl font-semibold">
                      {formatSignedPct(cagrStats.absPct)}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Capital Multiple</div>
                    <div className="mt-1 font-mono tabular-nums text-2xl font-semibold">
                      {cagrStats.multiple.toFixed(2)}×
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeCalc === 'position_sizing' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold">Position Sizing & Risk/Reward Calculator</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Institutional fixed-fractional sizing: Qty = floor((Capital × Risk%) / |Entry − Stop Loss|), capped by available cash.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Capital (₹)</span>
                    <input
                      type="number"
                      min={1000}
                      step={10000}
                      value={posCapital}
                      onChange={(e) => setPosCapital(Math.max(1000, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Risk / Trade (%)</span>
                    <input
                      type="number"
                      min={0.25}
                      max={10}
                      step={0.25}
                      value={posRiskPct}
                      onChange={(e) => setPosRiskPct(Math.max(0.1, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Entry (₹)</span>
                    <input
                      type="number"
                      min={1}
                      value={posEntry}
                      onChange={(e) => setPosEntry(Math.max(0.05, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Stop Loss (₹)</span>
                    <input
                      type="number"
                      min={1}
                      value={posStop}
                      onChange={(e) => setPosStop(Math.max(0.05, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Target (₹)</span>
                    <input
                      type="number"
                      min={1}
                      value={posTarget}
                      onChange={(e) => setPosTarget(Math.max(0.05, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-4 rounded-lg bg-blue-600/10 border border-blue-500/30">
                    <div className="text-xs text-blue-700 dark:text-blue-300">Recommended Qty</div>
                    <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-blue-700 dark:text-blue-300">
                      {posStats.recommendedQty} sh
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      Capital: {formatINR(posStats.capitalUsed, 0)}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Risk : Reward Ratio</div>
                    <div className="mt-1 font-mono tabular-nums text-2xl font-semibold">
                      1 : {posStats.rrRatio.toFixed(2)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      Breakeven Win Rate: {posStats.breakevenWinRate.toFixed(1)}%
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Max Stop Loss Risk</div>
                    <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-rose-600 dark:text-rose-400">
                      -{formatINR(posStats.actualRisk)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      ₹{posStats.riskPerShare.toFixed(2)} / share
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Potential Target Gain</div>
                    <div className="mt-1 font-mono tabular-nums text-xl font-semibold text-emerald-600 dark:text-emerald-400">
                      +{formatINR(posStats.potentialReward)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      ₹{posStats.rewardPerShare.toFixed(2)} / share
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeCalc === 'brokerage' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold">Indian NSE Brokerage, STT, Stamp Duty & GST Calculator</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Powered by the exact statutory charge model used in the paper trading & backtesting engines (Buy + Sell round-trip).
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'equity_delivery', label: 'Equity Delivery (CNC)' },
                      { id: 'equity_intraday', label: 'Equity Intraday (MIS)' },
                      { id: 'futures', label: 'NSE Futures (FUT)' },
                      { id: 'options', label: 'NSE Options (OPT)' },
                    ] as const
                  ).map((seg) => (
                    <button
                      key={seg.id}
                      onClick={() => setBrkSegment(seg.id)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors',
                        brkSegment === seg.id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      )}
                    >
                      {seg.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Buy Price (₹)</span>
                    <input
                      type="number"
                      min={0.05}
                      step={1}
                      value={brkBuyPrice}
                      onChange={(e) => setBrkBuyPrice(Math.max(0.05, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Sell Price (₹)</span>
                    <input
                      type="number"
                      min={0.05}
                      step={1}
                      value={brkSellPrice}
                      onChange={(e) => setBrkSellPrice(Math.max(0.05, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Quantity</span>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={brkQty}
                      onChange={(e) => setBrkQty(Math.max(1, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Slippage (bps)</span>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={brkSlippageBps}
                      onChange={(e) => setBrkSlippageBps(Math.max(0, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] p-4 space-y-2 text-xs font-mono">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Total Turnover</span>
                      <span>{formatINR(brkStats.buy.turnover + brkStats.sell.turnover)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Brokerage (Buy + Sell)</span>
                      <span>{formatINR(brkStats.buy.brokerage + brkStats.sell.brokerage)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">STT (Securities Transaction Tax)</span>
                      <span>{formatINR(brkStats.buy.stt + brkStats.sell.stt)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">NSE Exchange Txn Charges</span>
                      <span>{formatINR(brkStats.buy.exchangeTxnCharge + brkStats.sell.exchangeTxnCharge)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">SEBI Turnover Fee</span>
                      <span>{formatINR(brkStats.buy.sebiCharge + brkStats.sell.sebiCharge)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Stamp Duty (Buy Side)</span>
                      <span>{formatINR(brkStats.buy.stampDuty)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">GST (18% on Brokerage+Txn+SEBI)</span>
                      <span>{formatINR(brkStats.buy.gst + brkStats.sell.gst)}</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 font-semibold">
                      <span>Total Statutory & Brokerage</span>
                      <span className="text-amber-600 dark:text-amber-400">{formatINR(brkStats.totalCharges)}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120]">
                      <div className="text-xs text-slate-500">Gross P&L</div>
                      <div className="mt-1 font-mono tabular-nums text-xl font-semibold">
                        {formatINR(brkStats.grossPnl)}
                      </div>
                    </div>
                    <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120]">
                      <div className="text-xs text-slate-500">Points to Breakeven (Cost Drag / Share)</div>
                      <div className="mt-1 font-mono tabular-nums text-xl font-semibold">
                        ₹{brkStats.breakevenPts.toFixed(2)} / unit
                      </div>
                    </div>
                    <div className="p-4 rounded-lg border border-blue-500/30 bg-blue-600/10">
                      <div className="text-xs text-blue-700 dark:text-blue-300">Net Realized P&L (After All Charges)</div>
                      <div
                        className={cn(
                          'mt-1 font-mono tabular-nums text-2xl font-semibold',
                          brkStats.netPnl >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        )}
                      >
                        {formatINR(brkStats.netPnl)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeCalc === 'tax' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold">Indian Listed Equity Capital Gains Tax Estimator</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Reflects revised Indian Income Tax Act rates: STCG (&lt;12 months) @ 20% · LTCG (≥12 months) @ 12.5% above ₹1,25,000 annual exemption + 4% Health &amp; Education Cess. Educational estimate only; consult a CA for surcharge/set-off rules.
                  </p>
                </div>
                <div className="flex gap-2">
                  {(['STCG', 'LTCG'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTaxGainType(t)}
                      className={cn(
                        'px-4 py-2 rounded-lg text-xs font-medium border',
                        taxGainType === t
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      )}
                    >
                      {t === 'STCG' ? 'STCG (<12m · 20%)' : 'LTCG (≥12m · 12.5%)'}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Total Buy Value (₹)</span>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={taxBuyVal}
                      onChange={(e) => setTaxBuyVal(Math.max(0, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Total Sell Value (₹)</span>
                    <input
                      type="number"
                      min={0}
                      step={10000}
                      value={taxSellVal}
                      onChange={(e) => setTaxSellVal(Math.max(0, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  {taxGainType === 'LTCG' && (
                    <label className="text-xs">
                      <span className="font-medium text-slate-600 dark:text-slate-300">LTCG Exemption Already Used (₹)</span>
                      <input
                        type="number"
                        min={0}
                        max={125000}
                        step={5000}
                        value={taxPrevLtcgUsed}
                        onChange={(e) => setTaxPrevLtcgUsed(Math.min(125000, Math.max(0, Number(e.target.value))))}
                        className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                      />
                    </label>
                  )}
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Gross Capital Gain</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold">{formatINR(taxStats.grossGain, 0)}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      Exempt: {formatINR(taxStats.exemptApplied, 0)}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Taxable Gain</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold">{formatINR(taxStats.taxableGain, 0)}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      Rate: {(taxStats.baseRate * 100).toFixed(1)}% + 4% Cess
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/30">
                    <div className="text-xs text-rose-700 dark:text-rose-300">Estimated Total Tax</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-rose-700 dark:text-rose-300">
                      {formatINR(taxStats.totalTax, 0)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                      Effective: {taxStats.effectiveRate.toFixed(2)}%
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                    <div className="text-xs text-emerald-700 dark:text-emerald-300">Net Post-Tax Gain</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-emerald-700 dark:text-emerald-300">
                      {formatINR(taxStats.postTaxGain, 0)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeCalc === 'dividend' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-lg font-semibold">Dividend Income &amp; Yield-on-Cost Calculator</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Projects growing cash dividends and how Yield-on-Cost compounds over time on quality dividend payers.
                  </p>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Shares Held</span>
                    <input
                      type="number"
                      min={1}
                      value={divShares}
                      onChange={(e) => setDivShares(Math.max(1, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Avg Buy Price (₹)</span>
                    <input
                      type="number"
                      min={1}
                      value={divBuyPrice}
                      onChange={(e) => setDivBuyPrice(Math.max(1, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Current Market Price (₹)</span>
                    <input
                      type="number"
                      min={1}
                      value={divCurrPrice}
                      onChange={(e) => setDivCurrPrice(Math.max(1, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Annual Dividend / Share (₹)</span>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={divPerShare}
                      onChange={(e) => setDivPerShare(Math.max(0, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Annual Dividend Growth (%)</span>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={divGrowthPct}
                      onChange={(e) => setDivGrowthPct(Math.max(0, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                  <label className="text-xs">
                    <span className="font-medium text-slate-600 dark:text-slate-300">Projection Years</span>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={divYears}
                      onChange={(e) => setDivYears(Math.max(1, Number(e.target.value)))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Current Annual Dividend</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold">
                      {formatINR(divStats.annualIncome)}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500">Current Yield / YoC</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold">
                      {divStats.currentYield.toFixed(2)}% / {divStats.yoc.toFixed(2)}%
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-blue-600/10 border border-blue-500/30">
                    <div className="text-xs text-blue-700 dark:text-blue-300">Year {divYears} Annual Dividend</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-blue-700 dark:text-blue-300">
                      {formatINR(divStats.futureAnnualIncome)}
                    </div>
                  </div>
                  <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                    <div className="text-xs text-emerald-700 dark:text-emerald-300">Year {divYears} Yield-on-Cost</div>
                    <div className="mt-1 font-mono tabular-nums text-lg font-semibold text-emerald-700 dark:text-emerald-300">
                      {divStats.futureYoc.toFixed(2)}%
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeCalc === 'diversification' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-semibold">Portfolio Diversification &amp; Concentration Risk Lab</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Computes Herfindahl-Hirschman Index (HHI = Σ wᵢ²), Effective Holdings (1/HHI), and flags single-stock (&gt;20%) or sector (&gt;35%) concentration.
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      setAllocations((prev) => [
                        ...prev,
                        { id: String(Date.now()), name: `STOCK_${prev.length + 1}`, sector: 'Auto', weight: 10 },
                      ])
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Holding
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-7 space-y-2">
                    {allocations.map((row) => (
                      <div
                        key={row.id}
                        className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120]"
                      >
                        <input
                          value={row.name}
                          onChange={(e) =>
                            setAllocations((prev) =>
                              prev.map((x) => (x.id === row.id ? { ...x, name: e.target.value.toUpperCase() } : x))
                            )
                          }
                          className="col-span-4 h-8 px-2 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827]"
                        />
                        <input
                          value={row.sector}
                          onChange={(e) =>
                            setAllocations((prev) =>
                              prev.map((x) => (x.id === row.id ? { ...x, sector: e.target.value } : x))
                            )
                          }
                          className="col-span-4 h-8 px-2 text-xs rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827]"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={row.weight}
                          onChange={(e) =>
                            setAllocations((prev) =>
                              prev.map((x) =>
                                x.id === row.id ? { ...x, weight: Math.max(0, Number(e.target.value)) } : x
                              )
                            )
                          }
                          className="col-span-3 h-8 px-2 text-xs font-mono rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827]"
                        />
                        <button
                          onClick={() =>
                            setAllocations((prev) => (prev.length > 1 ? prev.filter((x) => x.id !== row.id) : prev))
                          }
                          className="col-span-1 flex justify-center text-slate-400 hover:text-rose-500"
                          aria-label="Remove holding"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="lg:col-span-5 space-y-3">
                    <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Concentration Rating</span>
                        <span
                          className={cn(
                            'font-semibold',
                            divRiskStats.riskLevel === 'Well Diversified'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : divRiskStats.riskLevel === 'Moderate Concentration'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                          )}
                        >
                          {divRiskStats.riskLevel}
                        </span>
                      </div>
                      <div className="flex justify-between font-mono">
                        <span className="text-slate-500">HHI Score (Lower = Better)</span>
                        <span>{(divRiskStats.hhi * 10000).toFixed(0)} / 10,000</span>
                      </div>
                      <div className="flex justify-between font-mono">
                        <span className="text-slate-500">Effective Equal Holdings (1/HHI)</span>
                        <span>{divRiskStats.effectiveHoldings.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between font-mono">
                        <span className="text-slate-500">Largest Single Position</span>
                        <span>{divRiskStats.maxStock.toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between font-mono">
                        <span className="text-slate-500">Largest Sector Exposure</span>
                        <span>{divRiskStats.maxSector.toFixed(1)}%</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] space-y-2">
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">Normalized Sector Weights</div>
                      {divRiskStats.sectors.map((s) => (
                        <div key={s.sector} className="space-y-1">
                          <div className="flex justify-between text-[11px] font-mono">
                            <span>{s.sector}</span>
                            <span className={s.pct > 35 ? 'text-rose-500 font-semibold' : ''}>{s.pct.toFixed(1)}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                            <div
                              className={cn('h-full', s.pct > 35 ? 'bg-rose-500' : 'bg-blue-600')}
                              style={{ width: `${Math.min(100, s.pct)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LIVE NSE CALENDARS */}
      {activeTab === 'calendars' && (
        <div className="space-y-5">
          {/* Live NSE Corporate Actions */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Live NSE Corporate Actions Calendar (Dividends, Splits, Bonus &amp; AGMs)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Queried live from official NSE Bhavcopy MCP (`get_corporate_actions`) across flagship NSE equities.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={corpQuery}
                    onChange={(e) => setCorpQuery(e.target.value)}
                    placeholder="Filter symbol or dividend..."
                    className="h-8 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-xs"
                  />
                </div>
                <button
                  onClick={loadCorporateActions}
                  disabled={corpLoading}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                >
                  <RefreshCw className={cn('w-3.5 h-3.5', corpLoading && 'animate-spin')} />
                  Refresh
                </button>
              </div>
            </div>

            {corpCalendar && (
              <div className="px-4 pt-3">
                <ProvenanceBar
                  symbol="NSE_CORP_ACTIONS"
                  exchange="NSE"
                  dataStatus={corpCalendar.dataStatus}
                  sourceLabel={corpCalendar.sourceLabel}
                  fetchedAt={corpCalendar.fetchedAt}
                  error={corpCalendar.error}
                  onRefresh={loadCorporateActions}
                />
              </div>
            )}

            <div className="p-4 overflow-x-auto">
              {corpLoading && !corpCalendar ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Loading live corporate actions from NSE Bhavcopy MCP...
                </div>
              ) : filteredCorpActions.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  <span>
                    {corpCalendar?.error
                      ? `Live corporate actions unavailable: ${corpCalendar.error}`
                      : 'No corporate actions match your filter.'}
                  </span>
                </div>
              ) : (
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
                      <th className="py-2 pr-3 font-medium">Symbol</th>
                      <th className="py-2 pr-3 font-medium">Ex-Date</th>
                      <th className="py-2 pr-3 font-medium">Action Type</th>
                      <th className="py-2 pr-3 font-medium">Purpose / Corporate Action</th>
                      <th className="py-2 text-right font-medium">Research</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {filteredCorpActions.slice(0, 40).map((item, idx) => (
                      <tr key={`${item.symbol}-${item.exDate}-${idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {item.symbol}
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums whitespace-nowrap">{item.exDate}</td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums whitespace-nowrap text-slate-500">
                          {item.actionType || '—'}
                        </td>
                        <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-300">{item.purpose}</td>
                        <td className="py-2.5 text-right">
                          <button
                            onClick={() => openStockIn(item.symbol, 'research')}
                            className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
                          >
                            Open →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* NSE Session Timings & Holidays + Quarterly Earnings Rhythm */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h3 className="text-sm font-semibold">NSE Market Timings (IST) &amp; Trading Holidays</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500">Pre-Open Call Auction</div>
                  <div className="mt-1 font-mono font-semibold">09:00 – 09:15 IST</div>
                </div>
                <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                  <div className="text-emerald-700 dark:text-emerald-300">Continuous Trading</div>
                  <div className="mt-1 font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                    09:15 – 15:30 IST
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500">Closing Session</div>
                  <div className="mt-1 font-mono font-semibold">15:40 – 16:00 IST</div>
                </div>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {NSE_HOLIDAYS_REFERENCE.map((h) => (
                  <div key={h.occasion} className="py-2 flex items-center justify-between gap-3">
                    <div>
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{h.date}</span>
                      <span className="mx-2 text-slate-400">·</span>
                      <span className="text-slate-700 dark:text-slate-300">{h.occasion}</span>
                    </div>
                    <span className="text-[11px] text-slate-500 text-right">{h.segment}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h3 className="text-sm font-semibold">Indian Quarterly Earnings Season Calendar Guide</h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                SEBI LODR Regulation 33 requires listed Indian companies to file quarterly financial results within 45 days of quarter-end (60 days for Q4 audited annual results).
              </p>
              <div className="space-y-3">
                {EARNINGS_WINDOWS.map((q) => (
                  <div
                    key={q.quarter}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120]"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-900 dark:text-slate-100">{q.quarter}</span>
                      <span className="font-mono text-blue-600 dark:text-blue-400">{q.window}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{q.highlights}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FINANCIAL GLOSSARY */}
      {activeTab === 'glossary' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={glossaryQuery}
                onChange={(e) => setGlossaryQuery(e.target.value)}
                placeholder="Search terms (SEBI, STT, VWAP, Black-Scholes, CAGR, HHI)..."
                className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-xs sm:text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['ALL', 'Market Structure', 'Fundamental', 'Technical', 'Derivatives', 'Quant & Risk', 'Tax & Regulation'].map(
                (cat) => (
                  <button
                    key={cat}
                    onClick={() => setGlossaryCategory(cat)}
                    className={cn(
                      'px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors',
                      glossaryCategory === cat
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    )}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGlossary.map((item) => (
              <div
                key={item.term}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <div className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">{item.category}</div>
                  <h3 className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">{item.term}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.definition}</p>
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">India Context:</span>{' '}
                  {item.indianContext}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: WATCHLIST PRICE ALERTS */}
      {activeTab === 'alerts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleCreateAlert}
            className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-4 h-fit"
          >
            <div>
              <h2 className="text-base font-semibold">Create Watchlist Price Alert</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Evaluated continuously against hydrated live NSE prices and synced with your workspace.
              </p>
            </div>

            <label className="block text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-300">NSE Stock</span>
              <select
                value={alertSymbol}
                onChange={(e) => {
                  const sym = e.target.value;
                  setAlertSymbol(sym);
                  const st = priceMap.get(sym);
                  if (st && !alertTarget) setAlertTarget(String(Math.round(st.price * 1.02)));
                }}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-sm"
              >
                {stocks.map((s) => (
                  <option key={s.symbol} value={s.symbol}>
                    {s.symbol} — {formatINR(s.price)}
                  </option>
                ))}
              </select>
            </label>

            {selectedAlertStock && (
              <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 text-xs flex justify-between font-mono">
                <span className="text-slate-500">Current LTP</span>
                <span className="font-semibold">{formatINR(selectedAlertStock.price)}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {(['ABOVE', 'BELOW'] as const).map((cond) => (
                <button
                  type="button"
                  key={cond}
                  onClick={() => setAlertCondition(cond)}
                  className={cn(
                    'py-2 rounded-lg text-xs font-medium border transition-colors',
                    alertCondition === cond
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  )}
                >
                  {cond === 'ABOVE' ? 'Price Rises ≥' : 'Price Drops ≤'}
                </button>
              ))}
            </div>

            <label className="block text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-300">Target Trigger Price (₹)</span>
              <input
                type="number"
                required
                min={0.05}
                step={0.05}
                value={alertTarget}
                onChange={(e) => setAlertTarget(e.target.value)}
                placeholder={selectedAlertStock ? String(selectedAlertStock.price) : '1500'}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono text-sm"
              />
            </label>

            <label className="block text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-300">Setup Note (Optional)</span>
              <input
                type="text"
                value={alertNote}
                onChange={(e) => setAlertNote(e.target.value)}
                placeholder="e.g. Breakout above 50 EMA resistance"
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-sm"
              />
            </label>

            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium"
            >
              Add Price Alert
            </button>
          </form>

          <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold">Active &amp; Triggered Price Alerts</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {triggeredCount > 0
                    ? `${triggeredCount} alert(s) currently meet your trigger condition.`
                    : 'Alerts evaluate automatically whenever live NSE quotes refresh.'}
                </p>
              </div>
              {triggeredCount > 0 && (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <ShieldAlert className="w-4 h-4" />
                  {triggeredCount} Triggered
                </div>
              )}
            </div>

            {evaluatedAlerts.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500">
                No price alerts configured yet. Add an alert on the left to monitor NSE breakout or support levels.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {evaluatedAlerts.map(({ alert, currentPrice, triggered, distPct }) => (
                  <div
                    key={alert.id}
                    className={cn(
                      'p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3',
                      triggered && 'bg-emerald-500/5'
                    )}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <button
                          onClick={() => openStockIn(alert.symbol, 'research')}
                          className="font-mono font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600"
                        >
                          {alert.symbol}
                        </button>
                        <span className="text-xs text-slate-500">
                          {alert.condition === 'ABOVE' ? '≥' : '≤'}{' '}
                          <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                            {formatINR(alert.targetPrice)}
                          </span>
                        </span>
                        {triggered && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            TRIGGERED
                          </span>
                        )}
                        {!alert.active && <span className="text-xs text-slate-400">Paused</span>}
                      </div>
                      <div className="text-xs text-slate-500 font-mono">
                        Live LTP: {currentPrice !== null ? formatINR(currentPrice) : '—'}
                        {distPct !== null && ` · Distance: ${formatSignedPct(distPct)}`} · Created{' '}
                        {formatIST(alert.createdAt)}
                      </div>
                      {alert.note && <div className="text-xs text-slate-600 dark:text-slate-300">{alert.note}</div>}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => togglePriceAlert(alert.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        {alert.active ? <BellOff className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                        {alert.active ? 'Pause' : 'Resume'}
                      </button>
                      <button
                        onClick={() => removePriceAlert(alert.id)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500"
                        aria-label="Delete alert"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

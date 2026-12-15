export interface CheatsheetSection {
  id: string;
  category:
    | 'Stock Market Basics'
    | 'Fundamental Ratios'
    | 'Candlestick Patterns'
    | 'Technical Indicators'
    | 'Options Greeks'
    | 'Trading Strategies'
    | 'Risk Management';
  title: string;
  summary: string;
  items: Array<{
    term: string;
    formulaOrRule: string;
    interpretation: string;
  }>;
}

export interface FlashcardItem {
  id: string;
  category: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  question: string;
  answer: string;
  example: string;
}

export interface ContestItem {
  id: string;
  title: string;
  category: 'Weekly Challenge' | 'Technical Analysis' | 'Fundamental Analysis' | 'Options Knowledge' | 'Chart Prediction';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationLabel: string;
  description: string;
  questions: Array<{
    prompt: string;
    chartContext?: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

export const CHEATSHEETS: CheatsheetSection[] = [
  {
    id: 'cs-basics',
    category: 'Stock Market Basics',
    title: 'Indian Market Timings, Settlement & Circuit Limits',
    summary: 'Core NSE/BSE operational rules every Indian market participant must know by heart.',
    items: [
      { term: 'NSE/BSE Normal Session', formulaOrRule: '09:15 AM – 03:30 PM IST', interpretation: 'Pre-open auction runs 09:00–09:15; intraday broker auto-square-off runs 15:15–15:25.' },
      { term: 'Settlement Cycle', formulaOrRule: 'T + 1 Business Day', interpretation: 'Equity delivery shares credit to your NSDL/CDSL Demat account the next trading day.' },
      { term: 'SEBI Cap Buckets', formulaOrRule: 'Large: 1–100 · Mid: 101–250 · Small: 251+', interpretation: 'Ranked by full Market Capitalization (Share Price × Total Outstanding Shares).' },
      { term: 'Index Circuit Breakers', formulaOrRule: '10% / 15% / 20% NIFTY or SENSEX move', interpretation: 'Triggers temporary market-wide trading halts (45m / 1h45m / full day) to cool panic.' },
    ],
  },
  {
    id: 'cs-fundamentals',
    category: 'Fundamental Ratios',
    title: 'Company Valuation & Quality Checklist',
    summary: 'Quick thresholds for screening Indian equities on Screener/Research Studio.',
    items: [
      { term: 'P/E & PEG Ratio', formulaOrRule: 'P/E = Price / EPS · PEG = P/E ÷ Growth%', interpretation: 'Compare P/E against sector median & growth; PEG < 1.5 suggests growth at reasonable price.' },
      { term: 'ROE & ROCE', formulaOrRule: 'ROE = PAT / Equity · ROCE = EBIT / Cap. Employed', interpretation: 'Sustained >18–20% ROCE with low debt highlights strong pricing power & moat.' },
      { term: 'Debt-to-Equity (D/E)', formulaOrRule: 'Total Debt / Shareholders Equity', interpretation: '< 0.5 preferred for non-financial firms. Do NOT apply D/E directly to Banks/NBFCs.' },
      { term: 'Cash Conversion (OCF/PAT)', formulaOrRule: 'Operating Cash Flow / Net Profit', interpretation: 'Cumulative 5Y ratio ≥ 0.85 validates that accounting profits are real cash in the bank.' },
    ],
  },
  {
    id: 'cs-candles',
    category: 'Candlestick Patterns',
    title: 'High-Probability Reversal & Continuation Candles',
    summary: 'Always combine candlestick triggers with prior trend context, S/R zones, and volume.',
    items: [
      { term: 'Hammer / Shooting Star', formulaOrRule: 'Wick ≥ 2× Real Body, tiny opposite wick', interpretation: 'Hammer after downtrend = bullish rejection; Shooting Star after rally = bearish rejection.' },
      { term: 'Bullish / Bearish Engulfing', formulaOrRule: 'Candle 2 real body completely covers Candle 1 body', interpretation: 'Strong 2-bar shift in institutional control; confirm with ≥1.3× average volume.' },
      { term: 'Morning / Evening Star', formulaOrRule: '3-candle: Impulse → Indecision → Counter-Impulse', interpretation: 'Candle 3 closing beyond 50% of Candle 1 signals major swing reversal.' },
      { term: 'Marubozu', formulaOrRule: 'Open = Low & Close = High (Bullish)', interpretation: 'Zero/tiny wicks signify relentless conviction from opening bell to closing bell.' },
    ],
  },
  {
    id: 'cs-indicators',
    category: 'Technical Indicators',
    title: 'Indicator Formulas & Market Regime Fit',
    summary: 'Match each mathematical tool to its appropriate Trending or Sideways regime.',
    items: [
      { term: 'Supertrend (10, 3)', formulaOrRule: '(H+L)/2 ± 3 × ATR(10) + Ratchet Lock', interpretation: 'Best in trending regimes (ADX > 25); avoid standalone signals in flat sideways boxes.' },
      { term: 'RSI (14)', formulaOrRule: '100 − 100 / (1 + AvgGain / AvgLoss)', interpretation: '30/70 mean-reversion works in ranges; in strong bull trends RSI holds 40–80 support.' },
      { term: 'VWAP', formulaOrRule: 'Σ(TypicalPrice × Volume) / Σ(Volume)', interpretation: 'Intraday institutional fair value; stay long above VWAP and short below VWAP.' },
      { term: 'Bollinger Squeeze', formulaOrRule: 'SMA(20) ± 2 × σ(20)', interpretation: 'Pinched bandwidth signals volatility compression preceding a sharp directional breakout.' },
    ],
  },
  {
    id: 'cs-greeks',
    category: 'Options Greeks',
    title: 'Black-Scholes-Merton Greeks Cheat Card',
    summary: 'How Spot, Volatility, Time, and Interest Rates move Indian CE/PE premiums.',
    items: [
      { term: 'Delta (Δ)', formulaOrRule: '∂V / ∂S  (CE: 0 to +1 · PE: −1 to 0)', interpretation: 'Rupee option change per ₹1 spot move. ATM ≈ ±0.50; ITM → ±1.0; OTM → 0.' },
      { term: 'Gamma (Γ)', formulaOrRule: '∂²V / ∂S²  (Always + for Buyers, − for Sellers)', interpretation: 'Rate of change of Delta. Peaks sharply at ATM strike on expiry day!' },
      { term: 'Theta (Θ)', formulaOrRule: '∂V / ∂t  (Daily time-value decay)', interpretation: 'Negative for buyers, positive for sellers. Accelerates steeply in final 7 days.' },
      { term: 'Vega (ν) & Rho (ρ)', formulaOrRule: '∂V / ∂σ (+1% IV) · ∂V / ∂r (+1% rate)', interpretation: 'Higher IV inflates both Calls & Puts; watch IV Crush immediately after RBI/Earnings.' },
    ],
  },
  {
    id: 'cs-strategies',
    category: 'Trading Strategies',
    title: 'Strategy Playbook by Market Outlook',
    summary: 'Select structure based on directional conviction AND implied volatility regime.',
    items: [
      { term: 'Bullish (Moderate)', formulaOrRule: 'Bull Call Spread (Buy ATM CE + Sell OTM CE)', interpretation: 'Caps cost and neutralizes Theta drag compared to naked Call buying.' },
      { term: 'Sideways / Range-Bound', formulaOrRule: 'Iron Condor (Sell OTM PE/CE + Buy Far Wings)', interpretation: 'Harvests Theta decay with defined maximum risk and hedged NSE margin.' },
      { term: 'High-Volatility Breakout', formulaOrRule: 'Long Straddle (Buy ATM CE + Buy ATM PE)', interpretation: 'Profits from massive move in either direction—enter ONLY when IV is low.' },
      { term: 'Intraday Trend', formulaOrRule: '15m ORB + VWAP + Relative Volume > 1.5×', interpretation: 'Trade direction of Opening Range break aligned with VWAP and sector trend.' },
    ],
  },
  {
    id: 'cs-risk',
    category: 'Risk Management',
    title: 'Capital Survival & Position Sizing Equations',
    summary: 'Professional traders manage downside first; returns follow naturally.',
    items: [
      { term: '1% Risk Rule', formulaOrRule: 'Qty = floor((Capital × 0.01) / |Entry − SL|)', interpretation: 'Caps every trade’s rupee loss to 1% of account so 10 losses in a row still leave >90% capital.' },
      { term: 'Drawdown Recovery Math', formulaOrRule: 'Required Gain = Drawdown / (1 − Drawdown)', interpretation: '−20% needs +25%; −50% needs +100%; −75% needs +300% just to break even.' },
      { term: 'Expectancy Formula', formulaOrRule: '(Win% × AvgWin) − (Loss% × AvgLoss) − Costs', interpretation: 'Verify positive expectancy AFTER STT, brokerage, GST, and slippage.' },
      { term: 'Daily Circuit Stop', formulaOrRule: 'Max 2% Daily Loss or 3 Consecutive Losses', interpretation: 'Walk away immediately when triggered to prevent emotional revenge trading.' },
    ],
  },
];

export const FLASHCARDS: FlashcardItem[] = [
  {
    id: 'fc-1',
    category: 'Market Basics',
    difficulty: 'Beginner',
    question: 'What is the difference between a Trading Account and a Demat Account in India?',
    answer: 'A Trading Account (with a SEBI-registered broker) places buy/sell orders on NSE/BSE, while a Demat Account (hosted at NSDL or CDSL) holds your electronic shares securely.',
    example: 'Even if you switch brokers, your shares remain safe in your CDSL/NSDL Demat locker.',
  },
  {
    id: 'fc-2',
    category: 'Market Basics',
    difficulty: 'Beginner',
    question: 'Why does a ₹100 share NOT automatically mean a stock is cheaper than a ₹4,000 share?',
    answer: 'Share price depends on how many shares a company divided its equity into. True valuation compares Market Cap (Price × Total Shares) against Earnings (P/E) and Cash Flows.',
    example: 'Reliance (~₹1,312/share) has ~18× larger Market Cap than Dixon Tech (~₹15,840/share).',
  },
  {
    id: 'fc-3',
    category: 'Fundamentals',
    difficulty: 'Intermediate',
    question: 'Why is ROCE often better than ROE when analyzing manufacturing or infrastructure companies?',
    answer: 'ROE uses only Shareholders’ Equity and can be artificially boosted by piling on risky debt. ROCE = EBIT / (Equity + Debt), measuring true operating return on ALL capital employed.',
    example: 'Check Debt-to-Equity alongside ROE to ensure profits aren’t purely leverage-driven.',
  },
  {
    id: 'fc-4',
    category: 'Fundamentals',
    difficulty: 'Intermediate',
    question: 'What does Free Cash Flow (FCF) measure?',
    answer: 'FCF = Operating Cash Flow minus Capital Expenditure (CapEx). It is the surplus cash left over to pay dividends, buy back shares, reduce debt, or fund acquisitions.',
    example: 'Mature IT leaders like TCS and Infosys convert >85–95% of Net Profit into Free Cash Flow.',
  },
  {
    id: 'fc-5',
    category: 'Technical Analysis',
    difficulty: 'Intermediate',
    question: 'How does the Supertrend Final Lower Band behave during an active uptrend when price pulls back mildly?',
    answer: 'It ratchets flat (refusing to step downward) until a candle actually CLOSES below it, locking in trailing profits without loosening your stop-loss.',
    example: 'FinalLower(t) = max(BasicLower(t), FinalLower(t−1)) while Close remains above prior FinalLower.',
  },
  {
    id: 'fc-6',
    category: 'Technical Analysis',
    difficulty: 'Intermediate',
    question: 'Why is selling solely because RSI(14) crosses above 70 dangerous in a strong bull breakout?',
    answer: 'RSI is a bounded oscillator—during powerful institutional trends, RSI routinely stays pinned between 60 and 85 while price rallies another 15–30%.',
    example: 'Use RSI 30/70 mean reversion primarily when ADX < 20 (sideways range).',
  },
  {
    id: 'fc-7',
    category: 'Options & Greeks',
    difficulty: 'Advanced',
    question: 'What is IV Crush and why does it hurt option buyers after earnings or Budget announcements?',
    answer: 'Implied Volatility inflates premiums before major scheduled events. Once the announcement passes and uncertainty vanishes, IV collapses abruptly—slashing option Vega value even if price moves slightly your way.',
    example: 'India VIX frequently falls 15–25% immediately after Union Budget or RBI monetary policy speeches.',
  },
  {
    id: 'fc-8',
    category: 'Options & Greeks',
    difficulty: 'Advanced',
    question: 'Which option strike experiences the highest Gamma risk on expiry day?',
    answer: 'The At-The-Money (ATM) strike. Its Delta can whip violently between 0.05 and 0.95 on tiny spot swings as time to expiry approaches zero.',
    example: 'Shorting unhedged ATM Straddles in the final 2 hours of NIFTY expiry carries extreme Gamma whip risk.',
  },
  {
    id: 'fc-9',
    category: 'Quant & Algo',
    difficulty: 'Advanced',
    question: 'What is Look-Ahead Bias in backtesting and how do you eliminate it?',
    answer: 'Look-Ahead Bias uses future bar data (like today’s Close or High) to trigger a trade before that data existed. Eliminate it by generating signals strictly on closed bar (t − 1) and filling on bar (t) Open.',
    example: 'Our Backtesting Studio strictly enforces closed-bar evaluation + next-open fills.',
  },
  {
    id: 'fc-10',
    category: 'Risk Management',
    difficulty: 'Beginner',
    question: 'What percentage gain is required to recover from a 50% portfolio drawdown?',
    answer: '+100% gain. Drawdown recovery is asymmetric: Required Gain = Drawdown / (1 − Drawdown).',
    example: 'Losing 50% turns ₹1,00,000 into ₹50,000—you must double your remaining money just to break even.',
  },
];

export const CONTESTS: ContestItem[] = [
  {
    id: 'contest-weekly-1',
    title: 'Weekly Market Mastery Challenge',
    category: 'Weekly Challenge',
    difficulty: 'Intermediate',
    durationLabel: '5 Questions · ~4 min',
    description: 'Cross-disciplinary weekly sprint testing NSE mechanics, fundamentals, Supertrend logic, and risk sizing.',
    questions: [
      {
        prompt: 'An investor buys ₹50,000 of ITC shares for Equity Delivery on NSE. Approximately how much Securities Transaction Tax (STT) applies on the buy leg?',
        options: ['₹0 (no STT on buy)', '₹50 (0.1% of turnover)', '₹500 (1% of turnover)', '₹12.50 (0.025%)'],
        correctIndex: 1,
        explanation: 'Equity delivery attracts 0.1% STT on both buy and sell sides: 0.001 × ₹50,000 = ₹50.',
      },
      {
        prompt: 'You search "NCB" on an Indian market research platform. What is the financially responsible system response?',
        options: ['Display random price ticks for NCB', 'Treat it as NIFTY Bank automatically', 'Clarify that NCB is not an NSE-listed ticker and prompt entity disambiguation', 'Assume it is a small-cap PSU'],
        correctIndex: 2,
        explanation: 'Never fabricate financial listings—ambiguous or unlisted tickers must be resolved explicitly.',
      },
      {
        prompt: 'Which indicator combination best filters sideways whipsaws on a Supertrend(10,3) swing strategy?',
        options: ['Adding 3 more moving averages of length 9, 10, 11', 'Requiring ADX(14) > 22 and Close > EMA(200) for long entries', 'Lowering ATR multiplier to 0.5', 'Removing stop-losses'],
        correctIndex: 1,
        explanation: 'ADX measures trend strength regardless of direction, filtering out low-trend sideways ranges where Supertrend whipsaws.',
      },
      {
        prompt: 'NIFTY trades at 24,700. Which strike is Out-Of-The-Money (OTM) for a Put Option (PE)?',
        options: ['24,900 PE', '24,700 PE', '24,500 PE', '25,000 PE'],
        correctIndex: 2,
        explanation: 'A Put gives the right to SELL at the strike. Selling at 24,500 when market is 24,700 has zero intrinsic value → OTM.',
      },
      {
        prompt: 'You have ₹1,00,000 virtual capital and enforce a strict 1.5% risk cap per trade (₹1,500). Entry is ₹1,310, Stop-Loss is ₹1,280. Max shares to buy?',
        options: ['100 shares', '50 shares', '75 shares', '25 shares'],
        correctIndex: 1,
        explanation: 'Stop distance = ₹30/share. ₹1,500 / ₹30 = 50 shares.',
      },
    ],
  },
  {
    id: 'contest-tech-chart',
    title: 'Historical Chart Prediction & Price Action Exercise',
    category: 'Chart Prediction',
    difficulty: 'Intermediate',
    durationLabel: '4 Scenarios · ~5 min',
    description: 'Diagnose breakouts, candlestick traps, Bollinger Squeezes, and volume divergences on Indian equity setups.',
    questions: [
      {
        prompt: 'RELIANCE consolidates inside a tight 4% horizontal band for 3 weeks while Bollinger Bandwidth drops to a 6-month low. Volume surges 2.4× average as a green Marubozu closes above the Upper Band and 20-day Donchian High.',
        chartContext: 'Regime: Post-Squeeze Breakout · ADX rising from 16 → 26 · RSI = 64',
        options: ['Immediate short because Bollinger Upper Band was touched', 'High-probability volatility breakout long with stop below breakout candle/mid-band', 'Ignore volume because volume lags', 'Double position size without a stop-loss'],
        correctIndex: 1,
        explanation: 'A Bollinger Squeeze release accompanied by 2.4× volume expansion and rising ADX is a classic directional breakout—not a mean-reversion short.',
      },
      {
        prompt: 'TCS rallies 14% over 12 days to a new 52-week high, but RSI(14) makes a Lower High (78 → 66) and On-Balance Volume slopes downward on the second peak, followed by a Bearish Engulfing candle.',
        chartContext: 'Regime: Negative Momentum + Volume Divergence at Resistance',
        options: ['Add aggressively on margin', 'Caution: bearish divergence + engulfing warns of pullback/distribution; tighten trailing stops', 'Guaranteed 50% crash tomorrow', 'RSI divergence only applies to small-caps'],
        correctIndex: 1,
        explanation: 'Negative RSI + OBV divergence confirmed by a Bearish Engulfing candle signals weakening institutional demand and warrants tightening trailing stops.',
      },
      {
        prompt: 'During an intraday session on SBIN, price breaks above the first 15-minute high at 09:45 AM, pulls back gently to touch VWAP on shrinking volume, and prints a Bullish Hammer right on VWAP.',
        chartContext: 'Intraday 5m · Above VWAP · Bank Nifty +0.9%',
        options: ['High-confluence VWAP pullback long with stop just below Hammer low/VWAP', 'Wait until 03:20 PM to buy', 'Short into VWAP support', 'Ignore Bank Nifty sector trend'],
        correctIndex: 0,
        explanation: 'Sector alignment + ORB breakout + low-volume pullback to institutional VWAP with Hammer rejection is a textbook intraday continuation setup.',
      },
      {
        prompt: 'A small-cap stock gaps up +9% on unverified social media rumors, prints a long upper-wick Shooting Star with record volume, and closes near the day’s low.',
        chartContext: 'Daily Chart · Exhaustion Gap + Climax Volume',
        options: ['Classic distribution / buyer trap—avoid chasing longs', 'Guaranteed multi-bagger breakout', 'Buy at Market Order tomorrow', 'Place no stop-loss'],
        correctIndex: 0,
        explanation: 'High-volume gap-up closing at the low (Shooting Star) signals heavy supply dumping into retail euphoria.',
      },
    ],
  },
  {
    id: 'contest-fundamental',
    title: 'Fundamental Forensic Analysis Challenge',
    category: 'Fundamental Analysis',
    difficulty: 'Advanced',
    durationLabel: '3 Case Studies · ~4 min',
    description: 'Spot value traps, analyze ROCE vs leverage, and compare Indian sector economics.',
    questions: [
      {
        prompt: 'Company A trades at 12× P/E with 28% ROE, Debt-to-Equity of 2.8, and negative Operating Cash Flow for 4 straight years. Company B trades at 26× P/E with 29% ROCE, 0.0 D/E, and 95% FCF/PAT conversion. Which carries lower balance-sheet trap risk?',
        options: ['Company A because P/E is lower', 'Company B because high ROCE is backed by real Free Cash Flow and zero leverage', 'Both have identical quality', 'Neither can be analyzed without intraday RSI'],
        correctIndex: 1,
        explanation: 'Company A’s high ROE is artificially leveraged by heavy debt with poor cash conversion—a textbook value trap.',
      },
      {
        prompt: 'Why is evaluating HDFC Bank or ICICI Bank using standard Debt-to-Equity misleading?',
        options: ['Banks do not publish Balance Sheets', 'Customer deposits are liabilities on a bank’s balance sheet—deposits are a bank’s raw material, so RoA, NIM, CASA, and GNPA/NNPA are used instead', 'Banks have zero liabilities', 'SEBI bans Debt-to-Equity for banks'],
        correctIndex: 1,
        explanation: 'For Banks & NBFCs, money/deposits are inventory. Analysts track RoA, NIM, CASA %, Provision Coverage, and Gross/Net NPA.',
      },
      {
        prompt: 'Dixon Tech operates at ~4.1% EBITDA margin yet earns ~35% ROCE. How is this mathematically possible?',
        options: ['Accounting error', 'Very high Asset Turnover (fast inventory & working capital cycles) multiplies thin margins into high return on capital', 'Zero operating expenses', 'High dividend yield'],
        correctIndex: 1,
        explanation: 'ROCE = Operating Margin × Capital Turnover. High-turnover EMS manufacturing earns strong capital returns despite modest margins.',
      },
    ],
  },
  {
    id: 'contest-options',
    title: 'Options Payoff & Greeks Proficiency Test',
    category: 'Options Knowledge',
    difficulty: 'Advanced',
    durationLabel: '3 Scenarios · ~4 min',
    description: 'Master defined-risk spreads, breakeven math, and Black-Scholes Greeks.',
    questions: [
      {
        prompt: 'You enter a NIFTY Bull Call Spread (1 lot = 75 qty): Buy 24,700 CE @ ₹210 and Sell 24,900 CE @ ₹110. What are your exact Max Loss, Max Profit, and Breakeven at expiry?',
        options: [
          'Max Loss ₹7,500 · Max Profit ₹7,500 · Breakeven 24,800',
          'Max Loss Unlimited · Max Profit ₹15,000 · Breakeven 24,900',
          'Max Loss ₹15,750 · Max Profit Unlimited · Breakeven 24,700',
          'Max Loss ₹8,250 · Max Profit ₹15,000 · Breakeven 24,810',
        ],
        correctIndex: 0,
        explanation: 'Net Debit = 210 − 110 = ₹100 × 75 = ₹7,500 Max Loss. Max Value of spread = 200 − 100 = ₹100 × 75 = ₹7,500 Max Profit. Breakeven = 24,700 + 100 = 24,800.',
      },
      {
        prompt: 'You sell a naked NIFTY 25,200 Call Option (1 lot) for ₹80 premium. What is your maximum theoretical loss if an unexpected macro rally pushes NIFTY sharply higher?',
        options: ['Capped at ₹6,000', 'Capped at ₹80,000', 'Theoretically UNLIMITED on the upside', 'Zero because you collected premium'],
        correctIndex: 2,
        explanation: 'Underlying prices have no theoretical upper bound, so unhedged short Calls carry unlimited upside loss risk and high SPAN margin requirements.',
      },
      {
        prompt: 'An ATM option has Vega = ₹12 and Theta = −₹18/day. If India VIX jumps +3% instantaneously (spot flat, same day), approximately how does the option premium change?',
        options: ['Drops by ₹36', 'Rises by ~₹36', 'Stays unchanged', 'Drops by ₹18 immediately'],
        correctIndex: 1,
        explanation: 'Vega measures premium change per +1% IV increase: +3 × ₹12 ≈ +₹36 gain.',
      },
    ],
  },
];

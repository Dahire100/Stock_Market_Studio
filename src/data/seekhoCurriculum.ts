import {
  ACADEMY_TRACKS,
  type AcademyTrackMeta,
  type DifficultyLevel,
  EXTRA_QUIZ_QUESTIONS,
  EXTRA_SEEKHO_CHAPTERS,
  getChapterTrackCode,
  getLessonEnrichment,
  type HistoricalMarketProof,
  LESSON_ENRICHMENT_MAP,
  type LessonRichMetadata,
  type TrackId,
} from './seekhoEnrichment.ts';
import { CHAPTER_ADDITIONAL_LESSONS, NEW_GRANULAR_CHAPTERS } from './seekhoGranularLessons.ts';

export {
  ACADEMY_TRACKS,
  getChapterTrackCode,
  getLessonEnrichment,
  LESSON_ENRICHMENT_MAP,
  type AcademyTrackMeta,
  type DifficultyLevel,
  type HistoricalMarketProof,
  type LessonRichMetadata,
  type TrackId,
};

export type LearningPathId = TrackId;

export const LEARNING_PATHS: AcademyTrackMeta[] = ACADEMY_TRACKS;

export type LessonVisualType =
  | 'exchange_flow'
  | 'order_book'
  | 'compounding'
  | 'financial_ratios'
  | 'candlestick_patterns'
  | 'chart_patterns'
  | 'supertrend_steps'
  | 'intraday_vwap'
  | 'option_payoff'
  | 'greeks_lab'
  | 'quant_distribution'
  | 'portfolio_rebalance'
  | 'rsi_macd_lab'
  | 'pipeline_architecture'
  | 'slm_vs_sll'
  | 'corporate_actions_sim'
  | 'charges_calculator'
  | 'ratio_interest_coverage'
  | 'dcf_sensitivity'
  | 'drhp_checklist'
  | 'portfolio_monitoring'
  | 'sma_ema_crossover'
  | 'false_breakout_retest'
  | 'gap_simulator'
  | 'daily_loss_killswitch'
  | 'option_chain_oi_pcr'
  | 'iv_crush_sim'
  | 'credit_spreads_lab'
  | 'span_margin_pin_risk'
  | 'fibonacci_lab'
  | 'bollinger_lab'
  | 'adx_stochastic_lab'
  | 'volume_profile_lab'
  | 'walk_forward_overfit'
  | 'indian_tax_estimator'
  | 'futures_mtm_sim'
  | 'market_structure_sr'
  | 'cash_flow_waterfall'
  | 'valuation_multiples_lab'
  | 'volatility_straddle_lab'
  | 'iron_condor_lab'
  | 'quant_timeseries_ml'
  | 'clearing_settlement_lab'
  | 'psychology_biases_lab';

export interface LessonStep {
  title: string;
  subtitle: string;
  concept: string;
  indianAnalogy: string;
  internalWorking: string;
  realWorldApplication: string;
  historicalExample: string;
  deepDive: string;
  visualStage: number; // drives step-synchronized animation inside interactive diagram
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SeekhoLesson {
  id: string;
  chapterNumber: number;
  trackCode?: string;
  title: string;
  durationMin: number;
  topics: string[];
  visualType: LessonVisualType;
  advantages: string[];
  disadvantages: string[];
  commonMistakes: string[];
  steps: LessonStep[];
  quiz: QuizQuestion[];
}

export interface SeekhoChapter {
  number: number;
  trackCode?: string;
  level: 1 | 2 | 3 | 4;
  levelLabel: 'Level 1: Beginner' | 'Level 2: Intermediate' | 'Level 3: Advanced' | 'Level 4: Professional';
  title: string;
  summary: string;
  lessons: SeekhoLesson[];
}

const BASE_SEEKHO_CHAPTERS: SeekhoChapter[] = [
  // ==================== LEVEL 1: BEGINNER ====================
  {
    number: 1,
    level: 1,
    levelLabel: 'Level 1: Beginner',
    title: 'Introduction to Stock Market',
    summary: 'How NSE, BSE, SEBI, IPOs, Demat accounts (NSDL/CDSL), and brokers connect Indian businesses with retail investors.',
    lessons: [
      {
        id: 'ch01-how-market-works',
        chapterNumber: 1,
        title: 'How Indian Stock Exchanges, SEBI & Demat Accounts Work',
        durationMin: 12,
        topics: ['Stock Market Basics', 'Why Companies Issue Shares', 'NSE & BSE', 'SEBI', 'Primary vs Secondary Market', 'IPO & FPO', 'Demat & Trading Accounts', 'NSDL & CDSL', 'Brokers'],
        visualType: 'exchange_flow',
        advantages: [
          'Allows ordinary Indian savers to own fractional stakes in India’s largest productive businesses.',
          'T+1 electronic settlement via NSDL/CDSL removes counterfeit paper certificates and counterparty risk.',
          'SEBI surveillance enforces corporate disclosures, circuit limits, and segregated client funds.',
        ],
        disadvantages: [
          'Short-term market prices fluctuate daily based on sentiment, liquidity, and global macro news.',
          'Zero capital guarantee—poor company selection can lead to permanent wealth erosion.',
        ],
        commonMistakes: [
          'Confusing a broker (Zerodha/Groww/ICICI Direct) with the depository (CDSL/NSDL) that actually holds your shares safely.',
          'Applying for hyped IPOs solely for listing-day gains without checking valuation or promoter Offer-for-Sale (OFS) ratio.',
        ],
        steps: [
          {
            title: 'What Is a Stock Market & Why Issue Shares?',
            subtitle: 'Equity capital vs. bank debt',
            concept: 'A stock market is a regulated marketplace where companies raise long-term equity capital by selling fractional ownership (shares) and investors trade those shares transparently.',
            indianAnalogy: 'Imagine a thriving Pune bakery wants ₹10 Crore to open 50 outlets across Maharashtra. Instead of taking an expensive 12% bank loan, the founder invites 1,000 people to put in ₹1 Lakh each for shared ownership and profits.',
            internalWorking: 'Equity Dilution = New Shares Issued / Total Post-Issue Shares. Company receives cash in the Primary Market (IPO/FPO); afterwards, shares trade investor-to-investor on NSE/BSE (Secondary Market).',
            realWorldApplication: 'Companies like TCS, Titan, and Dixon raised public equity to scale nationwide while rewarding early minority shareholders.',
            historicalExample: 'TCS listed via its 2004 IPO at ₹850/share (pre-bonus), raising capital for global expansion while compounding wealth for long-term retail investors.',
            deepDive: 'In an IPO, check Fresh Issue (money enters the company for growth/debt reduction) vs. Offer for Sale / OFS (existing promoters or VCs cash out).',
            visualStage: 0,
          },
          {
            title: 'NSE, BSE, Brokers & Order Matching Engine',
            subtitle: 'Price-Time priority matching in microseconds',
            concept: 'You cannot walk directly into NSE or BSE. SEBI-registered stockbrokers route your order to the exchange’s electronic order matching engine (NEAT on NSE / BOLT on BSE).',
            indianAnalogy: 'Think of NSE/BSE as a regulated super-mandi, SEBI as the strict umpire ensuring fair weights, and your broker as your licensed entry pass to place bids.',
            internalWorking: 'Exchanges match Buy and Sell orders using strict Price-Time Priority: highest Bid and lowest Ask execute first; equal prices execute in FIFO timestamp order.',
            realWorldApplication: 'Because NSE handles deeper liquidity in most F&O and large-cap equities, bid-ask spreads on NSE are often tighter by 1–5 paise.',
            historicalExample: 'NSE’s transition to electronic screen-based trading in 1994 replaced open-outcry trading rings, cutting transaction spreads dramatically across India.',
            deepDive: 'Clearing Corporations (NCL for NSE, ICCL for BSE) act as legal counterparty to every trade, guaranteeing settlement even if a broker defaults.',
            visualStage: 1,
          },
          {
            title: 'Demat Account, NSDL, CDSL & T+1 Settlement',
            subtitle: 'Where your shares actually live',
            concept: 'Your Trading Account places buy/sell orders, your Bank Account handles rupees, and your Demat Account (hosted at NSDL or CDSL) stores shares electronically in dematerialized form.',
            indianAnalogy: 'Your Bank Account holds rupees; your Demat Account is an electronic locker with NSDL/CDSL holding your share certificates—even if your broker shuts down, your locker remains safe.',
            internalWorking: 'India operates on T+1 Settlement: shares bought on Monday (T) are delivered into your CDSL/NSDL Demat account by Tuesday (T+1) via clearing corporation pay-in/pay-out.',
            realWorldApplication: 'Always verify CDSL/NSDL monthly Consolidated Account Statements (CAS) and enable e-DIS TPIN verification before authorizing share debits.',
            historicalExample: 'India became one of the world’s first major equity markets to complete full T+1 settlement across all listed stocks in January 2023.',
            deepDive: 'CDSL (promoted by BSE) and NSDL (promoted by NSE/IDBI) are India’s only two SEBI-regulated depositories.',
            visualStage: 2,
          },
        ],
        quiz: [
          {
            question: 'If your stockbroker goes bankrupt, where are your fully paid delivery shares held safely?',
            options: ['Inside the broker’s personal bank account', 'In your Demat account at NSDL or CDSL', 'With the Reserve Bank of India', 'They are forfeited'],
            correctIndex: 1,
            explanation: 'Shares are stored electronically in your personal Demat account at SEBI-regulated depositories (NSDL or CDSL), completely segregated from broker assets.',
          },
          {
            question: 'When you buy 10 shares of Infosys from another investor on NSE, which market are you participating in?',
            options: ['Primary Market (IPO)', 'Secondary Market', 'Money Market', 'Commodity Forward Market'],
            correctIndex: 1,
            explanation: 'Existing listed shares traded between investors happen in the Secondary Market; the company itself receives funds only in the Primary Market (IPO/FPO).',
          },
        ],
      },
    ],
  },
  {
    number: 2,
    level: 1,
    levelLabel: 'Level 1: Beginner',
    title: 'Basic Stock Market Concepts',
    summary: 'Market cap buckets, Bull vs Bear cycles, Bid-Ask depth, Market/Limit/Stop-Loss orders, circuit breakers, and NSE timings.',
    lessons: [
      {
        id: 'ch02-orderbook-marketcap',
        chapterNumber: 2,
        title: 'Market Cap, Bid-Ask Depth, Order Types & Circuit Breakers',
        durationMin: 14,
        topics: ['Shares & Equity', 'Market Capitalization', 'Large/Mid/Small Cap', 'Bull & Bear Markets', 'Liquidity & Volatility', 'Volume', 'Bid & Ask', 'Market/Limit/SL Orders', 'Circuit Breakers', 'Market Timings'],
        visualType: 'order_book',
        advantages: [
          'Using Limit Orders protects you from unexpected slippage in illiquid Mid/Small-cap counters.',
          'Stop-Loss orders automate downside capital preservation before emotional panic sets in.',
        ],
        disadvantages: [
          'Stop-Loss Market (SL-M) orders can slip badly during opening gaps or sudden lower-circuit freezes.',
          'Limit orders placed too far from Bid/Ask may remain unfilled while a strong trend runs away.',
        ],
        commonMistakes: [
          'Judging a stock as "cheap" because its share price is ₹50 vs ₹4,000—ignoring Total Market Cap (Price × Shares).',
          'Placing Market Orders in thinly traded small-caps during the first 2 minutes after 09:15 IST.',
        ],
        steps: [
          {
            title: 'Market Capitalization & SEBI Cap Buckets',
            subtitle: 'Why ₹100 share can be costlier than ₹4,000 share',
            concept: 'Market Cap = Current Share Price × Total Outstanding Shares. SEBI classifies Indian stocks by full market cap rank: Top 100 = Large Cap, 101–250 = Mid Cap, 251+ = Small Cap.',
            indianAnalogy: 'Buying 1 slice of an 8-slice pizza for ₹100 (total pizza ₹800) is far costlier than buying 1 slice of a 2-slice pizza for ₹200 (total pizza ₹400). Share price is just the slice; Market Cap is the whole pizza.',
            internalWorking: 'Market Cap = P × N_shares. Large-caps offer deep liquidity & lower volatility; Mid/Small-caps offer higher growth potential with sharper 30–60% drawdowns.',
            realWorldApplication: 'Balance your portfolio core in Large Caps (e.g., NIFTY 50) before sizing smaller allocations into Mid/Small-cap compounders.',
            historicalExample: 'Reliance Industries (~₹17.7 Lakh Cr) trades near ₹1,312/share, while Dixon Tech (~₹94,850 Cr) trades near ₹15,840/share—Reliance is ~18× larger despite a lower per-share price.',
            deepDive: 'Free-Float Market Cap excludes locked promoter shares and is used by NSE to weight NIFTY 50 constituents.',
            visualStage: 0,
          },
          {
            title: 'Live Bid-Ask Spread, Liquidity & Order Types',
            subtitle: 'Market vs. Limit vs. Stop-Loss execution mechanics',
            concept: 'Bid is the highest price buyers will pay right now; Ask (Offer) is the lowest price sellers demand. The gap (Ask − Bid) is the Spread—your hidden transaction cost.',
            indianAnalogy: 'At a Mumbai gold bazaar, a jeweller quotes ₹75,000 to buy from you (Bid) and ₹75,300 to sell to you (Ask). A Market Order accepts their price immediately; a Limit Order leaves your target price on the counter.',
            internalWorking: 'Market Order crosses the spread immediately (guaranteed fill, uncertain price). Limit Order waits on the book (guaranteed price or better, uncertain fill). Stop-Loss triggers when LTP hits your Trigger Price.',
            realWorldApplication: 'Use Limit Orders for delivery buying and SL-Limit (with 0.2%–0.5% buffer between Trigger and Limit) for intraday risk control.',
            historicalExample: 'During volatile RBI policy announcements, Bank Nifty spreads widen rapidly—Limit orders prevent adverse multi-rupee fills.',
            deepDive: 'NSE Equity Timings (IST): Pre-open 09:00–09:15 (equilibrium price discovery), Continuous Trading 09:15–15:30, Closing Session 15:40–16:00.',
            visualStage: 1,
          },
          {
            title: 'Bull/Bear Cycles, Volatility & Circuit Breakers',
            subtitle: 'Exchange safety valves during extreme moves',
            concept: 'Bull markets feature sustained +20% rallies with expanding participation; Bear markets involve ≥20% drawdowns. Exchanges enforce stock-level (2%, 5%, 10%, 20%) and index-wide (10%, 15%, 20%) Circuit Breakers to halt panic.',
            indianAnalogy: 'Just like an MCB circuit breaker trips electricity in your home to prevent a short-circuit fire, NSE halts trading for 15–45 minutes when indices plunge 10% so investors can cool off and absorb news.',
            internalWorking: 'Index Circuit Limits: 10% move before 1:00 PM triggers 45-min halt; 15% triggers 1 hr 45 min halt; 20% halts trading for the rest of the day. F&O stocks have dynamic price bands instead of hard freeze circuits.',
            realWorldApplication: 'Never chase a small-cap locked in consecutive 5% Upper Circuits—when sentiment flips, consecutive Lower Circuits can trap you with zero buyers.',
            historicalExample: 'In March 2020 during the COVID crash, NIFTY hit its 10% lower circuit twice, halting trading for 45 minutes before stabilizing.',
            deepDive: 'Volatility measures price dispersion (standard deviation of returns), not permanent loss—though excessive leverage turns volatility into permanent ruin.',
            visualStage: 2,
          },
        ],
        quiz: [
          {
            question: 'What is the regular continuous equity trading window on NSE & BSE (IST)?',
            options: ['09:00 AM to 03:00 PM', '09:15 AM to 03:30 PM', '09:30 AM to 04:00 PM', '10:00 AM to 03:30 PM'],
            correctIndex: 1,
            explanation: 'Pre-open runs 09:00–09:15 IST; continuous normal market trading runs strictly from 09:15 AM to 03:30 PM IST.',
          },
          {
            question: 'Which order guarantees price protection (or better) rather than immediate execution?',
            options: ['Market Order', 'Limit Order', 'Stop-Loss Market Order', 'After-Market Market Order'],
            correctIndex: 1,
            explanation: 'A Limit Order executes only at your specified limit price or better, protecting against adverse bid-ask slippage.',
          },
        ],
      },
    ],
  },
  {
    number: 3,
    level: 1,
    levelLabel: 'Level 1: Beginner',
    title: 'Investing Fundamentals',
    summary: 'Compounding, SIP vs Lump Sum, CAGR, inflation erosion, asset allocation, diversification, and Index Funds/ETFs.',
    lessons: [
      {
        id: 'ch03-compounding-sip',
        chapterNumber: 3,
        title: 'Compounding, SIP vs Lump Sum, CAGR & Inflation',
        durationMin: 13,
        topics: ['Long-Term vs Short-Term Investing', 'SIP & Lump Sum', 'Compounding', 'CAGR', 'Inflation', 'Risk & Return', 'Diversification', 'Asset Allocation', 'Index Funds & ETFs', 'Mutual Funds'],
        visualType: 'compounding',
        advantages: [
          'SIP automates rupee-cost averaging, buying more units during market corrections without timing stress.',
          'Low-cost NIFTY 50 Index Funds/ETFs capture India’s corporate earnings growth with minimal expense ratios (~0.05%–0.20%).',
        ],
        disadvantages: [
          'Compounding looks deceptively slow in Years 1–5; most wealth is created in Years 10–25.',
          'Over-diversification across 40+ unrelated stocks dilutes returns toward the index while increasing tracking effort.',
        ],
        commonMistakes: [
          'Stopping SIPs during a bear market—precisely when rupee-cost averaging accumulates cheap units.',
          'Ignoring ~6% Indian inflation: a 6.5% FD taxed at 30% actually loses real purchasing power every year.',
        ],
        steps: [
          {
            title: 'The Mathematics of Compounding & Real Returns',
            subtitle: 'Why time-in-market beats timing-the-market',
            concept: 'Compounding occurs when returns generate their own returns exponentially. Always measure Real Return = ((1 + Nominal) / (1 + Inflation)) − 1.',
            indianAnalogy: 'A banyan tree spends its first few years growing deep invisible roots, then expands rapidly into a massive canopy. Investing ₹10,000/month at 12% CAGR grows to ₹23 Lakh in 10 years—but ₹99 Lakh in 20 years and ₹3.5 Crore in 30 years!',
            internalWorking: 'Lump Sum: FV = P(1 + r)^t. Monthly SIP: FV = PMT × [((1 + i)^n − 1) / i] × (1 + i). CAGR = (Ending / Starting)^(1/t) − 1.',
            realWorldApplication: 'Use the interactive compounding simulator on the left to see how starting 5 years earlier outweighs doubling your monthly contribution later.',
            historicalExample: 'NIFTY 50 Total Return Index (TRI) has compounded at roughly ~12–13% annualized over multi-decade Indian market cycles despite periodic 25–50% crashes.',
            deepDive: 'Rule of 72: Divide 72 by annual return % to estimate doubling years (12% CAGR doubles wealth roughly every 6 years).',
            visualStage: 0,
          },
          {
            title: 'Asset Allocation, Diversification & Index ETFs',
            subtitle: 'Managing risk before chasing return',
            concept: 'Asset allocation divides capital across Equities (growth), Debt/Liquid Funds (stability), and Gold (macro/currency hedge). Index ETFs & Mutual Funds give instant diversification.',
            indianAnalogy: 'An Indian thali balances dal, roti, sabzi, and curd for complete nutrition. Putting 100% of your net worth in one speculative stock is like eating only chili pickle for every meal.',
            internalWorking: 'Portfolio variance shrinks sharply as you combine uncorrelated assets (Equity + G-Sec Debt + Gold). Beyond 15–20 diversified equities, incremental unsystematic risk reduction flattens.',
            realWorldApplication: 'Keep 6 months of emergency expenses in a liquid fund/FD before investing money you will not need for 5+ years into equities.',
            historicalExample: 'During the 2020 equity crash and 2022 global rate shock, Sovereign Gold Bonds / Gold ETFs rallied in INR terms, cushioning diversified Indian portfolios.',
            deepDive: 'Compare Direct vs Regular Mutual Fund plans: a 1% annual distributor commission compounds into ~20–25% smaller final wealth over 25 years.',
            visualStage: 1,
          },
        ],
        quiz: [
          {
            question: 'If ₹1,00,000 grows to ₹2,00,000 in 6 years, what is the approximate CAGR using the Rule of 72?',
            options: ['6%', '12%', '18%', '24%'],
            correctIndex: 1,
            explanation: 'Rule of 72: 72 / 6 years = ~12% CAGR (exact CAGR is 2^(1/6) − 1 = 12.25%).',
          },
          {
            question: 'Why does continuing a monthly SIP during a 25% market downturn help long-term investors?',
            options: ['It eliminates all equity risk permanently', 'Rupee-cost averaging buys more units at lower NAVs', 'Brokers waive STT during bear markets', 'It guarantees positive 1-year returns'],
            correctIndex: 1,
            explanation: 'Fixed rupee SIP installments purchase more units when prices fall, reducing average acquisition cost when markets eventually recover.',
          },
        ],
      },
    ],
  },

  // ==================== LEVEL 2: INTERMEDIATE ====================
  {
    number: 4,
    level: 2,
    levelLabel: 'Level 2: Intermediate',
    title: 'Fundamental Analysis',
    summary: 'Reading Balance Sheets, P&L, Cash Flows, valuation multiples (P/E, P/B, PEG), ROE/ROCE, Debt, Shareholding & Margin of Safety.',
    lessons: [
      {
        id: 'ch04-financial-statements-ratios',
        chapterNumber: 4,
        title: 'Financial Statements, Valuation Multiples, ROE/ROCE & Margin of Safety',
        durationMin: 18,
        topics: ['Balance Sheet', 'P&L Statement', 'Cash Flow Statement', 'EPS', 'P/E & P/B', 'ROE & ROCE', 'Debt-to-Equity', 'EBITDA', 'PEG Ratio', 'Dividend Yield', 'Free Cash Flow', 'Promoter & FII/DII', 'Intrinsic Value', 'Margin of Safety'],
        visualType: 'financial_ratios',
        advantages: [
          'Anchors investment conviction in cash earnings and balance-sheet strength rather than stock-tip rumors.',
          'Helps spot value traps (high accounting profit with negative Operating Cash Flow) before they blow up.',
        ],
        disadvantages: [
          'Undervalued businesses can stay cheap for years before market sentiment re-rates them.',
          'Requires sector nuance—Debt-to-Equity applies differently to Banks/NBFCs than to IT or FMCG firms.',
        ],
        commonMistakes: [
          'Buying a low P/E cyclical stock (steel/auto) at peak earnings right before margins collapse.',
          'Ignoring high Promoter Pledge % or declining Operating Cash Flow despite rising reported PAT.',
        ],
        steps: [
          {
            title: 'The Three Financial Statements Connected',
            subtitle: 'P&L shows profit; Cash Flow proves it; Balance Sheet stores it',
            concept: 'P&L measures Revenue minus Expenses over a year; Balance Sheet snapshots Assets = Liabilities + Equity on March 31; Cash Flow tracks actual rupees entering/leaving the bank.',
            indianAnalogy: 'Think of a kirana store: P&L is your monthly sales register (including udhaar/credit sales), Cash Flow is actual cash inside the galla box, and Balance Sheet is your shop inventory + cash minus supplier loans.',
            internalWorking: 'Free Cash Flow (FCF) = Operating Cash Flow (OCF) − Capital Expenditure (CapEx). Healthy compounders typically show OCF / EBITDA ≥ 75%.',
            realWorldApplication: 'Always check 5-year cumulative Operating Cash Flow against cumulative Net Profit in Research Studio.',
            historicalExample: 'TCS converts >95% of Net Profit into Free Cash Flow every year, funding ₹35,000+ Cr annual dividends/buybacks with near-zero debt.',
            deepDive: 'EBITDA = Operating Profit + Depreciation + Amortization; useful for comparing capital-heavy telecom/refining firms (like Bharti Airtel or Reliance).',
            visualStage: 0,
          },
          {
            title: 'Profitability & Capital Efficiency (ROE, ROCE, D/E)',
            subtitle: 'Separating great businesses from capital guzzlers',
            concept: 'ROE = Net Profit / Shareholders’ Equity. ROCE = EBIT / (Total Assets − Current Liabilities). High ROCE (>18–20%) with low Debt-to-Equity (<0.5) signals a durable competitive moat.',
            indianAnalogy: 'If Shop A earns ₹20 Lakh profit using ₹1 Crore capital (20% ROCE) while Shop B earns ₹20 Lakh using ₹4 Crore capital (5% ROCE), Shop A is a vastly superior wealth compounder.',
            internalWorking: 'DuPont Identity: ROE = Net Profit Margin × Asset Turnover × Financial Leverage. Always verify high ROE isn’t artificially inflated by dangerous debt!',
            realWorldApplication: 'Compare ITC (37% ROCE, 0.0 D/E) and CDSL (45% ROCE, 0.0 D/E) against capital-intensive peers in Research Studio.',
            historicalExample: 'Dixon Tech operates on thin ~4% EBITDA margins yet generates >35% ROCE because rapid inventory/asset turnover multiplies capital efficiency.',
            deepDive: 'For Banks (HDFC Bank, ICICI Bank, SBI), use Return on Assets (RoA > 1.5%), Net Interest Margin (NIM), and Gross/Net NPA instead of Debt-to-Equity.',
            visualStage: 1,
          },
          {
            title: 'Valuation (P/E, P/B, PEG), Shareholding & Margin of Safety',
            subtitle: 'Great company ≠ great stock at any price',
            concept: 'P/E = Price / EPS; PEG = P/E ÷ Annual EPS Growth %. Margin of Safety means buying significantly below conservative Intrinsic Value to buffer forecasting errors.',
            indianAnalogy: 'If you engineer a bridge to carry 30 tonnes even though only 15-tonne trucks will cross it, that extra 15-tonne buffer is your Margin of Safety.',
            internalWorking: 'Inspect Promoter Holding (skin in the game, 0% pledge preferred) and steady FII/DII institutional ownership alongside PEG < 1.5–2.0.',
            realWorldApplication: 'Use the Research Studio comparison view (e.g., Reliance vs. TCS) to evaluate valuation vs. growth side by side.',
            historicalExample: 'Even phenomenal Indian businesses trading at >90x P/E often endure 3–5 years of time correction while earnings catch up to valuations.',
            deepDive: 'Dividend Yield = (Annual Dividend per Share / Stock Price) × 100. High yield (>3–5%) can be steady income (ITC/PSUs) OR a warning sign if earnings are shrinking.',
            visualStage: 2,
          },
        ],
        quiz: [
          {
            question: 'A company reports 25% Net Profit growth for 3 years, but Operating Cash Flow is negative every year. What is the primary red flag?',
            options: ['Too much cash in the bank', 'Reported profits are not converting into actual cash (possible receivables bloat)', 'Low P/E ratio', 'High dividend payout'],
            correctIndex: 1,
            explanation: 'Persistent negative Operating Cash Flow alongside rising accounting profits signals aggressive revenue recognition or uncollected customer receivables.',
          },
          {
            question: 'Which metric best measures how efficiently a business generates operating profit from both equity AND debt capital?',
            options: ['Dividend Yield', 'ROCE (Return on Capital Employed)', 'Current Ratio', 'Market Cap'],
            correctIndex: 1,
            explanation: 'ROCE = EBIT / Capital Employed (Equity + Debt), preventing debt leverage from masking poor core business efficiency.',
          },
        ],
      },
    ],
  },
  {
    number: 5,
    level: 2,
    levelLabel: 'Level 2: Intermediate',
    title: 'Technical Analysis',
    summary: 'OHLC candlestick anatomy, multi-timeframe structure, Support & Resistance, trendlines, volume confirmation, and gaps.',
    lessons: [
      {
        id: 'ch05-price-action-structure',
        chapterNumber: 5,
        title: 'OHLC Anatomy, Market Structure, Support/Resistance & Breakouts',
        durationMin: 15,
        topics: ['Candlestick Charts', 'OHLC', 'Timeframes', 'Support & Resistance', 'Trendlines', 'Price Action', 'Volume Analysis', 'Market Structure', 'Breakout & Breakdown', 'Gap Up & Gap Down'],
        visualType: 'market_structure_sr',
        advantages: [
          'Visualizes real-time buyer vs. seller psychology directly from exchange price and volume.',
          'Provides objective invalidation levels (stop-loss below support) for every trade setup.',
        ],
        disadvantages: [
          'Subjective trendline placement causes confirmation bias if rules aren’t defined upfront.',
          'Breakouts without volume expansion frequently trap retail buyers ("fakeouts").',
        ],
        commonMistakes: [
          'Trading 5-minute noise without checking the Daily/1-Hour primary market structure first.',
          'Treating Support & Resistance as exact 1-paise lines instead of liquidity zones.',
        ],
        steps: [
          {
            title: 'OHLC Candlestick Anatomy & Timeframe Hierarchy',
            subtitle: 'Every candle tells a tug-of-war story',
            concept: 'Each candle summarizes four prices over a chosen interval (5m, 15m, 1H, 1D, 1W): Open, High, Low, Close. The Real Body shows net control; Wicks (shadows) show rejected price extremes.',
            indianAnalogy: 'Think of a candle like a cricket over: Open is the score at ball 1, High/Low are the peaks of excitement, and Close is where the over finishes. A long lower wick means sellers attacked, but buyers hit back hard before the bell.',
            internalWorking: 'Upper Wick = High − max(Open, Close); Lower Wick = min(Open, Close) − Low; Body % = |Close − Open| / (High − Low).',
            realWorldApplication: 'Top-Down Analysis: Identify macro trend on Weekly/Daily, key zones on 1H, and trigger execution on 15m/5m.',
            historicalExample: 'Large institutional accumulation in HDFC Bank often prints long lower-wick rejection candles on Daily support with 1.8× average volume.',
            deepDive: 'Volume is fuel: a breakout on 2× 20-day average volume carries far higher follow-through odds than a low-volume drift.',
            visualStage: 0,
          },
          {
            title: 'Market Structure, Support/Resistance & Gaps',
            subtitle: 'HH-HL uptrends, LH-LL downtrends, and role reversal',
            concept: 'Uptrends form Higher Highs (HH) and Higher Lows (HL). Downtrends form Lower Highs (LH) and Lower Lows (LL). Broken Resistance frequently flips into Support (Polarity Principle).',
            indianAnalogy: 'Think of a multi-storey building: the ceiling of Floor 1 (Resistance) becomes the floor of Floor 2 (Support) once you climb the stairs.',
            internalWorking: 'Breakaway Gaps occur on earnings/macro shocks with high volume; Exhaustion Gaps occur after extended rallies and often fill quickly.',
            realWorldApplication: 'Wait for a candle close beyond resistance + volume surge (or successful retest) rather than blindly buying mid-candle spikes.',
            historicalExample: 'SBI broke multi-year resistance near ₹620 in 2024 with surging institutional volume and retested that zone as new support before rallying past ₹850.',
            deepDive: 'Change of Character (CHoCH) occurs when an uptrend breaks its most recent Higher Low, warning of structure shift.',
            visualStage: 1,
          },
        ],
        quiz: [
          {
            question: 'What defines a healthy bullish market structure?',
            options: ['Lower Highs and Lower Lows', 'Higher Highs and Higher Lows', 'Flat highs and falling volume', 'Consecutive Doji candles'],
            correctIndex: 1,
            explanation: 'An uptrend is structurally defined by a sequence of Higher Highs (HH) and Higher Lows (HL), showing buyers absorbing dips at progressively higher prices.',
          },
        ],
      },
    ],
  },
  {
    number: 6,
    level: 2,
    levelLabel: 'Level 2: Intermediate',
    title: 'Candlestick Patterns',
    summary: 'Animated historical demonstrations of all 10 foundational single- and multi-candle reversal & continuation patterns.',
    lessons: [
      {
        id: 'ch06-candlestick-mastery',
        chapterNumber: 6,
        title: '10 Essential Candlestick Patterns with Animated Formation',
        durationMin: 16,
        topics: ['Doji', 'Hammer', 'Hanging Man', 'Shooting Star', 'Bullish & Bearish Engulfing', 'Morning Star', 'Evening Star', 'Marubozu', 'Three White Soldiers', 'Three Black Crows'],
        visualType: 'candlestick_patterns',
        advantages: [
          'Offers early reversal warnings right at key demand/supply zones before lagging indicators turn.',
          'Provides clear, tight stop-loss placement just beyond the pattern wick extreme.',
        ],
        disadvantages: [
          'Pattern signals appearing in the middle of a choppy range have near-50/50 random accuracy.',
        ],
        commonMistakes: [
          'Memorizing pattern names without checking prior trend context (a Hammer only matters AFTER a downtrend!).',
          'Entering before the candle actually closes—an intraday Hammer can turn into a full red Marubozu by 3:30 PM.',
        ],
        steps: [
          {
            title: 'Single-Candle Signals: Doji, Hammer, Hanging Man, Shooting Star & Marubozu',
            subtitle: 'Context determines whether the exact same shape is bullish or bearish',
            concept: 'Doji signals equilibrium (Open ≈ Close). Hammer (at downtrend bottom) shows buyer rejection; Hanging Man (at uptrend top) warns of supply; Shooting Star rejects highs; Marubozu (no wicks) reflects total one-sided dominance.',
            indianAnalogy: 'A Hammer at the bottom of a fall is like a cricket ball bouncing sharply off a hard pitch—momentum just reversed upward. A Shooting Star at the top is a mistimed lofted shot getting caught at the boundary.',
            internalWorking: 'Hammer Rule: Lower wick ≥ 2× Real Body, tiny/no upper wick, appearing after ≥3–5 declining sessions, confirmed by next candle closing above Hammer high.',
            realWorldApplication: 'Select any of the 10 animated patterns in the interactive stage to inspect bar-by-bar OHLC formation and exact invalidation levels.',
            historicalExample: 'Tata Motors printed a textbook Daily Hammer near ₹765 support with elevated volume, triggering a multi-session mean-reversion bounce.',
            deepDive: 'Always require confirmation on the following candle rather than guessing reversals blindly against a falling knife.',
            visualStage: 2,
          },
          {
            title: 'Multi-Candle Reversals & Momentum: Engulfing, Morning/Evening Star, 3 Soldiers/Crows',
            subtitle: 'Stronger institutional conviction across 2–3 sessions',
            concept: 'Bullish Engulfing swallows the entire prior red body; Morning Star (red → small indecision → strong green) marks major bottoms; Evening Star marks tops; Three White Soldiers / Three Black Crows signal sustained multi-day institutional control.',
            indianAnalogy: 'A Morning Star is like traffic changing from Red (sellers) → Yellow (indecision star) → Green (buyers accelerating through the intersection).',
            internalWorking: 'Morning Star validity: Candle 3 closes above at least 50% of Candle 1’s red real body, preferably with volume ≥ 1.3× average.',
            realWorldApplication: 'Pair Engulfing and Morning Star setups with RSI oversold (<35) or key 50/200 EMA support for higher probability.',
            historicalExample: 'ICICI Bank formed a clean Bullish Engulfing off its 50-DMA before breaking out to fresh all-time highs.',
            deepDive: 'Beware of overly massive Three White Soldiers candles—extended consecutive gains can trigger short-term profit-taking pullbacks.',
            visualStage: 3,
          },
        ],
        quiz: [
          {
            question: 'Which condition is essential for a Hammer candlestick to be a valid bullish reversal clue?',
            options: ['It must appear after a prior downtrend near support', 'It must have a long upper wick', 'Volume must be zero', 'It only works on 1-minute charts'],
            correctIndex: 0,
            explanation: 'A Hammer signals capitulation and buyer absorption—without a prior decline, the exact same shape at an uptrend top is a bearish Hanging Man.',
          },
        ],
      },
    ],
  },
  {
    number: 7,
    level: 2,
    levelLabel: 'Level 2: Intermediate',
    title: 'Chart Patterns',
    summary: 'Classical reversal and continuation geometry: Head & Shoulders, Double Top/Bottom, Triangles, Flags, Pennants, Wedges, Cup & Handle.',
    lessons: [
      {
        id: 'ch07-chart-patterns',
        chapterNumber: 7,
        title: 'Reversal & Continuation Chart Patterns + Measured Targets',
        durationMin: 15,
        topics: ['Head & Shoulders', 'Double Top & Double Bottom', 'Ascending/Descending/Symmetrical Triangles', 'Bull & Bear Flags', 'Pennants', 'Rising & Falling Wedges', 'Cup & Handle'],
        visualType: 'chart_patterns',
        advantages: [
          'Provides clear geometric Measured Move price targets based on pattern height.',
          'Captures institutional base-building phases before multi-month breakouts (e.g., Cup & Handle).',
        ],
        disadvantages: [
          'Patterns morph or fail frequently when broader NIFTY market breadth weakens.',
        ],
        commonMistakes: [
          'Pre-emptively buying before the neckline or upper trendline actually breaks on volume.',
          'Ignoring shrinking volume during Flag/Handle consolidation (healthy consolidations dry up in volume).',
        ],
        steps: [
          {
            title: 'Reversal Patterns: Head & Shoulders and Double Top / Bottom',
            subtitle: 'Distribution and accumulation footprints',
            concept: 'Head & Shoulders marks trend exhaustion as the right shoulder fails to beat the head and breaks the Neckline. Double Bottom (W) and Double Top (M) test major liquidity twice before reversing.',
            indianAnalogy: 'Like a climber attempting a summit: Left Shoulder is the base camp push, Head is the peak, Right Shoulder runs out of oxygen lower down, and breaking the Neckline begins the descent.',
            internalWorking: 'Measured Target = Neckline Break Price ± (Head Height − Neckline). Confirmation requires closing break below neckline with expanding volume.',
            realWorldApplication: 'Toggle between interactive chart pattern animations on the left to inspect neckline breaks, retests, and measured move projections.',
            historicalExample: 'Multi-month Double Bottom breakouts in Indian PSU banks during 2023–24 delivered sustained positional trends once neckline volume doubled.',
            deepDive: 'Inverse Head & Shoulders at bear-market bottoms is one of the highest-conviction institutional reversal structures.',
            visualStage: 0,
          },
          {
            title: 'Continuation Patterns: Flags, Pennants, Triangles, Wedges & Cup and Handle',
            subtitle: 'Pauses that refresh the prevailing trend',
            concept: 'Flags & Pennants form brief tight pauses after sharp impulse poles. Ascending Triangles compress against horizontal supply. Cup & Handle builds a rounded multi-week base with a shallow handle shakeout before breakout.',
            indianAnalogy: 'A Bull Flag is a marathon runner taking a brief water break before sprinting the next kilometer—volume drops during the rest and surges when the sprint resumes.',
            internalWorking: 'Cup & Handle criteria (William O’Neil): Rounded U-base (not sharp V), handle retraces <12–15% in the upper half of the cup on contracting volume, breakout on ≥1.5× volume.',
            realWorldApplication: 'Use continuation patterns in Swing Trading to join strong sector leaders without chasing vertical candles.',
            historicalExample: 'Bharti Airtel and Larsen & Toubro formed clean multi-week Bull Flags along their 20-EMA during infrastructure and telecom uptrends.',
            deepDive: 'Rising Wedges inside uptrends often break DOWNWARD (exhaustion), whereas Falling Wedges inside uptrends typically break UPWARD.',
            visualStage: 1,
          },
        ],
        quiz: [
          {
            question: 'During the healthy consolidation phase of a Bull Flag or Cup Handle, what should volume ideally do?',
            options: ['Spike to record highs every day', 'Contract/dry up, then expand sharply on the breakout', 'Stay completely unchanged', 'Drop only after the breakout'],
            correctIndex: 1,
            explanation: 'Contracting volume during consolidation proves weak selling pressure; expanding volume on the breakout confirms fresh institutional demand.',
          },
        ],
      },
    ],
  },

  // ==================== LEVEL 3: ADVANCED ====================
  {
    number: 8,
    level: 3,
    levelLabel: 'Level 3: Advanced',
    title: 'Trading Types & How Supertrend Works',
    summary: 'Delivery, Intraday, Swing, Positional, Scalping, Momentum, Breakout, Algo styles + the complete 10-Step Supertrend Deep Dive.',
    lessons: [
      {
        id: 'ch08-how-supertrend-works',
        chapterNumber: 8,
        title: 'How Supertrend Works (Complete 10-Step Deep Dive)',
        durationMin: 22,
        topics: ['Delivery Trading', 'Intraday', 'Swing', 'Positional', 'Scalping', 'Momentum', 'Breakout', 'Algorithmic', 'ATR', 'Basic & Final Bands', 'Supertrend Signals'],
        visualType: 'supertrend_steps',
        advantages: [
          'Objective, volatility-adjusted trailing stop-loss that adapts automatically to calm vs. volatile stocks.',
          'Removes guesswork on when to stay in a winning Swing or Positional trend.',
        ],
        disadvantages: [
          'Suffers consecutive whipsaw losses during horizontal sideways consolidations.',
          'Wider multipliers (e.g., 3x ATR) give back significant open profit before triggering an exit.',
        ],
        commonMistakes: [
          'Running Supertrend(7, 1) on 1-minute charts and getting shredded by brokerage, STT, and noise.',
          'Ignoring higher-timeframe trend direction or ADX (<20 sideways filter).',
        ],
        steps: [
          {
            title: 'Step 1: Introduction & Choosing Your Trading Style',
            subtitle: 'Delivery, Swing, Positional, Intraday, Scalping & Trend Following',
            concept: 'Different styles match different schedules: Delivery/Positional (weeks–years), Swing (2–15 days), Intraday/Scalping (same day, squared off by 15:15 IST). Supertrend is a volatility-based trend-following overlay widely used across Intraday, Swing, and Positional trading.',
            indianAnalogy: 'Think of Supertrend like a highway guardrail that moves up behind your car as you climb Lonavala ghat—it gives your car room to sway inside the lane (normal noise), but alerts you immediately if you veer off the road.',
            internalWorking: 'Supertrend outputs a single dynamic line: plotted BELOW price in green when Bullish (+1), and ABOVE price in red when Bearish (−1).',
            realWorldApplication: 'Standard parameters in Indian markets: (10, 3) for Swing/Daily charts, (10, 2) or (7, 3) for Intraday 5m/15m charts.',
            historicalExample: 'During Reliance’s 2024 directional legs, Supertrend(10,3) kept positional traders riding multi-week moves while filtering out 1–2 day pullbacks.',
            deepDive: 'Unlike moving averages that only look at Close, Supertrend incorporates High-Low range and overnight Gaps via ATR.',
            visualStage: 0,
          },
          {
            title: 'Step 2: Average True Range (ATR)',
            subtitle: 'Measuring a stock’s true daily breathing room',
            concept: 'Before drawing bands, Supertrend computes True Range (TR) and Wilder’s n-period Average True Range (ATR) so volatile mid-caps get wider breathing room than calm blue-chips.',
            indianAnalogy: 'A calm auto-rickshaw lane needs a 1-foot buffer, while an expressway truck lane needs a 4-foot buffer. ATR measures the stock’s natural lane width in rupees.',
            internalWorking: 'TR(t) = max(High − Low, |High − Close_{t-1}|, |Low − Close_{t-1}|). ATR(t) = (ATR_{t-1} × (n − 1) + TR(t)) / n.',
            realWorldApplication: 'If Reliance has Daily ATR(10) = ₹22, a normal day swings ~₹22—setting a ₹5 stop-loss is guaranteed noise stop-out.',
            historicalExample: 'During quarterly earnings days, ATR expands sharply, automatically widening Supertrend to avoid premature shakeouts.',
            deepDive: 'Notice that TR includes |High − PrevClose| and |Low − PrevClose| specifically to capture overnight NSE opening gaps.',
            visualStage: 1,
          },
          {
            title: 'Step 3: Basic Upper and Lower Bands',
            subtitle: 'Centering volatility envelopes around Median Price (H+L)/2',
            concept: 'Using the candle midpoint HL2 = (High + Low) / 2, we add and subtract Multiplier × ATR to construct the raw Basic Upper Band and Basic Lower Band.',
            indianAnalogy: 'Picture walking down a road holding a 3-foot pole horizontally on both sides of your shoulders—the ends trace your Basic Upper and Basic Lower boundaries.',
            internalWorking: 'BasicUpper = (High + Low)/2 + (m × ATR);  BasicLower = (High + Low)/2 − (m × ATR).',
            realWorldApplication: 'Increasing multiplier m (e.g., 2 → 4) reduces false whipsaws but delays entries and widens initial stop-loss distance.',
            historicalExample: 'On a ₹1,300 stock with ATR = ₹20 and m = 3: BasicUpper = ₹1,360 and BasicLower = ₹1,240.',
            deepDive: 'Basic bands move both up and down freely—which would loosen your stop-loss during pullbacks! Step 4 solves this with ratcheting.',
            visualStage: 2,
          },
          {
            title: 'Step 4: Final Band Calculation (The Ratchet Lock)',
            subtitle: 'Why Supertrend never steps backward against your trend',
            concept: 'Final Bands introduce an asymmetric ratchet: in an uptrend, Final Lower Band can ONLY stay flat or step UP—never down—until price actually breaks below it.',
            indianAnalogy: 'Exactly like a car seat-belt or a rock-climber’s cam ratchet: it glides smoothly upward as you climb higher, but locks instantly if you slip downward.',
            internalWorking: 'FinalLower(t) = (BasicLower(t) > FinalLower(t-1) OR Close(t-1) < FinalLower(t-1)) ? BasicLower(t) : FinalLower(t-1). Mirror rule applies to FinalUpper.',
            realWorldApplication: 'This ratchet is why Supertrend turns into a crisp horizontal shelf during mild pullbacks instead of drooping downward.',
            historicalExample: 'Inspect the blue/emerald flat shelf in the animated chart: even as price pulls back slightly, the trailing stop refuses to drop.',
            deepDive: 'This one recursive `if` condition transforms a noisy volatility envelope into a true disciplined trailing stop algorithm.',
            visualStage: 3,
          },
          {
            title: 'Step 5: Trend Direction State Machine',
            subtitle: 'Binary regime switching (+1 Bullish / −1 Bearish)',
            concept: 'Supertrend stays strictly in its current trend state until a candle CLOSES decisively across the active Final Band.',
            indianAnalogy: 'A thermostat with hysteresis: it doesn’t flicker on/off at 24.0°C vs 24.1°C; it stays ON until temperature genuinely crosses the upper threshold.',
            internalWorking: 'If prevDir == −1 and Close > FinalUpper → flip to +1. If prevDir == +1 and Close < FinalLower → flip to −1. Otherwise keep prevDir.',
            realWorldApplication: 'Intraday wicks poking through the band do NOT flip Supertrend—only the confirmed candle CLOSE triggers a regime change.',
            historicalExample: 'Many intraday stop-hunts pierce the Lower Band mid-candle and close back above it, keeping disciplined Supertrend traders safely onboard.',
            deepDive: 'Always wait for candle close confirmation before acting on a Supertrend color change.',
            visualStage: 4,
          },
          {
            title: 'Step 6: Buy and Sell Signal Generation',
            subtitle: 'Exact trigger mechanics and stop-loss placement',
            concept: 'A BUY signal prints the exact bar direction flips from −1 to +1 (active line jumps to Final Lower Band below price). A SELL signal prints on flip from +1 to −1.',
            indianAnalogy: 'When the wind vane shifts cleanly from West to East, you tack the sail and anchor your trailing rope at the new Lower Band.',
            internalWorking: 'Initial Risk per Share = EntryPrice − FinalLowerBand. Position Size = (Account × 1% Risk) / (EntryPrice − FinalLowerBand).',
            realWorldApplication: 'Combine Supertrend BUY signals with price > EMA 200 so you only take longs aligned with the primary institutional trend.',
            historicalExample: 'Entering on the bar close after flip with position size scaled by ATR distance keeps every trade’s rupee risk identical.',
            deepDive: 'You can test exact Supertrend(period, multiplier) variations live in the Design Lab and Backtesting Studio!',
            visualStage: 5,
          },
          {
            title: 'Step 7: Historical Chart Demonstration',
            subtitle: 'Tracing Supertrend on real NSE price regimes',
            concept: 'Watch how Supertrend(10, 3) tracks actual historical NSE benchmark candles—capturing extended directional swings while stepping up stop levels behind each rally leg.',
            indianAnalogy: 'Like following a seasoned mountain guide: you enter slightly after the valley floor and exit slightly after the summit, capturing the meaty middle 60–70% of the move.',
            internalWorking: 'Observe exact OHLC, ATR, Basic Bands, Final Bands, and Flip signals computed mathematically on the chart stage.',
            realWorldApplication: 'Click Play and toggle 0.5x / 1x / 2x / 3x speeds to watch each candle evaluate the Supertrend state machine bar by bar.',
            historicalExample: 'In trending NIFTY & Banking rallies, a single 3-week Supertrend capture often pays for 3–4 small range whipsaws.',
            deepDive: 'Profit Factor = Gross Profit / Gross Loss. Trend-following indicators often win only ~40–45% of trades but succeed via 2.5:1+ average winner-to-loser ratios.',
            visualStage: 6,
          },
          {
            title: 'Step 8: When Supertrend Fails (Sideways Whipsaws)',
            subtitle: 'Recognizing low-ADX choppy regimes before taking losses',
            concept: 'Supertrend’s Achilles heel is a flat, range-bound market. Price repeatedly crosses upper and lower bands near range edges, forcing "buy high, sell low" whipsaws.',
            indianAnalogy: 'Using a trend-following sailboat in a windless lake just spins your rudder in circles.',
            internalWorking: 'When ADX(14) < 20 and EMA 50 is flat, Supertrend win rate collapses. Filtering entries to ADX > 22–25 eliminates a large share of sideways churn.',
            realWorldApplication: 'Before taking a Supertrend flip, check if price is trapped inside a multi-week horizontal box or immediately beneath major resistance.',
            historicalExample: 'During summer consolidation ranges in IT stocks, unguarded Supertrend signals can produce 4 consecutive minor stop-outs.',
            deepDive: 'No single indicator works in every regime—pair a Trend tool (Supertrend) with a Regime filter (ADX / EMA 200) and strict risk limits.',
            visualStage: 7,
          },
          {
            title: 'Step 9: Interactive Experiment (Explore Mode)',
            subtitle: 'Tune ATR Period & Multiplier live on historical candles',
            concept: 'Switch to Explore Mode or adjust the ATR Period and Multiplier sliders directly on the stage to watch how tighter vs. looser parameters transform signal count and stop-loss distance.',
            indianAnalogy: 'Tuning shock absorbers on a bike: stiffer settings (m = 1.5) feel every pothole; softer settings (m = 4.0) glide smoothly but react slower to sharp turns.',
            internalWorking: 'Watch Total Signals, Active Stop Distance %, and Trend Flips recalculate instantaneously from pure mathematical formulas.',
            realWorldApplication: 'Never curve-fit parameters to look perfect on one past month (overfitting)—test robustness across multiple stocks and market regimes.',
            historicalExample: 'Compare Multiplier 2.0 vs 3.5 on the interactive stage to observe the direct trade-off between whipsaw frequency and entry lag.',
            deepDive: 'Next, open Design Lab or Backtesting Studio to combine Supertrend with RSI or Volume filters across full 1-year data.',
            visualStage: 8,
          },
          {
            title: 'Step 10: Recap & Mastery Check',
            subtitle: 'Verify your quantitative intuition before moving forward',
            concept: 'You now understand the complete internal algorithm of Supertrend: True Range → Wilder ATR → Basic Bands → Asymmetric Ratchet Final Bands → Binary Trend State → Regime Filtering.',
            indianAnalogy: 'Instead of blindly following green/red arrows on a broker app, you now know every gear inside the engine.',
            internalWorking: 'Key takeaway: Supertrend is a volatility-adaptive trailing stop and trend follower, NOT a crystal ball.',
            realWorldApplication: 'Complete the Knowledge Check Quiz below to record mastery of Chapter 08 in your Profile & Progress tracker.',
            historicalExample: 'Ready to practice? Jump to Historical Market Replay to trade Supertrend candle-by-candle without seeing future bars.',
            deepDive: 'Review your saved personal notes anytime in the sidebar Notes drawer.',
            visualStage: 9,
          },
        ],
        quiz: [
          {
            question: 'During an active Bullish (+1) Supertrend, what happens to the Final Lower Band if the Basic Lower Band drops lower than yesterday’s Final Lower Band?',
            options: ['It drops immediately to match the Basic Lower Band', 'It ratchets flat (stays at yesterday’s higher Final Lower Band) until Close breaks below it', 'It flips to Bearish automatically', 'It resets to zero'],
            correctIndex: 1,
            explanation: 'The Final Band ratchet prevents your trailing stop-loss from moving backward during minor pullbacks.',
          },
          {
            question: 'In which market regime does a standalone Supertrend strategy suffer the most false signals?',
            options: ['Strong directional uptrend (ADX > 30)', 'Strong directional downtrend', 'Tight horizontal sideways range (ADX < 18)', 'Post-earnings multi-week breakout'],
            correctIndex: 2,
            explanation: 'In low-ADX sideways consolidations, price whipsaws back and forth across volatility bands.',
          },
        ],
      },
    ],
  },
  {
    number: 9,
    level: 3,
    levelLabel: 'Level 3: Advanced',
    title: 'Intraday Trading',
    summary: 'Opening Range Breakout (ORB), First 15-Min setup, VWAP institutional flow, position sizing, risk-to-reward, and trading psychology.',
    lessons: [
      {
        id: 'ch09-intraday-vwap-risk',
        chapterNumber: 9,
        title: 'VWAP, Opening Range Breakout, Position Sizing & Trading Psychology',
        durationMin: 17,
        topics: ['Intraday Fundamentals', 'Opening Range Breakout (ORB)', 'First 15-Min Strategy', 'VWAP', 'Momentum & Volume', 'Stop-Loss & Trailing SL', 'Position Sizing', 'Risk-to-Reward', 'Trading Psychology', 'Trading Journal'],
        visualType: 'intraday_vwap',
        advantages: [
          'Zero overnight gap risk—all positions are squared off before 15:15 IST.',
          'VWAP offers an objective institutional benchmark separating intraday buyers from sellers.',
        ],
        disadvantages: [
          'SEBI studies show ~90%+ of unguided active intraday/F&O traders lose money after brokerage, STT, and slippage.',
          'Demands intense emotional discipline; one revenge trade can wipe out a month of small wins.',
        ],
        commonMistakes: [
          'Trading with fixed share quantity instead of risk-based position sizing (Risk ₹ / Stop-Loss distance).',
          'Averaging down into losing intraday trades hoping price "comes back" before 3:15 PM.',
        ],
        steps: [
          {
            title: 'Opening Range Breakout (ORB) & VWAP Institutional Anchor',
            subtitle: 'Structuring the first 15 minutes (09:15–09:30 IST)',
            concept: 'The first 15 minutes absorb overnight global cues and institutional auction orders. ORB defines the 09:15–09:30 High/Low; breakouts aligned with VWAP (Price > VWAP for longs, < VWAP for shorts) and volume carry cleaner follow-through.',
            indianAnalogy: 'Think of 09:15–09:30 like the opening powerplay in T20 cricket—fielding and pitch bounce reveal themselves quickly, and VWAP is the required run-rate benchmark institutions track all day.',
            internalWorking: 'VWAP(t) = Σ(TypicalPrice_i × Volume_i) / Σ(Volume_i), resetting cleanly every morning at 09:15 IST.',
            realWorldApplication: 'Skip intraday trades when opening range is already >1.5× Daily ATR (the day’s volatility budget is largely spent).',
            historicalExample: 'High-beta NSE stocks like SBIN, ICICI Bank, and Tata Motors frequently trend cleanly when 15-min ORB aligns with NIFTY sector direction and VWAP support.',
            deepDive: 'Intraday auto-square-off by Indian brokers occurs between 15:15 and 15:25 IST—always exit manually earlier to avoid penalty charges.',
            visualStage: 0,
          },
          {
            title: 'Position Sizing Formula, Risk-to-Reward & Trading Journal',
            subtitle: 'Survival math that protects ₹1,00,000 capital',
            concept: 'Never risk more than 1% of capital on a single intraday trade. Quantity = floor(Max Rupee Risk ÷ |Entry − StopLoss|). Target at least 1:2 Risk-to-Reward so even a 40% win rate stays profitable.',
            indianAnalogy: 'A disciplined shopkeeper caps maximum daily spoilage loss rather than betting the entire shop cash register on one perishable shipment.',
            internalWorking: 'Expectancy = (Win% × AvgWin) − (Loss% × AvgLoss) − Charges. On ₹1,00,000 capital with 1% risk (₹1,000) and ₹10 SL distance → Buy max 100 shares (not 500!).',
            realWorldApplication: 'Log every simulated trade’s setup, emotion (Disciplined/FOMO/Revenge), and outcome in the Practice Trading Journal.',
            historicalExample: 'With 1:2 R:R and 45% win rate: Expectancy = (0.45 × ₹2,000) − (0.55 × ₹1,000) = +₹350/trade before costs.',
            deepDive: 'Set a hard Daily Max Loss limit (e.g., 2% = ₹2,000): if hit, close the terminal for the day to neutralize revenge trading.',
            visualStage: 1,
          },
        ],
        quiz: [
          {
            question: 'With ₹1,00,000 capital, 1% max risk per trade (₹1,000), entry at ₹500 and stop-loss at ₹490, what is the mathematically correct share quantity?',
            options: ['200 shares', '100 shares', '50 shares', '500 shares'],
            correctIndex: 1,
            explanation: 'Risk per share = ₹500 − ₹490 = ₹10. Quantity = ₹1,000 / ₹10 = 100 shares.',
          },
        ],
      },
    ],
  },
  {
    number: 10,
    level: 3,
    levelLabel: 'Level 3: Advanced',
    title: 'Derivatives Fundamentals',
    summary: 'Futures vs Options, Call & Put rights/obligations, Strike, Expiry, Lot Size, ITM/ATM/OTM, Option Chain, OI, IV & Intrinsic/Time Value.',
    lessons: [
      {
        id: 'ch10-derivatives-core',
        chapterNumber: 10,
        title: 'Futures, Calls, Puts, Moneyness (ITM/ATM/OTM), OI & Intrinsic Value',
        durationMin: 18,
        topics: ['Futures', 'Options', 'Call & Put', 'Strike Price', 'Expiry', 'Premium', 'Lot Size', 'ITM/ATM/OTM', 'Option Chain', 'Open Interest', 'Implied Volatility', 'Intrinsic & Time Value'],
        visualType: 'option_payoff',
        advantages: [
          'Allows hedging equity portfolios against market crashes (Protective Puts) and structuring defined-risk payoffs.',
          'Option buyers have strictly capped maximum loss equal to the upfront premium paid.',
        ],
        disadvantages: [
          'Options are wasting assets—time decay (Theta) erodes OTM option premiums to ₹0 by expiry.',
          'Option selling carries potentially UNLIMITED loss on naked Calls and steep SPAN+Exposure margin requirements.',
        ],
        commonMistakes: [
          'Buying cheap far-OTM weekly lottery options on expiry day without understanding >90% probability of expiring worthless.',
          'Ignoring lot size notional value: 1 lot of NIFTY (75 qty × 24,700) equals ₹18.5 Lakh notional exposure!',
        ],
        steps: [
          {
            title: 'Futures vs. Call & Put Options (Rights vs. Obligations)',
            subtitle: 'Linear obligation vs. asymmetric insurance contract',
            concept: 'A Future obligates both buyer and seller to transact at expiry (symmetric linear P&L). An Option grants the BUYER the right (not obligation) to buy (Call / CE) or sell (Put / PE) at the Strike Price by paying a Premium; the SELLER collects the premium and bears the obligation.',
            indianAnalogy: 'Paying ₹50,000 non-refundable token money (Premium) to lock a flat’s price at ₹1 Crore (Strike) for 3 months is a Call Option: if flat prices jump to ₹1.2 Cr, you profit ₹19.5 Lakh; if prices crash to ₹80 Lakh, you walk away losing only ₹50,000. Car insurance is a Put Option!',
            internalWorking: 'Option Premium = Intrinsic Value + Time Value. Call Intrinsic = max(0, Spot − Strike). Put Intrinsic = max(0, Strike − Spot).',
            realWorldApplication: 'Remember: Option Buyer pays Premium (max loss = Premium). Option Seller receives Premium (max profit = Premium, risk = very large/unlimited unless hedged).',
            historicalExample: 'When NIFTY is at 24,700, a 24,500 CE trading at ₹285 has ₹200 Intrinsic Value (ITM) and ₹85 Time Value.',
            deepDive: 'Indian index options (NIFTY, BANK NIFTY) are European-style (CE = Call European, PE = Put European), settled in cash on expiry.',
            visualStage: 0,
          },
          {
            title: 'ITM / ATM / OTM, Option Chain & Open Interest (OI)',
            subtitle: 'Reading institutional positioning on the NSE Option Chain',
            concept: 'ITM (In-The-Money) has positive intrinsic value; ATM (At-The-Money) is closest to Spot; OTM (Out-of-The-Money) is 100% Time Value. Open Interest counts total active open contracts at each strike.',
            indianAnalogy: 'Think of strikes with massive Call OI as heavy concrete ceilings (institutional sellers defending resistance) and massive Put OI as safety nets (sellers defending support).',
            internalWorking: 'Put-Call Ratio (PCR) = Total Put OI / Total Call OI. Remember: every contract has both a buyer and a seller; because sellers deploy heavy margin, extreme OI buildup is often read from the seller’s perspective.',
            realWorldApplication: 'Explore live-calculated NIFTY and BANK NIFTY Option Chains with Greeks inside the dedicated Options Lab.',
            historicalExample: 'Round NIFTY strikes like 24,500 and 25,000 consistently attract peak Open Interest and act as expiry magnets.',
            deepDive: 'Implied Volatility (IV) reflects market-priced expected future range—IV spikes before RBI/Budget/Earnings and collapses immediately after ("IV Crush").',
            visualStage: 1,
          },
        ],
        quiz: [
          {
            question: 'NIFTY Spot is 24,700. A NIFTY 24,600 CE trades at ₹175. What are its Intrinsic Value and Time Value?',
            options: ['Intrinsic ₹175, Time ₹0', 'Intrinsic ₹100, Time ₹75', 'Intrinsic ₹75, Time ₹100', 'Intrinsic ₹0, Time ₹175'],
            correctIndex: 1,
            explanation: 'Call Intrinsic Value = max(0, 24700 − 24600) = ₹100. Remaining ₹75 (₹175 − ₹100) is Time Value.',
          },
        ],
      },
    ],
  },
  {
    number: 11,
    level: 3,
    levelLabel: 'Level 3: Advanced',
    title: 'Options Trading Strategies',
    summary: 'Directional, income, hedged spreads, and volatility strategies: Calls/Puts, Covered Call, Protective Put, Spreads, Iron Condor, Butterfly, Straddle, Strangle & Calendars.',
    lessons: [
      {
        id: 'ch11-options-strategies',
        chapterNumber: 11,
        title: 'Multi-Leg Spreads, Iron Condor, Straddles & Margin Risk',
        durationMin: 20,
        topics: ['Buying/Selling Calls & Puts', 'Covered Call', 'Protective Put', 'Bull Call Spread', 'Bear Put Spread', 'Iron Condor', 'Iron Butterfly', 'Straddle', 'Strangle', 'Calendar Spreads'],
        visualType: 'option_payoff',
        advantages: [
          'Defined-risk spreads (Bull Call, Bear Put, Iron Condor) cap worst-case drawdown and reduce NSE margin by 50–70%.',
          'Lets you express nuanced views: moderately bullish, range-bound, or high-volatility breakout.',
        ],
        disadvantages: [
          'Multi-leg strategies incur brokerage/STT across every leg and require disciplined adjustment rules.',
          'Naked short Straddles/Strangles face severe tail-risk losses during overnight gap events.',
        ],
        commonMistakes: [
          'Selling naked options without protective wings or sufficient margin buffer for sudden VIX spikes.',
          'Buying a Long Straddle right before an earnings event when IV is already sky-high (suffering IV Crush).',
        ],
        steps: [
          {
            title: 'Directional Defined-Risk Spreads & Portfolio Hedges',
            subtitle: 'Bull Call Spread, Bear Put Spread, Covered Call & Protective Put',
            concept: 'A Bull Call Spread buys a lower-strike Call and sells a higher-strike Call—lowering upfront debit and reducing Theta decay in exchange for capped max profit. Protective Puts insure delivery stock holdings against crashes.',
            indianAnalogy: 'Buying a Bull Call Spread is like sharing travel fuel cost with a co-passenger: your upfront ticket is cheaper and breakeven is closer, though you cap maximum upside beyond the target strike.',
            internalWorking: 'Bull Call Spread: Net Debit = Prem_long − Prem_short; Max Loss = Net Debit × Qty; Max Profit = (StrikeWidth − Net Debit) × Qty; Breakeven = LongStrike + Net Debit.',
            realWorldApplication: 'Click any preset strategy in Options Lab to visualize exact Expiry vs. T+0 payoff curves and breakevens.',
            historicalExample: 'NIFTY Buy 24700 CE @ ₹220 + Sell 24900 CE @ ₹120 cuts risk from ₹16,500 down to ₹7,500 per lot with a 1:1 risk-reward.',
            deepDive: 'A Covered Call (Own 1 lot stock + Sell OTM Call) generates steady yield in flat markets while sacrificing upside above the short strike.',
            visualStage: 1,
          },
          {
            title: 'Non-Directional & Volatility Plays: Iron Condor, Butterfly, Straddle, Strangle & Calendar',
            subtitle: 'Profiting from range stability vs. explosive movement',
            concept: 'Iron Condor sells an OTM Put Spread + OTM Call Spread to harvest Theta inside a wide range with strictly defined risk. Long Straddle (Buy ATM CE + PE) profits from massive moves in either direction. Calendar Spreads sell near-expiry and buy far-expiry to harness faster front-month Theta decay.',
            indianAnalogy: 'An Iron Condor sets up two sturdy boundary fences around the current spot price—as long as the index stays inside the park by expiry, you collect rent safely with capped downside outside the fences.',
            internalWorking: 'Iron Condor Max Profit = Net Credit × Qty; Max Loss = (WingWidth − Net Credit) × Qty. Always verify risk-to-reward and margin requirements before deploying.',
            realWorldApplication: 'Use the interactive payoff simulator in Options Lab to test how spot moves, IV shifts, and time decay reshape an Iron Condor.',
            historicalExample: 'During low-VIX sideways consolidation weeks on NIFTY, hedged Iron Condors offer substantially lower margin (~₹45k–₹65k/lot) than naked short Strangles (~₹1.6L+/lot).',
            deepDive: 'CRITICAL RISK NOTICE: Never deploy unhedged option selling with real money without institutional risk controls—tail events can gap 5–10% overnight.',
            visualStage: 2,
          },
        ],
        quiz: [
          {
            question: 'Why do experienced traders prefer an Iron Condor over a naked Short Strangle?',
            options: ['Iron Condor has higher maximum profit', 'Protective outer wings strictly cap maximum loss and significantly reduce NSE margin requirement', 'Iron Condor pays zero STT', 'Iron Condor never loses money'],
            correctIndex: 1,
            explanation: 'Buying outer protective Calls and Puts turns unlimited tail risk into defined maximum loss while unlocking NSE hedge margin benefits.',
          },
        ],
      },
    ],
  },
  {
    number: 12,
    level: 3,
    levelLabel: 'Level 3: Advanced',
    title: 'Option Greeks',
    summary: 'Exact mathematical intuition and interactive Black-Scholes sensitivity for Delta, Gamma, Theta, Vega, and Rho.',
    lessons: [
      {
        id: 'ch12-option-greeks-math',
        chapterNumber: 12,
        title: 'Delta, Gamma, Theta, Vega & Rho — Black-Scholes Sensitivity Lab',
        durationMin: 19,
        topics: ['Delta (∂V/∂S)', 'Gamma (∂²V/∂S²)', 'Theta (∂V/∂t)', 'Vega (∂V/∂σ)', 'Rho (∂V/∂r)', 'Black-Scholes-Merton'],
        visualType: 'greeks_lab',
        advantages: [
          'Quantifies exact rupee exposure to spot move, acceleration, time decay, and volatility shock before placing any trade.',
          'Enables Delta-neutral hedging and intelligent strike selection.',
        ],
        disadvantages: [
          'Greeks are dynamic partial derivatives—they change continuously as spot, time, and IV shift.',
        ],
        commonMistakes: [
          'Forgetting that ATM Gamma explodes on expiry day, turning small index moves into violent P&L swings.',
          'Ignoring Vega: buying options at 25% IV right before an event and watching premiums drop even if direction is right.',
        ],
        steps: [
          {
            title: 'Delta (Speed) & Gamma (Acceleration)',
            subtitle: 'First and second derivatives of premium with respect to Spot',
            concept: 'Delta (∂V/∂S) measures rupee option price change per ₹1 rise in underlying (Calls: 0 to +1; Puts: −1 to 0; ATM ≈ ±0.50). Gamma (∂²V/∂S²) measures how fast Delta itself changes per ₹1 spot move.',
            indianAnalogy: 'Delta is your car’s speed (km/h); Gamma is pressing the accelerator pedal. Near expiry at the ATM strike, the accelerator becomes hair-trigger sensitive ("Gamma risk").',
            internalWorking: 'Call Delta = N(d₁); Put Delta = N(d₁) − 1; Gamma = N′(d₁) / (S · σ · √T). Approximated move: ΔV ≈ Delta·ΔS + ½·Gamma·(ΔS)².',
            realWorldApplication: 'Drag Spot Price and Days to Expiry in the live Black-Scholes Greeks simulator to see ATM Gamma spike as expiry nears.',
            historicalExample: 'A NIFTY ATM 24700 CE (Delta 0.52, Gamma 0.0012) gains ~₹58 if NIFTY rallies +100 points instantaneously.',
            deepDive: 'Roughly speaking, |Delta| also approximates the risk-neutral probability that an option expires In-The-Money.',
            visualStage: 0,
          },
          {
            title: 'Theta (Time Decay), Vega (Volatility) & Rho (Interest Rate)',
            subtitle: 'Non-directional forces governing every option premium',
            concept: 'Theta (∂V/∂t) is daily rupee erosion of time value (negative for buyers, positive for sellers—accelerating non-linearly in the final 7–10 days). Vega (∂V/∂σ) is premium change per +1% rise in IV. Rho (∂V/∂r) is sensitivity to RBI risk-free interest rates.',
            indianAnalogy: 'Theta is an ice cube melting faster and faster as noon approaches. Vega is weather turbulence raising flight insurance prices before a cyclone.',
            internalWorking: 'Vega = S · N′(d₁) · √T / 100 (highest for long-dated ATM options). Theta accelerates proportionally to 1 / (2√T).',
            realWorldApplication: 'Option buyers should avoid holding short-DTE OTM options over long weekends when Theta accelerates; sellers watch Vega before major RBI/Budget announcements.',
            historicalExample: 'On Union Budget day, India VIX often drops 15–25% immediately after the speech, crushing both Call and Put premiums via Vega.',
            deepDive: 'Put-Call Parity: C − P = S − K·e^(−rT) links Call/Put prices, spot, strike, and RBI T-bill rate (~6.8%).',
            visualStage: 1,
          },
        ],
        quiz: [
          {
            question: 'Which Greek hurts an Option Buyer every single passing day if the underlying stock stays flat?',
            options: ['Positive Delta', 'Negative Theta (Time Decay)', 'Positive Gamma', 'Rho'],
            correctIndex: 1,
            explanation: 'Option buyers hold negative Theta—time value decays daily and accelerates sharply near expiry.',
          },
        ],
      },
    ],
  },

  // ==================== LEVEL 4: PROFESSIONAL CONCEPTS ====================
  {
    number: 13,
    level: 4,
    levelLabel: 'Level 4: Professional',
    title: 'Quantitative Analysis',
    summary: 'Probability, Expected Value, Standard Deviation, Volatility, Correlation, Drawdown math, and Risk-Adjusted Returns (Sharpe/Sortino).',
    lessons: [
      {
        id: 'ch13-quant-statistics',
        chapterNumber: 13,
        title: 'Expected Value, Volatility, Drawdown Math & Risk-Adjusted Returns',
        durationMin: 16,
        topics: ['Moving Averages', 'Statistical Analysis', 'Volatility', 'Probability', 'Expected Value', 'Standard Deviation', 'Correlation', 'Drawdown', 'Risk-Adjusted Returns'],
        visualType: 'quant_distribution',
        advantages: [
          'Replaces gut-feeling hunches with measurable edge (positive Expected Value) and drawdown survival limits.',
          'Sharpe and Sortino ratios compare whether extra return actually justified extra volatility.',
        ],
        disadvantages: [
          'Financial returns exhibit "fat tails" (black-swan crashes happen far more often than a Gaussian bell curve predicts).',
        ],
        commonMistakes: [
          'Obsessing over 80% win rate while ignoring one catastrophic loss that wipes out 20 small wins.',
          'Underestimating recovery asymmetry: a 50% drawdown requires a +100% gain just to break even!',
        ],
        steps: [
          {
            title: 'Expected Value (EV), Standard Deviation & Annualized Volatility',
            subtitle: 'Why win rate alone tells you nothing',
            concept: 'Expected Value = (P_win × AvgWin) − (P_loss × AvgLoss). Annualized Volatility σ_annual = σ_daily × √252 (NSE has ~252 trading days/year).',
            indianAnalogy: 'A 90% win-rate game that wins ₹100 nine times and loses ₹1,500 once has NEGATIVE expectancy (−₹600 per 10 rounds). Always compute EV!',
            internalWorking: 'Sharpe Ratio = (R_portfolio − R_f) / σ_portfolio (using ~6.8% Indian T-bill R_f). Profit Factor = ΣWins / |ΣLosses| (>1.5 is healthy).',
            realWorldApplication: 'Adjust Win Rate and Reward-to-Risk sliders in the interactive simulator to observe how expectancy and drawdown probability change.',
            historicalExample: 'NIFTY 50 daily standard deviation near ~0.95% corresponds to ~15% annualized volatility (0.95% × √252 ≈ 15.1%).',
            deepDive: 'Correlation ρ ∈ [−1, +1]: combining two stocks with ρ = +0.92 (e.g., HDFC Bank & ICICI Bank) provides very little diversification compared to IT + Pharma + Gold.',
            visualStage: 0,
          },
          {
            title: 'Drawdown Asymmetry & Survival Probability',
            subtitle: 'Why capital preservation is mathematically non-negotiable',
            concept: 'Drawdown = (Peak Equity − Trough Equity) / Peak Equity. Required Recovery Gain = DD / (1 − DD): losing 20% needs +25%; losing 50% needs +100%; losing 80% needs +400%!',
            indianAnalogy: 'Falling 5 floors down an elevator takes 5 seconds; climbing back up 5 floors via stairs takes far more energy.',
            internalWorking: 'Risk of Ruin rises exponentially when risk-per-trade exceeds 2–3% of capital, even for a positive-expectancy system.',
            realWorldApplication: 'Always inspect Max Drawdown % alongside Total Return in Backtesting Studio before trusting any strategy.',
            historicalExample: 'Strategies that survived the 2008 and 2020 drawdowns under 20% recovered to new equity highs in months rather than years.',
            deepDive: 'Calmar Ratio = CAGR / Max Drawdown %—a favorite institutional metric for evaluating systematic trend funds.',
            visualStage: 1,
          },
        ],
        quiz: [
          {
            question: 'If your portfolio suffers a 50% drawdown (from ₹1,00,000 down to ₹50,000), what percentage gain is required just to return to ₹1,00,000?',
            options: ['50%', '75%', '100%', '150%'],
            correctIndex: 2,
            explanation: 'Recovery = 0.50 / (1 − 0.50) = 1.00 = +100% gain required to get from ₹50,000 back to ₹1,00,000.',
          },
        ],
      },
    ],
  },
  {
    number: 14,
    level: 4,
    levelLabel: 'Level 4: Professional',
    title: 'Algorithmic Trading',
    summary: 'Rule-based trading systems, indicator combinations, backtesting, forward/paper testing, and avoiding overfitting, look-ahead & survivorship bias.',
    lessons: [
      {
        id: 'ch14-algo-biases',
        chapterNumber: 14,
        title: 'Rule-Based Systems, Backtesting Pipeline & Eliminating Statistical Biases',
        durationMin: 17,
        topics: ['Trading Algorithms', 'Entry & Exit Conditions', 'Rule-Based Systems', 'Indicator Combinations', 'Backtesting', 'Forward Testing', 'Paper Trading', 'Overfitting', 'Look-Ahead Bias', 'Survivorship Bias'],
        visualType: 'quant_distribution',
        advantages: [
          'Eliminates emotional hesitation, fear, and greed by codifying objective IF/THEN entry, exit, and sizing logic.',
          'Allows testing hypotheses across years of historical NSE data before risking a single rupee.',
        ],
        disadvantages: [
          'Curve-fitted backtests look spectacular on past charts yet bleed capital immediately in live forward trading.',
        ],
        commonMistakes: [
          'Using today’s Close price inside the entry rule AND filling at today’s Open (classic Look-Ahead Bias!).',
          'Adding 8 indicators with hyper-specific parameters (e.g., RSI 13.4, EMA 19.2) until past equity curve looks smooth (Overfitting).',
        ],
        steps: [
          {
            title: 'Systematic Pipeline: Hypothesis → Backtest → Out-of-Sample → Paper Trade',
            subtitle: 'Building robust rule-based systems',
            concept: 'A professional quant system follows strict stages: Economic Hypothesis → Codified Rules → In-Sample Backtest (with realistic STT/brokerage/slippage) → Out-of-Sample Validation → Live Paper Forward Testing.',
            indianAnalogy: 'Like testing a new aircraft wing in a wind tunnel (backtest), then unmanned test flights (paper/forward test) before ever putting passengers onboard.',
            internalWorking: 'Always evaluate indicator signals strictly on CLOSED bar (t − 1) and fill orders at bar (t) Open + Slippage—this is exactly how our Backtesting Studio works.',
            realWorldApplication: 'Keep strategies parsimonious (2–3 orthogonal rules, e.g., Trend + Momentum + Volatility Stop) rather than 10 redundant indicators.',
            historicalExample: 'Ignoring Indian STT + slippage turns many high-frequency 1-minute backtests from +40% gross profit into −25% net loss.',
            deepDive: 'SEBI regulates retail algorithmic trading via broker-approved APIs, static IPs, and exchange-registered algo IDs.',
            visualStage: 1,
          },
          {
            title: 'The Three Silent Killers: Overfitting, Look-Ahead & Survivorship Bias',
            subtitle: 'Why backtests lie when engineers cut corners',
            concept: 'Overfitting memorizes past noise instead of real edge. Look-Ahead Bias leaks future bar highs/closes into past decisions. Survivorship Bias tests only today’s NIFTY 50 winners while ignoring delisted/crashed past constituents (e.g., Yes Bank, Satyam, Reliance Comm).',
            indianAnalogy: 'Survivorship Bias is studying only billionaires who dropped out of college and concluding dropping out guarantees wealth—ignoring the millions who struggled.',
            internalWorking: 'Test sensitivity across parameter neighborhoods (e.g., EMA 18, 20, 22 should all behave similarly). Sharp performance cliffs prove overfitting.',
            realWorldApplication: 'Inspect the Backtesting Studio’s built-in overfitting & sample-size warning panel after every simulation run.',
            historicalExample: 'Backtesting on today’s NIFTY 50 list backwards to 2010 inflates annual CAGR by ~2–4% due to Survivorship Bias.',
            deepDive: 'Walk-Forward Optimization trains on Rolling Window A and validates strictly on unseen Window B.',
            visualStage: 2,
          },
        ],
        quiz: [
          {
            question: 'A backtest checks if Today’s Close > EMA(20) and buys at Today’s Open price. Which critical error is this?',
            options: ['Survivorship Bias', 'Look-Ahead Bias', 'Inflation Bias', 'Slippage Error'],
            correctIndex: 1,
            explanation: 'At 09:15 AM Open, you cannot know where the stock will close at 03:30 PM—using future bar information is Look-Ahead Bias.',
          },
        ],
      },
    ],
  },
  {
    number: 15,
    level: 4,
    levelLabel: 'Level 4: Professional',
    title: 'Portfolio Management',
    summary: 'Portfolio construction, multi-asset allocation, periodic rebalancing, risk budgeting, and benchmark-relative performance evaluation.',
    lessons: [
      {
        id: 'ch15-portfolio-construction',
        chapterNumber: 15,
        title: 'Portfolio Construction, Rebalancing, Risk Budgeting & Performance Evaluation',
        durationMin: 16,
        topics: ['Portfolio Construction', 'Diversification', 'Asset Allocation', 'Rebalancing', 'Portfolio Risk', 'Performance Evaluation'],
        visualType: 'portfolio_rebalance',
        advantages: [
          'Systematic annual/threshold rebalancing automatically trims overheated winners and buys discounted assets.',
          'Core-Satellite construction anchors 70–80% in stable compounders/index while allowing disciplined 20–30% alpha satellites.',
        ],
        disadvantages: [
          'Rebalancing in taxable Indian accounts triggers STCG (20%) or LTCG (12.5% above ₹1.25 Lakh exemption)—so use new SIP inflows to rebalance first.',
        ],
        commonMistakes: [
          'Holding 5 banking stocks and believing you are diversified (high sector correlation!).',
          'Evaluating stock-picking skill without comparing against NIFTY 50 TRI benchmark (Alpha = Portfolio Return − Benchmark Return).',
        ],
        steps: [
          {
            title: 'Core-Satellite Construction & Sector Correlation Caps',
            subtitle: 'Engineering a resilient all-weather Indian portfolio',
            concept: 'Asset allocation drives >80% of long-term return variance. Cap any single stock at 8–10% and any single sector (e.g., BFSI or IT) at 25–30% to prevent correlated blowups.',
            indianAnalogy: 'A winning Indian cricket squad needs openers (Large-Cap Core), middle-order anchors (Debt/Gold stability), and finishers (Mid-Cap Satellites)—not 11 fast bowlers.',
            internalWorking: 'Portfolio Beta β_p = Σ(w_i · β_i). Alpha α = R_p − [R_f + β_p(R_m − R_f)].',
            realWorldApplication: 'Adjust Equity / Debt / Gold allocation sliders on the left to observe expected CAGR, volatility, and stress-test drawdown.',
            historicalExample: 'A 70% NIFTY 50 / 20% Short-Duration Debt / 10% Gold portfolio historically cuts bear-market drawdowns nearly in half compared to 100% equities.',
            deepDive: 'Always measure performance via XIRR (Extended Internal Rate of Return) when adding irregular monthly cash flows.',
            visualStage: 0,
          },
          {
            title: 'Systematic Rebalancing & Tax-Aware Execution',
            subtitle: 'Selling high and buying low without emotion',
            concept: 'When a bull market pushes your 70/20/10 Equity/Debt/Gold mix to 82/12/6, Rebalancing restores target weights—locking in gains before the next correction.',
            indianAnalogy: 'Just like pruning garden plants every monsoon keeps roots healthy and prevents branches from snapping in storms.',
            internalWorking: 'Threshold Rebalancing (±5% drift band) or Annual Calendar Rebalancing + directing new monthly inflows toward underweight sleeves minimizes Indian capital gains tax.',
            realWorldApplication: 'Review portfolio allocation semi-annually; avoid over-tinkering based on daily TV headlines.',
            historicalExample: 'Investors who rebalanced 10% out of surging equities into debt in late 2021 had dry powder ready during the 2022 global correction.',
            deepDive: 'Track Rolling Returns (3Y/5Y) and Maximum Drawdown alongside CAGR to evaluate true portfolio quality.',
            visualStage: 1,
          },
        ],
        quiz: [
          {
            question: 'What is the most tax-efficient way for a salaried Indian investor to rebalance an underweight Debt allocation?',
            options: ['Sell all equities every month', 'Direct fresh monthly SIP inflows into the underweight Debt asset before selling equities', 'Switch to intraday F&O', 'Never rebalance'],
            correctIndex: 1,
            explanation: 'Directing new contributions toward underweight sleeves restores target weights without triggering unnecessary STCG/LTCG tax events.',
          },
        ],
      },
    ],
  },
  {
    number: 16,
    level: 4,
    levelLabel: 'Level 4: Professional',
    title: 'Quantitative Finance & Time-Series Systems',
    summary: 'Python/NumPy/Pandas quantitative workflows, indicator math (EMA/RSI/MACD), time-series stationarity, factor models, and ML validation discipline.',
    lessons: [
      {
        id: 'ch16-quant-finance-systems',
        chapterNumber: 16,
        title: 'Quantitative Finance: Time-Series Returns, Indicators & ML Validation',
        durationMin: 22,
        topics: [
          'Log Returns vs Simple Returns',
          'Python / NumPy / Pandas Pipelines',
          'Wilder RSI & MACD Algebra',
          'Stationarity & Z-Score Mean Reversion',
          'Factor Investing (Momentum / Quality / Value)',
          'Walk-Forward Validation & Regime Shifts',
        ],
        visualType: 'quant_timeseries_ml',
        advantages: [
          'Log returns r_t = ln(P_t / P_{t-1}) are time-additive across horizons and mathematically cleaner for statistical modeling.',
          'Separates true repeatable factor alpha from noise via out-of-sample walk-forward testing and t-statistics.',
        ],
        disadvantages: [
          'Financial time series are non-stationary with shifting volatility regimes—ML models trained on bull markets often fail in sharp bear markets.',
          'Data snooping across hundreds of features produces spurious backtest Sharpe ratios.',
        ],
        commonMistakes: [
          'Applying random k-fold cross-validation to financial prices (leaks future volatility/prices into training folds!). Always use chronological Purged Walk-Forward splits.',
          'Training models on unadjusted stock prices across splits/bonuses instead of Corporate-Action Adjusted OHLCV.',
        ],
        steps: [
          {
            title: 'Time-Series Returns, Wilder Smoothing & Indicator Math',
            subtitle: 'From raw NSE Bhavcopy CSV/JSON to clean vectorized signals',
            concept: 'Quantitative pipelines first adjust raw OHLCV for splits/bonuses, convert prices into returns r_t = ln(C_t / C_{t-1}), and compute vectorized indicators such as EMA, Wilder RSI(14), and MACD(12,26,9).',
            indianAnalogy: 'Think of raw share prices like raw crude oil—you must refine and normalize them (corporate-action adjustments + log returns) before feeding them into a precision engine.',
            internalWorking: 'EMA_t = α·C_t + (1−α)·EMA_{t−1} where α = 2/(N+1). RSI_t = 100 − 100/(1 + AvgGain/AvgLoss). MACD = EMA(12) − EMA(26); Signal = EMA(9, MACD).',
            realWorldApplication: 'Adjust the EMA, RSI, and MACD sliders in the live interactive lab above to inspect how parameter sensitivity changes crossover lag and whipsaw frequency.',
            historicalExample: 'When Infosys or TCS issues a 1:1 Bonus, an unadjusted price series drops −50% overnight—triggering false stop-losses and broken RSI readings unless adjusted using the NSE adjustment factor.',
            deepDive: 'In Python, use pandas `shift(1)` on all signal columns BEFORE multiplying by next-bar returns (`df["signal"].shift(1) * df["next_return"]`) to enforce zero look-ahead bias.',
            visualStage: 0,
          },
          {
            title: 'Stationarity, Z-Scores, Factor Models & ML Guardrails',
            subtitle: 'Why most naive ML price predictors fail in live markets',
            concept: 'Raw stock prices drift upward and are non-stationary; returns, rolling z-scores z_t = (x_t − μ) / σ, and cross-sectional ranks are far closer to stationary. Always validate chronologically with transaction costs included.',
            indianAnalogy: 'Judging a batsman by raw career runs ignores era and matches played—normalizing into rolling strike-rate z-scores lets you compare fairly across regimes.',
            internalWorking: 'Annualized Sharpe = (mean(r_excess) / std(r_excess)) × √252. Information Ratio = ActiveReturn / TrackingError. Purged Walk-Forward: Train [T0..T1] → Embargo Gap → Test [T1+e..T2].',
            realWorldApplication: 'Use Indian cross-sectional momentum + low-volatility ranking across NIFTY 200 rather than trying to predict tomorrow’s exact rupee price with a deep neural network.',
            historicalExample: 'NIFTY 200 Momentum 30 systematically harvests cross-sectional momentum factor premia while rebalancing semi-annually to stay aligned with regime leaders.',
            deepDive: 'Deflated Sharpe Ratio (Bailey & López de Prado) penalizes Sharpe ratios for the number of strategy trials you ran—preventing selection bias.',
            visualStage: 1,
          },
        ],
        quiz: [
          {
            question: 'Why must quantitative models NEVER use standard random K-Fold cross-validation on daily stock prices?',
            options: [
              'It runs too slowly in Python',
              'Random shuffling leaks future regime and price information into past training folds (Look-Ahead Leakage)',
              'NSE prohibits cross-validation',
              'Log returns cannot be shuffled',
            ],
            correctIndex: 1,
            explanation: 'Financial series are autocorrelated through time; random splits allow the model to peek at adjacent future bars. Always use chronological Walk-Forward splits.',
          },
          {
            question: 'What happens if you compute RSI(14) on unadjusted NSE prices after a 1:1 Bonus issue?',
            options: [
              'Nothing changes',
              'The apparent 50% overnight drop creates a fake oversold RSI crash and corrupted backtest loss',
              'Volume doubles automatically',
              'Brokerage drops to zero',
            ],
            correctIndex: 1,
            explanation: 'Without dividing historical prices by the corporate action adjustment factor, a 1:1 bonus looks like a −50% crash in OHLCV data.',
          },
        ],
      },
    ],
  },
  {
    number: 17,
    level: 4,
    levelLabel: 'Level 4: Professional',
    title: 'FinTech & Trading System Architecture',
    summary: 'How modern Indian brokerages and trading platforms engineer Exchange Matching Engines, Market Data Pipelines, Redis/Time-Series DBs, OMS, Risk Engines & Security.',
    lessons: [
      {
        id: 'ch17-fintech-system-architecture',
        chapterNumber: 17,
        title: 'Engineering High-Integrity Market Data Pipelines, OMS & Risk Engines',
        durationMin: 24,
        topics: [
          'Price-Time Priority Matching Engine',
          'Exchange Feeds (MCP / REST / WebSockets)',
          'Redis Hot Caching & Backoff',
          'PostgreSQL & Time-Series Storage (TimescaleDB)',
          'Order Management System (OMS) & Pre-Trade Risk',
          'FinTech Security, Rate Limiting & Audit Trails',
        ],
        visualType: 'pipeline_architecture',
        advantages: [
          'Decouples slow exchange/vendor HTTP calls from user traffic using server-side TTL caches, rate limits, and circuit breakers.',
          'Server-authoritative Order Management & Risk Engines prevent client-side balance tampering and double-spend race conditions.',
        ],
        disadvantages: [
          'Distributed market data pipelines must handle stale feeds, clock skew (UTC vs IST), partial fills, and upstream exchange downtime gracefully.',
        ],
        commonMistakes: [
          'Exposing broker or market-data API keys directly in frontend React bundles instead of routing through a server-side proxy.',
          'Silently falling back to fake/demo prices when an upstream exchange feed fails—destroying trader trust and corrupting analytics.',
        ],
        steps: [
          {
            title: 'End-to-End Market Data & Matching Engine Pipeline',
            subtitle: 'Exchange Ticks → Ingestion → Redis Cache → Time-Series DB → Client UI',
            concept: 'An exchange matching engine maintains sorted Limit Order Books (Max-Heap for Bids, Min-Heap for Asks) matching orders by Price-Time priority in microseconds. Broker/analytics platforms ingest authorized feeds server-side, cache snapshots in Redis/memory with strict TTLs, persist OHLCV bars in Time-Series DBs, and tag every payload with exchange vs. fetch timestamps in IST.',
            indianAnalogy: 'Think of NSE as a central water reservoir, the server-side adapter & Redis cache as a pressurized municipal filtration tank, and every user’s chart as a clean tap showing exact pressure and last-refill time.',
            internalWorking: 'End-to-End Latency = Feed_Fetch + Parse_Validate + Cache_Lookup + Risk_Check + DB_Commit. Always store timestamps in UTC ISO-8601 and display in Asia/Kolkata (IST) with explicit provenance badges.',
            realWorldApplication: 'Adjust throughput and cache TTL sliders in the interactive FinTech Architecture Visualizer above to observe how caching protects upstream exchange APIs from rate limits.',
            historicalExample: 'During volatile Indian election/budget open minutes (09:15–09:20 IST), retail traffic spikes 10×—without server-side caching and sliding-window rate limits, broker APIs cascade into HTTP 429 outages.',
            deepDive: 'Use idempotency keys on order endpoints (`Idempotency-Key` header) and ACID database transactions so a double-click never executes the same order twice.',
            visualStage: 0,
          },
          {
            title: 'Pre-Trade Risk Engine, Security Hardening & Provenance Rules',
            subtitle: 'Why FinTech engineering is security-first by design',
            concept: 'Every order passes a server-side Pre-Trade Risk Engine checking: (1) authenticated session, (2) schema validation (positive integer quantity, valid symbol), (3) sufficient cash/margin including Indian statutory charges, and (4) atomic ledger update. Outbound vendor URLs are strictly allowlisted to prevent SSRF.',
            indianAnalogy: 'Like an airport security boarding gate: even if a passenger edits their PDF boarding pass on their phone, the airline server independently verifies the ticket, seat, and ID before opening the gate.',
            internalWorking: 'Security Controls: scrypt/Argon2 password hashing + timingSafeEqual, signed session tokens, Zod strict payload schemas, HTTPS host allowlists (`mcp.nseindia.in`), sliding-window rate limiting, and atomic writes.',
            realWorldApplication: 'Inspect how Stock Market Studio itself implements server-side order execution, official NSE MCP URL allowlisting, and explicit UNAVAILABLE provenance alerts.',
            historicalExample: 'SEBI’s Cybersecurity & Cyber Resilience Framework (CSCRF) mandates strict audit trails, access control, encrypted secrets, and incident resilience for Indian market infrastructure institutions.',
            deepDive: 'Never log API keys, bearer tokens, or raw passwords. Always rotate any secret accidentally shared in chat or version control immediately.',
            visualStage: 1,
          },
        ],
        quiz: [
          {
            question: 'Where must market-data vendor API keys, order balance checks, and statutory charge calculations live in a production FinTech app?',
            options: [
              'Inside React component state',
              'Inside browser localStorage',
              'Strictly on the backend server behind authenticated & validated API endpoints',
              'Hardcoded inside index.html',
            ],
            correctIndex: 2,
            explanation: 'Frontend code and localStorage can be inspected or modified by anyone; all secrets, balance checks, and order validations must be enforced server-side.',
          },
          {
            question: 'What should a trustworthy market platform display if an upstream exchange API times out or fails?',
            options: [
              'Silently generate random prices so the chart looks busy',
              'Show an explicit UNAVAILABLE/STALE status, provider name, last successful IST timestamp, and controlled retry',
              'Hide the error and reuse another stock’s price',
              'Crash the browser tab',
            ],
            correctIndex: 1,
            explanation: 'Honest data provenance is non-negotiable in financial software: never fabricate or disguise missing market data.',
          },
        ],
      },
    ],
  },
  ...EXTRA_SEEKHO_CHAPTERS,
  ...NEW_GRANULAR_CHAPTERS,
];

const UPGRADED_VISUAL_TYPE_BY_LESSON: Partial<Record<string, LessonVisualType>> = {
  'ch18-indices-corporate-actions': 'corporate_actions_sim',
  'ch19-dcf-valuation-styles': 'dcf_sensitivity',
  'ch21-options-hedging-margin': 'span_margin_pin_risk',
  'ch22-swing-indicators-volume-profile': 'fibonacci_lab',
  'ch14-algo-biases': 'walk_forward_overfit',
};

const UPGRADED_CHAPTER_TITLE: Partial<Record<number, string>> = {
  23: 'Trading Psychology & Cognitive Biases',
};

export const SEEKHO_CHAPTERS: SeekhoChapter[] = BASE_SEEKHO_CHAPTERS.map((chapter) => {
  const trackCode = getChapterTrackCode(chapter.number);
  const additionalLessons = CHAPTER_ADDITIONAL_LESSONS[chapter.number] ?? [];
  const combinedLessons = [...chapter.lessons, ...additionalLessons].map((lesson, idx, arr) => {
    const extra = EXTRA_QUIZ_QUESTIONS[lesson.id];
    const upgradedVisual = UPGRADED_VISUAL_TYPE_BY_LESSON[lesson.id] ?? lesson.visualType;
    const lessonCode = arr.length > 1 ? `${trackCode}.${idx + 1}` : trackCode;
    return {
      ...lesson,
      trackCode: lessonCode,
      visualType: upgradedVisual,
      quiz: extra && extra.length > 0 ? [...lesson.quiz, ...extra] : lesson.quiz,
    };
  });
  return {
    ...chapter,
    title: UPGRADED_CHAPTER_TITLE[chapter.number] ?? chapter.title,
    trackCode,
    lessons: combinedLessons,
  };
});

export const ALL_LESSONS: SeekhoLesson[] = SEEKHO_CHAPTERS.flatMap((ch) => ch.lessons);
export const TOTAL_LESSON_STEPS: number = ALL_LESSONS.reduce((sum, l) => sum + l.steps.length, 0);



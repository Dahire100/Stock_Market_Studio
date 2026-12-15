import type { NavSectionId } from '../context/StudioContext.tsx';
import type { SeekhoChapter } from './seekhoCurriculum.ts';
import { GRANULAR_LESSON_ENRICHMENT } from './seekhoGranularLessons.ts';

export type TrackId = 'general' | 'investing' | 'intraday' | 'options' | 'other';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Professional';

export interface AcademyTrackMeta {
  id: TrackId;
  codePrefix: string;
  label: string;
  shortLabel: string;
  description: string;
  difficultySpan: string;
  chapters: number[];
}

export const ACADEMY_TRACKS: AcademyTrackMeta[] = [
  {
    id: 'general',
    codePrefix: 'T1',
    label: 'General Market Knowledge',
    shortLabel: 'General Market',
    description:
      'Exchanges (NSE/BSE), SEBI, Demat/NSDL/CDSL, NIFTY/SENSEX indices, IPO/FPO/OFS/Rights, SL-M vs SL-L orders, Bid-Ask liquidity, T+1 clearing & peak margin, corporate actions, and statutory charges.',
    difficultySpan: 'Beginner → Professional',
    chapters: [1, 2, 18, 24],
  },
  {
    id: 'investing',
    codePrefix: 'T2',
    label: 'Investing',
    shortLabel: 'Investing',
    description:
      'Compounding & SIPs, Profit & Loss, Balance Sheet solvency, Cash Flow quality, valuation ratios, 2-stage DCF sensitivity, DRHP/RHP IPO audits, multi-asset rebalancing, and portfolio sell discipline.',
    difficultySpan: 'Beginner → Professional',
    chapters: [3, 4, 19, 15],
  },
  {
    id: 'intraday',
    codePrefix: 'T3',
    label: 'Intraday Trading',
    shortLabel: 'Intraday Trading',
    description:
      'Price action & market structure, opening gaps, candlestick mastery, false breakouts & retests, SMA/EMA crossovers, Supertrend & ATR, VWAP & ORB, daily loss kill-switches, and RSI/MACD execution.',
    difficultySpan: 'Beginner → Professional',
    chapters: [5, 6, 25, 8, 9, 20],
  },
  {
    id: 'options',
    codePrefix: 'T4',
    label: 'Options Trading',
    shortLabel: 'Options Trading',
    description:
      'Options mechanics, Option Chain OI & PCR, Debit & Credit Spreads, Straddles & Strangles, Iron Condors & Butterflies, Greeks & Black-Scholes, IV Crush events, SPAN margin, and expiry pin-risk.',
    difficultySpan: 'Beginner → Professional',
    chapters: [10, 11, 12, 21],
  },
  {
    id: 'other',
    codePrefix: 'T5',
    label: 'Other Concepts',
    shortLabel: 'Other Concepts',
    description:
      'Chart patterns, Futures MTM & rollover, Fibonacci, Bollinger Bands, ADX/Stochastic/ATR, Volume Profile, quantitative statistics, walk-forward backtesting, FinTech pipelines, trading psychology, and Indian taxation.',
    difficultySpan: 'Beginner → Professional',
    chapters: [7, 26, 22, 13, 14, 16, 17, 23, 27],
  },
];

const CHAPTER_TRACK_CODE_MAP: Record<number, string> = (() => {
  const map: Record<number, string> = {};
  for (const track of ACADEMY_TRACKS) {
    track.chapters.forEach((chapterNumber, idx) => {
      map[chapterNumber] = `${track.codePrefix}.${idx + 1}`;
    });
  }
  return map;
})();

export function getChapterTrackCode(chapterNumber: number): string {
  return CHAPTER_TRACK_CODE_MAP[chapterNumber] ?? `Ch.${String(chapterNumber).padStart(2, '0')}`;
}

export interface HistoricalMarketProof {
  instrument: string;
  exchange: 'NSE' | 'BSE' | 'NSE/BSE' | 'SEBI / CBDT';
  symbol: string;
  historicalDate: string;
  dataSource: string;
  dataStatus: 'LIVE' | 'DELAYED' | 'HISTORICAL' | 'SIMULATED';
  summary: string;
}

export interface LessonRichMetadata {
  trackId: TrackId;
  difficulty: DifficultyLevel;
  prerequisites: string[]; // intra-track lesson IDs only
  recommendedNextId?: string;
  relatedCrossLinks?: string[]; // cross-track related lessons without locking
  learningObjectives: string[];
  formulaExplanation: string;
  numericalExample: string[];
  historicalProof: HistoricalMarketProof;
  practicalExperiment: {
    prompt: string;
    targetSection: NavSectionId;
    targetLabel: string;
  };
  realWorldUseCases: string[];
  assignment: string;
  summary: string;
}

// ============================================================================
// 6 NEW COMPLETE CHAPTERS FILLING ALL AUDIT GAPS ACROSS THE 5 TRACKS
// ============================================================================

export const EXTRA_SEEKHO_CHAPTERS: SeekhoChapter[] = [
  // Track 1: General Market Knowledge — Chapter 18
  {
    number: 18,
    level: 1,
    levelLabel: 'Level 1: Beginner',
    title: 'Indices, Corporate Actions, T+1 Settlement & Charges',
    summary:
      'How NIFTY 50, BANK NIFTY & SENSEX are weighted, OFS & Rights issues, Dividends/Bonus/Splits/Buybacks, T+1 clearing, and exact Indian trading charges (STT, GST, Stamp Duty, SEBI).',
    lessons: [
      {
        id: 'ch18-indices-corporate-actions',
        chapterNumber: 18,
        title: 'Market Indices, Corporate Actions, T+1 Settlement & Indian Statutory Charges',
        durationMin: 14,
        topics: [
          'NIFTY 50, BANK NIFTY & SENSEX',
          'Free-Float Market Cap Weighting',
          'OFS & Rights Issues',
          'Dividends, Bonus, Splits & Buybacks',
          'NCL Clearing & T+1 Settlement',
          'Brokerage, STT, GST & Stamp Duty',
        ],
        visualType: 'exchange_flow',
        advantages: [
          'Free-float indices reflect only publicly tradable liquidity, preventing promoter-locked stocks from distorting benchmarks.',
          'India’s T+1 settlement cycle delivers shares and cash within one business day, reducing counterparty risk.',
          'Understanding STT, GST, stamp duty, and exchange turnover charges stops silent breakeven erosion.',
        ],
        disadvantages: [
          'Stock splits and bonus issues look cheaper visually but do not create intrinsic business value on their own.',
          'Frequent churn on tight intraday targets can lose 100% of gross edge to statutory taxes and slippage.',
          'OFS floor-price discounts often trigger short-term supply overhang until institutional allotments settle.',
        ],
        commonMistakes: [
          'Buying a stock on the Ex-Dividend or Ex-Bonus date expecting to receive the payout (you must own BEFORE the Ex-date).',
          'Confusing a 1:5 Stock Split (face value drops, reserves unchanged) with a 1:1 Bonus Issue (free reserves capitalized).',
          'Forgetting that Equity Delivery charges 0.1% STT on BOTH buy and sell legs in India.',
        ],
        steps: [
          {
            title: 'Indices: NIFTY 50, BANK NIFTY & BSE SENSEX',
            subtitle: 'Free-float market capitalization weighting',
            concept:
              'A market index tracks a curated basket of stocks to measure overall market or sector health. NIFTY 50 (NSE, 50 stocks), BSE SENSEX (BSE, 30 stocks), and NIFTY BANK (12 banking stocks) use Free-Float Market Capitalization weighting — meaning only shares available for public trading (excluding locked promoter stakes) count toward index weight.',
            indianAnalogy:
              'Think of NIFTY 50 like a Class-10 board topper average across 50 top schools, weighted by how many open-seat students each school enrolls rather than total building size.',
            internalWorking:
              'Free-Float Market Cap = Share Price × Total Shares × Investable Weight Factor (IWF). Index Level = (Current Total Free-Float Cap / Base Market Cap) × Base Index Value (1000 for NIFTY 50 on 3 Nov 1995; 100 for SENSEX on FY 1978-79).',
            realWorldApplication:
              'When NIFTY 50 rebalances semi-annually (March and September), passive index funds and ETFs must buy newly added stocks and sell excluded stocks, creating predictable liquidity events.',
            historicalExample:
              'NSE Indices Limited launched NIFTY 50 with a base date of November 3, 1995 (base value 1,000), while BSE SENSEX uses FY 1978–79 as its base period (base value 100).',
            deepDive:
              'Capped indices such as NIFTY BANK enforce single-stock weight caps (33% max for the top constituent, 62% max for top 3 combined) to keep one mega-bank from dominating derivatives settlement.',
            visualStage: 0,
          },
          {
            title: 'OFS, Rights Issues & Corporate Actions',
            subtitle: 'Dividends, Bonus Shares, Stock Splits & Buybacks',
            concept:
              'Listed companies return capital or adjust share structure through corporate actions. Dividends pay cash from profits; Bonus issues convert reserves into extra free shares; Stock Splits divide face value (e.g., ₹10 to ₹2) to improve affordability; Buybacks repurchase shares from investors; OFS lets promoters pare stake via the exchange window; Rights Issues let existing shareholders buy new shares at a discount.',
            indianAnalogy:
              'A Stock Split or Bonus is like cutting one ₹1,000 pizza into 10 slices instead of 5 — you hold more slices, but the total pizza weight stays identical unless the company grows earnings.',
            internalWorking:
              'On the Ex-Date (T+1 cycle: Ex-Date = Record Date), the exchange adjusts the reference price downward proportionally: Ex-Bonus Price ≈ Cum-Price / (1 + Bonus Ratio). For a 1:1 bonus on a ₹1,000 stock, reference price adjusts to ₹500 while holdings double.',
            realWorldApplication:
              'Always verify the Ex-Date (not Announcement Date) before buying for a dividend, split, or buyback tender entitlement.',
            historicalExample:
              'SEBI mandated T+1 settlement across all Indian equities from January 27, 2023, aligning Ex-Date and Record Date for corporate actions across NSE and BSE.',
            deepDive:
              'In India, open-market and tender-route buybacks were taxed differently after Finance Act 2024: from Oct 1, 2024, buyback proceeds are taxed as dividend income in the shareholder’s hands while the original acquisition cost becomes a capital loss.',
            visualStage: 1,
          },
          {
            title: 'Clearing, T+1 Settlement & Indian Statutory Charges',
            subtitle: 'Every rupee between gross profit and net credited cash',
            concept:
              'Once NSE or BSE matches your order, clearing corporations (NCL / ICCL) guarantee settlement on T+1 (next working day), debiting/crediting shares via NSDL/CDSL. Every trade also incurs statutory charges: Brokerage, Securities Transaction Tax (STT), Exchange Transaction Charges, SEBI Turnover Fee (₹10/crore), Stamp Duty (buy-side only), and 18% GST on brokerage + exchange + SEBI fees.',
            indianAnalogy:
              'Buying shares is like buying property: beyond the flat price (stock LTP), you pay registration/stamp duty (Stamp Duty & STT), broker commission, and GST before net profit is yours.',
            internalWorking:
              'Equity Delivery STT = 0.1% on Buy & Sell; Intraday Equity STT = 0.025% on Sell only; Options STT = 0.1% on Sell premium (effective Oct 1, 2024); GST = 18% × (Brokerage + Exchange Txn + SEBI Fee).',
            realWorldApplication:
              'A 0.15% intraday scalp can finish net negative after brokerage, STT, stamp duty, GST, and bid-ask slippage — always compute your exact breakeven points before entering.',
            historicalExample:
              'Union Budget 2024 revised F&O STT upward effective October 1, 2024 (Options sale STT from 0.0625% to 0.1% of premium; Futures sale STT from 0.0125% to 0.02%).',
            deepDive:
              'Discount brokers cap brokerage at ₹20 per executed order for intraday/F&O and ₹0 for equity delivery, making statutory taxes and bid-ask impact cost the dominant friction on larger tickets.',
            visualStage: 2,
          },
        ],
        quiz: [
          {
            question: 'How are NIFTY 50 and BSE SENSEX constituent weights calculated?',
            options: [
              'Equal weight across all constituents',
              'Free-float market capitalization weighting',
              'Share price weighting (higher price = higher weight)',
              'Total promoter-held shares only',
            ],
            correctIndex: 1,
            explanation:
              'Both NIFTY 50 and SENSEX use free-float market capitalization so only publicly tradable shares determine index influence.',
          },
          {
            question: 'If a company announces a 1:1 Bonus Issue when the stock trades at ₹800, what happens on the Ex-Date?',
            options: [
              'Your portfolio value immediately doubles to ₹1,600',
              'Share count doubles and reference price adjusts near ₹400, leaving total value unchanged',
              'Face value is cut in half',
              'Promoter holding is cancelled',
            ],
            correctIndex: 1,
            explanation:
              'A 1:1 bonus doubles your shares and halves the reference price proportionally; total wealth only grows if business earnings expand.',
          },
          {
            question: 'Under India’s T+1 equity settlement cycle, when must you buy shares to be eligible for a corporate action?',
            options: [
              'On the Ex-Date',
              'Strictly BEFORE the Ex-Date (on or before Cum-Date)',
              'One day after the Record Date',
              'Any day in the same calendar month',
            ],
            correctIndex: 1,
            explanation:
              'Because T+1 aligns Ex-Date with Record Date, shares bought on or after the Ex-Date do not settle in time for the Record Date.',
          },
        ],
      },
    ],
  },

  // Track 2: Investing — Chapter 19
  {
    number: 19,
    level: 2,
    levelLabel: 'Level 2: Intermediate',
    title: 'Investing Styles, DCF Valuation, Annual Reports & DRHP',
    summary:
      'Value vs Growth vs Dividend investing, Discounted Cash Flow (DCF) intrinsic valuation, sector/moat analysis, reading annual reports, and evaluating Indian IPOs via DRHP/RHP.',
    lessons: [
      {
        id: 'ch19-dcf-valuation-styles',
        chapterNumber: 19,
        title: 'Investing Styles, DCF Valuation Basics, Annual Reports & IPO DRHP Analysis',
        durationMin: 16,
        topics: [
          'Investing vs Trading',
          'Value, Growth & Dividend Investing',
          'DCF Valuation (FCFF, WACC, Terminal Value)',
          'Company & Sector Analysis',
          'Reading Annual Reports',
          'IPO Evaluation using DRHP/RHP',
        ],
        visualType: 'financial_ratios',
        advantages: [
          'DCF anchors valuation to actual future cash generation rather than noisy market mood or relative P/E hype.',
          'Reading DRHP risk factors, Objects of the Issue, and Offer for Sale (OFS) mix prevents overpaying in frothy IPOs.',
          'Matching Value, Growth, or Dividend style to your temperament prevents panic selling during drawdowns.',
        ],
        disadvantages: [
          'DCF intrinsic value is highly sensitive to WACC and terminal growth assumptions (small tweaks swing fair value 25%+).',
          'Deep-value stocks with low P/E can turn into value traps if industry disruption erodes ROE permanently.',
          'IPO Grey Market Premium (GMP) is unregulated and frequently misleads retail applicants on listing day.',
        ],
        commonMistakes: [
          'Applying for an IPO purely because of high subscription multiples without checking whether proceeds are Fresh Issue (growth) or 100% OFS (early investor exit).',
          'Using a terminal growth rate higher than nominal Indian GDP growth inside a DCF model.',
          'Skipping footnotes and Related Party Transactions (RPT) inside the Annual Report.',
        ],
        steps: [
          {
            title: 'Value, Growth & Dividend Investing Styles',
            subtitle: 'Choosing an investment philosophy that fits business lifecycles',
            concept:
              'Investing buys fractional ownership of cash-generating businesses over multi-year horizons, unlike trading which captures shorter price swings. Value investors buy durable businesses below intrinsic worth (Margin of Safety); Growth investors pay reasonable multiples for high-ROCE compounders reinvesting profits; Dividend investors prioritize steady cash payouts from mature, cash-rich enterprises.',
            indianAnalogy:
              'Value investing is buying a solid Pune rental flat at a 25% distress discount; Growth investing is backing a fast-expanding highway town; Dividend investing is owning a leased commercial shop paying monthly rent.',
            internalWorking:
              'Total Shareholder Return (TSR) ≈ Dividend Yield + EPS Growth Rate + Valuation Multiple Change (ΔP/E). Sustainable wealth comes from EPS growth + dividends, not hoping P/E expands forever.',
            realWorldApplication:
              'Compare a mature PSU utility (high dividend yield, moderate growth) against a fast-scaling private bank or specialty chemical leader (low yield, high ROCE reinvestment).',
            historicalExample:
              'SEBI requires every listed Indian company to publish audited Annual Reports including Management Discussion & Analysis (MD&A) and Cash Flow Statements under LODR Regulations.',
            deepDive:
              'Quality-at-a-Reasonable-Price (QARP) blends Value and Growth: demand ROCE > 18%, positive Free Cash Flow conversion (CFO/EBITDA > 70%), and PEG ≤ 1.5.',
            visualStage: 0,
          },
          {
            title: 'Discounted Cash Flow (DCF) Valuation Basics',
            subtitle: 'Bringing future rupee cash flows back to today’s present value',
            concept:
              'A business is worth the sum of all Free Cash Flows (FCF) it will generate over its lifetime, discounted back to today using a required rate of return (WACC or Cost of Equity). Because ₹100 received 5 years later is worth less than ₹100 today due to inflation and risk, discounting prevents overpaying for distant promises.',
            indianAnalogy:
              'If a trusted FD pays 7% and equities demand 12% for risk, receiving ₹112 next year is only worth ₹100 today — DCF applies that exact logic across 5–10 years of company cash flows.',
            internalWorking:
              'Intrinsic Value = Σ [FCF_t / (1 + r)^t] + [Terminal Value / (1 + r)^n], where Terminal Value = FCF_n × (1 + g) / (r − g), r = discount rate (e.g. 12%), and g = perpetual growth (e.g. 4–5%).',
            realWorldApplication:
              'Always run a sensitivity matrix (r = 11%–13%, g = 4%–5%) and demand a 20%–30% Margin of Safety below midpoint intrinsic value.',
            historicalExample:
              'Simulated Educational Example: A company generating ₹100 Cr FCF growing 12% for 5 years, discounted at 12% with 4% terminal growth, yields an enterprise value near ₹1,630 Cr.',
            deepDive:
              'For banks and NBFCs, standard FCFF DCF breaks down because debt is raw material; analysts instead use Excess Return / Residual Income models anchored on ROE vs Cost of Equity and Price-to-Book.',
            visualStage: 1,
          },
          {
            title: 'Reading Annual Reports & Evaluating IPO DRHP/RHP',
            subtitle: 'Forensic checklist before allocating capital',
            concept:
              'Before buying a stock or applying to an IPO, inspect five mandatory sections of the Annual Report or SEBI-filed DRHP/RHP: (1) Objects of the Issue (Fresh Issue vs OFS %), (2) 3-year Revenue, PAT & Cash Flow from Operations, (3) Contingent Liabilities & Litigation, (4) Related Party Transactions & Promoter Pledge, and (5) Valuation P/E vs listed peers.',
            indianAnalogy:
              'Investing without reading the DRHP or Annual Report is like buying a used car without opening the bonnet or checking the RC book for pending loans.',
            internalWorking:
              'Cash Conversion Check = Operating Cash Flow (CFO) / Net Profit (PAT). Consistent CFO/PAT < 0.70 warns that reported profits are stuck in unpaid receivables or bloated inventory.',
            realWorldApplication:
              'Use Stock Market Studio’s Research & IPO Center to cross-check live Active & Upcoming NSE IPO price bands, Fresh vs OFS type, and listed peer valuation multiples.',
            historicalExample:
              'SEBI ICDR Regulations mandate every mainboard Indian IPO to file a Draft Red Herring Prospectus (DRHP) and Red Herring Prospectus (RHP) publicly on SEBI, NSE, and BSE portals.',
            deepDive:
              'Check Statutory Auditor remarks (CARO report) and any sudden CFO or auditor resignations — these are high-signal corporate governance red flags.',
            visualStage: 2,
          },
        ],
        quiz: [
          {
            question: 'In a DCF valuation model, what happens to estimated Intrinsic Value if you increase the discount rate (WACC)?',
            options: [
              'Intrinsic value rises sharply',
              'Intrinsic value decreases because future cash flows are discounted more heavily',
              'Intrinsic value stays unchanged',
              'Terminal growth automatically doubles',
            ],
            correctIndex: 1,
            explanation:
              'Higher discount rates shrink the present value denominator (1 + r)^t, lowering what you should pay today for future cash flows.',
          },
          {
            question: 'In an IPO RHP, what does a 100% Offer for Sale (OFS) mean?',
            options: [
              '100% of IPO proceeds go into building new company factories',
              'Existing promoters or investors are selling their shares; the company receives ₹0 fresh capital',
              'Retail investors get shares at a 50% discount',
              'The stock cannot fall below issue price',
            ],
            correctIndex: 1,
            explanation:
              'In a pure OFS, all funds go to selling shareholders rather than the company balance sheet — not automatically bad, but critical to evaluate alongside valuation.',
          },
          {
            question: 'Which ratio checks whether accounting profits are actually turning into real cash?',
            options: [
              'Share Price / Face Value',
              'Operating Cash Flow (CFO) / Net Profit (PAT)',
              'Promoter Holding / Total Employees',
              'Dividend Yield / P/E',
            ],
            correctIndex: 1,
            explanation:
              'Sustained CFO/PAT near or above 0.8–1.0 validates earnings quality; persistently weak CFO signals working-capital stress or aggressive revenue recognition.',
          },
        ],
      },
    ],
  },

  // Track 3: Intraday Trading — Chapter 20
  {
    number: 20,
    level: 3,
    levelLabel: 'Level 3: Advanced',
    title: 'Intraday Momentum: RSI, MACD, Scalping & Trade Journal',
    summary:
      'Combining RSI and MACD on 5-min/15-min intraday charts, pullback & retest execution, scalping mechanics, intraday charges drag, and structured trade journaling.',
    lessons: [
      {
        id: 'ch20-intraday-oscillators-scalping',
        chapterNumber: 20,
        title: 'Intraday RSI & MACD Momentum, Pullback/Retest, Scalping & Trade Journal',
        durationMin: 15,
        topics: [
          'RSI & MACD Intraday Signals',
          'Pullback & Retest Entries',
          'Scalping Execution Rules',
          'Intraday Brokerage & Statutory Charges Drag',
          'Intraday Backtesting & Trade Journal',
        ],
        visualType: 'rsi_macd_lab',
        advantages: [
          'Pullback-to-VWAP/breakout-level entries cut stop-loss width by 40–60% compared to chasing extended candles.',
          'Pairing MACD histogram momentum with RSI regime (RSI > 55 bullish, < 45 bearish) filters choppy range whipsaws.',
          'Tagging every intraday trade by setup and emotion inside a journal reveals which setups actually make net money.',
        ],
        disadvantages: [
          'Scalping small 0.15%–0.25% moves suffers severe drag from STT, brokerage, exchange fees, and bid-ask slippage.',
          'Overbought RSI (>70) stays overbought for hours during strong trend days — blindly shorting it causes steep losses.',
          'Overtrading after 11:30 AM midday lull destroys morning ORB profits.',
        ],
        commonMistakes: [
          'Shorting a strong uptrend solely because 5-minute RSI touched 72.',
          'Taking 25 low-edge scalps per day where statutory charges exceed net winning expectancy.',
          'Failing to log missed stop-losses or revenge trades in the trade journal.',
        ],
        steps: [
          {
            title: 'RSI & MACD Regime Filtering on Intraday Charts',
            subtitle: 'Momentum confirmation without counter-trend traps',
            concept:
              'Relative Strength Index (RSI-14) measures the ratio of recent up-closes to down-closes on a 0–100 scale, while MACD (12-EMA minus 26-EMA vs 9-EMA Signal) tracks momentum acceleration. On intraday 5m/15m charts, pros do NOT fade RSI 70 in a trend; instead they look for RSI holding above 50–55 on pullbacks with MACD turning upward above zero.',
            indianAnalogy:
              'RSI is your car’s speedometer and MACD is the accelerator pedal: cruising fast on an expressway (RSI 68) does not mean you slam the brakes unless the accelerator drops (MACD bearish divergence).',
            internalWorking:
              'RS = AvgGain(14) / AvgLoss(14); RSI = 100 − [100 / (1 + RS)]. MACD Line = EMA(12) − EMA(26); Signal = EMA(9, MACD); Histogram = MACD − Signal.',
            realWorldApplication:
              'Combine VWAP trend bias with RSI > 55 and expanding MACD histogram on a 5-min pullback to avoid buying weak late bounces.',
            historicalExample:
              'Simulated Educational Example on 5-min NIFTY Futures: Entry on pullback to VWAP when RSI rebounds from 54 and MACD histogram ticks positive yields tighter risk than chasing the opening spike.',
            deepDive:
              'Bullish/Bearish Divergence (price makes a new intraday high while RSI/MACD prints a lower high) warns of exhaustion at key daily resistance — wait for structure break before acting.',
            visualStage: 0,
          },
          {
            title: 'Pullback/Retest vs Scalping & Charges Drag',
            subtitle: 'Execution precision and net-of-cost breakeven math',
            concept:
              'Breakout chasing gives poor Reward-to-Risk because your stop-loss is far away. Waiting for a Pullback & Retest of the broken resistance (now support) or VWAP shrinks stop distance. Scalping targets rapid 1–5 minute order-flow bursts, which demands ultra-liquid NIFTY/large-cap stocks with <2 bps spreads and strict per-trade cost accounting.',
            indianAnalogy:
              'If a rickshaw costs ₹40 minimum fare to travel 100 meters, taking 20 tiny hops wastes your whole wallet — scalping without calculating brokerage + STT + slippage does the exact same thing.',
            internalWorking:
              'Round-trip Intraday Cost ≈ 2×Brokerage + 0.025% Sell STT + Exchange Fees + Stamp Duty (0.003% Buy) + 18% GST + Bid-Ask Spread. On ₹1,00,000 turnover (₹20/leg), minimum breakeven is roughly ₹75–₹85 (~0.08%) before slippage.',
            realWorldApplication:
              'Never take an intraday scalp whose realistic target is less than 4× your total round-trip execution cost.',
            historicalExample:
              'NSE Cash Intraday statutory schedule (NSE India & SEBI circulars): STT 0.025% on sell side, Stamp Duty 0.003% on buy side, SEBI ₹10/Cr, GST 18% on brokerage + exchange + SEBI charges.',
            deepDive:
              'High-frequency scalpers enforce a hard max-trades-per-day cap (e.g., 3–5 A+ setups) and a daily loss kill-switch (2R max loss) to stop emotional overtrading.',
            visualStage: 1,
          },
          {
            title: 'Intraday Backtesting & Structured Trade Journal',
            subtitle: 'Turning raw trades into statistical edge',
            concept:
              'An intraday edge cannot be trusted from memory alone. Backtest your exact rules over at least 50–100 historical sessions (including realistic slippage and charges), then track every live/paper trade in a journal logging Setup Type, Entry/Exit, R-Multiple, Rule Adherence, and Emotional State (Disciplined, FOMO, Revenge, Hesitant).',
            indianAnalogy:
              'Just as a cricket batter reviews wagon-wheel videos to spot dismissals outside off-stump, a trading journal exposes the exact time window or emotional habit leaking your profits.',
            internalWorking:
              'Journal Expectancy (R) = (Win% × AvgWin_R) − (Loss% × AvgLoss_R) − AvgCost_R. Separate results by setup tag and hour of day (09:15–10:30 vs 11:30–13:30 vs 14:00–15:15).',
            realWorldApplication:
              'Log every paper trade inside Stock Market Studio’s Practice → Trade Journal and test your RSI/MACD rules inside Backtesting Studio before risking capital.',
            historicalExample:
              'Simulated Journal Audit: Filtering out midday (11:30–13:30 IST) FOMO trades typically lifts strategy profit factor more than tweaking indicator parameters.',
            deepDive:
              'Track MAE (Maximum Adverse Excursion) and MFE (Maximum Favorable Excursion) per trade to scientifically calibrate stop-loss width and trailing target capture.',
            visualStage: 2,
          },
        ],
        quiz: [
          {
            question: 'During a strong intraday uptrend above VWAP, 5-minute RSI hits 72. What is the highest-discipline interpretation?',
            options: [
              'Immediately short with full capital because RSI > 70 guarantees reversal',
              'Recognize strong bullish momentum; wait for a pullback/retest or structure break rather than blindly fading strength',
              'Delete your stop-loss',
              'Switch to an illiquid penny stock',
            ],
            correctIndex: 1,
            explanation:
              'RSI often stays above 60–75 throughout strong trending sessions; fading it blindly without structure breakdown is a classic intraday trap.',
          },
          {
            question: 'Why do high-frequency intraday scalps often lose money even with a 55% gross win rate?',
            options: [
              'NSE stops matching orders after 10 AM',
              'Round-trip brokerage, STT, GST, exchange fees, and bid-ask slippage eat thin per-trade profit targets',
              'RSI cannot be computed intraday',
              'Delivery STT of 0.1% applies to intraday trades',
            ],
            correctIndex: 1,
            explanation:
              'Tiny targets shrink your edge below round-trip transaction costs plus spread slippage, turning marginal gross wins into net losses.',
          },
          {
            question: 'What is the primary purpose of logging emotional state alongside setup tags in a trade journal?',
            options: [
              'To satisfy SEBI filing rules',
              'To separate genuine strategy expectancy from behavioral leaks like FOMO and revenge trading',
              'To predict tomorrow’s opening gap',
              'To eliminate STT',
            ],
            correctIndex: 1,
            explanation:
              'Isolating disciplined A+ trades from emotional FOMO/revenge trades shows whether you need a better strategy or stricter execution discipline.',
          },
        ],
      },
    ],
  },

  // Track 4: Options Trading — Chapter 21
  {
    number: 21,
    level: 3,
    levelLabel: 'Level 3: Advanced',
    title: 'Options Hedging, Margin, Assignment & Expiry Risk',
    summary:
      'Portfolio hedging with Covered Calls and Protective Puts, SPAN + Exposure margin, physical delivery & ITM assignment risks on Indian stock options, and expiry-day Gamma discipline.',
    lessons: [
      {
        id: 'ch21-options-hedging-margin',
        chapterNumber: 21,
        title: 'Covered Calls, Protective Puts, SPAN Margin, Assignment & Expiry Risk',
        durationMin: 15,
        topics: [
          'Covered Call Income Strategy',
          'Protective Put Portfolio Insurance',
          'SPAN + Exposure Margin & Hedge Benefit',
          'Physical Settlement & Assignment Risk',
          'Expiry-Day Gamma & Pin Risk',
        ],
        visualType: 'option_payoff',
        advantages: [
          'Protective Puts cap downside crash risk on concentrated equity portfolios while keeping upside open.',
          'Covered Calls generate steady theta income on existing equity holdings during sideways markets.',
          'Adding a cheap OTM protective wing to short options cuts NSE SPAN margin requirements by 50–70%.',
        ],
        disadvantages: [
          'Covered Calls cap upside gains if the underlying stock rallies sharply above the short strike.',
          'Leaving Indian single-stock options ITM into expiry triggers mandatory physical delivery of the entire lot value.',
          'Expiry-day Gamma explosions can turn a safe-looking short option into a 5× loss in minutes.',
        ],
        commonMistakes: [
          'Holding ITM stock options into expiry afternoon without having full contract value (₹6L–₹10L+) for physical settlement.',
          'Selling naked options without hedges, exposing accounts to unlimited gap-open margin calls.',
          'Ignoring STT on exercised ITM options (0.125% on intrinsic value for buyer exercise).',
        ],
        steps: [
          {
            title: 'Covered Call & Protective Put Portfolio Hedging',
            subtitle: 'Institutional income generation and crash insurance',
            concept:
              'Options were originally created for hedging, not gambling. A Covered Call pairs 1 lot of owned stock (or futures) with 1 short OTM Call to earn premium during calm markets. A Protective Put pairs owned stock with 1 long OTM Put, creating a contractual floor below which your portfolio cannot fall during earnings or macro shocks.',
            indianAnalogy:
              'A Protective Put is literally car insurance for your portfolio (you pay a small known premium to cap catastrophic crash damage), while a Covered Call is renting out your spare flat while you wait for property prices to rise.',
            internalWorking:
              'Covered Call Max Profit = (Short Call Strike − Stock Entry) + Call Premium. Protective Put Max Loss = (Stock Entry − Put Strike) + Put Premium. Collar = Long Stock + Long OTM Put + Short OTM Call (low/zero net cost hedge).',
            realWorldApplication:
              'Investors holding ₹10L+ NIFTY ETFs or large-cap lots use Protective Puts ahead of Union Budget, RBI policy, or election result days.',
            historicalExample:
              'NSE India Options Contract Specification: Index options (NIFTY, BANKNIFTY) are European cash-settled, whereas single-stock F&O contracts are mandatorily physically settled upon expiry.',
            deepDive:
              'Beta-Weighted Hedging: To hedge a diversified ₹15,00,000 equity portfolio with portfolio Beta 1.15 using NIFTY Puts, hedge notional ≈ ₹15,00,000 × 1.15 = ₹17,25,000.',
            visualStage: 0,
          },
          {
            title: 'SPAN + Exposure Margin & Hedge Margin Benefits',
            subtitle: 'How NSE Clearing prices portfolio tail risk',
            concept:
              'Option buyers pay only the upfront premium (fixed max risk). Option sellers post SPAN Margin (Standard Portfolio Analysis of Risk — worst-case 1-day stress move across 16 price/volatility scenarios) plus Exposure Margin. Since June 2020, SEBI’s revised margin framework drastically reduces margin when short options are paired with long protective wings.',
            indianAnalogy:
              'SPAN margin is the security deposit a landlord demands: if you carry fire insurance (a long OTM hedge wing), the deposit drops dramatically because worst-case damage is capped.',
            internalWorking:
              'Total Short Option Margin = SPAN Margin + Exposure Margin. Hedged Iron Condor margin can drop from ~₹1.4L (naked strangle) to ~₹45k–₹55k because max loss is contractually bounded.',
            realWorldApplication:
              'Always buy the protective wing leg FIRST before selling the short leg to avoid Peak Margin shortfall penalties under SEBI’s intraday snapshot rules.',
            historicalExample:
              'SEBI implemented the revised upfront hedged-margin framework from June 1, 2020 and Peak Margin reporting phases through September 2021 across NSE/BSE clearing members.',
            deepDive:
              'Never exit your long protective hedge leg before closing your short leg — doing so instantly spikes margin requirement mid-day and triggers broker auto-square-off or peak margin penalty.',
            visualStage: 1,
          },
          {
            title: 'Physical Settlement, Assignment & Expiry-Day Gamma Risk',
            subtitle: 'Avoiding catastrophic expiry traps in Indian F&O',
            concept:
              'All NSE single-stock options settle via physical delivery of shares if they expire In-The-Money (ITM). Brokers progressively hike physical delivery margins starting 4 days before expiry (E-4 to E-day) up to 40–100% of contract value. Meanwhile, on expiry day, ATM options exhibit extreme Gamma: a 0.5% index spike can multiply an option’s premium 4×–8× in minutes.',
            indianAnalogy:
              'Leaving an ITM stock option open at 3:25 PM on expiry is like accidentally winning an auction for a truckload of cement when you only brought ₹5,000 in your pocket.',
            internalWorking:
              'Physical Settlement Obligation = Strike Price × Lot Size (often ₹6,00,000 to ₹12,00,000 per single lot). Pin Risk occurs when Spot hovers near your short strike at 3:15 PM, making assignment uncertain.',
            realWorldApplication:
              'Square off single-stock option positions at least 1–2 days before monthly expiry unless you explicitly intend to take/give delivery, and size expiry-day trades conservatively.',
            historicalExample:
              'SEBI phased in mandatory physical settlement for all NSE single-stock F&O contracts completed by October 2019 (SEBI Circular SEBI/HO/MRD/DP/CIR/P/2018/67).',
            deepDive:
              'Watch out for Do-Not-Exercise (DNE) edge cases and close-to-ATM options expiring 0.05% ITM where exchange settlement price (30-min VWAP from 3:00–3:30 PM) differs from last traded price.',
            visualStage: 2,
          },
        ],
        quiz: [
          {
            question: 'In what order should you execute a hedged short options spread (e.g. Bull Put Spread) under SEBI Peak Margin rules?',
            options: [
              'Sell the short option first, then buy the hedge 10 minutes later',
              'Buy the protective long hedge leg FIRST, then sell the short leg (and close short BEFORE closing the hedge)',
              'Order sequence does not affect peak margin snapshots',
              'Place both orders after 3:30 PM',
            ],
            correctIndex: 1,
            explanation:
              'Buying the protective wing first immediately activates hedge margin benefit and prevents intraday peak-margin shortfalls.',
          },
          {
            question: 'What happens if you leave an In-The-Money (ITM) NSE single-stock option open through expiry?',
            options: [
              'It automatically converts into a NIFTY index future',
              'It triggers mandatory physical delivery obligation for the entire lot value',
              'It expires worthless automatically',
              'The exchange refunds your brokerage',
            ],
            correctIndex: 1,
            explanation:
              'NSE single-stock options are physically settled; leaving them ITM creates a full-lot share delivery/payment obligation.',
          },
          {
            question: 'What is the primary purpose of adding a Protective Put to an existing stock portfolio?',
            options: [
              'To double leverage on the upside',
              'To establish a known downside price floor while retaining upside participation',
              'To eliminate dividend payments',
              'To avoid STT completely',
            ],
            correctIndex: 1,
            explanation:
              'A Protective Put caps maximum portfolio drawdown at the strike price minus premium paid, acting as downside crash insurance.',
          },
        ],
      },
    ],
  },

  // Track 5: Other Concepts — Chapter 22
  {
    number: 22,
    level: 2,
    levelLabel: 'Level 2: Intermediate',
    title: 'Swing, Positional, Futures & Multi-Indicator Mastery',
    summary:
      'Delivery, Swing, Positional & Futures styles paired with Fibonacci Retracements, Bollinger Bands, ADX trend strength, Stochastic Oscillator, ATR, and Volume Profile.',
    lessons: [
      {
        id: 'ch22-swing-indicators-volume-profile',
        chapterNumber: 22,
        title: 'Swing/Positional/Futures Trading, Fibonacci, Bollinger Bands, ADX & Volume Profile',
        durationMin: 16,
        topics: [
          'Swing, Positional, Delivery & Futures Trading',
          'Fibonacci Retracement (38.2%, 50%, 61.8%)',
          'Bollinger Bands & Volatility Squeeze',
          'ADX Trend Strength & Stochastic Oscillator',
          'ATR Volatility & Volume Profile (POC / Value Area)',
        ],
        visualType: 'chart_patterns',
        advantages: [
          'Swing & positional trading capture multi-day 5%–15% moves without staring at 1-minute screens or paying heavy intraday churn.',
          'ADX (>25 trending vs <20 ranging) tells you objectively whether to apply trend indicators or mean-reversion oscillators.',
          'Volume Profile exposes exact horizontal institutional value zones (Point of Control) that time-based bars miss.',
        ],
        disadvantages: [
          'Swing and futures positions carry overnight gap-down risk from global cues or unexpected corporate news.',
          'Stacking 5 correlated indicators (RSI + Stochastic + CCI + MACD) creates illusion of confirmation without adding independent information.',
          'Fibonacci levels are self-fulfilling zones, not magic lines — they fail without volume/structure confirmation.',
        ],
        commonMistakes: [
          'Using trend-following breakouts when ADX < 18 (choppy range) or using Stochastic overbought shorts when ADX > 35 (runaway trend).',
          'Treating Bollinger Band touches as automatic reversal signals instead of checking whether bands are expanding into a breakout squeeze.',
          'Holding leveraged Futures positions overnight without sizing for a 3–5% adverse opening gap.',
        ],
        steps: [
          {
            title: 'Delivery, Swing, Positional & Futures Trading Styles',
            subtitle: 'Matching holding period, leverage, and lifestyle',
            concept:
              'Delivery Trading buys cash shares with 100% capital and zero expiry pressure. Swing Trading captures 3-day to 3-week directional legs between support and resistance. Positional Trading rides multi-month primary trends on Daily/Weekly charts. Futures Trading offers linear 1-Delta leverage with MTM daily settlement and monthly expiry.',
            indianAnalogy:
              'Intraday is sprinting 100m, Swing is a 5km road race, Positional is a marathon, and Delivery investing is owning the stadium.',
            internalWorking:
              'Swing Position Size = Risk Rupees / (Entry − Daily Swing Stop). For Futures, Margin ≈ 18–25% of Notional, meaning a 4% adverse move wipes ~20% of deployed margin.',
            realWorldApplication:
              'Working professionals in India often thrive in Daily-chart Swing or Positional Delivery trading — reviewing setups once after 3:30 PM using GTT (Good Till Triggered) orders.',
            historicalExample:
              'NSE Equity Delivery trades settle to Demat with zero leverage rollover cost, whereas NSE Futures contracts expire on the last Tuesday/Thursday cycle per exchange calendar.',
            deepDive:
              'Always measure swing stop-loss in multiples of Daily ATR(14) (typically 1.5×–2.0× ATR) so routine overnight noise does not shake you out early.',
            visualStage: 0,
          },
          {
            title: 'Fibonacci Retracement, Bollinger Bands, ADX & Stochastic',
            subtitle: 'Selecting one non-redundant tool per market dimension',
            concept:
              'Build a clean 4-pillar technical dashboard without redundancy: (1) Trend Strength: ADX(14) (>25 = strong trend, <20 = sideways); (2) Volatility: Bollinger Bands (20-SMA ± 2σ — tight squeeze precedes expansion) & ATR; (3) Pullback Geometry: Fibonacci Retracement (38.2%, 50%, 61.8% of prior impulse swing); (4) Range Timing: Stochastic Oscillator (%K/%D) when ADX < 20.',
            indianAnalogy:
              'Think of ADX as a weather vane measuring wind speed: only hoist your trend sail (Bollinger breakout / Supertrend) when wind speed is strong (ADX > 25); row between banks (Stochastic) when the lake is calm.',
            internalWorking:
              'Bollinger Upper = SMA(20) + 2·σ(20); Lower = SMA(20) − 2·σ(20). Fib 61.8% Retracement (Uptrend) = SwingHigh − 0.618 × (SwingHigh − SwingLow). Stochastic %K = 100 × (Close − Low14) / (High14 − Low14).',
            realWorldApplication:
              'Open Technical Analysis or Design Lab in Stock Market Studio to overlay Bollinger Bands, ADX, Stochastic, and ATR on any live NSE stock.',
            historicalExample:
              'Simulated Swing Setup: A stock rallying from ₹1,000 to ₹1,200 pulls back to ₹1,123.6 (38.2% Fib) right on its rising 20-EMA with Bollinger BandWidth contracting — creating a high-R:R continuation entry.',
            deepDive:
              'Band-Walk Warning: When Bollinger BandWidth expands from a 6-month low with ADX crossing above 25, price can "walk the upper band" for weeks — do not short upper band touches in a squeeze breakout.',
            visualStage: 1,
          },
          {
            title: 'Volume Profile & Horizontal Market Structure',
            subtitle: 'Seeing where institutions actually transacted size',
            concept:
              'Standard volume bars show WHEN volume traded (time axis). Volume Profile plots volume horizontally by PRICE level, exposing High Volume Nodes (HVN — fair value magnets), Point of Control (POC — single price with highest traded volume), Value Area (70% of total volume), and Low Volume Nodes (LVN — thin zones where price travels rapidly).',
            indianAnalogy:
              'Volume Profile is like a city traffic heat-map: busy roundabouts (HVNs/POC) slow price down and attract it back, while empty highway stretches (LVNs) let price zoom straight across.',
            internalWorking:
              'Value Area High (VAH) and Value Area Low (VAL) enclose 70% of session/range volume around the POC. Breakouts holding above VAH with expanding volume signal institutional repricing.',
            realWorldApplication:
              'Use HVNs and POC as logical profit targets and place stops behind LVN rejection shelves rather than arbitrary round numbers.',
            historicalExample:
              'Simulated Structural Map: Price consolidating between ₹1,320–₹1,360 builds a dense POC at ₹1,340; once buyers clear VAH at ₹1,362, ₹1,360 flips into institutional pullback support.',
            deepDive:
              'Combine Volume Profile Value Area with Weekly Swing structure to avoid entering right into a massive overhead High Volume Node where trapped sellers are waiting to exit at breakeven.',
            visualStage: 2,
          },
        ],
        quiz: [
          {
            question: 'What does an ADX(14) reading below 18 tell a swing trader?',
            options: [
              'A massive parabolic uptrend is underway',
              'The market is in a weak/sideways range where trend-breakout systems suffer whipsaws',
              'The stock is about to be delisted',
              'Implied volatility is zero',
            ],
            correctIndex: 1,
            explanation:
              'ADX measures trend strength (not direction); values below 18–20 signal choppy consolidation where range tools outperform breakout systems.',
          },
          {
            question: 'What does a tight Bollinger Band "Squeeze" indicate?',
            options: [
              'Volatility has compressed to unusually low levels, often preceding a sharp directional expansion',
              'The stock can never move again',
              'A guaranteed bearish crash',
              'Zero institutional volume',
            ],
            correctIndex: 0,
            explanation:
              'Volatility is cyclical: extreme contraction (tight bands) frequently precedes an energetic directional breakout once price clears the range.',
          },
          {
            question: 'In Volume Profile analysis, what is the Point of Control (POC)?',
            options: [
              'The highest candle wick of the year',
              'The exact price level with the highest traded volume in the analyzed period',
              'The opening price at 9:15 AM',
              'SEBI’s circuit breaker price',
            ],
            correctIndex: 1,
            explanation:
              'The POC marks the strongest consensus fair-value price where buyers and sellers exchanged the largest share volume.',
          },
        ],
      },
    ],
  },

  // Track 5: Other Concepts — Chapter 23
  {
    number: 23,
    level: 4,
    levelLabel: 'Level 4: Professional',
    title: 'Trading Psychology & Indian Capital Gains Taxation',
    summary:
      'Conquering cognitive & behavioural biases (Loss Aversion, Disposition Effect, FOMO, Tilt) and mastering Indian Equity & F&O Taxation (STCG, LTCG, Speculative vs Non-Speculative Business Income).',
    lessons: [
      {
        id: 'ch23-psychology-indian-taxation',
        chapterNumber: 23,
        title: 'Trading Psychology, Behavioural Biases & Indian Stock Market Taxation Basics',
        durationMin: 15,
        topics: [
          'Loss Aversion & Disposition Effect',
          'FOMO, Overconfidence & Revenge Trading',
          'Process-Driven Risk Rituals',
          'STCG (20% Sec 111A) & LTCG (12.5% Sec 112A)',
          'Intraday Speculative vs F&O Business Income',
          'Loss Set-Off & Carry-Forward Rules',
        ],
        visualType: 'psychology_biases_lab',
        advantages: [
          'Pre-committed checklists and hard daily loss caps protect capital when adrenaline hijacks rational decision-making.',
          'Tax-loss harvesting and holding equity winners past 12 months legally save substantial compounding capital.',
          'Filing ITR before the due date preserves the right to carry forward equity/F&O losses for up to 4–8 assessment years.',
        ],
        disadvantages: [
          'Unchecked behavioural biases (widening stops, averaging losers) can ruin even a mathematically positive strategy.',
          'Misclassifying intraday or F&O turnover on ITR filings can invite Income Tax Department notices.',
          'Holding a broken business solely to avoid paying 20% STCG can turn a small tax bill into a 50% capital loss.',
        ],
        commonMistakes: [
          'Cutting winning trades early out of fear while holding losing trades hoping they return to breakeven (Disposition Effect).',
          'Forgetting to file ITR before the July 31 / statutory due date, permanently forfeiting carry-forward of trading losses.',
          'Assuming F&O trading is "Speculative" income (under Section 43(5), recognized exchange F&O is Non-Speculative Business Income, whereas equity intraday is Speculative Business Income).',
        ],
        steps: [
          {
            title: 'Behavioural Finance & Cognitive Biases in Trading',
            subtitle: 'Why smart people still lose money in markets',
            concept:
              'Prospect Theory (Kahneman & Tversky) proves humans feel the pain of a ₹10,000 loss roughly twice as intensely as the pleasure of a ₹10,000 gain. In markets, this fuels four fatal biases: the Disposition Effect (selling winners too soon, holding losers too long), FOMO (chasing green candles), Confirmation Bias (seeking news that validates your bag-holding), and Revenge Trading after a red trade.',
            indianAnalogy:
              'Holding a losing stock waiting to "get back to my buying price" is like staying on the wrong Mumbai local train hoping it will reverse back to Dadar instead of getting off at the next station.',
            internalWorking:
              'Asymmetric Recovery Math: A −20% loss needs +25% to recover; a −50% loss needs +100%; a −80% loss needs +400%. Emotional tilt converts manageable −1R stops into unrecoverable drawdowns.',
            realWorldApplication:
              'Define entry, invalidation stop-loss, position size, and max daily loss BEFORE market open; automate stops using GTT/SL orders so willpower is never tested mid-candle.',
            historicalExample:
              'SEBI’s official study on Individual Traders in Equity F&O (published Jan 2023 & updated Sept 2024) found over 90% of individual F&O traders incurred net losses, heavily driven by overtrading, poor risk control, and transaction costs.',
            deepDive:
              'Adopt a 20-Trade Sample Mindset: judge your system over blocks of 20 rule-compliant executions rather than reacting emotionally to any single random win or loss.',
            visualStage: 0,
          },
          {
            title: 'Indian Equity Capital Gains Taxation (STCG & LTCG)',
            subtitle: 'Finance Act (No. 2) 2024 rules for Indian delivery investors',
            concept:
              'Listed Indian equity shares and equity-oriented mutual funds (≥65% domestic equity) held as Capital Assets are taxed based on holding period (effective July 23, 2024): holding ≤ 12 months triggers Short-Term Capital Gains (STCG) at 20% under Section 111A; holding > 12 months triggers Long-Term Capital Gains (LTCG) at 12.5% under Section 112A on annual gains exceeding the ₹1,25,000 exemption.',
            indianAnalogy:
              'Think of the ₹1.25 lakh annual LTCG exemption like a tax-free highway pass you receive every financial year — patient 12+ month investors keep far more compounding fuel.',
            internalWorking:
              'STCG Tax (≤12m) = 20% × STCG (+ applicable surcharge & 4% cess). LTCG Tax (>12m) = 12.5% × max(0, LTCG − ₹1,25,000) (+ surcharge & 4% cess). Dividends are taxed at your normal income tax slab rate.',
            realWorldApplication:
              'Review your holding dates before booking profits near Month 11, and consult a Chartered Accountant for exact ITR-2/ITR-3 filing.',
            historicalExample:
              'Union Budget / Finance (No. 2) Act 2024 (effective July 23, 2024, CBDT): STCG under Sec 111A raised from 15% to 20%, LTCG under Sec 112A raised from 10% to 12.5%, and annual LTCG exemption raised from ₹1,00,000 to ₹1,25,000.',
            deepDive:
              'STCL (Short-Term Capital Loss) can be set off against both STCG and LTCG, whereas LTCL can only be set off against LTCG; unused capital losses carry forward for 8 assessment years if ITR is filed on time.',
            visualStage: 1,
          },
          {
            title: 'Intraday Speculative vs F&O Business Income & Loss Carry-Forward',
            subtitle: 'Tax classification for active Indian traders',
            concept:
              'Under India’s Income Tax Act Section 43(5), Intraday Equity trading (settled without delivery) is classified as Speculative Business Income, taxed at slab rates, with speculative losses eligible for set-off ONLY against speculative profits (carried forward up to 4 years). Futures & Options (F&O) on recognized exchanges (NSE/BSE) are classified as Non-Speculative Business Income, taxed at slab rates, with losses carried forward up to 8 years.',
            indianAnalogy:
              'Keep separate buckets: Delivery investments sit in the Capital Gains bucket (ITR-2), while Intraday and F&O sit in the Business Income bucket (ITR-3) where legitimate trading expenses (internet, software, data feeds) can be audited/accounted for.',
            internalWorking:
              'F&O Absolute Turnover = Σ |Profit| + Σ |Loss| across closed contracts (ICAI Guidance Note on Tax Audit). Always verify turnover & audit applicability under Sec 44AB with a qualified CA.',
            realWorldApplication:
              'Export your annual P&L and Tax P&L statements from your broker every April and track net-of-tax returns rather than pre-tax screenshots.',
            historicalExample:
              'Income Tax Act Section 43(5) Proviso (d) explicitly excludes eligible derivatives (F&O) transactions carried out on recognized Indian stock exchanges (NSE/BSE) from speculative transactions.',
            deepDive:
              'Educational disclaimer: Tax rules, surcharges, and audit thresholds are updated via annual Indian Finance Acts — use this module to understand core concepts and verify your return with a licensed CA.',
            visualStage: 2,
          },
        ],
        quiz: [
          {
            question: 'Under India’s Finance (No. 2) Act 2024 (effective July 23, 2024), what is the LTCG tax rate and annual exemption on listed Indian equities held > 12 months?',
            options: [
              '0% completely tax-free forever',
              '12.5% on annual LTCG above ₹1,25,000 (Section 112A)',
              '30% flat from the first rupee',
              '20% with ₹50,000 exemption',
            ],
            correctIndex: 1,
            explanation:
              'Listed equity LTCG (>12 months) is taxed at 12.5% on gains exceeding ₹1,25,000 per financial year (plus applicable surcharge/cess).',
          },
          {
            question: 'How are NSE Futures & Options (F&O) profits/losses classified under Section 43(5) of the Indian Income Tax Act?',
            options: [
              'Long-Term Capital Gains',
              'Non-Speculative Business Income (losses carry forward up to 8 years if filed on time)',
              'Tax-exempt agricultural income',
              'Speculative lottery income',
            ],
            correctIndex: 1,
            explanation:
              'Recognized exchange F&O is treated as Non-Speculative Business Income, unlike equity intraday which is Speculative Business Income.',
          },
          {
            question: 'What is the "Disposition Effect" in behavioural finance?',
            options: [
              'Diversifying across 15 sectors',
              'The tendency to sell winning stocks too early to lock comfort while holding losing stocks too long to avoid realizing pain',
              'Buying NIFTY 50 every month via SIP',
              'Using a hard stop-loss on every trade',
            ],
            correctIndex: 1,
            explanation:
              'The Disposition Effect flips positive expectancy upside down by capping winners and letting losers snowball.',
          },
        ],
      },
    ],
  },
];

// ============================================================================
// COMPLETE 15-SECTION STRUCTURED METADATA FOR ALL 23 LESSONS
// ============================================================================

export const LESSON_ENRICHMENT_MAP: Record<string, LessonRichMetadata> = {
  'ch01-how-market-works': {
    trackId: 'general',
    difficulty: 'Beginner',
    prerequisites: [],
    recommendedNextId: 'ch02-orderbook-marketcap',
    learningObjectives: [
      'Explain why Indian businesses raise equity capital via IPOs instead of relying solely on bank loans.',
      'Trace the end-to-end journey of a share order from investor to Broker, NSE/BSE matching engine, NCL clearing, and NSDL/CDSL Demat credit.',
      'Distinguish the roles of SEBI (regulator), Exchanges (marketplaces), Brokers (intermediaries), and Depositories (vaults).',
    ],
    formulaExplanation:
      'Ownership Stake (%) = (Shares Held / Total Outstanding Shares) × 100. Equity Dilution in Fresh IPO = New Shares Issued / (Pre-IPO Shares + New Shares Issued).',
    numericalExample: [
      'Suppose an Indian manufacturing firm has 1,00,00,000 shares and raises ₹200 Cr via a Fresh IPO by issuing 40,00,000 new shares at ₹500 each.',
      'Post-IPO total shares = 1,40,00,000; Post-IPO Market Cap at ₹500 = ₹700 Cr.',
      'If you receive 1 retail IPO lot of 30 shares (₹15,000), your fractional ownership = 30 / 1,40,00,000 = 0.000214% of all future profits and dividends.',
    ],
    historicalProof: {
      instrument: 'NSE & SEBI Equity Market Infrastructure',
      exchange: 'NSE/BSE',
      symbol: 'NIFTY 50 / SENSEX',
      historicalDate: '1992 (SEBI Act) · 1994 (NSE Equity Launch) · Jan 27, 2023 (T+1)',
      dataSource: 'SEBI & NSE India Official Market History',
      dataStatus: 'HISTORICAL',
      summary:
        'SEBI received statutory powers via the SEBI Act 1992; NSE launched electronic screen-based equity trading in November 1994, eliminating physical floor outcry; full T+1 equity settlement went live across India on January 27, 2023.',
    },
    practicalExperiment: {
      prompt: 'Step through the 5-node Order-to-Demat flow diagram above and verify live NSE/BSE exchange quotes in the Live Market terminal.',
      targetSection: 'live-market',
      targetLabel: 'Open Live Market Feed',
    },
    realWorldUseCases: [
      'Verifying your broker’s SEBI registration number and CDSL/NSDL e-DIS authorization before funding a trading account.',
      'Checking whether a newly listed company is raising fresh expansion capital (IPO) or existing investors are exiting (OFS).',
    ],
    assignment:
      'Open the Live Market or IPO Center tab, pick one active or upcoming Indian IPO, and write down in Personal Notes whether it is a Fresh Issue or Offer for Sale along with its price band.',
    summary:
      'Stock exchanges match buyers and sellers transparently under SEBI oversight, brokers route your orders, clearing corporations guarantee settlement on T+1, and NSDL/CDSL safeguard your shares electronically in Demat.',
  },

  'ch02-orderbook-marketcap': {
    trackId: 'general',
    difficulty: 'Beginner',
    prerequisites: ['ch01-how-market-works'],
    recommendedNextId: 't1-slm-vs-sll-orders',
    relatedCrossLinks: ['ch05-price-action-structure', 't1-brokerage-stt-charges'],
    learningObjectives: [
      'Compute Market Capitalization and classify Indian stocks into SEBI Large-Cap, Mid-Cap, and Small-Cap buckets.',
      'Read Level-2 Bid-Ask depth, calculate spread in basis points, and predict slippage on Market vs Limit vs SL orders.',
      'Understand Indian market session timings (Pre-Open 09:00–09:15, Continuous 09:15–15:30) and exchange circuit breakers.',
    ],
    formulaExplanation:
      'Market Cap = LTP × Total Outstanding Shares. Bid-Ask Spread (bps) = [(Best Ask − Best Bid) / Mid Price] × 10,000. VWAP Fill = Σ(Qty_i × Price_i) / ΣQty_i.',
    numericalExample: [
      'Simulated Order Book: Best Ask = ₹415.40 (140 sh), Next Ask = ₹417.20 (240 sh), Third Ask = ₹419.50 (320 sh).',
      'Placing a 450-share Market Buy sweeps 140 @ ₹415.40 + 240 @ ₹417.20 + 70 @ ₹419.50 = ₹1,87,649 total.',
      'Average VWAP Fill = ₹417.00 — costing ₹1.60/share (38.5 bps) of avoidable market impact slippage versus a patient Limit order.',
    ],
    historicalProof: {
      instrument: 'SEBI Market Capitalization Categorization & NSE Circuit Framework',
      exchange: 'NSE/BSE',
      symbol: 'AMFI Top 100 / 101-250 / 251+',
      historicalDate: 'Oct 6, 2017 (SEBI Mutual Fund Categorization Circular)',
      dataSource: 'SEBI & AMFI Official Guidelines',
      dataStatus: 'HISTORICAL',
      summary:
        'SEBI formally defined Large-Cap as ranks 1–100 by full market cap, Mid-Cap as ranks 101–250, and Small-Cap as rank 251 onward (updated semi-annually by AMFI). Index-wide circuit breakers trigger at 10%, 15%, and 20% moves.',
    },
    practicalExperiment: {
      prompt: 'Switch the Bid-Ask Spread Canvas above between "Liquid Large-Cap" and "Illiquid Small-Cap", fire a 1,500-share Market Buy, and compare slippage bps.',
      targetSection: 'practice',
      targetLabel: 'Test Limit vs Market in Practice',
    },
    realWorldUseCases: [
      'Always using Limit or SL-Limit orders in mid/small-cap stocks and weekly options to block freak-trade fills.',
      'Avoiding emotional Market orders during the volatile 09:15–09:18 opening print.',
    ],
    assignment:
      'In the Bid-Ask Spread simulator above, post a passive Limit Bid inside the spread on the Illiquid Small-Cap book and record how many basis points of spread tightened.',
    summary:
      'Share price alone never tells you if a company is big or cheap — Market Cap does; and understanding Bid-Ask spread + Limit orders protects you from hidden execution slippage.',
  },

  'ch18-indices-corporate-actions': {
    trackId: 'general',
    difficulty: 'Intermediate',
    prerequisites: ['t1-slm-vs-sll-orders'],
    recommendedNextId: 't1-brokerage-stt-charges',
    relatedCrossLinks: ['ch03-compounding-sip', 'ch10-derivatives-core'],
    learningObjectives: [
      'Understand free-float weighting behind NIFTY 50, BANK NIFTY, and BSE SENSEX.',
      'Differentiate Dividends, Bonus Issues, Stock Splits, Buybacks, OFS, and Rights Issues plus Ex-Date eligibility.',
      'Compute total Indian statutory trading charges (Brokerage, STT, GST, Stamp Duty, SEBI) before placing trades.',
    ],
    formulaExplanation:
      'Free-Float Cap = Price × Shares × IWF. Ex-Bonus Price ≈ Cum-Price / (1 + Bonus Ratio). GST = 18% × (Brokerage + Exchange Txn + SEBI Fee).',
    numericalExample: [
      'Simulated Equity Delivery Buy & Sell of ₹1,00,000 each at ₹0 discount brokerage:',
      'STT (0.1% Buy + 0.1% Sell) = ₹200; Stamp Duty (0.015% Buy) = ₹15; Exchange + SEBI (~0.00335% both sides) ≈ ₹6.70; GST (18% on ₹6.70) ≈ ₹1.21.',
      'Total statutory round-trip cost ≈ ₹223 (~0.223% of capital) before DP debit charge (~₹15.93 on sell).',
    ],
    historicalProof: {
      instrument: 'NIFTY 50 & BSE SENSEX Benchmark Methodologies',
      exchange: 'NSE/BSE',
      symbol: 'NIFTY 50 / SENSEX',
      historicalDate: 'Nov 3, 1995 (NIFTY Base) · Oct 1, 2024 (Revised F&O STT)',
      dataSource: 'NSE Indices Limited & Ministry of Finance India',
      dataStatus: 'HISTORICAL',
      summary:
        'NIFTY 50 adopted free-float market-cap weighting in June 2009 (base value 1,000 on Nov 3, 1995). Effective Oct 1, 2024, Indian F&O STT increased to 0.1% on option sell premiums and 0.02% on futures sales.',
    },
    practicalExperiment: {
      prompt: 'Run exact Indian Delivery, Intraday, Futures, and Options brokerage + STT calculations in the Financial Tools & Calculators module.',
      targetSection: 'tools',
      targetLabel: 'Open Brokerage & Tax Calculator',
    },
    realWorldUseCases: [
      'Checking corporate action Ex-Dates before trading stocks around dividend/split announcements.',
      'Computing exact net breakeven points on every intraday or options strategy.',
    ],
    assignment:
      'Open Tools & Calculators, enter a ₹1,00,000 Equity Delivery trade vs a ₹1,00,000 Equity Intraday trade, and note the exact STT difference in your lesson notes.',
    summary:
      'Indices weight publicly tradable value, corporate actions require holding before the Ex-Date, and knowing every Indian statutory charge prevents profitable gross trades from turning into net losses.',
  },

  'ch03-compounding-sip': {
    trackId: 'investing',
    difficulty: 'Beginner',
    prerequisites: [],
    recommendedNextId: 'ch04-financial-statements-ratios',
    relatedCrossLinks: ['ch01-how-market-works', 'ch18-indices-corporate-actions'],
    learningObjectives: [
      'Calculate Compounded Annual Growth Rate (CAGR), SIP future value, and real inflation-adjusted purchasing power.',
      'Compare SIP rupee-cost averaging against Lump Sum deployment across volatile Indian market cycles.',
      'Understand Mutual Funds, low-cost Index Funds/ETFs, diversification, and asset allocation.',
    ],
    formulaExplanation:
      'Lump Sum: FV = P(1 + r)^n. Monthly SIP: FV = M × [((1 + i)^N − 1) / i] × (1 + i) where i = r/12, N = 12n. Real Return = [(1 + Nominal)/(1 + Inflation)] − 1.',
    numericalExample: [
      'Simulated ₹15,000/month SIP at 13% CAGR for 20 years (240 months):',
      'Total Money Invested = ₹36,00,000 (₹36 L). Nominal Corpus = ~₹1.72 Cr (₹1.36 Cr compounded gains!).',
      'Adjusting for 6% Indian CPI inflation reduces ₹1.72 Cr to ~₹53.6 L in today’s purchasing power — proving why beating inflation is non-negotiable.',
    ],
    historicalProof: {
      instrument: 'NIFTY 50 Total Return Index (TRI) & Indian CPI',
      exchange: 'NSE',
      symbol: 'NIFTY 50 TRI',
      historicalDate: '1999–2024 (25-Year Long-Term Benchmark History)',
      dataSource: 'NSE Indices Limited & RBI CPI Reports',
      dataStatus: 'HISTORICAL',
      summary:
        'Historically, NIFTY 50 TRI has delivered ~12–14% annualized nominal compounding over rolling 15–20 year horizons despite multiple 30%+ interim bear markets, handily outpacing India’s ~5–6% long-run CPI inflation.',
    },
    practicalExperiment: {
      prompt: 'Drag the Horizon slider from 10 to 30 years and CPI Inflation from 0% to 7% in the Compounding Interest Canvas above; observe the Year when Gains overtake Principal.',
      targetSection: 'tools',
      targetLabel: 'Open Full SIP & Goal Planner',
    },
    realWorldUseCases: [
      'Automating monthly NIFTY 50 / NIFTY Next 50 index SIPs on salary credit day.',
      'Quantifying the exact crore penalty of delaying retirement investing by 5 years.',
    ],
    assignment:
      'Using the Compounding Canvas above, find the exact Monthly SIP required at 12% CAGR over 20 years to reach a ₹1 Cr Nominal Corpus, and compare it against its 6% inflation-adjusted Real Value.',
    summary:
      'Time in the market is the strongest lever in wealth creation: compounding starts deceptively linear in early years before accelerating exponentially once annual returns exceed new contributions.',
  },

  'ch04-financial-statements-ratios': {
    trackId: 'investing',
    difficulty: 'Intermediate',
    prerequisites: ['ch03-compounding-sip'],
    recommendedNextId: 't2-balance-sheet-solvency',
    relatedCrossLinks: ['t2-cash-flow-statement', 't2-valuation-multiples'],
    learningObjectives: [
      'Connect the Profit & Loss Statement, Balance Sheet, and Cash Flow Statement to spot authentic business quality.',
      'Calculate and interpret EPS, P/E, P/B, PEG, ROE, ROCE, Debt-to-Equity, Interest Coverage, EBITDA, and Free Cash Flow.',
      'Evaluate Promoter/FII/DII shareholding patterns and apply Graham’s Margin of Safety.',
    ],
    formulaExplanation:
      'EPS = Net Profit / Shares. P/E = Price / EPS. ROE = Net Profit / Equity. ROCE = EBIT / (Total Assets − Current Liabilities). PEG = (P/E) / EPS Growth %.',
    numericalExample: [
      'Simulated Indian Mid-Cap Manufacturer: Revenue ₹2,000 Cr, EBIT ₹360 Cr, Interest ₹20 Cr, Net Profit ₹255 Cr, Equity ₹1,200 Cr, Debt ₹300 Cr, 10 Cr shares, Price ₹510.',
      'EPS = ₹25.50 → P/E = 20.0×; ROE = 255/1200 = 21.25%; ROCE = 360/1500 = 24.0%; D/E = 0.25×; Interest Coverage = 18×.',
      'High ROCE (>20%), low debt (0.25×), and strong interest coverage signal a durable capital-efficient compounder.',
    ],
    historicalProof: {
      instrument: 'NSE Listed Large-Cap Financial Filings (Schedule III Ind-AS)',
      exchange: 'NSE/BSE',
      symbol: 'RELIANCE / TCS / HDFCBANK',
      historicalDate: 'FY2020–FY2025 Audited Annual Filings',
      dataSource: 'NSE Corporate Filings & Company Annual Reports',
      dataStatus: 'HISTORICAL',
      summary:
        'Capital-light IT leaders like TCS routinely sustain ROCE > 45% with near-zero debt, whereas capital-intensive telecom/refining peers operate with higher fixed assets and debt — proving ratios must always be compared within the same sector.',
    },
    practicalExperiment: {
      prompt: 'Adjust EPS, P/E, Growth, ROE, and Debt/Equity sliders in the Chapter Diagram Lab, then inspect live Indian company fundamentals in the Research module.',
      targetSection: 'research',
      targetLabel: 'Open Fundamental Research',
    },
    realWorldUseCases: [
      'Screening out debt-trapped companies with Interest Coverage < 3× before they default in a rate-hike cycle.',
      'Spotting overvalued glamour stocks where PEG > 3.0 leaves zero room for an earnings miss.',
    ],
    assignment:
      'Open Research – Fundamental Analysis for TCS and SBIN, compare their ROE, P/E, and Debt-to-Equity, and note why banking D/E cannot be evaluated with manufacturing debt thresholds.',
    summary:
      'Profit & Loss tells you what a business earned, Cash Flow proves whether real cash arrived, and the Balance Sheet reveals how safely it was funded — always pair high ROCE with a sensible valuation.',
  },

  'ch19-dcf-valuation-styles': {
    trackId: 'investing',
    difficulty: 'Advanced',
    prerequisites: ['t2-valuation-multiples'],
    recommendedNextId: 't2-ipo-drhp-evaluation',
    relatedCrossLinks: ['t2-cash-flow-statement', 't5-indian-capital-gains-tax'],
    learningObjectives: [
      'Differentiate Value, Growth, Quality (QARP), and Dividend investing frameworks.',
      'Compute Intrinsic Value via a 2-stage Discounted Cash Flow (DCF) model using Free Cash Flow, WACC, and Terminal Value.',
      'Audit Annual Reports and SEBI-filed IPO DRHP/RHP documents to detect governance red flags and OFS overhang.',
    ],
    formulaExplanation:
      'Intrinsic Value = Σ [FCF_t / (1 + WACC)^t] + [FCF_n(1 + g) / (WACC − g)] / (1 + WACC)^n. Margin of Safety (%) = (Intrinsic − Market Price) / Intrinsic.',
    numericalExample: [
      'Simulated 5-Year DCF: Current FCF = ₹100 Cr, 5-yr growth = 12%, WACC = 12%, Terminal Growth g = 4%.',
      'Because FCF grows at 12% and is discounted at 12%, PV of Years 1–5 FCF = 5 × ₹100 Cr = ₹500 Cr.',
      'Year 5 FCF = ₹176.2 Cr → Terminal Value = 176.2 × 1.04 / (0.12 − 0.04) = ₹2,291 Cr → PV of TV = ₹1,299 Cr. Total Intrinsic Value ≈ ₹1,799 Cr.',
    ],
    historicalProof: {
      instrument: 'SEBI ICDR DRHP/RHP Disclosure Framework',
      exchange: 'NSE/BSE',
      symbol: 'Mainboard & SME IPOs',
      historicalDate: 'SEBI ICDR Regulations 2018 (Amended 2024)',
      dataSource: 'SEBI & NSE IPO Portal',
      dataStatus: 'HISTORICAL',
      summary:
        'SEBI mandates standardized DRHP/RHP disclosures including Objects of the Issue, Basis for Issue Price (P/E, RoNW, NAV vs peers), and 3-year restated cash flows prior to public IPO bidding.',
    },
    practicalExperiment: {
      prompt: 'Switch to Chapter Diagram Lab above to test WACC × Terminal Growth DCF sensitivity, then audit live Active & Upcoming NSE IPOs in the IPO Center.',
      targetSection: 'ipo',
      targetLabel: 'Open Live IPO Center',
    },
    realWorldUseCases: [
      'Avoiding hype-driven IPO applications priced at 100× P/E with 80%+ Offer for Sale.',
      'Stress-testing fair value of a compounder when RBI interest rates move WACC by +1.5%.',
    ],
    assignment:
      'Open the IPO Center, inspect one active or upcoming IPO, and note its Issue Type (Fresh vs OFS) and Price Band inside your Personal Notes.',
    summary:
      'Price is what you pay; future cash flow is what you get. Combine DCF intrinsic valuation with disciplined Annual Report & DRHP checks and a 20–30% Margin of Safety.',
  },

  'ch15-portfolio-construction': {
    trackId: 'investing',
    difficulty: 'Professional',
    prerequisites: ['t2-ipo-drhp-evaluation'],
    recommendedNextId: 't2-portfolio-monitoring-sell-discipline',
    relatedCrossLinks: ['ch21-options-hedging-margin', 't5-indian-capital-gains-tax'],
    learningObjectives: [
      'Construct a diversified multi-asset Indian portfolio balancing Equities, Debt/Liquid funds, and Gold.',
      'Execute systematic threshold or annual rebalancing to sell high and buy low without emotion.',
      'Evaluate portfolio risk using Max Drawdown, Sharpe Ratio, and ongoing monitoring checklists.',
    ],
    formulaExplanation:
      'Portfolio Variance = w₁²σ₁² + w₂²σ₂² + 2·w₁w₂ρ₁₂σ₁σ₂. Lower correlation (ρ < 0.3 between Indian Equity & Gold/G-Secs) shrinks portfolio volatility without sacrificing equivalent return.',
    numericalExample: [
      'Simulated ₹10,00,000 portfolio split 60% NIFTY Equity (₹6L) / 30% Debt (₹3L) / 10% Gold (₹1L).',
      'During a −30% equity bear crash, Equity drops to ₹4.2L while Debt grows to ₹3.2L and Gold rises to ₹1.15L → Portfolio = ₹8.55L (−14.5% vs −30% all-equity).',
      'Rebalancing back to 60/30/10 shifts ₹93,000 from Debt/Gold into cheap equities near the bottom, accelerating recovery.',
    ],
    historicalProof: {
      instrument: 'NIFTY 50 vs Gold & Indian G-Sec Crisis Drawdown Behaviour',
      exchange: 'NSE',
      symbol: 'NIFTY 50 / GOLDBEES',
      historicalDate: 'Feb–Mar 2020 COVID-19 Drawdown',
      dataSource: 'NSE Historical Index Data',
      dataStatus: 'HISTORICAL',
      summary:
        'During March 2020, NIFTY 50 fell ~38% from its January peak while domestic gold prices rallied sharply in INR terms, demonstrating how low-correlation asset allocation cushions severe equity drawdowns.',
    },
    practicalExperiment: {
      prompt: 'Run the 4-phase Bull → −34% Crash → Rebalance → Recovery stress test in the Chapter Diagram Lab above and compare Balanced vs 100% Equity drawdowns.',
      targetSection: 'practice',
      targetLabel: 'Build Portfolio in Practice',
    },
    realWorldUseCases: [
      'Annual Diwali or financial-year-end portfolio rebalancing back to target Equity/Debt/Gold weights.',
      'Setting sector caps (≤25% per sector) so a single banking or IT slowdown never derails long-term goals.',
    ],
    assignment:
      'Design your personal Equity/Debt/Gold allocation in Personal Notes and specify the exact drift threshold (e.g., ±5%) that will trigger your next rebalance.',
    summary:
      'Asset allocation explains the majority of portfolio drawdown behavior; disciplined rebalancing turns market crashes into systematic buy-low opportunities.',
  },

  'ch05-price-action-structure': {
    trackId: 'intraday',
    difficulty: 'Beginner',
    prerequisites: [],
    recommendedNextId: 't3-gap-up-gap-down',
    relatedCrossLinks: ['ch02-orderbook-marketcap', 't1-slm-vs-sll-orders'],
    learningObjectives: [
      'Decode OHLC candlestick anatomy (Open, High, Low, Close, Real Body, Upper & Lower Shadows) across timeframes.',
      'Map market structure using Higher Highs/Higher Lows (uptrend) and Lower Highs/Lower Lows (downtrend).',
      'Identify horizontal Support/Resistance zones, role reversal, Breakouts vs False Breakouts, and Opening Gaps.',
    ],
    formulaExplanation:
      'Candle Range = High − Low. Body % = |Close − Open| / Range. Breakaway Volume Confirmation = Breakout Bar Volume ≥ 1.5× 20-Period Avg Volume.',
    numericalExample: [
      'Simulated RELIANCE 15-min candle: Open ₹1,330, High ₹1,346, Low ₹1,326, Close ₹1,344.',
      'Range = ₹20; Body = ₹14 (70% bullish conviction); Lower Wick = ₹4 (20%); Upper Wick = ₹2 (10%).',
      'Strong body closing near the high above ₹1,340 resistance on 2.1× average volume confirms institutional breakout rather than a trap.',
    ],
    historicalProof: {
      instrument: 'NSE Cash Continuous Market Opening Gaps & Multi-Timeframe Structure',
      exchange: 'NSE',
      symbol: 'NIFTY 50 / Large-Cap Equities',
      historicalDate: 'Standard NSE 09:00–09:08 Pre-Open Discovery',
      dataSource: 'NSE India Market Microstructure Rules',
      dataStatus: 'HISTORICAL',
      summary:
        'NSE determines daily Gap-Up and Gap-Down opening prints through an equilibrium call auction between 09:00 and 09:08 IST, concentrating overnight global and earnings orders into the 09:15 Open.',
    },
    practicalExperiment: {
      prompt: 'Turn on "Stream Live Ticks" in the Interactive Canvas above and inject "+ Buy Surge" or "− Sell Sweep" ticks to watch live OHLC wicks and real bodies grow in real time.',
      targetSection: 'technical',
      targetLabel: 'Analyze Live Charts in Technicals',
    },
    realWorldUseCases: [
      'Marking prior-day High, Low, and Close on 15-min charts before 09:15 IST.',
      'Filtering false breakouts by demanding a candle close + volume expansion instead of entering mid-wick.',
    ],
    assignment:
      'Open Technical Analysis for RELIANCE or HDFCBANK, switch between 1D and 1W timeframes, and note the nearest major Support and Resistance zones.',
    summary:
      'Every candlestick compresses a fierce battle between buyers and sellers into four numbers (OHLC); reading those candles within trend structure and support/resistance zones gives price action its edge.',
  },

  'ch06-candlestick-mastery': {
    trackId: 'intraday',
    difficulty: 'Intermediate',
    prerequisites: ['t3-gap-up-gap-down'],
    recommendedNextId: 't3-false-breakout-retest',
    relatedCrossLinks: ['ch07-chart-patterns'],
    learningObjectives: [
      'Recognize and validate the Hammer, Hanging Man, Shooting Star, Doji, Marubozu, Engulfing, Morning/Evening Star, Three White Soldiers, and Three Black Crows.',
      'Apply quantitative wick-to-body rules (e.g. Hammer Lower Wick ≥ 2× Real Body) and require prior trend context.',
      'Wait for next-candle confirmation and volume expansion before entering reversal signals.',
    ],
    formulaExplanation:
      'Valid Hammer Criteria: (1) Prior downtrend present; (2) Lower Wick ≥ 2 × |Close − Open|; (3) Upper Wick ≤ 15–20% of Total Range; (4) Next candle closes above Hammer High.',
    numericalExample: [
      'Simulated Hammer after 2 red days: Open ₹2,460, High ₹2,470, Low ₹2,402, Close ₹2,468.',
      'Real Body = ₹8; Lower Wick = 2,460 − 2,402 = ₹58 (7.25× the body!); Upper Wick = ₹2 (2.9% of ₹68 range).',
      'Entry triggers above ₹2,471 on next-candle confirmation with Stop-Loss placed below ₹2,400 (Risk = ₹71, 2R Target = ₹2,613).',
    ],
    historicalProof: {
      instrument: 'Japanese Candlestick Demand-Rejection Reversal Taxonomy',
      exchange: 'NSE',
      symbol: 'Simulated Educational OHLC Model',
      historicalDate: 'Educational Pattern Lab (Standardized OHLC Rules)',
      dataSource: 'Stock Market Studio Quantitative Pattern Engine',
      dataStatus: 'SIMULATED',
      summary:
        'Standardized OHLC geometry lab demonstrating how identical candle shapes flip meaning by location: a long lower shadow after a decline is a Bullish Hammer, whereas the same shape after an extended rally is a Bearish Hanging Man.',
    },
    practicalExperiment: {
      prompt: 'Use the 4-Phase Hammer Stepper and OHLC Geometry sliders in the Interactive Canvas above to see which slider changes break the Hammer Validity Checklist, then switch to "Chapter Diagram Lab" to inspect all 10 patterns.',
      targetSection: 'technical',
      targetLabel: 'Spot Patterns on Live Charts',
    },
    realWorldUseCases: [
      'Timing low-risk long entries when a Hammer or Bullish Engulfing prints right on a rising 20-EMA or VWAP support.',
      'Tightening trailing stops when a Shooting Star or Evening Star appears at multi-month resistance.',
    ],
    assignment:
      'In the Interactive Canvas above, drag the Low and High sliders until the Hammer Checklist flips from VALID HAMMER to FORMING / OTHER, then restore valid Hammer proportions.',
    summary:
      'Candlestick patterns are visual footprints of order-flow shifts — never trade a pattern in isolation; demand trend context, key support/resistance location, and next-candle confirmation.',
  },

  'ch08-how-supertrend-works': {
    trackId: 'intraday',
    difficulty: 'Advanced',
    prerequisites: ['t3-moving-averages-sma-ema'],
    recommendedNextId: 'ch09-intraday-vwap-risk',
    relatedCrossLinks: ['t5-adx-stochastic-atr'],
    learningObjectives: [
      'Compare Delivery, Intraday, Swing, Positional, Scalping, Momentum, Breakout, and Algorithmic trading styles.',
      'Derive True Range (TR), Wilder’s Average True Range (ATR), and Supertrend upper/lower volatility bands step-by-step.',
      'Understand why Supertrend ratchets stops cleanly in trends but suffers whipsaws in sideways consolidations.',
    ],
    formulaExplanation:
      'TR = max(H−L, |H−PrevC|, |L−PrevC|). Basic Upper = (H+L)/2 + M×ATR; Basic Lower = (H+L)/2 − M×ATR. Final bands ratchet monotonically until Close crosses the active band.',
    numericalExample: [
      'Simulated Bar: High ₹1,020, Low ₹1,000, Midpoint HL2 = ₹1,010, ATR(10) = ₹15, Multiplier M = 3.',
      'Basic Lower Band = 1,010 − (3 × 15) = ₹965; Basic Upper Band = 1,010 + 45 = ₹1,055.',
      'In an uptrend, Final Lower Band can only move UP or stay flat — locking in trailing profits until a candle closes strictly below ₹965.',
    ],
    historicalProof: {
      instrument: 'ATR-Based Volatility Trailing Stop (Olivier Seban Supertrend)',
      exchange: 'NSE',
      symbol: 'RELIANCE / NIFTY 50 (Design Lab Live Data)',
      historicalDate: 'Computed Live via Stock Market Studio Indicator Engine',
      dataSource: 'Stock Market Studio Quant Library (calcSupertrend)',
      dataStatus: 'SIMULATED',
      summary:
        'Supertrend adapts automatically to volatility expansion: during high-VIX sessions ATR widens to prevent premature stop-outs, while calm trends tighten trailing bands closer to price.',
    },
    practicalExperiment: {
      prompt: 'Play the step-by-step Supertrend bar replay in Chapter Diagram Lab above and tweak ATR Period (7–14) & Multiplier (2–4), then test live Supertrend signals in Design Lab.',
      targetSection: 'design-lab',
      targetLabel: 'Experiment in Design Lab',
    },
    realWorldUseCases: [
      'Using Supertrend(10,3) on 15-min charts as an objective trailing stop on trending intraday breakout days.',
      'Combining Supertrend with ADX > 25 or 200-EMA direction to filter sideways range whipsaws.',
    ],
    assignment:
      'Open Design Lab, enable Supertrend(10, 3) vs Supertrend(7, 2) on RELIANCE or TCS, and note how lower multipliers trigger earlier entries at the cost of more false flips.',
    summary:
      'Supertrend converts ATR volatility into a non-repainting trailing stop that rides big directional trends cleanly — pair it with a trend-strength filter to survive flat markets.',
  },

  'ch09-intraday-vwap-risk': {
    trackId: 'intraday',
    difficulty: 'Advanced',
    prerequisites: ['ch08-how-supertrend-works'],
    recommendedNextId: 't3-daily-loss-kill-switch',
    relatedCrossLinks: ['t1-slm-vs-sll-orders', 't5-volume-profile-poc'],
    learningObjectives: [
      'Compute institutional Volume Weighted Average Price (VWAP) and apply Opening Range Breakout (ORB 15-min) rules.',
      'Size every intraday position strictly from fixed Rupee Risk and Stop-Loss distance (never random share counts).',
      'Implement trailing stop-losses, daily max-loss circuit breakers, and disciplined 1:2+ Reward-to-Risk targets.',
    ],
    formulaExplanation:
      'VWAP = Σ(TypicalPrice_i × Volume_i) / ΣVolume_i, where TypicalPrice = (H+L+C)/3. Position Qty = Risk Rupees / |Entry − StopLoss|.',
    numericalExample: [
      'Simulated Account = ₹1,00,000; Max Risk per Trade = 1% (₹1,000); Daily Loss Cap = 2% (₹2,000).',
      'First 15-min ORB High = ₹1,340, VWAP = ₹1,334. Breakout Entry = ₹1,341, Stop-Loss = ₹1,331 (Risk/share = ₹10).',
      'Exact Qty = ₹1,000 / ₹10 = 100 shares. At 2.2R Target (₹1,363), Gross Profit = +₹2,200 (2.2% account gain from 1% controlled risk).',
    ],
    historicalProof: {
      instrument: 'NSE Continuous Intraday Session (09:15–15:30 IST)',
      exchange: 'NSE',
      symbol: 'NIFTY 50 / Large-Cap F&O Stocks',
      historicalDate: 'Standard NSE Cash & MIS Auto Square-Off Window (15:15–15:20 IST)',
      dataSource: 'NSE India Trading Timings & Institutional Execution Benchmarks',
      dataStatus: 'HISTORICAL',
      summary:
        'Indian brokers auto-square-off intraday MIS positions between 15:15 and 15:25 IST; institutional desks benchmark block execution quality against intraday VWAP, making VWAP a genuine liquidity magnet.',
    },
    practicalExperiment: {
      prompt: 'Run the 09:15–15:15 IST ORB + VWAP animated session replay inside Chapter Diagram Lab above, toggle Bullish Breakout vs Bearish Short, and adjust position size to watch live MTM P&L.',
      targetSection: 'practice',
      targetLabel: 'Paper Trade Intraday Mode',
    },
    realWorldUseCases: [
      'Only taking Long intraday setups when price holds above VWAP and Short setups strictly below VWAP.',
      'Walking away immediately after hitting a pre-set −2R daily drawdown limit.',
    ],
    assignment:
      'Place one simulated Intraday order in Practice with an explicit Stop-Loss and 2R Target sized to ≤1% of your ₹1,00,000 virtual capital.',
    summary:
      'Consistent intraday trading is 20% setup (ORB + VWAP + Volume) and 80% risk arithmetic (fixed 1% risk sizing, hard stop-losses, and daily loss caps).',
  },

  'ch20-intraday-oscillators-scalping': {
    trackId: 'intraday',
    difficulty: 'Professional',
    prerequisites: ['t3-daily-loss-kill-switch'],
    relatedCrossLinks: ['t1-brokerage-stt-charges', 'ch23-psychology-indian-taxation'],
    learningObjectives: [
      'Combine RSI(14) momentum regimes with MACD(12,26,9) histogram shifts for intraday pullback timing.',
      'Calculate exact round-trip Indian intraday statutory charges + slippage before scalping.',
      'Build a structured intraday trade journal separating setup expectancy from emotional discipline.',
    ],
    formulaExplanation:
      'RSI = 100 − 100/(1 + AvgGain/AvgLoss). MACD = EMA(12) − EMA(26). Net Expectancy = (Win% × AvgWin) − (Loss% × AvgLoss) − RoundTripCost.',
    numericalExample: [
      'Simulated 5-min Pullback Trade: ₹1,00,000 position value, Entry ₹500 (200 sh), Target ₹506 (+₹1,200), SL ₹497 (−₹600).',
      'Round-trip charges (₹40 brokerage + ₹25 sell STT + ~₹15 exchange/stamp/GST) ≈ ₹80 (~6.6% of target).',
      'If instead you scalp for ₹1.00/share (+₹200 gross), ₹80 charges + ₹50 slippage consume 65% of your win — destroying net expectancy.',
    ],
    historicalProof: {
      instrument: 'NSE Equity Intraday Statutory Fee Schedule',
      exchange: 'NSE',
      symbol: 'Cash Segment MIS',
      historicalDate: 'Active Indian Statutory Schedule (2024–2026)',
      dataSource: 'NSE India & SEBI Statutory Fee Circulars',
      dataStatus: 'HISTORICAL',
      summary:
        'Intraday equity trades attract 0.025% STT on the sell leg, 0.003% stamp duty on the buy leg, SEBI turnover fee (₹10/Cr), exchange transaction charges, and 18% GST on service fees.',
    },
    practicalExperiment: {
      prompt: 'Inspect vectorized RSI & MACD momentum crossovers in the Chapter Diagram Lab above, then backtest an RSI/MACD intraday rule inside Backtesting Studio.',
      targetSection: 'backtesting',
      targetLabel: 'Open Backtesting Studio',
    },
    realWorldUseCases: [
      'Filtering out midday choppy scalps when net target is smaller than 4× round-trip costs.',
      'Tagging every Practice trade by setup and emotion to spot and eliminate FOMO entries.',
    ],
    assignment:
      'Run a Backtesting Studio simulation comparing an RSI strategy vs an EMA/MACD strategy on RELIANCE or INFY and compare Profit Factor and Max Drawdown.',
    summary:
      'Use RSI and MACD to join pullbacks in the direction of VWAP/trend rather than fighting strength, keep targets far above round-trip costs, and let your journal audit every trade.',
  },

  'ch10-derivatives-core': {
    trackId: 'options',
    difficulty: 'Beginner',
    prerequisites: [],
    recommendedNextId: 't4-option-chain-oi-pcr',
    relatedCrossLinks: ['ch18-indices-corporate-actions', 't5-futures-mtm-rollover'],
    learningObjectives: [
      'Contrast linear Futures obligations against asymmetric Call and Put Option rights.',
      'Classify ITM, ATM, and OTM strikes and decompose Option Premium into Intrinsic Value + Time Value.',
      'Interpret NSE Option Chain Open Interest (OI), Change in OI, Max Pain, and Put-Call Ratio (PCR).',
    ],
    formulaExplanation:
      'Call Intrinsic = max(0, Spot − Strike). Put Intrinsic = max(0, Strike − Spot). Time Value = Premium − Intrinsic. PCR (OI) = Total Put OI / Total Call OI.',
    numericalExample: [
      'Simulated NIFTY Spot = 25,920; 25,900 CE trades at ₹145; 26,000 CE trades at ₹88.',
      '25,900 CE (ITM): Intrinsic = 25,920 − 25,900 = ₹20; Time Value = 145 − 20 = ₹125.',
      '26,000 CE (OTM): Intrinsic = ₹0; Time Value = ₹88 (100% decays to ₹0 if NIFTY closes ≤ 26,000 at expiry).',
    ],
    historicalProof: {
      instrument: 'Live NSE V3 NIFTY Option Chain (OI, PCR & Max Pain)',
      exchange: 'NSE',
      symbol: 'NIFTY',
      historicalDate: 'Live NSE V3 Feed via npx nse-bse-mcp',
      dataSource: 'NSE India Option Chain V3 (nse-bse-mcp)',
      dataStatus: 'DELAYED',
      summary:
        'Open the Options Lab in Stock Market Studio to inspect real NSE V3 NIFTY strike-by-strike Call/Put Open Interest, PCR, Implied Volatility, and calculated Max Pain.',
    },
    practicalExperiment: {
      prompt: 'Sweep Spot Price across strikes in the Chapter Diagram Lab above, then inspect live NSE V3 NIFTY Open Interest & PCR in Options Lab.',
      targetSection: 'options-lab',
      targetLabel: 'Open Live NSE Option Chain',
    },
    realWorldUseCases: [
      'Identifying major Call OI walls (resistance) and Put OI walls (support) before trading index breakouts.',
      'Checking whether an option premium is inflated with Time Value ahead of an event before buying OTM strikes.',
    ],
    assignment:
      'Open Options Lab for NIFTY, locate the ATM strike, note the live PCR and Max Pain level, and calculate Intrinsic vs Time Value for the nearest ITM Call.',
    summary:
      'Options separate directional upside from downside liability — always split premium into Intrinsic vs Time Value and read Option Chain OI walls from the seller’s perspective.',
  },

  'ch11-options-strategies': {
    trackId: 'options',
    difficulty: 'Intermediate',
    prerequisites: ['t4-option-chain-oi-pcr'],
    recommendedNextId: 't4-credit-spreads-bull-put-bear-call',
    relatedCrossLinks: ['t4-iron-condor-butterfly', 't4-straddle-strangle-volatility'],
    learningObjectives: [
      'Construct and compare directional Debit Spreads (Bull Call, Bear Put) against naked option buying.',
      'Calculate exact Max Profit, Max Loss, and Breakeven price points for multi-leg option strategies.',
      'Choose defined-risk spreads over naked option buying/selling based on directional bias and IV regime.',
    ],
    formulaExplanation:
      'Bull Call Spread: Max Loss = Net Debit; Max Profit = Strike Width − Net Debit; Breakeven = Long Strike + Net Debit. Iron Condor Max Loss = Wing Width − Net Credit.',
    numericalExample: [
      'Simulated NIFTY Bull Call Spread (Lot = 75): Buy 25,900 CE @ ₹150, Sell 26,100 CE @ ₹65 → Net Debit = ₹85 (₹6,375/lot max risk).',
      'Strike Width = 200 pts → Max Profit = (200 − 85) × 75 = ₹8,625 (1.35:1 R:R).',
      'Breakeven = 25,900 + 85 = 25,985 — significantly lower than the 26,050 breakeven of buying the 25,900 CE naked.',
    ],
    historicalProof: {
      instrument: 'NSE NIFTY Index Option Multi-Leg Payoff Mechanics',
      exchange: 'NSE',
      symbol: 'NIFTY (Lot Size 75)',
      historicalDate: 'SEBI Revised Index Lot Size Framework (Nov 2024)',
      dataSource: 'NSE India F&O Contract Specifications',
      dataStatus: 'HISTORICAL',
      summary:
        'Effective November 2024, SEBI revised standard NIFTY 50 derivative lot sizes from 25 to 75 units to align minimum contract notional values (~₹15–20L) with institutional risk standards.',
    },
    practicalExperiment: {
      prompt: 'Switch across all 5 strategies (Long Call, Long Put, Bull Call Spread, Iron Condor, Short Straddle) in the Chapter Diagram Lab and drag the T+0 Days Left slider to watch Theta reshape the payoff curve.',
      targetSection: 'options-lab',
      targetLabel: 'Build Custom Strategy in Options Lab',
    },
    realWorldUseCases: [
      'Deploying Bull Call / Bear Put Debit Spreads when IV is moderate and directional conviction is clear.',
      'Using Iron Condors after pre-event IV spikes to harvest range-bound Theta with strictly capped tail risk.',
    ],
    assignment:
      'In the Chapter Diagram Lab above, compare a Short Straddle against an Iron Condor at ±600 pts spot moves and note how protective wings eliminate unlimited tail loss.',
    summary:
      'Multi-leg spreads let you engineer exact risk, reward, and breakeven geometry instead of gambling on naked single-leg options.',
  },

  'ch12-option-greeks-math': {
    trackId: 'options',
    difficulty: 'Advanced',
    prerequisites: ['t4-iron-condor-butterfly'],
    recommendedNextId: 't4-iv-crush-events',
    relatedCrossLinks: ['ch13-quant-statistics'],
    learningObjectives: [
      'Measure sensitivity of option prices using Delta (direction), Gamma (curvature), Theta (time decay), Vega (Implied Volatility), and Rho.',
      'Understand the Black-Scholes-Merton pricing equation and non-linear √T Theta acceleration into expiry.',
      'Anticipate Implied Volatility (IV) Crush after RBI policy, Union Budget, and quarterly earnings.',
    ],
    formulaExplanation:
      'Black-Scholes Call: C = S·N(d₁) − K·e^(−rT)·N(d₂). ΔP ≈ Delta·ΔS + ½·Gamma·(ΔS)² + Theta·Δt + Vega·ΔIV.',
    numericalExample: [
      'Simulated ATM Call (Delta 0.50, Gamma 0.002, Theta −₹14/day, Vega ₹12 per 1% IV): Spot rises +40 pts, 1 day passes, IV drops −3% after earnings.',
      'Delta+Gamma gain = 0.50(40) + 0.5(0.002)(1600) = +₹21.60. Theta cost = −₹14.00. IV Crush loss = −3 × ₹12 = −₹36.00.',
      'Net Option P&L = +21.60 − 14.00 − 36.00 = −₹28.40 — proving an option buyer can lose money even after predicting direction right if IV collapses!',
    ],
    historicalProof: {
      instrument: 'India VIX & Post-Event Implied Volatility Crush',
      exchange: 'NSE',
      symbol: 'INDIA VIX / NIFTY Options',
      historicalDate: 'June 4, 2024 (Indian General Election Result Session)',
      dataSource: 'NSE India Historical India VIX Data',
      dataStatus: 'HISTORICAL',
      summary:
        'India VIX surged above 26–31 ahead of the June 2024 election result and compressed rapidly back toward 14–15 once outcome uncertainty cleared, causing massive Vega contraction across OTM options.',
    },
    practicalExperiment: {
      prompt: 'Run the animated 30-Day → Expiry Theta Melt Curve in Chapter Diagram Lab above and drag DTE and IV sliders to feel non-linear decay and Vega sensitivity.',
      targetSection: 'options-lab',
      targetLabel: 'Inspect Live Greeks in Options Lab',
    },
    realWorldUseCases: [
      'Avoiding naked long options right before quarterly results when IV Percentile > 80%.',
      'Using Delta-neutral adjustments when portfolio Net Delta drifts outside risk limits.',
    ],
    assignment:
      'In the Greeks Lab above, set DTE to 2 days vs 25 days at the same IV and record how much faster daily Theta erodes the ATM option near expiry.',
    summary:
      'Options are three-dimensional instruments moving simultaneously with Price (Delta/Gamma), Time (Theta), and Volatility (Vega) — mastering Greeks prevents IV-crush surprises.',
  },

  'ch21-options-hedging-margin': {
    trackId: 'options',
    difficulty: 'Professional',
    prerequisites: ['t4-iv-crush-events'],
    relatedCrossLinks: ['t1-clearing-settlement-microstructure', 'ch15-portfolio-construction'],
    learningObjectives: [
      'Structure Covered Call income overlays and Protective Put portfolio hedges.',
      'Navigate NSE SPAN + Exposure margins, hedge margin reduction, and SEBI Peak Margin execution order.',
      'Avoid mandatory physical delivery traps on single-stock options and expiry-day Gamma explosions.',
    ],
    formulaExplanation:
      'Protective Put Max Loss = (Stock Entry − Put Strike) + Put Premium. Beta-Hedge Lots = (Portfolio Value × Portfolio Beta) / (Index Spot × Lot Size).',
    numericalExample: [
      'Simulated ₹15,00,000 Indian equity portfolio (Beta = 1.10); NIFTY = 25,000, Lot = 75 → 1 NIFTY lot notional = ₹18,75,000.',
      'Target hedge notional = ₹15,00,000 × 1.10 = ₹16,50,000 ≈ 1 NIFTY Put lot.',
      'Buying 1 monthly 24,500 PE @ ₹160 costs ₹12,000 (0.8% insurance cost) to cushion a sharp market crash below 24,500.',
    ],
    historicalProof: {
      instrument: 'SEBI Hedged Margin & Physical F&O Settlement Rules',
      exchange: 'NSE/BSE',
      symbol: 'Single-Stock & Index F&O',
      historicalDate: 'Oct 2019 (Physical Settlement) · June 1, 2020 (Hedged Margin)',
      dataSource: 'SEBI Official Circulars & NSE Clearing (NCL)',
      dataStatus: 'HISTORICAL',
      summary:
        'SEBI mandated physical settlement across all single-stock F&O contracts by October 2019 and rolled out the upfront hedged SPAN margin benefit from June 1, 2020.',
    },
    practicalExperiment: {
      prompt: 'Simulate Naked vs Hedged SPAN margins, SEBI peak-margin leg execution order, and expiry pin-risk escalation in the Chapter Diagram Lab above.',
      targetSection: 'options-lab',
      targetLabel: 'Simulate Hedges in Options Lab',
    },
    realWorldUseCases: [
      'Buying protective OTM hedge legs first before selling short options to stay compliant with SEBI Peak Margin rules.',
      'Closing ITM single-stock options before E-2 to avoid 40–100% physical delivery margin escalation.',
    ],
    assignment:
      'Calculate in Personal Notes the exact number of NIFTY lots (Lot = 75) required to hedge a ₹30,00,000 equity portfolio with Beta 1.05 at NIFTY 25,000.',
    summary:
      'Smart option traders prioritize risk engineering — hedging portfolios with Protective Puts, executing protective wings first for SPAN relief, and respecting physical delivery & expiry Gamma.',
  },

  'ch07-chart-patterns': {
    trackId: 'other',
    difficulty: 'Beginner',
    prerequisites: [],
    recommendedNextId: 't5-futures-mtm-rollover',
    relatedCrossLinks: ['ch05-price-action-structure', 'ch06-candlestick-mastery'],
    learningObjectives: [
      'Identify classic Reversal (Head & Shoulders, Double Top/Bottom) and Continuation (Bull Flag, Triangles, Wedges, Cup & Handle) structures.',
      'Calculate measured-move price targets from pattern height and neckline breakouts.',
      'Combine volume contraction during consolidation with volume expansion on breakout.',
    ],
    formulaExplanation:
      'Measured Breakout Target = Neckline ± Pattern Height. Example (Double Bottom): Target = Neckline + (Neckline − Bottom Low).',
    numericalExample: [
      'Simulated Cup & Handle on Daily Chart: Cup rim resistance = ₹1,000, Cup bottom = ₹840 (Height = ₹160), Handle tightens between ₹965–₹1,000 on shrinking volume.',
      'Breakout closes at ₹1,008 on 2.2× average volume; Stop-Loss sits below Handle Low (₹960, Risk = ₹48).',
      'Measured Target = 1,000 + 160 = ₹1,160 (Reward = ₹152 → 3.16:1 Reward-to-Risk).',
    ],
    historicalProof: {
      instrument: 'Multi-Week Consolidation Breakouts on NSE Equities',
      exchange: 'NSE',
      symbol: 'Simulated Classical Pattern Geometry',
      historicalDate: 'Educational Swing Structure Lab',
      dataSource: 'Stock Market Studio Pattern Geometry Engine',
      dataStatus: 'SIMULATED',
      summary:
        'Classical chart patterns visualize institutional accumulation and distribution over weeks; volume drying up inside flags/handles followed by expansion on neckline clearance sharply improves breakout reliability.',
    },
    practicalExperiment: {
      prompt: 'Animate Head & Shoulders, Double Bottom, Bull Flag, and Ascending Triangle in Chapter Diagram Lab above, then inspect multi-month daily charts in Technical Analysis.',
      targetSection: 'technical',
      targetLabel: 'Scan Patterns in Technical Analysis',
    },
    realWorldUseCases: [
      'Entering positional breakouts from tight 4–8 week Cup & Handle or Ascending Triangle bases.',
      'Tightening trailing stops when a Head & Shoulders neckline breaks on heavy volume.',
    ],
    assignment:
      'Open Stock Screener, filter for high-ROE large/mid-caps near momentum highs, and inspect one chart in Technical Analysis for a clean horizontal neckline.',
    summary:
      'Chart patterns map crowd psychology shifting from equilibrium to trend; always demand neckline close confirmation, expanding volume, and defined invalidation stops.',
  },

  'ch22-swing-indicators-volume-profile': {
    trackId: 'other',
    difficulty: 'Intermediate',
    prerequisites: ['t5-futures-mtm-rollover'],
    recommendedNextId: 't5-bollinger-bands-squeeze',
    relatedCrossLinks: ['ch08-how-supertrend-works', 't3-moving-averages-sma-ema'],
    learningObjectives: [
      'Anchor Fibonacci Retracement (38.2%, 50%, 61.8%) and Extension (127.2%, 161.8%) levels to verified swing highs and lows.',
      'Avoid redundant indicator clutter by pairing Fibonacci structure with ATR stops and Volume Profile zones.',
      'Read Fibonacci Golden Zone pullbacks in trending Indian swing stocks.',
    ],
    formulaExplanation:
      'Fib Retracement (Uptrend) = High − Ratio × (High − Low) for Ratio ∈ {0.236, 0.382, 0.500, 0.618, 0.786}. Extension 1.618 = High + 0.618 × (High − Low).',
    numericalExample: [
      'Simulated Swing Rally from ₹1,000 to ₹1,200 (Impulse = ₹200); Daily ATR(14) = ₹18.',
      '38.2% Fib = ₹1,123.60; 50% Fib = ₹1,100.00; 61.8% Fib = ₹1,076.40.',
      'Entering a bounce off 38.2% Fib (₹1,125) with a 1.5× ATR stop (₹27 → SL ₹1,098) and prior-high/extension target ₹1,206 gives a crisp 3:1 R:R.',
    ],
    historicalProof: {
      instrument: 'Fibonacci Retracement & Confluence Swing Structure',
      exchange: 'NSE',
      symbol: 'NSE Cash & F&O Universe',
      historicalDate: 'Educational Swing Ratio Computation',
      dataSource: 'Stock Market Studio Technical Engine (21 Indicators)',
      dataStatus: 'SIMULATED',
      summary:
        'Use Stock Market Studio’s Fibonacci Lab above and Technical Analysis module to align Fibonacci Golden Zones (50%–61.8%) with horizontal support and Volume Profile nodes.',
    },
    practicalExperiment: {
      prompt: 'Adjust Swing Low and Swing High in the Fibonacci Lab above to inspect Golden Zone retracements and 1.272/1.618 targets, then open Technical Analysis.',
      targetSection: 'technical',
      targetLabel: 'Open 21-Indicator Chart Studio',
    },
    realWorldUseCases: [
      'Planning staged swing entries near the 38.2%–61.8% retracement zone instead of chasing extended vertical breakouts.',
      'Projecting 127.2% and 161.8% profit targets when a stock breaks into fresh all-time highs with no overhead resistance.',
    ],
    assignment:
      'In the Fibonacci Lab above, model a ₹850 to ₹1,150 swing impulse and note the exact 38.2%, 50%, 61.8% Golden Zone levels and 161.8% extension target.',
    summary:
      'Fibonacci levels do not predict the future magically — they mark high-probability pullback zones where institutional buyers and algorithmic stops cluster.',
  },

  'ch13-quant-statistics': {
    trackId: 'other',
    difficulty: 'Advanced',
    prerequisites: ['t5-volume-profile-poc'],
    recommendedNextId: 'ch14-algo-biases',
    relatedCrossLinks: ['t3-daily-loss-kill-switch', 'ch12-option-greeks-math'],
    learningObjectives: [
      'Calculate Mathematical Expectancy, Risk-of-Ruin, Annualized Volatility, Sharpe Ratio, and Sortino Ratio.',
      'Understand drawdown recovery asymmetry and Monte Carlo equity-curve dispersion.',
      'Apply fractional Kelly and fixed-fractional risk sizing frameworks.',
    ],
    formulaExplanation:
      'Expectancy (E) = (p · AvgWin) − ((1 − p) · AvgLoss). Sharpe = (R_p − R_f) / σ_p. Recovery Needed = Drawdown / (1 − Drawdown).',
    numericalExample: [
      'Simulated System: Win Rate p = 42%, Average Win = +2.4R, Average Loss = −1.0R.',
      'Expectancy = (0.42 × 2.4) − (0.58 × 1.0) = 1.008 − 0.580 = +0.428R per trade.',
      'Even with <50% win rate, 100 disciplined trades yield an expected +42.8R — but risking 10% per trade could still trigger a 50% drawdown during a normal 6-loss streak.',
    ],
    historicalProof: {
      instrument: 'Monte Carlo Trade-Sequence Dispersion Model',
      exchange: 'NSE',
      symbol: 'Quantitative Expectancy Lab',
      historicalDate: '30-Trade Stochastic Equity Simulator',
      dataSource: 'Stock Market Studio Quant Lab',
      dataStatus: 'SIMULATED',
      summary:
        'Resimulating identical win-rate and R:R parameters across randomized trade sequences proves how losing streaks occur naturally by probability — underscoring why 1–2% risk per trade prevents ruin.',
    },
    practicalExperiment: {
      prompt: 'Click "Resimulate 30 Trades" repeatedly in the Chapter Diagram Lab above while tuning Win Rate & Reward:Risk sliders to observe equity-curve variance.',
      targetSection: 'backtesting',
      targetLabel: 'Measure Sharpe & Drawdown',
    },
    realWorldUseCases: [
      'Rejecting high-win-rate strategies (85% wins, −10R tail losses) that carry negative mathematical expectancy.',
      'Sizing strategies to cap 95th-percentile Monte Carlo Max Drawdown under 15%.',
    ],
    assignment:
      'In the Chapter Diagram Lab above, test a 35% Win Rate with 3.0 R:R vs a 75% Win Rate with 0.4 R:R and verify which delivers positive expectancy.',
    summary:
      'Profitable trading is applied probability: positive expectancy plus conservative risk sizing beats chasing 90% win rates every time.',
  },

  'ch14-algo-biases': {
    trackId: 'other',
    difficulty: 'Professional',
    prerequisites: ['ch13-quant-statistics'],
    recommendedNextId: 'ch16-quant-finance-systems',
    learningObjectives: [
      'Design rule-based algorithmic trading pipelines from signal generation to order execution.',
      'Prevent Look-Ahead Bias, Survivorship Bias, Overfitting (curve-fitting), and unrealistic zero-cost assumptions.',
      'Validate trading strategies using Out-of-Sample (OOS) splits and Walk-Forward Analysis.',
    ],
    formulaExplanation:
      'Walk-Forward Efficiency (WFE) = Out-of-Sample Annualized Return / In-Sample Annualized Return. Robust systems retain WFE > 0.50 with realistic slippage & statutory charges included.',
    numericalExample: [
      'Simulated Curve-Fit Trap: Optimizing EMA lengths (1..100) on 2021–2023 finds EMA(17, 43) returns +38%/yr in-sample.',
      'When evaluated Out-of-Sample on 2024 with 0.15% round-trip slippage + STT, return drops to −4%/yr (WFE < 0).',
      'A simple unoptimized EMA(20, 50) returning +16% in-sample and +11% OOS (WFE 0.69) is vastly superior in live markets.',
    ],
    historicalProof: {
      instrument: 'SEBI Algorithmic Trading & API Regulation Framework',
      exchange: 'NSE/BSE',
      symbol: 'Retail & Institutional Algo APIs',
      historicalDate: 'SEBI Retail Algo Circular (Feb 2025 Framework)',
      dataSource: 'SEBI & NSE Exchange Circulars',
      dataStatus: 'HISTORICAL',
      summary:
        'SEBI requires retail algorithmic API orders in India to carry exchange-registered Algo IDs, static IP controls, and broker pre-trade risk checks to ensure market integrity.',
    },
    practicalExperiment: {
      prompt: 'Run Backtesting Studio on two different NSE stocks with identical strategy parameters to test cross-instrument robustness instead of single-stock curve fitting.',
      targetSection: 'backtesting',
      targetLabel: 'Run Strategy Backtest',
    },
    realWorldUseCases: [
      'Always executing signals on the NEXT bar’s Open (never the same bar’s Close used to compute the indicator) to eliminate look-ahead bias.',
      'Including real Indian brokerage, STT, GST, and slippage in every backtest.',
    ],
    assignment:
      'Open Backtesting Studio, run the same Moving Average or Supertrend rule on both RELIANCE and TCS, and compare whether the edge generalizes across both stocks.',
    summary:
      'A backtest is a hypothesis test, not a profit guarantee — ruthlessly eliminate look-ahead bias, include Indian transaction costs, and trust only out-of-sample stability.',
  },

  'ch16-quant-finance-systems': {
    trackId: 'other',
    difficulty: 'Professional',
    prerequisites: ['ch14-algo-biases'],
    recommendedNextId: 'ch17-fintech-system-architecture',
    learningObjectives: [
      'Compute log returns, rolling volatility, and vectorized pandas/NumPy technical indicators cleanly.',
      'Apply time-series cross-validation (Purged K-Fold / Expanding Window) rather than random shuffling.',
      'Detect stationarity, autocorrelation, and feature leakage in quantitative financial pipelines.',
    ],
    formulaExplanation:
      'Log Return r_t = ln(P_t / P_{t-1}). Multi-period log returns sum cleanly: r_{1..n} = Σ r_t. Annualized Volatility = σ_daily × √252.',
    numericalExample: [
      'Simulated Stock moves ₹100 → ₹120 (+20% simple, +18.23% log) then ₹120 → ₹100 (−16.67% simple, −18.23% log).',
      'Simple returns sum to +3.33% even though you made ₹0; Log returns sum to +18.23% − 18.23% = 0.00% exactly.',
      'If daily return standard deviation σ_daily = 1.4%, Annualized Volatility = 1.4% × √252 ≈ 22.2%.',
    ],
    historicalProof: {
      instrument: '252 Indian Trading Days Volatility Convention',
      exchange: 'NSE',
      symbol: 'NIFTY 50 / Equity Time Series',
      historicalDate: 'Standard Quantitative Finance Convention',
      dataSource: 'NSE Trading Calendar (~248–252 sessions/yr)',
      dataStatus: 'HISTORICAL',
      summary:
        'Indian equity exchanges operate roughly 248–252 trading sessions annually, establishing √252 as the standard scaling constant from daily to annualized volatility and Sharpe ratios.',
    },
    practicalExperiment: {
      prompt: 'Explore live vectorized RSI & MACD series calculation inside the Chapter Diagram Lab above, then inspect multi-indicator math inside Design Lab.',
      targetSection: 'design-lab',
      targetLabel: 'Explore Indicator Math',
    },
    realWorldUseCases: [
      'Writing lag-shifted signal pipelines (`signal.shift(1) * returns`) in Python/Pandas to guarantee zero look-ahead leakage.',
      'Comparing annualized volatility across NIFTY stocks before setting volatility-targeted position weights.',
    ],
    assignment:
      'In Personal Notes, write down why random 80/20 train-test splitting fails on financial price series and how expanding-window walk-forward validation fixes it.',
    summary:
      'Quantitative engineering relies on log-return math, strict causal shifting, and time-ordered validation so models reflect what was genuinely knowable before each trade.',
  },

  'ch17-fintech-system-architecture': {
    trackId: 'other',
    difficulty: 'Professional',
    prerequisites: ['ch16-quant-finance-systems'],
    recommendedNextId: 'ch23-psychology-indian-taxation',
    learningObjectives: [
      'Trace modern FinTech trading architecture: Exchange Market Data Feed → Ingestion Adapters → Time-Series Store → OMS Pre-Trade Risk Engine → Execution.',
      'Understand Price-Time Priority order matching engines, rate limits, and data provenance labels (LIVE, DELAYED, HISTORICAL, SIMULATED).',
      'Apply API security best practices: server-side secret isolation, input validation, and graceful upstream fallback.',
    ],
    formulaExplanation:
      'End-to-End Tick Latency = Network RTT + Deserialization + Risk Check + Matching Engine Queue. Availability SLA = Uptime / (Uptime + Downtime).',
    numericalExample: [
      'Simulated Pre-Trade OMS Risk Gate: Account Balance = ₹1,00,000, Max Order Value = 25% (₹25,000), Fat-Finger Price Band = ±3% of LTP (₹1,336).',
      'Incoming order: Buy 500 sh @ ₹1,420 (₹7,10,000, +6.3% above LTP) → Rejected in <1ms on BOTH Buying Power and Fat-Finger checks before hitting NSE.',
    ],
    historicalProof: {
      instrument: 'NSE-BSE MCP & Official NSE HTTP MCP Data Connectors',
      exchange: 'NSE/BSE',
      symbol: 'cm-market / nse-bhavcopy / nse-bse-mcp',
      historicalDate: 'Live Architecture Running in Stock Market Studio',
      dataSource: 'Stock Market Studio Live MCP Server Bridge',
      dataStatus: 'DELAYED',
      summary:
        'Stock Market Studio connects live to official NSE HTTP MCP endpoints (`cm-market`, `nse-bhavcopy`) and `nse-bse-mcp` with strict read-only tool whitelisting, timeouts, and transparent timestamp/provenance tagging.',
    },
    practicalExperiment: {
      prompt: 'Step through the 6-stage FinTech data pipeline in Chapter Diagram Lab above, then inspect live connected NSE/BSE MCP tools in Live Market.',
      targetSection: 'live-market',
      targetLabel: 'Inspect Live MCP Connectors',
    },
    realWorldUseCases: [
      'Building resilient FinTech dashboards that never silently fabricate prices when an upstream exchange API throttles.',
      'Designing idempotent order APIs with server-side validation and memory-safe session auth.',
    ],
    assignment:
      'Open Live Market → MCP Connectors panel, verify the connected status of `nse-bse-mcp`, `nse-bhavcopy`, and `cm-market`, and test one read-only quote tool.',
    summary:
      'Institutional FinTech systems succeed on integrity: transparent data provenance, deterministic pre-trade risk gates, strict API security, and zero silent fabrication.',
  },

  'ch23-psychology-indian-taxation': {
    trackId: 'other',
    difficulty: 'Advanced',
    prerequisites: ['ch17-fintech-system-architecture'],
    recommendedNextId: 't5-indian-capital-gains-tax',
    relatedCrossLinks: ['t3-daily-loss-kill-switch', 't2-portfolio-monitoring-sell-discipline'],
    learningObjectives: [
      'Diagnose and neutralize Loss Aversion, Disposition Effect, FOMO, Confirmation Bias, and Revenge Trading.',
      'Design objective pre-trade checklists and hard daily loss rules that prevent emotional override during drawdowns.',
      'Track behavioral drift separately from strategy edge using a structured Indian trade journal.',
    ],
    formulaExplanation:
      'Behavioral Drag = Actual Realized Expectancy − Systematic Rule Expectancy. Prospect Theory asymmetry: Pain(−₹1,000) ≈ 2.25 × Pleasure(+₹1,000).',
    numericalExample: [
      'Simulated Behavioral Audit across 20 trades: Rulebook expectancy = +0.45R/trade (+9.0R total).',
      'Cutting 4 winners early at +1.0R instead of +2.2R costs −4.8R; holding 2 losers past stop to −2.5R costs −3.0R.',
      'Actual realized result drops from +9.0R to +1.2R purely due to Disposition Effect and Loss Aversion — even though the strategy had positive edge.',
    ],
    historicalProof: {
      instrument: 'SEBI Individual F&O Trader Behavioral Study',
      exchange: 'SEBI / CBDT',
      symbol: 'Individual F&O Accounts',
      historicalDate: 'Sept 23, 2024 (SEBI Research Report FY22–FY24)',
      dataSource: 'SEBI Department of Economic & Policy Analysis',
      dataStatus: 'HISTORICAL',
      summary:
        'SEBI’s Sept 2024 empirical study covering >1.1 crore individual F&O traders over FY22–FY24 found >91% lost money net of costs, with over-trading and chasing losses compounding drawdowns.',
    },
    practicalExperiment: {
      prompt: 'Simulate loss-streak psychology in the Chapter Diagram Lab Monte Carlo curve above, then log an emotional reflection inside Practice → Trade Journal.',
      targetSection: 'practice',
      targetLabel: 'Open Trade Journal in Practice',
    },
    realWorldUseCases: [
      'Enforcing a mandatory 24-hour cool-off after two consecutive rule violations or a −2R daily stop.',
      'Separating "good process / losing outcome" from "bad process / lucky win" in weekly journal reviews.',
    ],
    assignment:
      'Write a 3-rule Personal Trading Psychology Constitution in your Personal Notes: (1) Max risk per trade, (2) Daily loss stop trigger, and (3) Mandatory pre-entry checklist.',
    summary:
      'Long-term market mastery ends where it begins — recognizing cognitive biases before they hijack execution and enforcing hard mechanical risk rules.',
  },
  ...GRANULAR_LESSON_ENRICHMENT,
};

export function getLessonEnrichment(lessonId: string): LessonRichMetadata {
  return (
    LESSON_ENRICHMENT_MAP[lessonId] ?? {
      trackId: 'other',
      difficulty: 'Intermediate',
      prerequisites: [],
      learningObjectives: ['Master the core concepts, formulas, and practical application of this chapter.'],
      formulaExplanation: 'Refer to the step-by-step mathematical working inside each stage above.',
      numericalExample: ['Work through the interactive parameters in the live simulation above to observe exact numerical outputs.'],
      historicalProof: {
        instrument: 'NSE/BSE Educational Reference',
        exchange: 'NSE/BSE',
        symbol: 'NIFTY 50',
        historicalDate: 'Educational Reference',
        dataSource: 'Stock Market Studio Curriculum',
        dataStatus: 'SIMULATED',
        summary: 'Simulated interactive model calibrated to standard Indian equity and derivatives market conventions.',
      },
      practicalExperiment: {
        prompt: 'Adjust the live sliders in the interactive visualization stage above and record your findings.',
        targetSection: 'practice',
        targetLabel: 'Open Practice Studio',
      },
      realWorldUseCases: ['Applying structured analysis before placing virtual or live trades.'],
      assignment: 'Complete all steps and score at least 2/3 on the Knowledge Check Quiz.',
      summary: 'Review the interactive simulation and personal takeaways before advancing to the next chapter.',
    }
  );
}

export const EXTRA_QUIZ_QUESTIONS: Record<
  string,
  Array<{ question: string; options: string[]; correctIndex: number; explanation: string }>
> = {
  'ch05-price-action-structure': [
    {
      question: 'What defines a textbook bullish uptrend in market structure analysis?',
      options: [
        'Lower Highs and Lower Lows',
        'Higher Highs and Higher Lows (HH–HL)',
        'Horizontal price candles with zero volume',
        'A single green 1-minute candle',
      ],
      correctIndex: 1,
      explanation: 'A sequence of Higher Highs and Higher Lows proves buyers step in at progressively higher support levels.',
    },
    {
      question: 'What distinguishes a valid breakout from a false breakout trap?',
      options: [
        'Entering before the candle closes on low volume',
        'A decisive candle close beyond the resistance level backed by expanding volume (≥1.5× average)',
        'Ignoring the prior timeframe trend',
        'Trading during the last 2 minutes of Friday expiry',
      ],
      correctIndex: 1,
      explanation: 'Strong closing conviction accompanied by institutional volume sharply lowers false-breakout whipsaw risk.',
    },
  ],
  'ch06-candlestick-mastery': [
    {
      question: 'Which two geometric rules validate a textbook Bullish Hammer candlestick?',
      options: [
        'Long upper shadow after an uptrend',
        'Lower shadow at least 2× the real body, tiny upper shadow, appearing after a prior downtrend',
        'Zero wicks and equal Open/Close after a rally',
        'Red body larger than both shadows combined',
      ],
      correctIndex: 1,
      explanation: 'A valid Hammer requires prior bearish context plus a ≥2× lower demand shadow and minimal upper wick, ideally confirmed by the next candle.',
    },
    {
      question: 'Why does the exact same Hammer shape become a bearish "Hanging Man" after an extended uptrend?',
      options: [
        'Because candlesticks only work on BSE',
        'Because location and prior trend context determine whether intraday dipping reveals new demand or emerging overhead selling',
        'Because green candles are always bearish',
        'Because volume disappears at market tops',
      ],
      correctIndex: 1,
      explanation: 'Context is king: after a steep rally, a deep intraday drop warns that sellers are testing the bid and could break support on the next bar.',
    },
  ],
  'ch07-chart-patterns': [
    {
      question: 'How is the classical measured-move target calculated after a Head & Shoulders neckline breakdown?',
      options: [
        'Double the current stock price',
        'Subtract the vertical distance (Head − Neckline) from the neckline breakdown point',
        'Add the ATR to the left shoulder',
        'Use the 52-week high',
      ],
      correctIndex: 1,
      explanation: 'Classical pattern targets project the vertical height of the distribution structure downward from the broken neckline.',
    },
    {
      question: 'What volume signature ideally accompanies the "Flag" consolidation inside a Bull Flag continuation setup?',
      options: [
        'Explosive panic volume on every red candle',
        'Contracting volume during the tight pullback followed by volume expansion on the breakout',
        'Zero traded volume for 5 days',
        'Random volume spikes only at 3:29 PM',
      ],
      correctIndex: 1,
      explanation: 'Drying volume during the flag confirms orderly profit-taking rather than heavy institutional distribution.',
    },
  ],
  'ch09-intraday-vwap-risk': [
    {
      question: 'You have ₹1,00,000 capital and risk 1% (₹1,000) per trade. Entry is ₹500 and Stop-Loss is ₹495. What is your exact position size?',
      options: ['50 shares', '200 shares', '500 shares', '1,000 shares'],
      correctIndex: 1,
      explanation: 'Position Size = Risk Rupees (₹1,000) / Risk per Share (₹5) = 200 shares.',
    },
    {
      question: 'Why do institutional intraday desks monitor VWAP closely?',
      options: [
        'Because VWAP ignores trading volume',
        'Because VWAP reflects the volume-weighted average price paid across the session, serving as an execution benchmark and dynamic support/resistance',
        'Because SEBI fixes VWAP before market open',
        'Because VWAP only updates once a week',
      ],
      correctIndex: 1,
      explanation: 'VWAP anchors intraday fair value weighted by actual transacted volume.',
    },
  ],
  'ch10-derivatives-core': [
    {
      question: 'If NIFTY Spot is 25,920 and the 25,900 CE trades at ₹140, what are its Intrinsic Value and Time Value?',
      options: [
        'Intrinsic ₹140, Time Value ₹0',
        'Intrinsic ₹20, Time Value ₹120',
        'Intrinsic ₹0, Time Value ₹140',
        'Intrinsic ₹920, Time Value ₹20',
      ],
      correctIndex: 1,
      explanation: 'Call Intrinsic = max(0, 25,920 − 25,900) = ₹20; the remaining ₹120 is Time/Extrinsic Value.',
    },
    {
      question: 'What does a heavy concentration of Call Open Interest (OI) at the 26,200 strike typically signal?',
      options: [
        'Guaranteed rally to 27,000',
        'Significant institutional Call writing creating a potential overhead resistance zone near 26,200',
        'Zero liquidity in NIFTY options',
        'Automatic dividend payout',
      ],
      correctIndex: 1,
      explanation: 'Large option writers defend high-OI Call strikes as resistance zones unless forced into short-covering.',
    },
  ],
  'ch11-options-strategies': [
    {
      question: 'Why does an Iron Condor carry far lower tail risk than a Short Straddle or Short Strangle?',
      options: [
        'It uses no margin at all',
        'It buys further-OTM protective Call and Put wings that cap maximum loss on both sides',
        'It expires in 10 years',
        'It ignores Implied Volatility',
      ],
      correctIndex: 1,
      explanation: 'The long outer Call and Put wings transform unlimited gap risk into a contractually defined maximum loss.',
    },
    {
      question: 'In a Bull Call Spread (Buy 25,900 CE @ ₹150, Sell 26,100 CE @ ₹65), what is the exact expiry breakeven?',
      options: ['25,900', '25,985', '26,050', '26,100'],
      correctIndex: 1,
      explanation: 'Net Debit = ₹150 − ₹65 = ₹85; Breakeven = Long Call Strike (25,900) + Net Debit (85) = 25,985.',
    },
  ],
  'ch12-option-greeks-math': [
    {
      question: 'Which Option Greek measures the rate of loss in option value purely from one calendar day passing?',
      options: ['Delta', 'Gamma', 'Theta', 'Vega'],
      correctIndex: 2,
      explanation: 'Theta quantifies daily time decay, which accelerates non-linearly for ATM options during the final days before expiry.',
    },
    {
      question: 'Why can an option buyer lose money after a major earnings or election result even if the stock moves slightly in their predicted direction?',
      options: [
        'Because Delta turns to zero permanently',
        'Because Implied Volatility (IV) Crush causes Vega loss that outweighs small directional Delta gains',
        'Because exchanges cancel profits on event days',
        'Because Gamma becomes negative for long options',
      ],
      correctIndex: 1,
      explanation: 'Once event uncertainty resolves, inflated IV collapses sharply, draining extrinsic premium via Vega.',
    },
  ],
  'ch13-quant-statistics': [
    {
      question: 'If a trading account suffers a 50% drawdown, what percentage gain is required just to return to breakeven?',
      options: ['50%', '75%', '100%', '150%'],
      correctIndex: 2,
      explanation: 'Recovery Required = Drawdown / (1 − Drawdown) = 0.50 / 0.50 = 100% (doubling remaining capital).',
    },
    {
      question: 'Can a trading system with a 40% win rate still be consistently profitable?',
      options: [
        'No — every profitable system needs >60% win rate',
        'Yes — if Average Win is sufficiently larger than Average Loss (e.g. 2.5R avg win yields +0.40R expectancy)',
        'Only if you never use a stop-loss',
        'Only in zero-volatility markets',
      ],
      correctIndex: 1,
      explanation: 'Expectancy = (0.40 × 2.5R) − (0.60 × 1.0R) = +0.40R per trade despite losing 60% of trades.',
    },
  ],
  'ch14-algo-biases': [
    {
      question: 'What causes "Look-Ahead Bias" in a historical trading backtest?',
      options: [
        'Including Indian STT and brokerage fees',
        'Accidentally using future bar data (such as the closing price of bar t) to execute an entry at bar t’s open or close before that data existed',
        'Testing on out-of-sample data',
        'Using simple moving averages',
      ],
      correctIndex: 1,
      explanation: 'Any signal calculated from Bar t’s Close must execute no earlier than Bar t+1’s Open to prevent look-ahead leakage.',
    },
    {
      question: 'Why does Walk-Forward Analysis beat optimizing parameters across 100% of historical data?',
      options: [
        'It guarantees 100% future returns',
        'It tests whether rules discovered in-sample actually survive unseen out-of-sample market regimes',
        'It removes all losing trades automatically',
        'It runs faster without price data',
      ],
      correctIndex: 1,
      explanation: 'Walk-Forward testing exposes curve-fitted parameters before real money is risked.',
    },
  ],
  'ch15-portfolio-construction': [
    {
      question: 'What is the primary mechanical benefit of systematic portfolio rebalancing (e.g., maintaining 60% Equity / 30% Debt / 10% Gold)?',
      options: [
        'Maximizing brokerage commissions',
        'Automatically trimming assets after sharp rallies and adding to undervalued assets during drawdowns without emotional timing',
        'Eliminating all equity risk forever',
        'Concentrating 100% into last year’s top winner',
      ],
      correctIndex: 1,
      explanation: 'Threshold or annual rebalancing enforces disciplined buy-low, sell-high risk budgeting across market cycles.',
    },
    {
      question: 'Why does combining low-correlation assets (like Indian Equities + Debt/Gold) improve portfolio Sharpe ratio?',
      options: [
        'Because correlations always equal +1.0',
        'Because off-setting return paths reduce portfolio volatility and max drawdown more than they reduce expected return',
        'Because Gold pays 15% monthly dividends',
        'Because Debt cannot be traded',
      ],
      correctIndex: 1,
      explanation: 'Portfolio variance falls significantly when cross-asset correlation ρ is low or negative during equity stress.',
    },
  ],
};


import type { SeekhoChapter, SeekhoLesson } from './seekhoCurriculum.ts';
import type { LessonRichMetadata } from './seekhoEnrichment.ts';

// Additional granular lessons appended to existing chapters so mega-chapters become
// focused, single-concept lessons WITHOUT breaking any existing lesson IDs or saved progress!
export const CHAPTER_ADDITIONAL_LESSONS: Record<number, SeekhoLesson[]> = {
  // Ch 02 (Track 1): Split out SL-M vs SL-L Order Execution
  2: [
    {
      id: 't1-slm-vs-sll-orders',
      chapterNumber: 2,
      title: 'Stop-Loss Execution: SL-M vs SL-L Buffer Mechanics',
      durationMin: 10,
      topics: ['SL-M Order', 'SL-L Order', 'Trigger vs Limit Buffer', 'Freak Trade Protection', 'NSE Options SL-M Ban'],
      visualType: 'slm_vs_sll',
      advantages: [
        'SL-L protects against freak-trade slippage by capping the worst execution price you will accept.',
        'SL-M guarantees rapid exit in liquid cash equities when price momentum accelerates downward.',
      ],
      disadvantages: [
        'If price gaps straight past your SL-L limit price, the order remains unfilled and downside loss stays open.',
        'SL-M in thinly traded stocks can sweep deep into the order book during sudden volatility.',
      ],
      commonMistakes: [
        'Setting SL-L Trigger Price and Limit Price identically (zero buffer), causing routine skips in fast markets.',
        'Trying to place SL-M orders on NSE options where SEBI/NSE discontinued SL-M in September 2021.',
      ],
      steps: [
        {
          title: 'Trigger Price vs Limit Price Mechanics',
          subtitle: 'How exchange-resting conditional orders wake up',
          concept:
            'A Stop-Loss order stays dormant on the NSE/BSE order server until the Last Traded Price (LTP) touches your Trigger Price. An SL-M then fires a Market Order for immediate fill, whereas an SL-L fires a Limit Order restricted to your Limit Price or better.',
          indianAnalogy:
            'Think of SL-M as telling a taxi driver "leave immediately at whatever meter fare is running once it rains," whereas SL-L says "leave once it rains, but only if the fare is under ₹300."',
          internalWorking:
            'For a Long exit: Limit Price ≤ Trigger Price < Current LTP. Recommended buffer in liquid large-caps is 0.25%–0.50% below Trigger so normal ticks fill reliably without exposing you to a 10% freak spike.',
          realWorldApplication:
            'In NIFTY/BANKNIFTY options, always use SL-L with a 3%–5% buffer between Trigger and Limit to balance fill certainty against freak-trade protection.',
          historicalExample:
            'NSE discontinued Stop-Loss Market (SL-M) orders in the Equity Derivatives (Options) segment effective September 27, 2021 after multiple intraday freak-trade spikes.',
          deepDive:
            'For short positions (Buy-to-Cover Stop-Loss), reverse the ordering: Current LTP < Trigger Price ≤ Limit Price.',
          visualStage: 0,
        },
        {
          title: 'Gap-Down & Circuit-Freeze Risk on Stop-Losses',
          subtitle: 'Why no stop-loss can execute without a counterparty',
          concept:
            'If bad overnight news causes a stock to gap open 4% below your Trigger, SL-M fills near the opening print (absorbing gap slippage), whereas a tight SL-L stays open as an unexecuted passive sell above market.',
          indianAnalogy:
            'An emergency brake slows a moving car on asphalt, but if the road disappears overnight into a gap, neither SL-M nor SL-L can sell at yesterday’s vanished price.',
          internalWorking:
            'Gap Slippage = (Trigger − Actual Fill) × Qty. Always size overnight positions so even a 5% adverse gap remains survivable.',
          realWorldApplication:
            'Test different Trigger, Limit, and Gap Drop levels in the SL-M vs SL-L simulator above to witness exactly when SL-L skips execution.',
          historicalExample:
            'SEBI & NSE introduced Market Price Protection (MPP) limits to prevent runaway market orders from executing far outside reference price bands.',
          deepDive:
            'Good-Till-Triggered (GTT) orders let delivery investors arm standing SL-L orders valid up to 1 year on CDSL/NSDL holdings.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'When exiting a Long stock position using an SL-L sell order, how should Trigger and Limit prices relate?',
          options: [
            'Limit Price must be higher than Trigger Price',
            'Limit Price must be less than or equal to Trigger Price, leaving a small execution buffer',
            'Trigger Price must be above the current LTP',
            'Both must equal zero',
          ],
          correctIndex: 1,
          explanation: 'Setting Limit slightly below Trigger gives the sell order room to match against live bids once Trigger hits.',
        },
        {
          question: 'Why did NSE discontinue SL-M orders in the Options segment in September 2021?',
          options: [
            'To eliminate option expiry dates',
            'To protect traders from severe freak-trade slippage on illiquid strikes',
            'To raise brokerage charges',
            'Because options have no order book',
          ],
          correctIndex: 1,
          explanation: 'SL-M orders in thin option strikes occasionally swept empty order books at extreme prices; SL-L caps maximum adverse execution.',
        },
      ],
    },
  ],

  // Ch 18 (Track 1): Split out Statutory Charges & Breakeven Math
  18: [
    {
      id: 't1-brokerage-stt-charges',
      chapterNumber: 18,
      title: 'Indian Trading Charges: Brokerage, STT, GST, Stamp Duty & Breakeven',
      durationMin: 11,
      topics: ['Brokerage Caps', 'STT Schedule 2024', 'Stamp Duty', 'SEBI Turnover Fee', '18% GST', 'Breakeven Points'],
      visualType: 'charges_calculator',
      advantages: [
        'Knowing exact round-trip cost before clicking Buy prevents gross winning setups from closing net negative.',
        'Separating Equity Delivery (0.1% STT both sides) from Intraday (0.025% sell STT) aligns strategy to fee structure.',
      ],
      disadvantages: [
        'High-frequency scalping compounds statutory taxes rapidly regardless of ₹20 flat brokerage caps.',
      ],
      commonMistakes: [
        'Assuming ₹0 delivery brokerage means ₹0 total cost (ignoring 0.1% buy + 0.1% sell STT, stamp duty, and DP charges).',
        'Ignoring the October 2024 F&O STT hike (0.1% on option sell premium and 0.02% on futures sale).',
      ],
      steps: [
        {
          title: 'Anatomy of an Indian Contract Note',
          subtitle: 'Six distinct cost line items on NSE & BSE trades',
          concept:
            'Every executed Indian trade generates a daily SEBI-mandated Contract Note itemizing: Brokerage, Securities Transaction Tax (STT), Exchange Transaction Charges, SEBI Turnover Fee (₹10/crore), State Stamp Duty (buy-side only), and 18% GST applied strictly on Brokerage + Exchange + SEBI fees.',
          indianAnalogy:
            'Just like an airline ticket adds airport fees and GST on top of base fare, a zero-brokerage equity order still carries central STT, exchange charges, and stamp duty.',
          internalWorking:
            'Delivery STT = 0.1% (Buy & Sell); Intraday Equity STT = 0.025% (Sell only); Futures STT = 0.02% (Sell only); Options STT = 0.1% of Sell Premium (Oct 1, 2024 revision).',
          realWorldApplication:
            'Use the interactive Indian Charges Calculator above across Delivery, Intraday, Futures, and Options to read your exact Points-to-Breakeven.',
          historicalExample:
            'Finance (No. 2) Act 2024 revised F&O STT effective October 1, 2024: option sale STT rose from 0.0625% to 0.1%, and futures sale STT rose from 0.0125% to 0.02%.',
          deepDive:
            'When selling delivery shares from your Demat account, CDSL/NSDL & DP levy a flat Depository Participant (DP) charge (~₹13.50 + GST per ISIN per day) regardless of quantity.',
          visualStage: 0,
        },
        {
          title: 'Breakeven Arithmetic & Turnover Drag',
          subtitle: 'Why small targets fail even with high accuracy',
          concept:
            'Your true breakeven price is Buy Price + (Total Round-Trip Charges / Quantity). On a ₹1,00,000 intraday turnover, statutory costs plus ₹40 round-trip brokerage require roughly 0.08% price movement before your first rupee of real profit begins.',
          indianAnalogy:
            'Running a shop that pays ₹800 daily rent means your first ₹800 of margin merely pays the landlord—profit starts strictly above breakeven.',
          internalWorking:
            'Minimum Target Discipline: Target ≥ 4 × (Round-Trip Statutory Cost + Expected Bid-Ask Spread).',
          realWorldApplication:
            'Audit your monthly broker P&L tax statement: if Charges ÷ Gross Profit exceeds 20%, you are overtrading.',
          historicalExample:
            'SEBI’s September 2024 study of individual F&O traders highlighted that transaction costs (brokerage, STT, exchange fees, GST) added roughly 26%–28% on top of retail trading losses.',
          deepDive:
            'From October 1, 2024, SEBI mandated "true-to-label" uniform exchange transaction charges, ending volume-slab rebates to brokers.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'On which charges is 18% GST levied in Indian stock market transactions?',
          options: [
            'On the entire share purchase value',
            'On Brokerage + Exchange Transaction Charges + SEBI Turnover Fees (NOT on STT or Stamp Duty)',
            'Strictly on Stamp Duty',
            'Only on profitable trades',
          ],
          correctIndex: 1,
          explanation: 'GST applies to service charges (brokerage, exchange txn, SEBI fee) and never on statutory taxes like STT or Stamp Duty.',
        },
        {
          question: 'What is the STT rate on selling Equity Options in India effective October 1, 2024?',
          options: ['0.01%', '0.025%', '0.1% of sell-side option premium', '1.0% of contract strike'],
          correctIndex: 2,
          explanation: 'Union Budget 2024 increased options sale STT to 0.1% of the option premium effective October 1, 2024.',
        },
      ],
    },
  ],

  // Ch 04 (Track 2): Split Balance Sheet, Cash Flow, and Valuation Multiples into separate granular lessons!
  4: [
    {
      id: 't2-balance-sheet-solvency',
      chapterNumber: 4,
      title: 'Balance Sheet Analysis: Book Value, Debt-to-Equity & Interest Coverage',
      durationMin: 12,
      topics: ['Balance Sheet Equation', 'Book Value per Share', 'Debt-to-Equity', 'Interest Coverage Ratio', 'Working Capital'],
      visualType: 'ratio_interest_coverage',
      advantages: [
        'Exposes hidden debt traps and balance-sheet fragility long before profits collapse.',
        'Interest Coverage Ratio immediately quantifies how comfortably operating earnings pay annual debt interest.',
      ],
      disadvantages: [
        'Historical book value can understate brand/IP moats or overstate obsolete factory equipment.',
        'Standard Debt-to-Equity rules do not apply to Banks or NBFCs where borrowings are working raw material.',
      ],
      commonMistakes: [
        'Checking only Net Profit growth while ignoring surging short-term borrowings and pledged promoter shares.',
        'Rejecting high-quality Indian private banks because their Debt-to-Equity looks high.',
      ],
      steps: [
        {
          title: 'Assets = Liabilities + Shareholders’ Equity',
          subtitle: 'Reading the Ind-AS Schedule III Balance Sheet snapshot',
          concept:
            'While the Profit & Loss statement is a 12-month movie, the Balance Sheet is a photograph on March 31 showing everything the company owns (Assets) funded either by lenders (Liabilities) or owners (Equity/Net Worth).',
          indianAnalogy:
            'If you own a ₹1 Crore house with a ₹30 Lakh home loan, your Assets are ₹1 Cr, Liabilities are ₹30 L, and your Net Worth (Book Value / Equity) is ₹70 L.',
          internalWorking:
            'Book Value per Share = (Total Equity − Preference Capital) / Diluted Shares. Debt-to-Equity = Total Debt / Shareholders’ Equity.',
          realWorldApplication:
            'Favor non-financial companies with Debt-to-Equity < 0.5× and steady Reserve accumulation funded by internal accruals.',
          historicalExample:
            'Under SEBI LODR Regulations, Indian listed companies publish audited Ind-AS Balance Sheets every March 31 and semi-annually every September 30.',
          deepDive:
            'Inspect Contingent Liabilities in the Balance Sheet footnotes—off-balance-sheet tax disputes or corporate guarantees can hit equity unexpectedly.',
          visualStage: 0,
        },
        {
          title: 'Interest Coverage Ratio & Solvency Stress Testing',
          subtitle: 'Can operating profits easily survive an RBI rate-hike cycle?',
          concept:
            'Interest Coverage = EBIT / Annual Interest Expense. A ratio above 6×–8× signals fortress solvency; below 2.5× warns that one industry downturn or RBI rate hike could push the business into debt restructuring.',
          indianAnalogy:
            'If your monthly salary after basic expenses is ₹1,00,000 and your EMI is ₹10,000, your coverage is 10× (safe). If your EMI is ₹75,000 (1.33×), one medical emergency causes default.',
          internalWorking:
            'Interest Coverage = Operating Profit (EBIT) / Finance Costs. Pair with Net Debt / EBITDA (< 2.0× preferred for manufacturing/infra).',
          realWorldApplication:
            'Raise Total Debt and Interest Expense sliders in the Solvency Calculator above to see the exact threshold where Solvency drops to WATCH or STRESSED.',
          historicalExample:
            'India’s Insolvency & Bankruptcy Code (IBC, 2016) demonstrated how heavily leveraged steel and infrastructure firms with Interest Coverage < 1.5× wiped out equity holders during cyclical slowdowns.',
          deepDive:
            'Check whether Receivables and Inventory are growing faster than Revenue—bloated working capital drains cash even when the Balance Sheet looks large.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'A manufacturing company reports EBIT of ₹450 Cr and annual Interest Expense of ₹50 Cr. What is its Interest Coverage Ratio?',
          options: ['0.11×', '4.5×', '9.0×', '50×'],
          correctIndex: 2,
          explanation: 'Interest Coverage = EBIT / Interest = 450 / 50 = 9.0×, indicating strong debt-servicing comfort.',
        },
        {
          question: 'Why should you NOT apply a "Debt-to-Equity < 0.5" filter to Indian banks like HDFC Bank or SBI?',
          options: [
            'Banks do not publish Balance Sheets',
            'Customer deposits and borrowings are a bank’s raw inventory for lending—banks are evaluated by Capital Adequacy (CAR), CASA, GNPA/NNPA, and ROA instead',
            'Banks are prohibited from taking deposits',
            'SEBI bans Debt ratios on banks',
          ],
          correctIndex: 1,
          explanation: 'Financial lenders naturally operate at high leverage; asset quality (NNPA), NIM, ROA, and Capital Adequacy are the proper solvency metrics.',
        },
      ],
    },
    {
      id: 't2-cash-flow-statement',
      chapterNumber: 4,
      title: 'Cash Flow Statement: CFO, CFI, CFF & Free Cash Flow (FCF)',
      durationMin: 11,
      topics: ['Operating Cash Flow (CFO)', 'Investing Cash Flow (CFI)', 'Financing Cash Flow (CFF)', 'Free Cash Flow', 'CFO/PAT Conversion'],
      visualType: 'cash_flow_waterfall',
      advantages: [
        'Accounting profits can be dressed up with accruals, but bank-account Cash Flow from Operations is far harder to fake.',
        'Positive Free Cash Flow funds dividends, buybacks, and debt reduction without diluting shareholders.',
      ],
      disadvantages: [
        'High-growth businesses undergoing multi-year factory expansion legitimately show negative FCF during peak capex years.',
      ],
      commonMistakes: [
        'Ignoring persistently negative Operating Cash Flow because headline Net Profit grew 25%.',
        'Forgetting to subtract Maintenance Capex when estimating owner Free Cash Flow.',
      ],
      steps: [
        {
          title: 'The Three Pillars: CFO, CFI & CFF',
          subtitle: 'Following real rupees entering and leaving the corporate bank account',
          concept:
            'The Cash Flow Statement tracks actual cash across three buckets: Operating (CFO — cash collected from customers minus suppliers/taxes), Investing (CFI — factory capex, acquisitions, or selling assets), and Financing (CFF — debt raised/repaid, equity issued, dividends paid).',
          indianAnalogy:
            'In a family budget: CFO is monthly salary minus groceries/rent, CFI is buying a new laptop or scooter, and CFF is taking or repaying a bank loan.',
          internalWorking:
            'Free Cash Flow (FCF) = Cash Flow from Operations (CFO) − Capital Expenditure (Capex). Cash Conversion Ratio = Cumulative 3Y CFO / Cumulative 3Y PAT.',
          realWorldApplication:
            'Healthy compounders show strong positive CFO, negative CFI (reinvesting in growth), and negative CFF (paying dividends or retiring debt).',
          historicalExample:
            'Ind-AS 7 mandates every listed Indian corporation to reconcile Net Profit directly to Operating Cash Flow in its audited annual report.',
          deepDive:
            'If CFO/PAT stays below 0.65 for 3 consecutive years, check Trade Receivables days and Unbilled Revenue for aggressive revenue booking.',
          visualStage: 0,
        },
        {
          title: 'Free Cash Flow Yield & Reinvestment Quality',
          subtitle: 'Why cash-rich compounders command premium multiples',
          concept:
            'Free Cash Flow is the surplus cash genuinely available to owners after keeping the business competitive. FCF Yield = FCF / Market Cap lets you compare business cash generation directly against 7% Indian Government Bond yields.',
          indianAnalogy:
            'Two restaurants both report ₹20L profit, but Restaurant A needs ₹18L every year to replace broken ovens while Restaurant B needs only ₹2L—Restaurant B delivers 9× more spendable Free Cash Flow.',
          internalWorking:
            'FCF Yield (%) = (Free Cash Flow / Market Capitalization) × 100. High FCF + high ROCE creates self-funding compounding.',
          realWorldApplication:
            'Use the Earnings & Valuation lab above to compare how sustainable earnings growth compounds intrinsic value over 5 years.',
          historicalExample:
            'Capital-light Indian IT and FMCG franchises historically convert >85% of EBITDA into Operating Cash Flow, enabling steady buybacks and dividends.',
          deepDive:
            'Separate Maintenance Capex (keeping current revenue intact) from Growth Capex (building new plants) before judging negative FCF harshly.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'How is Free Cash Flow (FCF) calculated from the Cash Flow Statement?',
          options: [
            'Revenue minus Tax',
            'Cash Flow from Operations (CFO) minus Capital Expenditure (Capex)',
            'Total Debt plus Equity',
            'Dividends divided by Share Price',
          ],
          correctIndex: 1,
          explanation: 'FCF represents operating cash left over after funding capital expenditure required to maintain and expand the asset base.',
        },
        {
          question: 'Which 3-year cash-flow pattern is a red flag for earnings quality?',
          options: [
            'Rising PAT backed by rising CFO (CFO/PAT ~ 1.0)',
            'Rising PAT accompanied by deeply negative CFO and ballooning unpaid receivables',
            'Positive CFO with moderate capex outflow in CFI',
            'Negative CFF due to debt repayment and dividends',
          ],
          correctIndex: 1,
          explanation: 'Reported accounting profit that repeatedly fails to turn into operating cash signals working-capital stress or aggressive revenue recognition.',
        },
      ],
    },
    {
      id: 't2-valuation-multiples',
      chapterNumber: 4,
      title: 'Valuation Multiples & Profitability: P/E, P/B, PEG, ROE & ROCE',
      durationMin: 12,
      topics: ['P/E Multiple', 'Price-to-Book (P/B)', 'PEG Ratio', 'ROE vs ROCE', 'DuPont Analysis'],
      visualType: 'valuation_multiples_lab',
      advantages: [
        'Multiples provide fast cross-peer sanity checks before building full DCF models.',
        'ROCE cuts through leverage distortion to reveal true operating capital efficiency.',
      ],
      disadvantages: [
        'Cyclical stocks look deceptively "cheap" at low P/E right at peak cycle earnings (and "expensive" at cycle bottoms).',
      ],
      commonMistakes: [
        'Buying the lowest P/E stock blindly without checking whether ROE/ROCE is below India’s ~11–12% cost of equity.',
        'Confusing high ROE boosted by massive debt with genuine high-ROCE business quality.',
      ],
      steps: [
        {
          title: 'P/E, P/B & PEG — Pricing Growth Honestly',
          subtitle: 'Why a 30× P/E stock can be cheaper than a 15× P/E stock',
          concept:
            'P/E tells you how many years of current earnings you pay upfront. PEG divides P/E by expected EPS growth rate (%) to adjust for growth speed. Price-to-Book (P/B) anchors asset-heavy businesses and banks against net worth.',
          indianAnalogy:
            'Paying ₹30 Lakh for a shop growing profit 25%/yr (PEG 1.2) can beat paying ₹15 Lakh for a shrinking shop growing 3%/yr (PEG 5.0).',
          internalWorking:
            'P/E = Price / EPS; P/B = Price / BookValue; PEG = (P/E) / Expected 3Y EPS CAGR (%). PEG near 1.0–1.5 with high ROCE signals Quality at a Reasonable Price.',
          realWorldApplication:
            'Always compare a company’s P/E against both its 5-year historical median P/E and direct listed NSE sector peers.',
          historicalExample:
            'NIFTY 50 historically traded across an 18×–24× trailing P/E band over the past decade, expanding during low-rate cycles and compressing when global yields rose.',
          deepDive:
            'Use EV/EBITDA alongside P/E when comparing companies with different debt loads or depreciation policies.',
          visualStage: 0,
        },
        {
          title: 'ROE vs ROCE & DuPont Decomposition',
          subtitle: 'Separating genuine moats from debt-leveraged illusions',
          concept:
            'ROE measures return strictly on shareholders’ equity, whereas ROCE measures pre-tax operating return on ALL capital employed (Equity + Debt). If ROE is 22% but ROCE is 9%, debt leverage is artificially inflating ROE.',
          indianAnalogy:
            'If a trader earns 10% on ₹10L total money (₹8L borrowed at 7%, ₹2L own), their personal ROE looks high—but the underlying business return (ROCE) is mediocre.',
          internalWorking:
            'DuPont Identity: ROE = Net Profit Margin × Asset Turnover × Financial Leverage (Assets/Equity). True moats come from high Margins or high Asset Turnover, not extreme leverage.',
          realWorldApplication:
            'Use the Ratio Calculator above to raise Total Debt while keeping EBIT flat and watch how ROCE drops even if ROE appears unchanged.',
          historicalExample:
            'Indian consumer and IT leaders with negative working capital regularly sustain >25% ROCE across entire economic cycles.',
          deepDive:
            'Businesses earning ROCE > Cost of Capital (WACC) create compounding economic value with every reinvested rupee; businesses with ROCE < WACC destroy value as they grow.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'Why is ROCE generally more reliable than ROE alone when comparing two manufacturing companies?',
          options: [
            'ROCE ignores revenue completely',
            'ROCE evaluates operating profit against BOTH equity and debt capital, preventing high leverage from masking weak core efficiency',
            'ROCE is always higher than ROE',
            'ROE cannot be calculated for listed firms',
          ],
          correctIndex: 1,
          explanation: 'Heavy borrowing can inflate ROE artificially while ROCE reveals true unlevered return on total capital deployed.',
        },
        {
          question: 'Company A trades at P/E 24× with 20% sustainable EPS growth; Company B trades at P/E 18× with 6% EPS growth. Which has the lower PEG ratio?',
          options: ['Company A (PEG 1.2)', 'Company B (PEG 3.0)', 'Both are equal', 'Cannot be calculated'],
          correctIndex: 0,
          explanation: 'Company A PEG = 24/20 = 1.2 vs Company B PEG = 18/6 = 3.0.',
        },
      ],
    },
  ],

  // Ch 19 (Track 2): Split out Investing Styles, Annual Reports & IPO DRHP Red-Flag Audit
  19: [
    {
      id: 't2-ipo-drhp-evaluation',
      chapterNumber: 19,
      title: 'Investing Styles, Annual Reports & IPO DRHP/RHP Forensic Audit',
      durationMin: 13,
      topics: ['Value vs Growth vs Dividend', 'Annual Report Reading', 'DRHP vs RHP', 'Fresh Issue vs OFS', 'Governance Red Flags'],
      visualType: 'drhp_checklist',
      advantages: [
        'A repeatable 5-point DRHP checklist filters overpriced or promoter-exit IPOs before you lock UPI ASBA funds.',
        'Reading MD&A and footnotes in Annual Reports builds independent conviction during market corrections.',
      ],
      disadvantages: [
        'Thorough prospectus and annual-report research takes 1–2 hours per company—far slower than acting on social media tips.',
      ],
      commonMistakes: [
        'Bidding in IPOs purely on Grey Market Premium (GMP) or Day-3 QIB oversubscription without reading Objects of the Issue.',
        'Ignoring sudden auditor exits or large Related Party Transactions hidden in Note 35+ of the Annual Report.',
      ],
      steps: [
        {
          title: 'Matching Investing Style to Business Lifecycle',
          subtitle: 'Value, Growth, Quality (QARP), and Dividend frameworks',
          concept:
            'Value investors seek mispriced assets trading below intrinsic worth; Growth investors back high-ROCE reinvestors scaling into large addressable markets; Dividend investors harvest steady free-cash yields from mature franchises.',
          indianAnalogy:
            'Buying a newly approved metro-corridor plot is Growth; buying a distressed ready flat 30% under circle rate is Value; buying a leased corner shop for monthly rent is Dividend investing.',
          internalWorking:
            'Total Shareholder Return ≈ Dividend Yield + EPS Growth + Δ(P/E Multiple).',
          realWorldApplication:
            'Write down your explicit investment thesis (Value, Growth, or Dividend) before buying so you do not switch excuses after a 15% drawdown.',
          historicalExample:
            'SEBI ICDR Regulations require every Indian mainboard IPO issuer to disclose 3-year restated financials, peer valuation multiples, and risk factors publicly in its DRHP/RHP.',
          deepDive:
            'Check the "Basis for Issue Price" chapter inside every Indian RHP—it lists exact P/E, RoNW, and NAV comparisons against listed NSE peers.',
          visualStage: 0,
        },
        {
          title: '5-Point Forensic DRHP & Annual Report Checklist',
          subtitle: 'Fresh Issue vs OFS, Cash Conversion, Valuation, RPTs & Auditor Remarks',
          concept:
            'Before applying to any Indian IPO or buying a stock, audit five non-negotiable areas: Fresh Issue vs OFS split, 3-year CFO/PAT cash conversion, valuation vs listed peers, Related Party Transactions/contingent liabilities, and auditor continuity.',
          indianAnalogy:
            'Checking the DRHP before investing is like inspecting the land title deed, builder RERA registration, and pending court cases before paying a flat booking deposit.',
          internalWorking:
            'Use the interactive DRHP Red-Flag Audit Checklist above to score an IPO candidate out of 100 and reveal specific governance warnings for any failed pillar.',
          realWorldApplication:
            'Cross-check live Active and Upcoming NSE/BSE IPOs inside Stock Market Studio’s IPO Center using this exact 5-pillar checklist.',
          historicalExample:
            'Multiple high-hype 2021–2024 Indian IPOs with >80% OFS and negative operating cash flows traded 40%–65% below listing highs within 12 months once lock-ins expired.',
          deepDive:
            'Always check anchor-investor lock-in expiry dates (30 days for 50% of anchor shares, 90 days for remaining 50% under SEBI rules), which frequently create post-listing supply.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'Which chapter in an Indian IPO Red Herring Prospectus (RHP) compares the IPO’s P/E and RoNW against listed NSE peers?',
          options: ['Glossary of Terms', 'Basis for Issue Price', 'Cover Page Disclaimer', 'Banker Contact List'],
          correctIndex: 1,
          explanation: 'SEBI ICDR mandates the "Basis for Issue Price" section specifically to benchmark issue pricing against listed industry peers.',
        },
        {
          question: 'Why does a 100% Offer for Sale (OFS) IPO require extra valuation discipline?',
          options: [
            'Because OFS IPOs are illegal in India',
            'Because 100% of IPO proceeds go to selling promoters/early investors while ₹0 fresh growth capital enters the company',
            'Because OFS shares cannot be traded on NSE',
            'Because OFS eliminates all business risk',
          ],
          correctIndex: 1,
          explanation: 'Pure OFS issues transfer existing stakes to public investors; they can still be great businesses, but pricing must leave a clear Margin of Safety.',
        },
      ],
    },
  ],

  // Ch 15 (Track 2): Add Dedicated Long-Term Portfolio Monitoring & Sell Discipline Lesson
  15: [
    {
      id: 't2-portfolio-monitoring-sell-discipline',
      chapterNumber: 15,
      title: 'Long-Term Portfolio Monitoring, Quarterly Reviews & Sell Discipline',
      durationMin: 12,
      topics: ['Quarterly Earnings Review', 'Thesis Tracking', 'Position Weight Caps', 'When to Trim vs Exit', 'Tax-Aware Rebalancing'],
      visualType: 'portfolio_monitoring',
      advantages: [
        'Objective sell rules (Broken Thesis, ROCE collapse, Extreme Overvaluation) prevent emotional panic selling during routine dips.',
        'Quarterly review cadence stops compulsive daily ticker-watching.',
      ],
      disadvantages: [
        'Selling too early on minor 1-quarter margin blips can cut multi-year compounders prematurely.',
      ],
      commonMistakes: [
        'Watering the weeds and cutting the flowers—selling winners at +20% while averaging down into structurally broken businesses.',
        'Checking portfolio P&L ten times a day instead of reviewing quarterly results and annual reports.',
      ],
      steps: [
        {
          title: 'The Quarterly Earnings Scorecard',
          subtitle: 'Separating temporary market noise from permanent thesis decay',
          concept:
            'Long-term investing is not "buy and forget"—it is "buy and verify quarterly." Track 4 core health metrics every SEBI LODR results season: YoY Revenue & Operating Margin trend, ROCE vs quality floor, Cash Flow conversion, and Management execution against stated guidance.',
          indianAnalogy:
            'Monitoring a portfolio is like an annual health check-up—you check blood pressure and cholesterol (ROCE & cash flow) rather than panicking over daily 500-gram body-weight swings (daily stock ticks).',
          internalWorking:
            'Maintain a 1-page Investment Thesis Card per holding recording: (1) Why I own it, (2) Key KPIs to track, and (3) Exact Red-Line conditions that invalidate the thesis.',
          realWorldApplication:
            'Use the interactive Portfolio Monitoring & Sell-Discipline simulator above to evaluate three distinct holdings against configurable ROCE floors and weight caps.',
          historicalExample:
            'Under SEBI LODR Regulation 33, all Indian listed companies submit quarterly unaudited financial results within 45 days of quarter end and audited annual results within 60 days of FY end.',
          deepDive:
            'Compare your portfolio’s XIRR (Extended Internal Rate of Return) annually against the NIFTY 500 TRI benchmark to verify whether active stock picking is adding net alpha after taxes.',
          visualStage: 0,
        },
        {
          title: 'Objective Hold, Trim & Exit Rules',
          subtitle: 'Three disciplined reasons to sell a stock',
          concept:
            'There are only three sound reasons to sell a long-term equity holding: (1) Fundamental Thesis Break (structural moat loss, governance red flag, or sustained ROCE collapse), (2) Portfolio Risk Cap (single position balloons past 20–25% or valuation detaches wildly >2× historical multiples), or (3) Capital Goal Arrival (funding a planned life goal within 1–2 years).',
          indianAnalogy:
            'Trimming an over-concentrated 35% winner back to 20% is like pruning a healthy tree so one heavy branch cannot snap in a storm.',
          internalWorking:
            'Rebalance tax-efficiently in India: prefer trimming lots held >12 months (12.5% LTCG + ₹1.25L annual exemption) rather than triggering 20% STCG unless the thesis is genuinely broken.',
          realWorldApplication:
            'Set a recurring calendar review 4 times a year after Q1–Q4 results instead of reacting to daily headlines.',
          historicalExample:
            'Indian investors who tracked quarterly GNPA/CAR divergence and promoter pledge disclosures exited stressed lenders years before final moratoriums.',
          deepDive:
            'Never anchor to your purchase price ("I will sell once it gets back to my ₹800 buy price")—the market does not know or care what you paid.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'Which of the following is the MOST valid fundamental reason to completely EXIT a long-term stock holding?',
          options: [
            'The stock fell 6% during a broad market correction',
            'The core business thesis broke—ROCE collapsed structurally, cash flows turned negative, or governance red flags emerged',
            'The stock rose 15% in two months',
            'A television anchor mentioned another sector',
          ],
          correctIndex: 1,
          explanation: 'Permanent thesis deterioration or governance failure warrants an exit; routine market price volatility does not.',
        },
        {
          question: 'Why should long-term Indian investors inspect holding-period dates before trimming a profitable position?',
          options: [
            'Because NSE bans selling before 12 months',
            'Because crossing 12 months shifts listed equity tax from 20% STCG to 12.5% LTCG with the ₹1.25L annual exemption',
            'Because brokerage doubles after 12 months',
            'Because dividends become illegal after 12 months',
          ],
          correctIndex: 1,
          explanation: 'Tax-aware rebalancing avoids unnecessary 20% STCG drag when a position is healthy and merely being trimmed for weight management.',
        },
      ],
    },
  ],

  // Ch 05 (Track 3): Split out Gap-Up & Gap-Down Opening Auction Mechanics
  5: [
    {
      id: 't3-gap-up-gap-down',
      chapterNumber: 5,
      title: 'Gap-Up & Gap-Down Mechanics: NSE Pre-Open Auction & Opening Drive',
      durationMin: 10,
      topics: ['NSE Pre-Open 09:00-09:08', 'Common vs Breakaway Gaps', 'Exhaustion Gaps', 'Gap Fill vs Gap-and-Go'],
      visualType: 'gap_simulator',
      advantages: [
        'Classifying opening gaps by volume and prior structure prevents blindly fading institutional breakaway moves.',
      ],
      disadvantages: [
        'First 5 minutes after 09:15 IST exhibit wide spreads and whipsaw spikes that trap impulsive market orders.',
      ],
      commonMistakes: [
        'Believing the myth that "every gap must fill the same day" and shorting strong earnings breakaway gaps.',
        'Placing market orders at 09:15:01 IST into volatile opening prints.',
      ],
      steps: [
        {
          title: 'How NSE Discovers Opening Gaps (09:00–09:15 IST)',
          subtitle: 'Equilibrium price discovery before continuous trading',
          concept:
            'Overnight global cues (US markets, GIFT NIFTY, crude oil) and post-market earnings orders accumulate between 09:00 and 09:08 IST in NSE’s Pre-Open Call Auction. The exchange calculates the single Equilibrium Price maximizing matched volume—creating a Gap-Up or Gap-Down relative to yesterday’s close.',
          indianAnalogy:
            'Think of the pre-open auction like tallying all overnight sealed bids at 9:08 AM so the mandi opens at one fair clearing price rather than chaotic first-second chaos.',
          internalWorking:
            'Gap (%) = [(Open_t − Close_{t−1}) / Close_{t−1}] × 100. Between 09:08 and 09:12 orders match; 09:12–09:15 is buffer before continuous matching begins at 09:15.',
          realWorldApplication:
            'Experiment with Gap % and Opening Volume Multiple in the Gap Simulator above to distinguish Breakaway vs Common/Fade candidates.',
          historicalExample:
            'NSE introduced the 15-minute Pre-Open Call Auction session (09:00–09:15 IST) in October 2010 specifically to absorb overnight news shocks smoothly.',
          deepDive:
            'If a stock gaps up >2% on ≥2× opening volume and holds above its first 15-minute VWAP/ORB high, institutional accumulation is active—never fight it blindly.',
          visualStage: 0,
        },
        {
          title: 'Gap-and-Go vs Gap-Fill Playbooks',
          subtitle: 'Letting the first 15-minute range reveal institutional intent',
          concept:
            'Professional intraday traders rarely trade the 09:15 open tick. Instead they mark Prior Day High/Low/Close plus the first 15-minute range: sustained trade above opening high favors Gap-and-Go continuation; failure back below VWAP and opening low signals an Exhaustion Gap Fade toward yesterday’s close.',
          indianAnalogy:
            'Let the first two overs of a cricket match show whether the pitch is swinging or flat before slogging.',
          internalWorking:
            'Stop-Loss for Gap-and-Go sits below the Opening Range Low (or VWAP); Stop-Loss for Gap-Fill Fade sits strictly above the Opening High.',
          realWorldApplication:
            'Always check corporate announcements before fading a >3% gap—an earnings beat or M&A announcement can keep a Breakaway Gap open for months.',
          historicalExample:
            'Post-quarterly results gaps in large-cap NSE IT stocks (TCS/INFY) routinely hold above or below the opening print for multi-week directional swings.',
          deepDive:
            'Combine Gap size with Daily ATR: a gap larger than 1.5× Daily ATR often exhausts intraday energy early and consolidates sideways.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'During which exact IST window does NSE accept and modify Pre-Open Call Auction orders for equity price discovery?',
          options: ['08:30–08:45 IST', '09:00–09:08 IST', '09:15–09:30 IST', '15:30–15:45 IST'],
          correctIndex: 1,
          explanation: 'Order entry/modification runs 09:00–09:08 IST (random close in the last minute), matching runs 09:08–09:12, and continuous trading starts at 09:15.',
        },
        {
          question: 'When is shorting a +2.5% Gap-Up most dangerous?',
          options: [
            'When it occurs on weak 0.6× volume and breaks below VWAP',
            'When it is backed by a major earnings beat, ≥2× opening volume, and holds strongly above its first 15-minute high and VWAP',
            'When the stock closes below yesterday’s close',
            'When volume is zero',
          ],
          correctIndex: 1,
          explanation: 'High-volume news-driven Breakaway Gaps sustained above VWAP reflect strong institutional buying and rarely fill immediately.',
        },
      ],
    },
  ],

  // Ch 06 (Track 3): Split out False Breakout & Pullback Retest
  6: [
    {
      id: 't3-false-breakout-retest',
      chapterNumber: 6,
      title: 'Breakouts, False Breakouts (Liquidity Traps) & Pullback Retests',
      durationMin: 11,
      topics: ['Breakout Confirmation', 'False Breakout / Bull Trap', 'Pullback & Retest', 'Volume Filter', 'Role Reversal'],
      visualType: 'false_breakout_retest',
      advantages: [
        'Demanding candle-close + ≥1.5× volume eliminates the majority of intraday false-breakout whipsaws.',
        'Entering on a low-volume pullback retest cuts stop-loss width dramatically and raises Reward-to-Risk.',
      ],
      disadvantages: [
        'Waiting for a retest occasionally misses runaway momentum breakouts that never look back.',
      ],
      commonMistakes: [
        'Buying mid-candle the instant price ticks ₹0.50 above resistance before the bar closes.',
        'Ignoring weak breakout volume (<1.0× average), which exposes retail buyers to stop-hunt reversals.',
      ],
      steps: [
        {
          title: 'Anatomy of a False Breakout (Bull Trap)',
          subtitle: 'How stop-hunts above obvious resistance trap impatient buyers',
          concept:
            'Retail breakout buyers and short-sellers’ stop-losses cluster right above obvious horizontal resistance. Large participants often absorb that burst of market buys, letting price poke above resistance on weak volume before closing back inside the range and sweeping lower.',
          indianAnalogy:
            'It is like rushing onto a train platform when the announcement board flickers for 2 seconds before changing tracks—waiting for the candle to close confirms the train actually arrived.',
          internalWorking:
            'Valid Breakout Rule: (1) Full candle body closes strictly beyond Resistance, (2) Breakout bar Volume ≥ 1.5× 20-bar average, (3) No giant upper rejection wick (>45% of bar range).',
          realWorldApplication:
            'Toggle between "False Breakout Trap" and "Valid Breakout + Retest" in the animated candlestick lab above and compare the volume signatures.',
          historicalExample:
            'Simulated Intraday Microstructure Lab: Low-volume wick probes above round psychological NIFTY levels (e.g., 25,000) frequently reverse violently into trapped long liquidation.',
          deepDive:
            'Experienced traders actually trade confirmed Failed Breakouts in the opposite direction once price closes decisively back inside the range on expanding opposite volume.',
          visualStage: 0,
        },
        {
          title: 'Pullback & Retest Execution (Role Reversal)',
          subtitle: 'Old resistance flips into new support',
          concept:
            'After a high-volume breakout closes cleanly above resistance, early profit-taking pulls price gently back to touch the broken level on shrinking volume. When buyers defend that former resistance as new support (Role Reversal), you get a crisp entry with an ultra-tight stop right below the retest low.',
          indianAnalogy:
            'Climbing to the next floor of a building turns yesterday’s ceiling into today’s floor.',
          internalWorking:
            'Retest R:R Advantage: Chasing +2% above breakout requires a 2.5% stop; entering the retest cuts stop distance to ~0.7%, tripling R-multiple on the exact same price target.',
          realWorldApplication:
            'Combine Resistance-Turned-Support with rising intraday VWAP or 9/21 EMA confluence for A+ retest setups.',
          historicalExample:
            'Simulated Educational Example: Breaking ₹500 on 2.4× volume, retesting ₹500 on 1.1× volume, and launching to ₹520 offers >3:1 Reward-to-Risk with clear invalidation at ₹497.',
          deepDive:
            'If the retest slices back below the broken level on heavy volume, abort the trade immediately—the breakout has failed.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'Which two confirmation signals best separate a genuine breakout from a false breakout trap?',
          options: [
            'Entering mid-candle with zero volume check',
            'A decisive candle close beyond the level paired with expanding volume (≥1.5× average)',
            'Buying only on Fridays',
            'Removing stop-losses completely',
          ],
          correctIndex: 1,
          explanation: 'Closing conviction plus institutional volume participation sharply reduces premature bull-trap entries.',
        },
        {
          question: 'What volume pattern is healthiest during a bullish Pullback & Retest of broken resistance?',
          options: [
            'Panic 4× selling volume slicing deep below support',
            'Light, contracting volume during the pullback followed by expanding volume as buyers defend the level',
            'Zero liquidity for three sessions',
            'Identical volume on every candle',
          ],
          correctIndex: 1,
          explanation: 'Light pullback volume shows orderly profit-taking rather than heavy institutional selling.',
        },
      ],
    },
  ],

  // Ch 09 (Track 3): Split out Daily Loss Limits & Kill-Switch Discipline
  9: [
    {
      id: 't3-daily-loss-kill-switch',
      chapterNumber: 9,
      title: 'Trading Capital, Daily Loss Limits & Broker Kill-Switch Discipline',
      durationMin: 10,
      topics: ['Daily Loss Cap', 'Max Trades per Day', 'Broker Kill-Switch', 'Revenge Trading Prevention', 'Capital Preservation'],
      visualType: 'daily_loss_killswitch',
      advantages: [
        'A hard 2% daily loss cap guarantees that one bad tilt session can never wipe out a month of disciplined gains.',
        'Broker-side Kill-Switch removes willpower from emotional revenge trading.',
      ],
      disadvantages: [
        'Locking the terminal after hitting your daily cap means sitting out any late-afternoon recovery rally.',
      ],
      commonMistakes: [
        'Doubling position size after two morning losses to "make it back before 3:15 PM."',
        'Keeping daily loss limits only "in your head" instead of activating the broker Kill-Switch.',
      ],
      steps: [
        {
          title: 'The Mathematics of One Tilt Day',
          subtitle: 'Why 80% of blown intraday accounts die in 2–3 unchecked sessions',
          concept:
            'Most struggling intraday traders do not bleed slowly over 100 days—they trade steadily for 3 weeks, then lose 15–25% of capital in a single emotional afternoon when they refuse to accept a −2R morning loss.',
          indianAnalogy:
            'A cricket captain does not let an injured bowler keep conceding 25-run overs out of ego—you take them off the attack immediately to save the match.',
          internalWorking:
            'Rule of 1-2-6: Risk max 1% per trade (1R), lock trading for the day at −2% (−2R), and halve position size for the week if weekly drawdown hits −6%.',
          realWorldApplication:
            'Test the Daily Loss Kill-Switch Simulator above on "Tilt / Revenge Spiral Day" and see exactly how much capital is preserved when Trade 3–6 are blocked.',
          historicalExample:
            'Leading Indian discount brokers introduced one-click segment Kill-Switches in 2021–2023 specifically to curb retail F&O overtrading and emotional tilt spirals.',
          deepDive:
            'Also enforce a Max-Trades-Per-Day cap (e.g., 3–4 setups) so choppy midday ranges cannot bleed you via death-by-a-thousand-cuts.',
          visualStage: 0,
        },
        {
          title: 'Sizing Intraday Capital Safely',
          subtitle: 'Separating total net worth from active intraday risk capital',
          concept:
            'Never deploy emergency funds, rent money, or borrowed credit into intraday trading. Allocate a strictly bounded risk capital pool (e.g., ≤10–15% of liquid net worth) and compute every share quantity mechanically from 1% Rupee Risk ÷ Stop-Loss Distance.',
          indianAnalogy:
            'Keep your long-term wealth in a separate locked vault (SIPs/Index Funds) and bring only a pre-decided, strict daily allowance to the intraday desk.',
          internalWorking:
            'Surviving a 10-trade losing streak at 1% risk leaves 90.4% of capital intact; at 10% risk per trade, 10 losses wipe 65.1% of the account (needing +187% just to break even).',
          realWorldApplication:
            'Write your exact Daily Rupee Loss Cap and Max Trades/Day at the top of your Practice Trade Journal before 09:15 IST.',
          historicalExample:
            'SEBI’s 2023 and 2024 individual trader studies showed the top-decile loss-makers executed far higher daily trade counts and turnover than disciplined participants.',
          deepDive:
            'Track Drawdown-from-Peak daily; automatically step down to paper trading if monthly drawdown exceeds 8%.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'With ₹1,00,000 intraday trading capital, a 1% per-trade risk rule, and a 2% daily loss cap, what happens after two consecutive −1R stop-outs?',
          options: [
            'Double position size on Trade 3 to recover immediately',
            'Activate the Kill-Switch and stop trading for the rest of the session at −₹2,000',
            'Remove stop-losses on Trade 3',
            'Switch to naked expiry options',
          ],
          correctIndex: 1,
          explanation: 'Hitting the −2% (−₹2,000) daily cap ends the session immediately, protecting capital from emotional tilt.',
        },
        {
          question: 'Why is a broker-enforced Kill-Switch superior to a mental daily loss limit?',
          options: [
            'It eliminates STT',
            'It physically prevents impulsive revenge orders during emotional stress when willpower breaks down',
            'It guarantees winning trades tomorrow',
            'It increases intraday leverage',
          ],
          correctIndex: 1,
          explanation: 'Pre-committed technical guardrails enforce risk limits reliably when cognitive bias peaks.',
        },
      ],
    },
  ],

  // Ch 10 (Track 4): Split out Option Chain OI, Change in OI, Max Pain & PCR
  10: [
    {
      id: 't4-option-chain-oi-pcr',
      chapterNumber: 10,
      title: 'Option Chain Analysis: Open Interest, Change in OI, Max Pain & PCR',
      durationMin: 13,
      topics: ['Open Interest (OI)', 'Change in OI', 'Put-Call Ratio (PCR)', 'Max Pain Theory', 'Short Covering vs Long Buildup'],
      visualType: 'option_chain_oi_pcr',
      advantages: [
        'Maps institutional option-writer defense zones (Put OI support walls & Call OI resistance ceilings) directly from live NSE V3 data.',
        'Tracking intraday Change in OI reveals shifting sentiment far faster than static cumulative OI.',
      ],
      disadvantages: [
        'Heavy Call OI walls can ignite explosive short-covering squeezes if spot breaks decisively above the wall.',
        'Extreme PCR (>1.5 or <0.6) can stay stretched during strong trending weeks before mean-reverting.',
      ],
      commonMistakes: [
        'Reading Open Interest from the option buyer’s perspective instead of the capital-heavy option seller’s perspective.',
        'Treating Max Pain as an exact magnetic guarantee on expiry afternoon.',
      ],
      steps: [
        {
          title: 'Reading Open Interest & Change in OI Like a Writer',
          subtitle: 'Why sellers’ margin commitment defines support & resistance walls',
          concept:
            'Every open option contract has one buyer and one seller, so Open Interest counts total active unsettled contracts. Because option sellers commit large SPAN margin (₹1L+ per lot) and face asymmetric risk, institutional desks dominate option writing: heavy Put OI marks expected support floors, while heavy Call OI marks expected resistance ceilings.',
          indianAnalogy:
            'Think of high Put OI at 24,500 as institutional insurers betting big money that NIFTY will NOT close below 24,500—they have a strong incentive to defend or hedge near that wall.',
          internalWorking:
            '4-Quadrant OI Matrix: Price↑ + OI↑ = Long Buildup; Price↓ + OI↑ = Short Buildup; Price↑ + OI↓ = Short Covering; Price↓ + OI↓ = Long Unwinding.',
          realWorldApplication:
            'Drag the Put Writing and Call Writing sliders in the Option Chain OI/PCR Visualizer above to see how support/resistance walls, PCR, and Max Pain shift dynamically.',
          historicalExample:
            'NSE publishes live Option Chain V3 snapshots (strikes, OI, Change in OI, IV, LTP, Bid/Ask) streamed directly inside Stock Market Studio’s Options Lab.',
          deepDive:
            'Watch intraday Change in OI at ATM strikes: sudden Put OI unwinding coupled with aggressive Call OI addition signals bearish intraday breakdown.',
          visualStage: 0,
        },
        {
          title: 'Put-Call Ratio (PCR) & Max Pain Mechanics',
          subtitle: 'Quantifying aggregate positioning and expiry equilibrium',
          concept:
            'PCR (OI) = Total Put Open Interest / Total Call Open Interest. A PCR around 0.9–1.2 reflects balanced-to-bullish put support; below 0.7 indicates heavy overhead Call writing (bearish pressure or oversold extreme). Max Pain is the expiry strike where combined option-buyer payout is minimized (option-seller profit maximized).',
          indianAnalogy:
            'PCR is a tug-of-war ratio between Put-writing bulls and Call-writing bears; Max Pain is the center-of-gravity knot where option sellers pay out the least total cash.',
          internalWorking:
            'Max Pain minimizes Σ [max(0, S − K)·CallOI_K + max(0, K − S)·PutOI_K] over all candidate expiry levels S.',
          realWorldApplication:
            'Cross-check NIFTY live PCR and Max Pain inside Stock Market Studio’s Options Lab before choosing between directional spreads vs range-bound Iron Condors.',
          historicalExample:
            'On calm non-event NSE weekly expiries, NIFTY frequently gravitates within ±0.5% of the Max Put / Max Call OI corridor, whereas surprise macro shocks smash straight through OI walls via gamma short-covering.',
          deepDive:
            'Always pair Option Chain OI analysis with spot price structure—OI tells you WHERE positions sit, while price tells you WHO is winning or trapped.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'If Total NIFTY Put OI is 480 Lakh and Total Call OI is 400 Lakh, what is the PCR (OI)?',
          options: ['0.83', '1.00', '1.20', '4.80'],
          correctIndex: 2,
          explanation: 'PCR = Total Put OI / Total Call OI = 480 / 400 = 1.20, indicating active Put writing support.',
        },
        {
          question: 'What happens when NIFTY Spot rallies strongly ABOVE the strike with the highest Call Open Interest?',
          options: [
            'Call writers are forced to buy back calls or hedge with futures, often accelerating a short-covering squeeze higher',
            'NSE freezes the option chain permanently',
            'Call premiums automatically drop to zero',
            'Put OI becomes negative',
          ],
          correctIndex: 0,
          explanation: 'Trapped Call writers covering short positions add fuel to upward breakouts.',
        },
      ],
    },
  ],

  // Ch 11 (Track 4): Split Credit Spreads, Straddles/Strangles, and Iron Condor/Butterfly into separate granular lessons!
  11: [
    {
      id: 't4-credit-spreads-bull-put-bear-call',
      chapterNumber: 11,
      title: 'Credit Spreads: Bull Put Spread & Bear Call Spread',
      durationMin: 12,
      topics: ['Bull Put Spread', 'Bear Call Spread', 'Net Credit Income', 'Positive Theta', 'Defined Risk Cap'],
      visualType: 'credit_spreads_lab',
      advantages: [
        'Profits in THREE scenarios: price moves in your favor, stays flat, or even moves slightly against you (up to breakeven).',
        'Positive Theta decay works FOR you every day while the long protective wing strictly caps max loss and slashes SPAN margin.',
      ],
      disadvantages: [
        'Max Loss (Strike Width − Net Credit) is typically larger than Max Profit (Net Credit), so one unmanaged max loss can erase 2–3 wins.',
      ],
      commonMistakes: [
        'Selling the short leg BEFORE buying the protective wing—violating SEBI Peak Margin efficiency.',
        'Holding a tested credit spread into the final hour of expiry hoping for a miracle instead of exiting at a predefined rule.',
      ],
      steps: [
        {
          title: 'Bull Put Spread vs Bear Call Spread Construction',
          subtitle: 'Harvesting time decay with a built-in safety floor',
          concept:
            'A Bull Put Spread sells a higher-strike Put and simultaneously buys a lower-strike Put (same expiry) to collect upfront Net Credit—profiting if the underlying stays ABOVE the short Put. A Bear Call Spread sells a lower-strike Call and buys a higher-strike Call—profiting if the underlying stays BELOW the short Call.',
          indianAnalogy:
            'Selling a Bull Put Spread is like writing a capped insurance policy: you collect ₹5,250 premium upfront and buy reinsurance 200 points lower so your worst-case payout is strictly bounded.',
          internalWorking:
            'Max Profit = Net Credit × Lot Size. Max Loss = (Strike Width − Net Credit) × Lot Size. Bull Put Breakeven = Short Put − Net Credit; Bear Call Breakeven = Short Call + Net Credit.',
          realWorldApplication:
            'Toggle between Bull Put Spread and Bear Call Spread in the interactive Credit Spreads Lab above and scrub the Spot cursor and T+0 DTE slider.',
          historicalExample:
            'Under SEBI’s June 2020 hedged-margin framework, converting a naked short NIFTY Put into a 200-pt Bull Put Spread reduces upfront margin requirement by roughly 55%–65%.',
          deepDive:
            'Target short strikes around 20–30 Delta (roughly 1 standard deviation out) when IV Rank is elevated (>50%) to collect rich credit with high statistical probability.',
          visualStage: 0,
        },
        {
          title: 'Managing Credit Spread Risk & Profit-Taking',
          subtitle: 'Why pros close at 50–70% of max credit',
          concept:
            'Holding a credit spread to squeeze out the last 15% of premium exposes you to expiry-week Gamma risk for tiny remaining reward. Systematic spread desks often book profits at 50%–70% of max credit and cut losses if the spread widens to 1.5×–2× initial credit.',
          indianAnalogy:
            'Do not stand on train tracks picking up the last ₹500 coin when you already safely pocketed ₹4,000.',
          internalWorking:
            'Execution Order (SEBI Peak Margin): Buy protective wing FIRST → Sell short strike SECOND. On exit: Close short strike FIRST → Close protective wing SECOND.',
          realWorldApplication:
            'Simulate a 2-leg NIFTY Bull Put Spread inside Options Lab using live NSE V3 strike premiums.',
          historicalExample:
            'Simulated NIFTY Spread (Lot 75): Sell 24,600 PE @ ₹135 + Buy 24,400 PE @ ₹65 → Max Profit ₹5,250, Max Loss ₹9,750, Breakeven 24,530.',
          deepDive:
            'Never leg out of the long protective wing while keeping the short leg open—that instantly converts a defined-risk spread into an unlimited-risk naked position.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'You deploy a NIFTY Bull Put Spread (Lot 75): Sell 24,600 PE @ ₹135 and Buy 24,400 PE @ ₹65. What is your exact expiry Breakeven?',
          options: ['24,600', '24,530', '24,470', '24,400'],
          correctIndex: 1,
          explanation: 'Net Credit = 135 − 65 = ₹70; Bull Put Breakeven = Short Put Strike (24,600) − Net Credit (70) = 24,530.',
        },
        {
          question: 'In a Bear Call Spread (Sell 24,800 CE, Buy 25,000 CE for ₹72 credit), when do you achieve Maximum Profit?',
          options: [
            'If NIFTY rallies above 25,200',
            'If NIFTY closes at or below 24,800 at expiry so both Calls expire worthless',
            'Only if NIFTY closes at exactly 24,900',
            'If IV doubles on expiry day',
          ],
          correctIndex: 1,
          explanation: 'Below 24,800 both Call strikes expire worthless, allowing the seller to retain 100% of the upfront ₹72 Net Credit.',
        },
      ],
    },
    {
      id: 't4-straddle-strangle-volatility',
      chapterNumber: 11,
      title: 'Volatility Strategies: Long & Short Straddle and Strangle',
      durationMin: 12,
      topics: ['Long Straddle', 'Short Straddle', 'Long Strangle', 'Short Strangle', 'Vega & Expected Move'],
      visualType: 'volatility_straddle_lab',
      advantages: [
        'Lets traders express a pure view on volatility expansion (Long) or range compression (Short) without guessing direction.',
      ],
      disadvantages: [
        'Short Straddles and Strangles carry UNLIMITED tail loss on black-swan overnight gaps.',
        'Long Straddles bleed double Theta every day if the expected breakout fails to materialize quickly.',
      ],
      commonMistakes: [
        'Buying a Long Straddle right before earnings/Budget when IV is already sky-high (getting crushed by Vega even on a moderate move).',
        'Selling naked Short Straddles overnight ahead of RBI/US Fed announcements without stop-losses or protective wings.',
      ],
      steps: [
        {
          title: 'Straddle (ATM) vs Strangle (OTM) Geometry',
          subtitle: 'Trading magnitude of movement rather than direction',
          concept:
            'A Straddle pairs an ATM Call and ATM Put at the EXACT SAME strike and expiry. A Strangle pairs an OTM Call and OTM Put at wider strikes. Long Straddles/Strangles profit from explosive breakouts in either direction; Short Straddles/Strangles harvest dual Theta decay when the market stays quiet.',
          indianAnalogy:
            'A Long Straddle is betting a cricket match will end in a blowout (either team wins big); a Short Straddle is betting on a tight last-over finish near the current score.',
          internalWorking:
            'Long Straddle Upper BE = Strike + Combined Premium; Lower BE = Strike − Combined Premium. Combined ATM Straddle Premium ÷ Spot ≈ Market’s Implied Move into expiry.',
          realWorldApplication:
            'Select "Short Straddle (Theta)" in the Payoff Studio above and sweep the Spot cursor across ±600 pts to feel how quickly unlimited risk accelerates outside breakevens.',
          historicalExample:
            'Before major Indian Budget or Election result sessions, ATM NIFTY straddle pricing expands sharply to price 3%–5% implied single-day swings.',
          deepDive:
            'Convert a naked Short Straddle into an Iron Butterfly (or Short Strangle into an Iron Condor) by buying cheap far-OTM wings to cap overnight gap ruin.',
          visualStage: 0,
        },
        {
          title: 'When Long vs Short Volatility Makes Mathematical Sense',
          subtitle: 'Matching strategy to Implied Volatility (IV) regime',
          concept:
            'Buy volatility (Long Straddle/Strangle) when IV is historically compressed (quiet squeeze before an expected range expansion). Sell volatility (preferably hedged!) when IV is inflated well above Realized Volatility and mean reversion is likely.',
          indianAnalogy:
            'Buy umbrellas in sunny dry weather when they are cheap (low IV), not at triple price during a monsoon cyclone (peak IV).',
          internalWorking:
            'Short Straddle Net Greeks: Delta ≈ 0 (initially), Negative Gamma (hurts on big moves), Positive Theta (earns daily decay), Negative Vega (gains when IV falls).',
          realWorldApplication:
            'Always compare live India VIX and strike IV against 20-day realized NIFTY volatility before entering straddles.',
          historicalExample:
            'Simulated NIFTY 24,700 Short Straddle (CE ₹215 + PE ₹185 = ₹400 combined): Upper BE = 25,100, Lower BE = 24,300; staying inside that 800-point band yields profit.',
          deepDive:
            'Intraday non-directional short-straddle desks use fixed % stop-losses per leg (e.g., 25%–30% SL on each leg) to avoid ruin on one-sided trend days.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'A NIFTY 24,700 Straddle has 24,700 CE @ ₹215 and 24,700 PE @ ₹185. What are the two expiry breakeven levels?',
          options: ['24,500 and 24,900', '24,300 and 25,100', '24,600 and 24,800', '24,700 only'],
          correctIndex: 1,
          explanation: 'Combined premium = ₹400 → Lower BE = 24,700 − 400 = 24,300; Upper BE = 24,700 + 400 = 25,100.',
        },
        {
          question: 'What is the primary risk of holding a naked Short Straddle overnight?',
          options: [
            'Theta stops working',
            'Unlimited loss exposure if an overnight news shock gaps the market sharply beyond breakeven',
            'Zero margin requirement',
            'Inability to see strike prices',
          ],
          correctIndex: 1,
          explanation: 'Naked short options have uncapped downside/upside exposure on sudden gaps unless hedged with outer wings.',
        },
      ],
    },
    {
      id: 't4-iron-condor-butterfly',
      chapterNumber: 11,
      title: 'Defined-Risk Range Income: Iron Condor & Iron Butterfly',
      durationMin: 12,
      topics: ['Iron Condor', 'Iron Butterfly', '4-Leg Structure', 'Range Profit Zone', 'Wing Protection'],
      visualType: 'iron_condor_lab',
      advantages: [
        'Combines positive Theta decay and Vega drop benefits with strictly capped maximum loss on BOTH upside and downside.',
        'Eligible for substantial NSE hedged-margin relief compared to naked strangles/straddles.',
      ],
      disadvantages: [
        '4 legs incur 4× flat brokerage and wider bid-ask slippage during entry and adjustment.',
      ],
      commonMistakes: [
        'Placing Iron Condor wings too narrow in high-volatility trending markets.',
        'Forgetting that an Iron Butterfly has a tall peak profit at one exact strike but a much narrower breakeven zone than an Iron Condor.',
      ],
      steps: [
        {
          title: 'Iron Condor = Bull Put Spread + Bear Call Spread',
          subtitle: 'Building a wide defined-risk profit plateau',
          concept:
            'An Iron Condor sells an OTM Put and an OTM Call to collect dual credit while buying a further-OTM Put and further-OTM Call as safety bumpers. As long as NIFTY expires between the two short strikes, all 4 options expire worthless and you keep 100% of Net Credit.',
          indianAnalogy:
            'Think of an Iron Condor as building a wide cricket pitch between two boundary walls: as long as the ball stays inside the field, you win—and outer safety nets stop any six from breaking windows.',
          internalWorking:
            'Max Profit = Total Net Credit × Lot Size. Max Loss = (Wing Width − Total Net Credit) × Lot Size. Breakevens = Short Put − Credit and Short Call + Credit.',
          realWorldApplication:
            'Select "Iron Condor (Range)" in the Payoff Studio above and compare its flat bounded loss wings against the steep unlimited loss slopes of the Short Straddle.',
          historicalExample:
            'Simulated NIFTY Iron Condor (Buy 24,300 PE, Sell 24,500 PE, Sell 24,900 CE, Buy 25,100 CE): Net Credit ₹113/unit (₹8,475 max profit), Max Loss capped at ₹6,525/lot.',
          deepDive:
            'Choose wing widths wide enough to collect meaningful credit (typically 25%–35% of wing width) without wasting excessive premium on slippage.',
          visualStage: 0,
        },
        {
          title: 'Iron Butterfly vs Iron Condor Tradeoff',
          subtitle: 'Peak credit vs probability of profit',
          concept:
            'An Iron Butterfly sells BOTH the Call and Put at the exact ATM strike (like a Short Straddle) and adds OTM protective wings. It collects much higher upfront credit than an Iron Condor, yielding a higher potential reward-to-risk ratio, but requires price to stay much closer to the center strike.',
          indianAnalogy:
            'Iron Condor is a wide safety net with moderate payout; Iron Butterfly is a bullseye dartboard with higher payout if price lands near the center.',
          internalWorking:
            'Adjustment Principle: If spot approaches your short Call wing, rolling the untested Put spread closer collects extra credit and reduces net downside/upside risk.',
          realWorldApplication:
            'Deploy Iron Condors in moderately high-IV sideways regimes and Iron Butterflies when expecting tight expiry pinning near Max Pain.',
          historicalExample:
            'SEBI’s hedged margin framework lets retail traders execute 4-leg Iron Condors on NIFTY for roughly 35%–45% of the margin required for an unhedged Short Strangle.',
          deepDive:
            'Always account for 4-leg execution costs (₹80 entry + ₹80 exit brokerage plus STT/exchange fees) when sizing single-lot Iron Condors.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'Which two credit spreads combine to form a standard 4-leg Iron Condor?',
          options: [
            'Bull Call Spread + Bear Put Spread',
            'An OTM Bull Put Spread + an OTM Bear Call Spread with the same expiry',
            'Two Long Straddles',
            'One Long Future + One Short Future',
          ],
          correctIndex: 1,
          explanation: 'Combining an OTM Bull Put Spread below spot with an OTM Bear Call Spread above spot creates an Iron Condor.',
        },
        {
          question: 'How does an Iron Butterfly differ from an Iron Condor?',
          options: [
            'Iron Butterfly has unlimited risk',
            'Iron Butterfly sells both short Call and short Put at the SAME ATM strike for higher credit but a narrower peak zone',
            'Iron Butterfly uses only 2 legs',
            'Iron Butterfly cannot be traded on NIFTY',
          ],
          correctIndex: 1,
          explanation: 'An Iron Butterfly is essentially a Short Straddle hedged with OTM wings, yielding higher max credit at the ATM pin.',
        },
      ],
    },
  ],

  // Ch 12 (Track 4): Split out IV Crush Around Events
  12: [
    {
      id: 't4-iv-crush-events',
      chapterNumber: 12,
      title: 'Implied Volatility (IV) Crush Around Earnings, RBI & Budget Events',
      durationMin: 11,
      topics: ['Implied Volatility vs Historical Volatility', 'Vega Risk', 'Pre-Event IV Expansion', 'Post-Event IV Crush', 'India VIX'],
      visualType: 'iv_crush_sim',
      advantages: [
        'Understanding IV Crush stops option buyers from losing money on right-direction event bets.',
        'Helps select Debit/Credit Spreads that neutralize net Vega exposure ahead of scheduled events.',
      ],
      disadvantages: [
        'Selling naked options purely to capture IV Crush can suffer catastrophic losses if the actual move exceeds the implied move.',
      ],
      commonMistakes: [
        'Buying expensive OTM Calls the afternoon before quarterly results or Union Budget when IV is at 35–45%.',
        'Ignoring Vega when comparing option premiums across calm vs event weeks.',
      ],
      steps: [
        {
          title: 'Why Options Can Lose Money Even When You Predict Direction Correctly',
          subtitle: 'When Vega collapse overpowers Delta gains',
          concept:
            'Ahead of known binary events (quarterly results, RBI policy, Union Budget, Elections), demand for protection drives Implied Volatility (IV) sharply upward, inflating option time value. The instant the announcement lands, uncertainty vanishes and IV plunges back to normal—crushing option premiums via Vega.',
          indianAnalogy:
            'Hotel room tariffs near a cricket World Cup stadium triple the night before the final and crash back to normal the morning after—buying options right before an event is paying triple tariff.',
          internalWorking:
            'Post-Event Option ΔP ≈ Δ·ΔSpot + ½Γ·(ΔSpot)² + Θ·(1d) + ν·(IV_post − IV_pre). If IV drops −14%, a Vega of ₹10 drains −₹140 per unit immediately!',
          realWorldApplication:
            'Use the IV Crush Simulator above: set Spot Move = +110 pts while IV drops from 28% to 14%, and watch a winning bullish call buyer still finish in the red!',
          historicalExample:
            'India VIX surged past 26–31 ahead of the June 4, 2024 General Election outcome and fell sharply toward 14–15 afterward, triggering massive Vega compression across NSE index options.',
          deepDive:
            'To play event direction without full IV Crush exposure, use vertical spreads (Bull Call / Bear Put Spread) where the short leg’s negative Vega partially offsets the long leg’s positive Vega.',
          visualStage: 0,
        },
        {
          title: 'IV Rank, IV Percentile & India VIX Discipline',
          subtitle: 'Measuring whether options are statistically cheap or expensive',
          concept:
            'Raw IV numbers vary by stock (a 25% IV is normal for a mid-cap metal stock but high for a defensive FMCG leader). IV Rank compares current IV against its 52-week high/low range: High IV Rank (>65%) favors defined-risk selling/spreads; Low IV Rank (<25%) favors long option debit structures.',
          indianAnalogy:
            '35°C is cool for summer Nagpur (low rank) but a heatwave for winter Shimla (100% rank)—IV Rank normalizes volatility to each stock’s own climate.',
          internalWorking:
            'IV Rank = [(Current IV − 52W Low IV) / (52W High IV − 52W Low IV)] × 100.',
          realWorldApplication:
            'Check India VIX on Stock Market Studio’s dashboard before buying naked weekly NIFTY options.',
          historicalExample:
            'NSE computes India VIX from out-of-the-money NIFTY near- and next-month option bid-ask quotes to estimate 30-day annualized expected volatility.',
          deepDive:
            'Remember the rule of 16: Annualized IV ÷ √252 (≈15.87) ≈ Expected 1-day 1-standard-deviation percentage move (e.g., 16% VIX implies ~1.0% daily NIFTY swing).',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'Why does an ATM Call bought right before quarterly earnings often lose value even if the stock opens +1.2% higher?',
          options: [
            'Because Call Delta becomes negative after earnings',
            'Because post-event Implied Volatility collapse drains extrinsic premium via Vega faster than a modest +1.2% Delta gain adds value',
            'Because NSE halves option lot sizes on result day',
            'Because Theta turns positive for option buyers',
          ],
          correctIndex: 1,
          explanation: 'Vega loss from sudden IV compression frequently exceeds small-to-moderate directional Delta profits.',
        },
        {
          question: 'If India VIX is trading at 16%, approximately what 1-day 1-standard-deviation move is the options market pricing for NIFTY?',
          options: ['~0.1%', '~1.0% (16% ÷ √252)', '~8.0%', '~16.0%'],
          correctIndex: 1,
          explanation: 'Dividing annualized IV by √252 (≈15.87) converts annualized implied volatility into a 1-day standard deviation move (~1.0%).',
        },
      ],
    },
  ],

  // Ch 22 (Track 5): Split Bollinger Bands, ADX/Stochastic/ATR, and Volume Profile into separate granular lessons!
  22: [
    {
      id: 't5-bollinger-bands-squeeze',
      chapterNumber: 22,
      title: 'Bollinger Bands, Standard Deviation & Volatility Squeeze',
      durationMin: 11,
      topics: ['Bollinger Bands (20,2)', 'Standard Deviation', 'BandWidth Squeeze', '%B Indicator', 'Band-Walk Trends'],
      visualType: 'bollinger_lab',
      advantages: [
        'Adapts dynamically to changing volatility—expanding during high-VIX swings and contracting into quiet Squeeze coil setups.',
        'BandWidth Squeeze provides objective early alerts before major multi-week range expansions.',
      ],
      disadvantages: [
        'Squeeze contraction signals upcoming expansion, NOT direction—false initial head-fakes are common.',
      ],
      commonMistakes: [
        'Blindly shorting every time price touches the Upper Bollinger Band during a strong breakout uptrend.',
        'Using narrow 1σ bands that trigger constant noise touches.',
      ],
      steps: [
        {
          title: 'Statistical Envelopes: SMA(20) ± 2σ',
          subtitle: 'Measuring relative price stretch using rolling standard deviation',
          concept:
            'John Bollinger’s bands plot a 20-period Simple Moving Average flanked by Upper and Lower envelopes placed 2 rolling standard deviations away. Because standard deviation expands when bars get wide and shrinks when bars get tight, the bands breathe with market volatility.',
          indianAnalogy:
            'Think of Bollinger Bands as elastic highway guardrails that widen during monsoon storms and narrow into a tight tunnel before a sudden burst of speed.',
          internalWorking:
            'Middle = SMA(20); Upper = Middle + 2·σ(20); Lower = Middle − 2·σ(20); BandWidth = (Upper − Lower) / Middle; %B = (Close − Lower) / (Upper − Lower).',
          realWorldApplication:
            'Adjust the SMA Period and σ Multiplier sliders in the Bollinger Lab above to watch live BandWidth squeeze thresholds and %B positioning on HDFCBANK.',
          historicalExample:
            'Computed directly via Stock Market Studio’s calcBollingerBands engine (verified in our 21-indicator math suite).',
          deepDive:
            'Remember: financial returns have fatter tails than a Gaussian bell curve, so price exits 2σ bands more frequently than the textbook 5% normal-distribution figure.',
          visualStage: 0,
        },
        {
          title: 'The Volatility Squeeze & Band-Walk Rule',
          subtitle: 'Separating range-reversion touches from trend breakouts',
          concept:
            'Low volatility cycles inevitably transition into high volatility cycles. When BandWidth drops to a multi-month low (a Squeeze) and price breaks cleanly above the Upper Band on expanding volume, price often "walks the upper band" for weeks—do NOT fade a squeeze breakout.',
          indianAnalogy:
            'Compressing a coiled spring stores energy—once it releases upward, trying to hold it back with bare hands (shorting the upper band) causes severe injury.',
          internalWorking:
            'Range Reversion Rule: Fade outer band touches ONLY when ADX < 20 and bands are flat/horizontal. Trend Breakout Rule: Follow band expansion when BandWidth lifts from squeeze with ADX crossing > 22.',
          realWorldApplication:
            'Overlay Bollinger Bands + ADX inside Stock Market Studio’s Technical Analysis module to distinguish mean-reversion vs breakout regimes.',
          historicalExample:
            'Multi-week low-volatility consolidations in NIFTY IT and PSU Bank indices historically preceded sharp directional trend legs once BandWidth expanded.',
          deepDive:
            'Pairing Bollinger Bands with Keltner Channels creates the classic "TTM Squeeze" when Bollinger Bands tuck completely inside Keltner Channels.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'What does an extremely narrow Bollinger BandWidth ("Squeeze") primarily indicate?',
          options: [
            'The stock is guaranteed to rally 20%',
            'Volatility has compressed sharply and a larger directional expansion move is likely approaching (direction confirmed by breakout)',
            'The stock has been delisted',
            'Standard deviation equals zero forever',
          ],
          correctIndex: 1,
          explanation: 'Volatility clusters and mean-reverts; extreme compression signals impending expansion, whose direction is confirmed by price + volume breakout.',
        },
        {
          question: 'When is shorting an Upper Bollinger Band touch most likely to fail?',
          options: [
            'When bands are flat and ADX is 14',
            'During an expanding Squeeze Breakout with strong volume and rising ADX > 25 ("Walking the Band")',
            'During sideways consolidation',
            'When RSI prints bearish divergence in a flat range',
          ],
          correctIndex: 1,
          explanation: 'In strong trends, price hugs the outer band continuously while expanding the envelope upward.',
        },
      ],
    },
    {
      id: 't5-adx-stochastic-atr',
      chapterNumber: 22,
      title: 'Regime Indicators: ADX Trend Strength, Stochastic Oscillator & ATR',
      durationMin: 12,
      topics: ['ADX(14)', '+DI vs -DI', 'Stochastic %K/%D', 'ATR Stop-Loss Sizing', 'Regime Selection'],
      visualType: 'adx_stochastic_lab',
      advantages: [
        'ADX objectively tells you WHICH toolset to activate: Trend indicators when ADX > 25 vs Range oscillators (Stochastic) when ADX < 20.',
        'ATR standardizes stop-loss distance across volatile mid-caps and calm large-caps.',
      ],
      disadvantages: [
        'ADX is smoothed twice (Wilder smoothing), so it lags the earliest turning points of a fresh reversal.',
      ],
      commonMistakes: [
        'Thinking a rising ADX always means an uptrend (ADX rises during strong DOWNTRENDS too—check +DI vs −DI for direction!).',
        'Using identical fixed ₹10 stop-losses on both a ₹150 stock and a ₹4,000 high-ATR stock.',
      ],
      steps: [
        {
          title: 'ADX: Measuring Trend Strength Without Direction Bias',
          subtitle: 'Why ADX rises in both fierce bull markets and violent crashes',
          concept:
            'J. Welles Wilder’s Average Directional Index (ADX) scores trend strength from 0 to 100. ADX < 20 marks a weak/choppy range; ADX > 25 confirms a strong directional trend. Direction comes strictly from comparing +DI (bull pressure) against −DI (bear pressure).',
          indianAnalogy:
            'ADX is a car’s speedometer (how fast you are going); +DI vs −DI is the compass telling you whether you are speeding North (uptrend) or South (downtrend).',
          internalWorking:
            'DX = 100 × |+DI − −DI| / (+DI + −DI); ADX(14) = WilderSmoothed(DX, 14). Bullish Trend = ADX > 25 and +DI > −DI; Bearish Trend = ADX > 25 and −DI > +DI.',
          realWorldApplication:
            'Scrub the Timeline slider in the ADX / Stochastic / ATR Regime Lab above to watch live regime flips between Trending and Ranging strategies on ICICIBANK.',
          historicalExample:
            'Computed live via Stock Market Studio’s Wilder-smoothed calcADX, calcStochastic, and calcATR library (all unit-tested in verifyMath.ts).',
          deepDive:
            'When ADX climbs above 45–50 and rolls over downward, trend momentum is cooling—tighten trailing stops rather than adding fresh late entries.',
          visualStage: 0,
        },
        {
          title: 'Stochastic Oscillator in Ranges & ATR Volatility Stops',
          subtitle: 'Pairing mean-reversion timing with noise-proof stops',
          concept:
            'Stochastic (%K / %D) measures where today’s close sits within the past 14-bar High-Low range (0–100). It shines inside sideways ranges (ADX < 20) buying <20 crossovers and trimming >80. Meanwhile, ATR(14) measures average daily price movement in rupees so a 1.5×–2.0× ATR stop avoids routine market noise.',
          indianAnalogy:
            'Setting a stop-loss tighter than 1× ATR is like parking a boat with a 1-foot anchor rope in 3-foot harbor waves—normal waves will snap it every time.',
          internalWorking:
            'Stochastic %K = 100 × (Close − Low_14) / (High_14 − Low_14); %D = SMA(%K, 3). Swing Stop = Entry − 1.5 × ATR(14).',
          realWorldApplication:
            'Use ATR(14) to equalize rupee volatility across every swing position in your portfolio.',
          historicalExample:
            'If Stock A has ATR ₹12 and Stock B has ATR ₹60, a 1.5× ATR stop is ₹18 on Stock A vs ₹90 on Stock B—normalizing position sizing automatically.',
          deepDive:
            'Never stack Stochastic + RSI + Williams %R together—all three measure close-location momentum and merely repeat the same signal.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'A stock plunges −12% over two weeks while ADX climbs from 18 to 38 with −DI above +DI. What does ADX = 38 mean?',
          options: [
            'A strong bullish uptrend',
            'A strong directional DOWNTREND (ADX measures trend strength; −DI > +DI shows downward direction)',
            'A flat sideways market',
            'An invalid calculation',
          ],
          correctIndex: 1,
          explanation: 'ADX measures trend intensity regardless of direction; −DI > +DI confirms sellers control the strong trend.',
        },
        {
          question: 'In which market regime does the Stochastic Oscillator (<20 oversold / >80 overbought) perform most reliably?',
          options: [
            'Strong runaway trends (ADX > 35)',
            'Sideways range-bound markets (ADX < 20)',
            'During 20% upper-circuit freezes',
            'Only during pre-open auction',
          ],
          correctIndex: 1,
          explanation: 'Bounded oscillators thrive in horizontal ranges where prices mean-revert between support and resistance.',
        },
      ],
    },
    {
      id: 't5-volume-profile-poc',
      chapterNumber: 22,
      title: 'Volume Profile & Auction Market Structure: POC, VAH & VAL',
      durationMin: 12,
      topics: ['Volume Profile', 'Point of Control (POC)', 'Value Area (70%)', 'High vs Low Volume Nodes', 'Auction Theory'],
      visualType: 'volume_profile_lab',
      advantages: [
        'Reveals exact horizontal price zones where institutions accumulated or distributed large size—invisible on vertical time-volume bars.',
        'Low Volume Nodes (LVNs) highlight vacuum pockets where price travels swiftly.',
      ],
      disadvantages: [
        'OHLC-bar volume profile approximates tick distribution rather than institutional order-flow footprint delta.',
      ],
      commonMistakes: [
        'Expecting price to stop dead on a single rupee POC line rather than treating High Volume Nodes as multi-rupee fair-value zones.',
        'Buying directly into an overhead High Volume Node resistance wall with poor Reward-to-Risk.',
      ],
      steps: [
        {
          title: 'Horizontal Volume-at-Price: POC & Value Area',
          subtitle: 'Where did the market agree on fair value?',
          concept:
            'Standard volume bars sit on the X-axis (Volume per Time). Volume Profile rotates volume onto the Y-axis (Volume per Price). The price level with the single highest traded volume is the Point of Control (POC), and the Value Area (VAL to VAH) encloses the 70% of volume clustered around fair value.',
          indianAnalogy:
            'If 70% of all apartments in a Pune suburb traded between ₹90L and ₹1.1Cr with peak transactions at ₹1.0Cr (POC), ₹1.0Cr is the consensus fair value that acts as a price magnet.',
          internalWorking:
            'POC = argmax(Volume_i). Value Area expands symmetrically up/down from POC until ΣVolume ≥ 0.70 × TotalVolume.',
          realWorldApplication:
            'Switch between RELIANCE, TCS, and SBIN and adjust Histogram Bins in the Volume Profile Lab above to inspect live POC, VAH, and VAL bands.',
          historicalExample:
            'Computed directly using Stock Market Studio’s calcVolumeProfile algorithm across 90-day NSE reference OHLCV data.',
          deepDive:
            'Value Area Rule: If price opens outside the prior Value Area and re-enters decisively across VAH or VAL, auction theory shows an elevated probability of traversing across the entire Value Area to the opposite boundary.',
          visualStage: 0,
        },
        {
          title: 'High Volume Nodes (HVN) vs Low Volume Nodes (LVN)',
          subtitle: 'Friction zones vs fast-travel price vacuums',
          concept:
            'High Volume Nodes (HVNs) are fat histogram bulges representing heavy two-way consensus—price tends to slow down and consolidate around HVNs. Low Volume Nodes (LVNs) are thin valleys showing price rejection—when price enters an LVN, it typically accelerates rapidly toward the next HVN.',
          indianAnalogy:
            'HVNs are busy toll plazas where traffic slows down; LVNs are open expressway stretches where cars fly quickly between exits.',
          internalWorking:
            'Target Placement: Place profit targets just BEFORE the next major overhead HVN/POC, and tuck protective stops behind an LVN rejection ledge.',
          realWorldApplication:
            'Open Technical Analysis in Stock Market Studio and toggle Volume Profile overlay alongside Support/Resistance.',
          historicalExample:
            'Institutional execution desks benchmark multi-day accumulation ranges using composite Volume Profiles across quarterly expiry cycles.',
          deepDive:
            'Combine Volume Profile (multi-day horizontal structure) with Intraday VWAP (single-session volume center) for complete multi-timeframe context.',
          visualStage: 1,
        },
      ],
      quiz: [
        {
          question: 'What does the Point of Control (POC) represent on a Volume Profile histogram?',
          options: [
            'The highest price of the year',
            'The exact price bucket with the highest total traded volume—representing consensus fair value',
            'The lowest volume price bar',
            'The SEBI circuit breaker price',
          ],
          correctIndex: 1,
          explanation: 'POC marks the peak volume-at-price level where buyers and sellers transacted most heavily.',
        },
        {
          question: 'How does price typically behave when moving through a Low Volume Node (LVN)?',
          options: [
            'It freezes for 30 days',
            'It tends to move swiftly through the thin liquidity vacuum toward the next High Volume Node',
            'It always splits 1:5',
            'Volume becomes negative',
          ],
          correctIndex: 1,
          explanation: 'LVNs mark prior price rejection with minimal resting volume, allowing rapid price traversal.',
        },
      ],
    },
  ],
};

// ============================================================================
// 4 BRAND-NEW DEDICATED CHAPTERS (Ch 24, Ch 25, Ch 26, Ch 27)
// - Ch 24 (Track 1 Professional): Market Microstructure, Clearing & Peak Margin
// - Ch 25 (Track 3 Intermediate): Dedicated Moving Averages (SMA/EMA) Chapter
// - Ch 26 (Track 5 Intermediate): Dedicated Futures Trading Chapter
// - Ch 27 (Track 5 Professional): Dedicated Indian Capital Gains Taxation Chapter (split from Ch 23 Psychology!)
// ============================================================================

export const NEW_GRANULAR_CHAPTERS: SeekhoChapter[] = [
  {
    number: 24,
    level: 4,
    levelLabel: 'Level 4: Professional',
    title: 'Clearing, Peak Margin & Exchange Market Microstructure',
    summary:
      'Institutional clearing via NCL/ICCL, SEBI Peak Margin & Early Pay-In (EPI), ASBA/UPI blocking, circuit-breaker mechanics, and order-matching microstructure.',
    lessons: [
      {
        id: 't1-clearing-settlement-microstructure',
        chapterNumber: 24,
        title: 'NCL Clearing, SEBI Peak Margin, Early Pay-In & Auction Microstructure',
        durationMin: 13,
        topics: ['NSE Clearing (NCL)', 'SEBI Peak Margin Snapshots', 'Early Pay-In (EPI)', 'Short Delivery Auction', 'T+1 / T+0 Settlement'],
        visualType: 'clearing_settlement_lab',
        advantages: [
          'Central Counterparty (CCP) novation by NCL/ICCL guarantees every matched trade settles even if a counterparty broker defaults.',
          'Understanding Peak Margin snapshots prevents unexpected 0.5%–5% shortfall penalties.',
        ],
        disadvantages: [
          'Short-delivering sold shares triggers NSE’s T+1/T+2 auction penalty mechanism (up to 20% price band risk).',
        ],
        commonMistakes: [
          'Selling Demat shares and immediately reusing 100% of proceeds without accounting for SEBI’s 80/20 Early Pay-In rules.',
          'Leaving unhedged F&O margin shortfalls during NSE’s 4 random intraday Peak Margin snapshots.',
        ],
        steps: [
          {
            title: 'Central Counterparty Novation & T+1 / Optional T+0',
            subtitle: 'How NSE Clearing eliminates counterparty default',
            concept:
              'The millisecond your order matches on NSE, NSE Clearing Limited (NCL) legally steps in between buyer and seller (Novation)—becoming the buyer to every seller and seller to every buyer, backed by a Core Settlement Guarantee Fund (Core SGF).',
            indianAnalogy:
              'If you buy a scooter from a stranger across town, an escrow bank holds both the money and RC book until both sides deliver—NCL runs that escrow automatically for crores of Indian trades daily.',
            internalWorking:
              'Under T+1 settlement, funds & shares clear next business day. SEBI also launched an optional T+0 same-day settlement beta in March 2024 for select liquid equities.',
            realWorldApplication:
              'Verify your CDSL/NSDL pledge and e-DIS TPIN flows so sold holdings complete Early Pay-In smoothly without short-delivery auctions.',
            historicalExample:
              'SEBI rolled out full T+1 equity settlement on January 27, 2023 and commenced optional T+0 same-day settlement beta for 25 scrips on March 28, 2024.',
            deepDive:
              'If a seller fails to deliver shares on T+1 (e.g., BTST stock stuck in upper circuit), NSE conducts an Auction Market on T+1 afternoon and charges the defaulting seller the auction differential.',
            visualStage: 0,
          },
          {
            title: 'SEBI Peak Margin Snapshots & Client Fund Segregation',
            subtitle: 'Professional margin hygiene for active Indian accounts',
            concept:
              'Clearing corporations capture at least 4 random intraday Peak Margin snapshots per session. Even if your margin looks fine at 3:30 PM, a momentary intraday shortfall (such as closing a protective option wing before closing the short option) triggers an exchange Peak Margin penalty.',
            indianAnalogy:
              'Peak Margin is like speed cameras placed at 4 surprise spots along an expressway—slowing down only at the final toll booth will not prevent a ticket.',
            internalWorking:
              'SEBI Upstream Rules (effective Dec 2023) require brokers to upstream idle client cash to Clearing Corporations daily so client funds cannot be misused by brokers.',
            realWorldApplication:
              'Always close short F&O legs BEFORE closing long hedge legs and keep a 10–15% cash buffer above minimum SPAN margin.',
            historicalExample:
              'SEBI phased in 100% Peak Margin reporting across four phases culminating on September 1, 2021, alongside mandatory daily upstreaming of client funds.',
            deepDive:
              'At least 50% of overnight F&O margin must be maintained in Cash or Cash-Equivalents (LiquidBees, T-Bills, G-Secs), while up to 50% can come from pledged equity collateral after haircut.',
            visualStage: 1,
          },
        ],
        quiz: [
          {
            question: 'What role does NSE Clearing Limited (NCL) play immediately after two traders match on NSE?',
            options: [
              'It recommends hot stocks on TV',
              'It acts as Central Counterparty (Novation), guaranteeing funds and share settlement even if one broker defaults',
              'It fixes company earnings',
              'It lends unsecured personal loans',
            ],
            correctIndex: 1,
            explanation: 'NCL legally guarantees every matched exchange trade through novation and its Core Settlement Guarantee Fund.',
          },
          {
            question: 'How does SEBI’s Peak Margin framework check intraday margin compliance?',
            options: [
              'Only once per month',
              'Using at least 4 random intraday margin snapshots—penalizing momentary shortfalls even if end-of-day margin looks sufficient',
              'Only on Budget day',
              'It ignores F&O positions completely',
            ],
            correctIndex: 1,
            explanation: 'Random intraday snapshots ensure upfront margin compliance throughout the session, not just at 3:30 PM.',
          },
        ],
      },
    ],
  },
  {
    number: 25,
    level: 2,
    levelLabel: 'Level 2: Intermediate',
    title: 'Moving Averages: SMA, EMA Crossovers & Dynamic Trend Support',
    summary:
      'Dedicated Intraday Moving Averages module covering Simple vs Exponential weighting, 9/21 EMA intraday crossovers, 200-EMA trend bias, and whipsaw filtering.',
    lessons: [
      {
        id: 't3-moving-averages-sma-ema',
        chapterNumber: 25,
        title: 'Intraday Moving Averages: SMA vs EMA Crossovers & Dynamic Support',
        durationMin: 12,
        topics: ['SMA Formula', 'EMA Smoothing Factor α', '9/21 EMA Intraday Crossover', 'Dynamic Pullback Support', 'Golden/Death Cross'],
        visualType: 'sma_ema_crossover',
        advantages: [
          'Smooths noisy 5-minute intraday ticks into an objective visual trend filter.',
          '9-EMA and 21-EMA act as dynamic institutional pullback zones during strong trend days.',
        ],
        disadvantages: [
          'All moving averages lag turning points and generate repeated whipsaw crossovers inside sideways ranges.',
        ],
        commonMistakes: [
          'Trading every single 9/21 EMA crossover blindly during flat 11:30–13:30 IST midday chop.',
          'Treating moving averages as exact hard stop-loss lines instead of directional bias zones.',
        ],
        steps: [
          {
            title: 'SMA vs EMA: Why Intraday Traders Prefer Exponential Weighting',
            subtitle: 'Comparing equal-weighted windows against recency-weighted smoothing',
            concept:
              'A Simple Moving Average (SMA) weights the last n closes equally, whereas an Exponential Moving Average (EMA) assigns heavier weight α = 2/(n+1) to the newest candles—reacting noticeably faster to intraday momentum shifts.',
            indianAnalogy:
              'SMA is a batter’s career average over 20 innings; EMA weighs their last 3 innings more heavily to capture current form.',
            internalWorking:
              'SMA(n) = (1/n)ΣClose_i. EMA_t = α·Close_t + (1 − α)·EMA_{t−1}, where α = 2/(n+1). For EMA(9), α = 20% weight on the newest candle!',
            realWorldApplication:
              'Switch between EMA and SMA in the interactive Crossover Lab above and drag Fast/Slow periods to see how EMA fires signals earlier than SMA.',
            historicalExample:
              'Computed live using Stock Market Studio’s verified calcSMA and calcEMA mathematical functions on NSE equity OHLC candles.',
            deepDive:
              'Institutional desks frequently use 20-EMA and 50-SMA on Daily charts (Golden Cross: 50 crossing above 200) and 9-EMA / 21-EMA + VWAP on 5-minute intraday charts.',
            visualStage: 0,
          },
          {
            title: 'Using Moving Averages as Dynamic Pullback Support (Not Just Crossovers)',
            subtitle: 'Higher R:R entries with trend alignment',
            concept:
              'Waiting for a fast/slow crossover often enters late after half the intraday move is gone. Instead, once price trades above VWAP with 9-EMA > 21-EMA fanning upward, wait for a controlled pullback to touch the rising 9-EMA or 21-EMA and enter on a bullish resumption candle.',
            indianAnalogy:
              'Do not jump onto a speeding train midway—wait for it to briefly slow at the 9-EMA station before boarding safely.',
            internalWorking:
              'Slope Filter: Only take long EMA pullbacks when BOTH 9-EMA and 21-EMA are visibly sloping upward and separated cleanly (avoid tangled flat lines).',
            realWorldApplication:
              'Overlay 9-EMA, 21-EMA, and VWAP inside Technical Analysis or Backtesting Studio to test trend-day continuation setups.',
            historicalExample:
              'On directional NIFTY trend days, 5-minute price pullbacks routinely respect the rising 21-EMA 3–4 times before the afternoon close.',
            deepDive:
              'Always pair Moving Average crossovers with ADX > 22 or VWAP trend filter so flat midday ranges do not chop your capital.',
            visualStage: 1,
          },
        ],
        quiz: [
          {
            question: 'Why does an EMA(9) react faster to sudden intraday price reversals than an SMA(9)?',
            options: [
              'EMA ignores closing prices',
              'EMA assigns a higher exponential smoothing weight α = 2/(n+1) to the most recent candles rather than equal weights',
              'SMA only works on weekly charts',
              'EMA uses future candles',
            ],
            correctIndex: 1,
            explanation: 'Exponential weighting emphasizes recent price action, reducing lag relative to an equal-weighted SMA.',
          },
          {
            question: 'What happens to a pure 9/21 EMA crossover system during a flat, sideways intraday range?',
            options: [
              'It produces guaranteed profits',
              'It suffers repeated lagging whipsaw losses as the two averages tangle back and forth',
              'It automatically converts into VWAP',
              'It eliminates brokerage charges',
            ],
            correctIndex: 1,
            explanation: 'Moving averages are trend-following tools and require a range/volatility filter (like ADX or VWAP slope) to avoid sideways chop.',
          },
        ],
      },
    ],
  },
  {
    number: 26,
    level: 2,
    levelLabel: 'Level 2: Intermediate',
    title: 'Futures Trading: Margin, Daily MTM, Cost-of-Carry & Rollover',
    summary:
      'Dedicated Indian Futures trading module covering linear 1-Delta leverage, Cost-of-Carry basis, daily Mark-to-Market (MTM) cash settlement, margin calls, and monthly rollover.',
    lessons: [
      {
        id: 't5-futures-mtm-rollover',
        chapterNumber: 26,
        title: 'Futures Mechanics: Leverage, Daily MTM Settlement, Basis & Rollover',
        durationMin: 14,
        topics: ['Futures Contracts', 'Cost-of-Carry Pricing', 'Basis & Contango', 'Daily Mark-to-Market (MTM)', 'Margin Calls', 'Monthly Rollover'],
        visualType: 'futures_mtm_sim',
        advantages: [
          'Pure linear 1-Delta exposure with ZERO Theta time-decay drag and ZERO Implied Volatility crush.',
          'Allows seamless short-selling of NIFTY/stocks over multi-day swings without intraday MIS square-off limits.',
        ],
        disadvantages: [
          'High 4×–7× leverage amplifies small adverse gaps into severe margin calls and rapid capital loss.',
          'Carrying long futures across months incurs recurring Cost-of-Carry rollover spread drag.',
        ],
        commonMistakes: [
          'Funding an account with ONLY the exact minimum SPAN margin (leaving zero buffer for routine 2–3 day MTM swings).',
          'Forgetting that Indian single-stock futures settle via mandatory physical share delivery if held past expiry.',
        ],
        steps: [
          {
            title: 'Cost-of-Carry Pricing & Futures Basis',
            subtitle: 'Why NIFTY Futures usually trade at a premium to NIFTY Spot',
            concept:
              'A Futures contract is a binding agreement to buy or sell an asset at a predetermined expiry date. Because a Futures buyer pays only ~14%–20% margin upfront while earning interest on the remaining ~80% cash, Futures trade above Spot by the risk-free financing rate (Cost-of-Carry) minus expected dividends.',
            indianAnalogy:
              'Booking a car today with 15% down-payment and paying the remaining 85% next month costs slightly more than paying 100% cash today because the dealer finances that extra month.',
            internalWorking:
              'Fair Future Price F = S × e^((r − q)·T), where S = Spot, r = Indian T-bill rate (~6.8%), q = dividend yield, T = Days/365. Basis = Future − Spot converges strictly to ₹0 at expiry.',
            realWorldApplication:
              'Adjust Spot, Margin %, and Days to Expiry in the Futures MTM Simulator above to watch Cost-of-Carry basis and leverage multiple update in real time.',
            historicalExample:
              'NSE NIFTY 50 Futures (revised lot size 75 effective Nov 2024) trade in three concurrent monthly cycles: Near-Month, Next-Month, and Far-Month.',
            deepDive:
              'When Futures trade below Spot (Backwardation / Discount), it typically signals either a large upcoming ex-dividend payout or heavy institutional short hedging.',
            visualStage: 0,
          },
          {
            title: 'Daily Mark-to-Market (MTM), Margin Calls & Rollover',
            subtitle: 'Cash settlement every single evening at 3:30 PM IST',
            concept:
              'Unlike delivery shares where unrealized losses stay on paper, Futures profits and losses are settled in real cash EVERY single evening via Mark-to-Market (MTM). If cumulative MTM losses push your margin below maintenance threshold, your broker issues an immediate Margin Call or squares off your position.',
            indianAnalogy:
              'MTM is like settling a friendly score in cash every single night rather than waiting until the end of the month—if your wallet runs dry on Day 4, you are forced out even if you would have won on Day 6.',
            internalWorking:
              'Daily MTM = (Today’s Settlement Close − Prior Settlement Close) × Lot Size. Rollover = Closing Near-Month Future + Opening Next-Month Future (paying the calendar rollover spread).',
            realWorldApplication:
              'Keep at least 2×–3× the exchange initial margin in cash/liquid collateral per futures lot so routine 3% swings never trigger forced margin liquidation.',
            historicalExample:
              'NSE Clearing (NCL) computes daily settlement prices from the weighted average of the final 30 minutes (15:00–15:30 IST) and debits/credits MTM on T+1 morning.',
            deepDive:
              'High rollover percentage (>75%) accompanied by rising rollover spread signals strong institutional conviction carrying long positions into the next monthly series.',
            visualStage: 1,
          },
        ],
        quiz: [
          {
            question: 'Why does a NIFTY 1-month Future typically trade at a premium above NIFTY Spot?',
            options: [
              'Because SEBI adds a random fee',
              'Because of Cost-of-Carry (risk-free interest earned on capital saved by posting only partial margin upfront, minus dividends)',
              'Because futures have positive Theta decay',
              'Because spot cannot move',
            ],
            correctIndex: 1,
            explanation: 'Cost-of-Carry F = S·e^((r−q)T) prices the financing advantage of deferred full payment.',
          },
          {
            question: 'How are gains and losses settled on an open NSE Futures contract held for 5 trading days?',
            options: [
              'Only once at the end of the financial year',
              'Daily in cash via Mark-to-Market (MTM) settlement based on each day’s closing settlement price',
              'Only when the investor submits a paper form',
              'They are never settled until expiry',
            ],
            correctIndex: 1,
            explanation: 'NCL settles Futures MTM daily in cash, crediting gains and debiting losses every evening.',
          },
        ],
      },
    ],
  },
  {
    number: 27,
    level: 4,
    levelLabel: 'Level 4: Professional',
    title: 'Indian Stock Market & F&O Taxation (Finance Act 2024)',
    summary:
      'Dedicated Indian tax module separating Delivery Equity STCG (20% Sec 111A), LTCG (12.5% above ₹1.25L Sec 112A), Speculative Intraday vs Non-Speculative F&O Business Income, and loss carry-forward rules.',
    lessons: [
      {
        id: 't5-indian-capital-gains-tax',
        chapterNumber: 27,
        title: 'Indian Equity & F&O Taxation: STCG, LTCG, Business Income & Loss Carry-Forward',
        durationMin: 13,
        topics: ['STCG 20% (Sec 111A)', 'LTCG 12.5% (Sec 112A)', '₹1.25L Exemption', 'Speculative Intraday vs F&O', 'ITR Loss Carry-Forward'],
        visualType: 'indian_tax_estimator',
        advantages: [
          'Tax-loss harvesting and holding past 12 months legitimately saves thousands of rupees in annual Indian tax drag.',
          'Filing ITR before the due date preserves capital and F&O losses for up to 8 assessment years.',
        ],
        disadvantages: [
          'Mixing up Speculative Intraday losses (4-year carry-forward, set off ONLY against speculative profits) with F&O losses leads to defective ITR filings.',
        ],
        commonMistakes: [
          'Skipping ITR filing in a loss year—forfeiting the legal right to carry forward losses against future profitable years.',
          'Assuming F&O profits are taxed at 20% STCG instead of Non-Speculative Business Income at your marginal income slab.',
        ],
        steps: [
          {
            title: 'Delivery Equities: STCG (Sec 111A) vs LTCG (Sec 112A)',
            subtitle: 'Finance (No. 2) Act 2024 rates effective July 23, 2024',
            concept:
              'Listed Indian equities held for ≤ 12 months generate Short-Term Capital Gains (STCG) taxed at a flat 20% (+ 4% Health & Education Cess) under Section 111A. Shares held strictly > 12 months generate Long-Term Capital Gains (LTCG) under Section 112A: the first ₹1,25,000 per financial year is exempt, and gains above ₹1.25L are taxed at 12.5% (+ 4% Cess).',
            indianAnalogy:
              'Holding a quality equity past Day 366 unlocks both a ₹1.25 Lakh tax-free coupon every April-to-March year and a steep drop in tax rate from 20% down to 12.5%.',
            internalWorking:
              'STCG Tax = 20% × STCG; LTCG Tax = 12.5% × max(0, LTCG − ₹1,25,000). Total Tax includes 4% Cess (and surcharge if applicable). Dividends are taxed at marginal slab rates (with 10% TDS above ₹5,000/company/FY).',
            realWorldApplication:
              'Use the configurable Indian Capital Gains Tax Estimator above to model your STCG, LTCG, Intraday, and F&O tax liability—and tweak rate sliders to simulate future Union Budget changes.',
            historicalExample:
              'Union Budget 2024 (Finance (No. 2) Act, 2024) revised listed equity STCG from 15% to 20%, LTCG from 10% to 12.5%, and raised annual LTCG exemption from ₹1,00,000 to ₹1,25,000 effective July 23, 2024.',
            deepDive:
              'Tax-Gain Harvesting: Long-term investors can realize up to ₹1,25,000 of LTCG each financial year tax-free and step up their cost basis—watch out only for delivery STT (0.2% round-trip) and DP charges.',
            visualStage: 0,
          },
          {
            title: 'Intraday Speculative vs F&O Non-Speculative Business Income',
            subtitle: 'Section 43(5), Turnover rules, and Loss Carry-Forward deadlines',
            concept:
              'Equity Intraday profit/loss is classified as Speculative Business Income (taxed at slab rate; losses carry forward max 4 years and offset ONLY speculative gains). Futures & Options (F&O) is classified as Non-Speculative Business Income under Section 43(5) (taxed at slab rate; losses carry forward max 8 years and can offset any business income except salary).',
            indianAnalogy:
              'Think of Indian tax law as keeping four strictly separated piggy banks (STCG, LTCG, Intraday Speculative, F&O Business)—each has its own tax rate and strict rules on which losses can offset which profits.',
            internalWorking:
              'F&O Tax Turnover (ICAI Guidance Note) = Σ|Profit per trade| + Σ|Loss per trade| (NOT total contract notional value). Deductible expenses (brokerage, internet, advisory, depreciation) require proper books under ITR-3.',
            realWorldApplication:
              'Always download your broker’s annual Tax P&L statement in April and file ITR strictly before the Section 139(1) due date (July 31 for non-audit individuals) to preserve carry-forward losses.',
            historicalExample:
              'Section 43(5) of the Income Tax Act, 1961 explicitly exempts recognized stock-exchange F&O derivatives from speculative classification, placing them under regular non-speculative business income.',
            deepDive:
              'STCL (Short-Term Capital Loss) can offset BOTH STCG and LTCG, whereas LTCL (Long-Term Capital Loss) can offset ONLY LTCG—always check set-off ordering before March 31.',
            visualStage: 1,
          },
        ],
        quiz: [
          {
            question: 'Under India’s Finance (No. 2) Act 2024 (effective July 23, 2024), what is the base LTCG tax on ₹2,25,000 of listed equity long-term gains (>12 months)?',
            options: [
              '₹0',
              '₹12,500 (12.5% on ₹1,00,000 taxable gain above the ₹1,25,000 annual exemption, before 4% cess)',
              '₹45,000 (20%)',
              '₹28,125 (12.5% on full ₹2.25L)',
            ],
            correctIndex: 1,
            explanation: 'Taxable LTCG = ₹2,25,000 − ₹1,25,000 exemption = ₹1,00,000; 12.5% of ₹1,00,000 = ₹12,500 (+ 4% cess = ₹13,000).',
          },
          {
            question: 'How is Indian Futures & Options (F&O) trading income classified under Section 43(5) of the Income Tax Act?',
            options: [
              'Long-Term Capital Gain',
              'Non-Speculative Business Income (taxed at marginal income slab; losses carry forward up to 8 years if ITR is filed on time)',
              'Tax-free agricultural income',
              'Lottery winnings at 30% flat',
            ],
            correctIndex: 1,
            explanation: 'Recognized-exchange F&O is Non-Speculative Business Income reported in ITR-3.',
          },
        ],
      },
    ],
  },
];

// ============================================================================
// COMPLETE 12-SECTION ENRICHMENT METADATA FOR ALL 19 NEW GRANULAR LESSONS
// (Strictly intra-track prerequisites + explicit cross-track related links!)
// ============================================================================

export const GRANULAR_LESSON_ENRICHMENT: Record<string, LessonRichMetadata> = {
  't1-slm-vs-sll-orders': {
    trackId: 'general',
    difficulty: 'Intermediate',
    prerequisites: ['ch02-orderbook-marketcap'],
    recommendedNextId: 'ch18-indices-corporate-actions',
    relatedCrossLinks: ['t3-daily-loss-kill-switch', 'ch09-intraday-vwap-risk'],
    learningObjectives: [
      'Contrast Stop-Loss Market (SL-M) execution speed against Stop-Loss Limit (SL-L) price protection.',
      'Calculate optimal Trigger-to-Limit buffers and understand why NSE discontinued SL-M on Options.',
      'Quantify overnight gap slippage risk on conditional exchange orders.',
    ],
    formulaExplanation:
      'Long Exit SL-L: LimitPrice ≤ TriggerPrice < LTP. Buffer% = (Trigger − Limit) / Trigger. Slippage = max(0, Trigger − FillPrice).',
    numericalExample: [
      'Simulated Long Entry ₹1,000 (100 sh), SL Trigger ₹970, SL-L Limit ₹965 (0.51% buffer).',
      'Scenario A (Normal dip to ₹968): Both SL-M and SL-L fill at ₹968 (−₹3,200 loss, ₹2 slippage).',
      'Scenario B (Gap-down to ₹956): SL-M exits at ₹956 (−₹4,400); SL-L stays UNFILLED above market with open downside exposure!',
    ],
    historicalProof: {
      instrument: 'NSE Options SL-M Discontinuation Circular',
      exchange: 'NSE',
      symbol: 'NSE Equity Derivatives (Options)',
      historicalDate: 'September 27, 2021',
      dataSource: 'NSE India Official Circular (NSE/FAOP/49581)',
      dataStatus: 'HISTORICAL',
      summary:
        'Effective September 27, 2021, NSE discontinued SL-M orders in the Options segment to curb freak-trade fills, requiring traders to use SL-L with controlled limit buffers.',
    },
    practicalExperiment: {
      prompt: 'Drag the Market Drop / Gap slider below your SL-L Limit inside the simulator above to see SL-L skip execution while SL-M fills.',
      targetSection: 'practice',
      targetLabel: 'Test SL Orders in Practice',
    },
    realWorldUseCases: [
      'Placing SL-L with a 0.4% buffer in liquid large-caps and 3–5% buffer in index options.',
      'Using GTT SL-L orders to protect swing holdings overnight without re-entering daily.',
    ],
    assignment: 'In the SL-M vs SL-L lab above, find the exact Limit Price buffer needed to guarantee a fill when a stock gaps −2% below your ₹970 trigger.',
    summary: 'SL-M prioritizes exit certainty while SL-L prioritizes price ceiling—choose the right buffer for segment liquidity and exchange rules.',
  },

  't1-brokerage-stt-charges': {
    trackId: 'general',
    difficulty: 'Advanced',
    prerequisites: ['ch18-indices-corporate-actions'],
    recommendedNextId: 't1-clearing-settlement-microstructure',
    relatedCrossLinks: ['ch20-intraday-oscillators-scalping', 't5-indian-capital-gains-tax'],
    learningObjectives: [
      'Break down all 6 line items on an Indian Contract Note (Brokerage, STT, Exchange Txn, SEBI Fee, Stamp Duty, 18% GST).',
      'Compute exact Points-to-Breakeven across Delivery, Intraday, Futures, and Options.',
      'Apply the October 2024 revised F&O STT rates to evaluate trading strategy drag.',
    ],
    formulaExplanation:
      'TotalCost = Brokerage + STT + ExchangeTxn + SEBI(₹10/Cr) + StampDuty(Buy) + 0.18×(Brokerage + ExchangeTxn + SEBI). BreakevenPts = TotalCost / Qty.',
    numericalExample: [
      'Simulated Intraday Buy 100 sh @ ₹1,000, Sell 100 sh @ ₹1,012 (Gross Profit = ₹1,200).',
      'Brokerage ₹40 + Sell STT (0.025%) ₹25.30 + Exchange/SEBI ~₹6.20 + Buy Stamp Duty ₹3.00 + 18% GST ~₹8.30 ≈ ₹82.80 total cost.',
      'Net Credited Profit = ₹1,117.20; Breakeven = ₹0.83/share before bid-ask spread.',
    ],
    historicalProof: {
      instrument: 'Finance (No. 2) Act 2024 Revised STT Schedule & SEBI True-to-Label Circular',
      exchange: 'NSE/BSE',
      symbol: 'Cash / Futures / Options Segments',
      historicalDate: 'October 1, 2024',
      dataSource: 'Ministry of Finance India & SEBI Circulars',
      dataStatus: 'HISTORICAL',
      summary:
        'Effective October 1, 2024, Indian Options sell STT rose to 0.1% of premium, Futures sell STT rose to 0.02%, and SEBI mandated uniform true-to-label exchange transaction charges.',
    },
    practicalExperiment: {
      prompt: 'Switch between Equity Delivery, Intraday, Futures, and Options inside the Charges Calculator above and compare Points-to-Breakeven on ₹1,00,000 turnover.',
      targetSection: 'tools',
      targetLabel: 'Open Full Charges & Tax Suite',
    },
    realWorldUseCases: [
      'Auditing contract notes to verify broker fee accuracy.',
      'Rejecting scalping setups whose expected target is less than 4× round-trip statutory costs.',
    ],
    assignment: 'Compare total round-trip charges on 100 shares @ ₹1,000 in Equity Delivery vs Equity Intraday using the calculator above and record the STT difference.',
    summary: 'Gross edge means nothing until net of brokerage, STT, stamp duty, exchange fees, and 18% GST—always know your exact breakeven before entering.',
  },

  't1-clearing-settlement-microstructure': {
    trackId: 'general',
    difficulty: 'Professional',
    prerequisites: ['t1-brokerage-stt-charges'],
    relatedCrossLinks: ['ch17-fintech-system-architecture', 'ch21-options-hedging-margin'],
    learningObjectives: [
      'Explain Central Counterparty (CCP) Novation by NCL/ICCL and India’s T+1 / optional T+0 settlement architecture.',
      'Navigate SEBI Peak Margin intraday snapshots, Early Pay-In (EPI), and short-delivery auction penalties.',
      'Understand SEBI client-fund upstreaming safeguards.',
    ],
    formulaExplanation:
      'Overnight F&O Margin Rule: ≥50% Cash/Cash-Equivalents + ≤50% Pledged Collateral (after haircut). Peak Margin Compliance = min(4 Intraday Snapshots) ≥ Required Margin.',
    numericalExample: [
      'Required F&O Margin = ₹2,00,000 → Maintain ≥ ₹1,00,000 in Cash/LiquidBees + up to ₹1,00,000 in pledged equity collateral.',
      'Closing a long protective hedge leg 2 minutes before closing a short option temporarily spikes margin from ₹65,000 to ₹1,55,000—causing a ₹90,000 Peak Margin shortfall if caught in a snapshot.',
    ],
    historicalProof: {
      instrument: 'SEBI T+1 Settlement, Optional T+0 Beta & Peak Margin Milestones',
      exchange: 'NSE/BSE',
      symbol: 'NCL / ICCL Clearing Infrastructure',
      historicalDate: 'Sept 1, 2021 (Peak Margin) · Jan 27, 2023 (T+1) · Mar 28, 2024 (T+0 Beta)',
      dataSource: 'SEBI & NSE Clearing Limited Official Releases',
      dataStatus: 'HISTORICAL',
      summary:
        'India transitioned all equities to T+1 settlement by January 2023, instituted 100% Peak Margin reporting by September 2021, and piloted optional T+0 same-day settlement in March 2024.',
    },
    practicalExperiment: {
      prompt: 'Trace all 5 clearing & depository hops in the animated pipeline above, then inspect live exchange feed status in Live Market.',
      targetSection: 'live-market',
      targetLabel: 'Inspect Live Exchange Feeds',
    },
    realWorldUseCases: [
      'Sequencing multi-leg F&O entries and exits to avoid Peak Margin penalties.',
      'Maintaining 50:50 cash-to-collateral ratio to avoid daily delayed-payment interest.',
    ],
    assignment: 'Document the exact buy/exit leg sequence for a hedged spread in your Personal Notes to remain 100% compliant with SEBI Peak Margin snapshots.',
    summary: 'India’s clearing infrastructure eliminates counterparty default via NCL/ICCL novation and T+1 settlement—respect Peak Margin snapshots and collateral rules.',
  },

  't2-balance-sheet-solvency': {
    trackId: 'investing',
    difficulty: 'Intermediate',
    prerequisites: ['ch04-financial-statements-ratios'],
    recommendedNextId: 't2-cash-flow-statement',
    relatedCrossLinks: ['ch19-dcf-valuation-styles'],
    learningObjectives: [
      'Read Assets, Liabilities, and Shareholders’ Equity on an Ind-AS Schedule III Balance Sheet.',
      'Calculate Book Value per Share, Debt-to-Equity, and Interest Coverage Ratio.',
      'Distinguish industrial leverage limits from Bank/NBFC balance sheet structures.',
    ],
    formulaExplanation:
      'Assets = Liabilities + Equity. Book Value/Share = Equity / Shares. Debt-to-Equity = Total Debt / Equity. Interest Coverage = EBIT / Interest Expense.',
    numericalExample: [
      'Simulated Manufacturer: EBIT ₹380 Cr, Interest ₹25 Cr, Equity ₹1,200 Cr, Total Debt ₹360 Cr, 10 Cr shares.',
      'Book Value/Share = ₹120; Debt-to-Equity = 0.30×; Interest Coverage = 380 / 25 = 15.2× (FORTRESS solvency).',
      'If Debt jumps to ₹1,800 Cr and Interest to ₹180 Cr, Coverage collapses to 2.1× (STRESSED).',
    ],
    historicalProof: {
      instrument: 'Ind-AS Schedule III Balance Sheet & Insolvency and Bankruptcy Code (IBC)',
      exchange: 'NSE/BSE',
      symbol: 'Listed Indian Non-Financial Corporates',
      historicalDate: '2016 (IBC Enactment) · FY2020–FY2025 Ind-AS Filings',
      dataSource: 'MCA Schedule III & SEBI LODR Disclosures',
      dataStatus: 'HISTORICAL',
      summary:
        'Indian listed firms report audited Ind-AS Balance Sheets every March 31; post-IBC corporate restructurings proved how low Interest Coverage (<2×) erases equity holders rapidly during rate spikes.',
    },
    practicalExperiment: {
      prompt: 'Increase Total Debt and Interest Expense sliders in the Solvency Analyzer above until Solvency Status flips from FORTRESS to STRESSED.',
      targetSection: 'research',
      targetLabel: 'Audit Live Balance Sheets',
    },
    realWorldUseCases: [
      'Filtering out fragile debt-heavy stocks before RBI interest rate hiking cycles.',
      'Spotting hidden contingent liabilities and rising trade receivables.',
    ],
    assignment: 'Compare Debt-to-Equity and Interest Coverage of one IT/FMCG leader against one capital-intensive peer in Fundamental Research.',
    summary: 'Strong Balance Sheets with low Debt-to-Equity and >6× Interest Coverage let businesses survive recessions and acquire weaker rivals.',
  },

  't2-cash-flow-statement': {
    trackId: 'investing',
    difficulty: 'Intermediate',
    prerequisites: ['t2-balance-sheet-solvency'],
    recommendedNextId: 't2-valuation-multiples',
    relatedCrossLinks: ['ch19-dcf-valuation-styles'],
    learningObjectives: [
      'Break down Operating (CFO), Investing (CFI), and Financing (CFF) cash flows.',
      'Calculate Free Cash Flow (FCF) and 3-year CFO/PAT earnings-quality conversion.',
      'Separate healthy growth-capex outflows from deteriorating working-capital traps.',
    ],
    formulaExplanation:
      'Free Cash Flow (FCF) = CFO − Capex. Cash Conversion = Cumulative CFO / Cumulative PAT. FCF Yield = FCF / Market Cap.',
    numericalExample: [
      'Simulated Consumer Business: Net Profit (PAT) ₹260 Cr, Operating Cash Flow (CFO) ₹245 Cr, Capex ₹65 Cr.',
      'Cash Conversion = 245 / 260 = 94.2% (high quality); Free Cash Flow = 245 − 65 = ₹180 Cr available for dividends/buybacks.',
    ],
    historicalProof: {
      instrument: 'Ind-AS 7 Statement of Cash Flows Disclosure Standard',
      exchange: 'NSE/BSE',
      symbol: 'NSE 500 Corporate Filings',
      historicalDate: 'Mandatory Ind-AS 7 Reporting (FY2017–Present)',
      dataSource: 'ICAI Ind-AS 7 & SEBI Annual Report Filings',
      dataStatus: 'HISTORICAL',
      summary:
        'Ind-AS 7 mandates transparent reconciliation of operating profit to real cash collected, enabling investors to spot receivables buildup before accounting write-offs hit.',
    },
    practicalExperiment: {
      prompt: 'Model 5-year compounding cash earnings in the Fundamentals Lab above, then inspect Cash Flow metrics inside Fundamental Research.',
      targetSection: 'research',
      targetLabel: 'Inspect Company Cash Flows',
    },
    realWorldUseCases: [
      'Rejecting "paper-profit" companies whose 3-year cumulative CFO lags Net Profit below 70%.',
      'Identifying cash-generative franchises capable of funding debt-free expansion.',
    ],
    assignment: 'Check CFO vs PAT for two Indian large-caps in Fundamental Research and note which converts a higher share of profit into free cash.',
    summary: 'Revenue is vanity, Profit is sanity, and Free Cash Flow is reality—always verify that reported earnings actually reach the company’s bank account.',
  },

  't2-valuation-multiples': {
    trackId: 'investing',
    difficulty: 'Intermediate',
    prerequisites: ['t2-cash-flow-statement'],
    recommendedNextId: 'ch19-dcf-valuation-styles',
    relatedCrossLinks: ['ch04-financial-statements-ratios'],
    learningObjectives: [
      'Evaluate stocks cleanly using P/E, P/B, PEG, ROE, and ROCE within peer context.',
      'Apply DuPont decomposition to separate genuine operational moats from debt leverage.',
      'Avoid cyclical low-P/E value traps and high-PEG glamour bubbles.',
    ],
    formulaExplanation:
      'P/E = Price/EPS; P/B = Price/BV; PEG = (P/E)/EPS_Growth%; ROCE = EBIT/(Equity+Debt); DuPont ROE = NetMargin × AssetTurnover × Leverage.',
    numericalExample: [
      'Simulated Company: Price ₹520, EPS ₹26 → P/E = 20×; Growth 16% → PEG = 1.25; Book Value ₹120 → P/B = 4.33×.',
      'ROE = 21.7% and ROCE = 24.4% — strong capital efficiency at a reasonable PEG.',
    ],
    historicalProof: {
      instrument: 'NIFTY 50 Historical Valuation Band & Sectoral ROCE Benchmarks',
      exchange: 'NSE',
      symbol: 'NIFTY 50 / Sector Indices',
      historicalDate: '2014–2024 10-Year Valuation Cycle',
      dataSource: 'NSE Indices Limited Historical P/E & P/B Reports',
      dataStatus: 'HISTORICAL',
      summary:
        'Over the past decade, NIFTY 50 valuation multiples cycled primarily between 18× and 24× trailing earnings, demonstrating why paying extreme multiples compresses future forward returns.',
    },
    practicalExperiment: {
      prompt: 'Tune Share Price, EBIT, Debt, and EPS Growth in the Ratio Analyzer above and observe how PEG and ROCE respond simultaneously.',
      targetSection: 'screener',
      targetLabel: 'Filter Ratios in Screener',
    },
    realWorldUseCases: [
      'Screening high-ROCE (>18%) businesses trading below PEG 1.5.',
      'Using P/B vs ROE to value Indian private and PSU banks accurately.',
    ],
    assignment: 'Open Stock Screener, filter for ROE > 18% and reasonable P/E, and record two companies with contrasting P/B ratios.',
    summary: 'Great investing marries high business quality (ROCE > 18%) with disciplined entry valuation (sensible P/E and PEG).',
  },

  't2-ipo-drhp-evaluation': {
    trackId: 'investing',
    difficulty: 'Advanced',
    prerequisites: ['ch19-dcf-valuation-styles'],
    recommendedNextId: 'ch15-portfolio-construction',
    relatedCrossLinks: ['ch01-how-market-works'],
    learningObjectives: [
      'Differentiate Value, Growth, Quality (QARP), and Dividend investing philosophies.',
      'Audit SEBI-filed IPO DRHP/RHP documents across 5 forensic pillars.',
      'Detect Offer-for-Sale (OFS) exits, weak CFO conversion, and related-party red flags.',
    ],
    formulaExplanation:
      'DRHP Audit Score = Σ(FreshIssue + CFO/PAT + PeerValuation + RPT/Contingent + AuditorCleanliness) out of 100.',
    numericalExample: [
      'Simulated IPO: ₹1,000 Cr issue = ₹200 Cr Fresh + ₹800 Cr OFS (80% exit), P/E 62× vs listed peer median 28×, CFO/PAT = 0.45.',
      'Audit Score = 40/100 → AVOID despite social-media GMP hype.',
    ],
    historicalProof: {
      instrument: 'SEBI ICDR DRHP/RHP Prospectus Mandate & Anchor Lock-In Rules',
      exchange: 'NSE/BSE',
      symbol: 'Indian Mainboard IPO Universe',
      historicalDate: 'SEBI ICDR Regulations 2018 (Amended 2022–2024)',
      dataSource: 'SEBI & NSE IPO Portal',
      dataStatus: 'HISTORICAL',
      summary:
        'SEBI requires every Indian IPO issuer to disclose 3-year restated cash flows, Basis for Issue Price peer comparisons, and 30/90-day anchor lock-ins publicly before bidding.',
    },
    practicalExperiment: {
      prompt: 'Toggle each of the 5 forensic pillars in the DRHP Red-Flag Checklist above, then inspect live Active & Upcoming IPOs in the IPO Center.',
      targetSection: 'ipo',
      targetLabel: 'Audit Live IPOs in IPO Center',
    },
    realWorldUseCases: [
      'Evaluating real active NSE/BSE IPOs systematically before approving UPI ASBA mandates.',
      'Checking post-listing 30-day and 90-day anchor lock-in unlock dates.',
    ],
    assignment: 'Pick one active or upcoming IPO in the IPO Center and score it against all 5 DRHP pillars inside your Personal Notes.',
    summary: 'Skip unregulated GMP chatter—audit Fresh vs OFS split, cash conversion, peer valuation, and governance before committing capital to any IPO.',
  },

  't2-portfolio-monitoring-sell-discipline': {
    trackId: 'investing',
    difficulty: 'Professional',
    prerequisites: ['ch15-portfolio-construction'],
    relatedCrossLinks: ['t5-indian-capital-gains-tax', 'ch23-psychology-indian-taxation'],
    learningObjectives: [
      'Establish a disciplined quarterly SEBI LODR earnings review routine.',
      'Apply objective Hold, Trim, and Exit rules based on thesis integrity, ROCE floors, and concentration caps.',
      'Execute tax-aware rebalancing aligned with India’s 12-month LTCG threshold.',
    ],
    formulaExplanation:
      'Action Engine: EXIT if ThesisBroken OR ROCE < QualityFloor; TRIM if Weight > MaxCap OR Valuation > 1.8× Median; else HOLD.',
    numericalExample: [
      'Simulated Holding: Grew from 12% to 31% of portfolio at 68× P/E (5Y median 32×) with ROCE still strong at 22%.',
      'Thesis is intact (do NOT panic exit), but Weight exceeds 20% cap → TRIM back to 20% using >12-month LTCG lots to cap concentration risk.',
    ],
    historicalProof: {
      instrument: 'SEBI LODR Regulation 33 Quarterly Financial Reporting Calendar',
      exchange: 'NSE/BSE',
      symbol: 'All Listed Indian Equities',
      historicalDate: 'SEBI LODR Regulations (Continuous Quarterly Filings)',
      dataSource: 'SEBI & NSE Corporate Announcements',
      dataStatus: 'HISTORICAL',
      summary:
        'Mandatory 45-day quarterly and 60-day annual reporting windows give Indian long-term investors structured checkpoints to monitor business health without daily noise.',
    },
    practicalExperiment: {
      prompt: 'Evaluate all three sample holdings in the Portfolio Monitoring Exercise above and test how changing your Weight Cap and ROCE Floor changes the recommended decision.',
      targetSection: 'practice',
      targetLabel: 'Review Portfolio in Practice',
    },
    realWorldUseCases: [
      'Running a quarterly 4-point scorecard after Q1–Q4 results.',
      'Comparing annual portfolio XIRR against NIFTY 500 TRI.',
    ],
    assignment: 'Write a 3-line Sell Policy (Thesis Break, Weight Cap, Valuation Extreme) in your Personal Notes before making your next long-term buy.',
    summary: 'Great compounding comes from holding intact winners through routine volatility while ruthlessly exiting broken theses and trimming extreme over-concentration.',
  },

  't3-gap-up-gap-down': {
    trackId: 'intraday',
    difficulty: 'Beginner',
    prerequisites: ['ch05-price-action-structure'],
    recommendedNextId: 'ch06-candlestick-mastery',
    relatedCrossLinks: ['ch02-orderbook-marketcap'],
    learningObjectives: [
      'Understand how NSE’s 09:00–09:08 IST Pre-Open Call Auction discovers opening Gap-Up and Gap-Down prices.',
      'Distinguish Common, Breakaway, and Exhaustion gaps using opening volume multiples.',
      'Apply disciplined first-15-minute range rules instead of trading chaotic 09:15:01 ticks.',
    ],
    formulaExplanation:
      'Gap (%) = [(Open_t − Close_{t−1}) / Close_{t−1}] × 100. Breakaway Filter: |Gap| ≥ 1.5% AND 09:15–09:30 Volume ≥ 1.8× Avg.',
    numericalExample: [
      'Prev Close = ₹1,000; 09:08 Equilibrium Open = ₹1,022 (+2.2% Gap-Up) on 2.1× opening volume.',
      'Holding above first 15-min high and VWAP signals Breakaway Gap continuation—shorting blindly risks a trend-day squeeze.',
    ],
    historicalProof: {
      instrument: 'NSE Pre-Open Call Auction Session Framework',
      exchange: 'NSE',
      symbol: 'NSE Cash Equities',
      historicalDate: 'Launched October 18, 2010 (Active Daily 09:00–09:15 IST)',
      dataSource: 'NSE India Market Timings & Pre-Open Circulars',
      dataStatus: 'HISTORICAL',
      summary:
        'NSE’s pre-open call auction absorbs overnight global cues and corporate disclosures into a single equilibrium opening print at 09:08 IST before continuous trading starts at 09:15.',
    },
    practicalExperiment: {
      prompt: 'Vary Opening Gap % and Opening Volume Multiple in the Gap Simulator above to observe when a gap flips from Fade Candidate to Breakaway Continuation.',
      targetSection: 'live-market',
      targetLabel: 'Inspect Opening Movers',
    },
    realWorldUseCases: [
      'Marking Prior Day High/Low/Close before 09:15 IST.',
      'Avoiding emotional market orders in the first 3 minutes of earnings gap opens.',
    ],
    assignment: 'Before tomorrow’s session, pick two NIFTY 50 stocks that gapped >1% and log whether they held or filled their opening gap by 10:30 IST.',
    summary: 'Never assume every gap must fill—let opening volume and the first 15-minute structure reveal whether institutions are driving continuation or fading exhaustion.',
  },

  't3-false-breakout-retest': {
    trackId: 'intraday',
    difficulty: 'Intermediate',
    prerequisites: ['ch06-candlestick-mastery'],
    recommendedNextId: 't3-moving-averages-sma-ema',
    relatedCrossLinks: ['ch07-chart-patterns'],
    learningObjectives: [
      'Spot low-volume False Breakouts (Bull/Bear Traps) before getting caught on the wrong side of liquidity sweeps.',
      'Apply candle-close + ≥1.5× volume breakout confirmation rules.',
      'Execute tighter-stop Pullback & Retest entries based on Resistance-turned-Support role reversal.',
    ],
    formulaExplanation:
      'Breakout Validity = (Close > Resistance) AND (Volume ≥ 1.5× AvgVol_20). Retest R:R Gain = ChasedStopWidth / RetestStopWidth.',
    numericalExample: [
      'Resistance = ₹500. Chasing an extended spike at ₹511 with SL ₹497 risks ₹14/share (1.1:1 R:R to ₹526).',
      'Waiting for a low-volume retest to ₹502 with SL ₹497 cuts risk to ₹5/share → same ₹526 target yields 4.8:1 R:R!',
    ],
    historicalProof: {
      instrument: 'Simulated Intraday Breakout & Retest Microstructure Model',
      exchange: 'NSE',
      symbol: 'Simulated 5m/15m Intraday Model',
      historicalDate: 'Standardized Price-Action Volume Lab',
      dataSource: 'Stock Market Studio Price-Action Engine',
      dataStatus: 'SIMULATED',
      summary:
        'Controlled simulated comparison contrasting a weak-volume 0.95× wick trap against a 2.45× institutional closing breakout followed by a low-volume retest.',
    },
    practicalExperiment: {
      prompt: 'Toggle between "False Breakout Trap" and "Valid Breakout + Retest" in the animated candlestick stage above and compare the volume ratios on Bar 3 and Bar 4.',
      targetSection: 'technical',
      targetLabel: 'Inspect Breakouts on Charts',
    },
    realWorldUseCases: [
      'Waiting for a 5-min or 15-min bar close above intraday resistance rather than buying mid-wick.',
      'Entering retests of broken opening-range highs right near rising VWAP.',
    ],
    assignment: 'Open Technical Analysis on any NIFTY 50 stock, find one failed breakout wick and one successful breakout-retest, and compare their volume bars.',
    summary: 'Patience pays twice in breakout trading: waiting for candle-close + volume avoids traps, and entering retests multiplies Reward-to-Risk.',
  },

  't3-moving-averages-sma-ema': {
    trackId: 'intraday',
    difficulty: 'Intermediate',
    prerequisites: ['t3-false-breakout-retest'],
    recommendedNextId: 'ch08-how-supertrend-works',
    relatedCrossLinks: ['ch16-quant-finance-systems'],
    learningObjectives: [
      'Calculate and contrast Simple Moving Average (SMA) and Exponential Moving Average (EMA) responsiveness.',
      'Apply 9-EMA / 21-EMA intraday trend alignment and dynamic pullback entries.',
      'Filter moving-average whipsaws in sideways sessions using VWAP and ADX.',
    ],
    formulaExplanation:
      'SMA(n) = (1/n)ΣC_i. EMA_t = α·C_t + (1−α)·EMA_{t−1} with α = 2/(n+1).',
    numericalExample: [
      'For EMA(9), α = 2/(9+1) = 0.20 (20% weight on newest bar vs 11.1% on SMA(9)).',
      'If prior EMA(9) = ₹1,500 and new Close = ₹1,520, new EMA(9) = 0.20(1,520) + 0.80(1,500) = ₹1,504.00.',
    ],
    historicalProof: {
      instrument: 'Vectorized SMA & EMA Computation on NSE Equity Series',
      exchange: 'NSE',
      symbol: 'INFY (Daily Reference Series)',
      historicalDate: 'Computed Live via Stock Market Studio Indicator Engine',
      dataSource: 'Stock Market Studio Quant Library (calcSMA / calcEMA)',
      dataStatus: 'SIMULATED',
      summary:
        'Live mathematical comparison of EMA vs SMA crossover signals and lag behavior computed directly by Stock Market Studio’s verified indicator engine.',
    },
    practicalExperiment: {
      prompt: 'Toggle between EMA and SMA in the Crossover Lab above and compare signal timing across Fast (5–20) and Slow (12–50) periods.',
      targetSection: 'design-lab',
      targetLabel: 'Test EMAs in Design Lab',
    },
    realWorldUseCases: [
      'Using 9-EMA / 21-EMA slope to stay strictly on the winning side of intraday trend days.',
      'Entering controlled pullbacks to the rising 21-EMA instead of chasing extended candles.',
    ],
    assignment: 'Open Backtesting Studio and test a 9/21 EMA crossover rule on INFY or RELIANCE, checking Win Rate vs Max Drawdown.',
    summary: 'Moving averages turn chaotic price bars into clear trend structure—use EMA for faster intraday pullbacks and always filter out flat sideways chop.',
  },

  't3-daily-loss-kill-switch': {
    trackId: 'intraday',
    difficulty: 'Advanced',
    prerequisites: ['ch09-intraday-vwap-risk'],
    recommendedNextId: 'ch20-intraday-oscillators-scalping',
    relatedCrossLinks: ['ch23-psychology-indian-taxation', 'ch13-quant-statistics'],
    learningObjectives: [
      'Enforce the 1-2-6 Risk Rule (1% per trade, 2% daily cap, 6% weekly drawdown throttle).',
      'Quantify how a single unchecked tilt afternoon destroys weeks of positive expectancy.',
      'Configure broker-enforced Kill-Switches and hard max-trades-per-day limits.',
    ],
    formulaExplanation:
      'Daily Loss Cap = Capital × MaxDailyLoss%. Remaining Equity after k consecutive 1% losses = Capital × (0.99)^k.',
    numericalExample: [
      'Capital = ₹1,00,000; Daily Cap = 2% (−₹2,000). Trade 1 (−₹950) + Trade 2 (−₹1,100) = −₹2,050 → Kill-Switch locks terminal!',
      'Blocking revenge Trades 3–6 (−₹1,400, −₹2,200, −₹3,100, −₹1,800) saves +₹8,500 in a single afternoon.',
    ],
    historicalProof: {
      instrument: 'SEBI Study on Profit & Loss of Individual Traders in Equity F&O',
      exchange: 'NSE/BSE',
      symbol: 'Indian Retail Intraday & F&O Cohort',
      historicalDate: 'September 23, 2024 (FY22–FY24 Study)',
      dataSource: 'SEBI Department of Economic & Policy Analysis',
      dataStatus: 'HISTORICAL',
      summary:
        'SEBI’s September 2024 empirical study found 91.1% of individual F&O traders lost money in FY24, with overtrading and unchecked loss days amplifying average net losses.',
    },
    practicalExperiment: {
      prompt: 'Switch between "Tilt / Revenge Spiral Day" and "Disciplined Session" in the Daily Kill-Switch Simulator above and adjust your Daily Loss Cap %.',
      targetSection: 'practice',
      targetLabel: 'Log Risk Rules in Journal',
    },
    realWorldUseCases: [
      'Activating your broker’s F&O/Intraday Kill-Switch immediately after hitting −2R.',
      'Setting a strict 3–4 A+ trade daily limit to avoid midday overtrading.',
    ],
    assignment: 'Calculate your personal 1R trade risk and 2R daily rupee kill-switch limit based on ₹1,00,000 virtual capital and write it in Personal Notes.',
    summary: 'You do not need a 90% win rate to survive intraday trading—you need an unbreakable daily loss kill-switch so one emotional day can never sink your account.',
  },

  't4-option-chain-oi-pcr': {
    trackId: 'options',
    difficulty: 'Intermediate',
    prerequisites: ['ch10-derivatives-core'],
    recommendedNextId: 'ch11-options-strategies',
    relatedCrossLinks: ['ch21-options-hedging-margin'],
    learningObjectives: [
      'Read NSE Option Chain Open Interest (OI) and intraday Change in OI from the institutional option-writer perspective.',
      'Calculate Put-Call Ratio (PCR) and Max Pain strike directly from strike-by-strike OI.',
      'Detect short-covering squeezes when spot breaks above major Call OI resistance walls.',
    ],
    formulaExplanation:
      'PCR (OI) = Total Put OI / Total Call OI. Max Pain = argmin_S Σ[max(0, S−K)·CallOI_K + max(0, K−S)·PutOI_K].',
    numericalExample: [
      'Simulated Chain: Total Put OI = 388L, Total Call OI = 474L → PCR = 0.82 (overhead Call writing cap).',
      'Max Put Wall = 24,500 (support), Max Call Wall = 25,000 (resistance), Calculated Max Pain = 24,700.',
    ],
    historicalProof: {
      instrument: 'NSE Option Chain V3 Live OI, PCR & Max Pain Feed',
      exchange: 'NSE',
      symbol: 'NIFTY / BANKNIFTY',
      historicalDate: 'Live NSE V3 Feed via npx nse-bse-mcp',
      dataSource: 'NSE India Option Chain V3 (Options Lab)',
      dataStatus: 'DELAYED',
      summary:
        'Stock Market Studio’s Options Lab streams live NSE V3 Option Chain strike OI, Change in OI, IV, and real-time computed PCR and Max Pain.',
    },
    practicalExperiment: {
      prompt: 'Shift Put Writing and Call Writing intensity sliders in the Option Chain OI Visualizer above to watch PCR and Max Pain recalculate live, then open the live NSE V3 Option Chain.',
      targetSection: 'options-lab',
      targetLabel: 'Open Live NSE V3 Option Chain',
    },
    realWorldUseCases: [
      'Mapping weekly expected NIFTY support/resistance corridors from Max Put OI and Max Call OI strikes.',
      'Spotting rapid intraday Put unwinding to confirm bearish breakdowns.',
    ],
    assignment: 'Open Options Lab, record the live NIFTY Max Call OI wall, Max Put OI wall, PCR, and Max Pain inside your Personal Notes.',
    summary: 'Option Chain OI maps where capital-heavy sellers expect the market to pause—pair OI walls with live price action to catch both range holds and short-covering breakouts.',
  },

  't4-credit-spreads-bull-put-bear-call': {
    trackId: 'options',
    difficulty: 'Advanced',
    prerequisites: ['ch11-options-strategies'],
    recommendedNextId: 't4-straddle-strangle-volatility',
    relatedCrossLinks: ['ch21-options-hedging-margin'],
    learningObjectives: [
      'Construct Bull Put Credit Spreads (bullish/neutral) and Bear Call Credit Spreads (bearish/neutral).',
      'Compute exact Max Profit, capped Max Loss, and Breakeven points.',
      'Execute protective wings first to obtain SEBI hedged SPAN margin relief.',
    ],
    formulaExplanation:
      'MaxProfit = NetCredit × LotSize; MaxLoss = (Width − NetCredit) × LotSize; BullPut BE = ShortPut − NetCredit; BearCall BE = ShortCall + NetCredit.',
    numericalExample: [
      'NIFTY Bull Put Spread (Lot 75): Sell 24,600 PE @ ₹135, Buy 24,400 PE @ ₹65 → Net Credit = ₹70 (₹5,250 Max Profit).',
      'Strike Width = 200 pts → Max Loss = (200 − 70) × 75 = ₹9,750; Breakeven = 24,530.',
    ],
    historicalProof: {
      instrument: 'SEBI Upfront Hedged Margin Framework for Defined-Risk Option Spreads',
      exchange: 'NSE',
      symbol: 'NIFTY Options (Lot Size 75)',
      historicalDate: 'June 1, 2020 (Hedged Margin) · Nov 2024 (Lot Size 75)',
      dataSource: 'SEBI & NSE Clearing (NCL) Specifications',
      dataStatus: 'HISTORICAL',
      summary:
        'SEBI’s revised margin framework lowered margin requirements on hedged credit spreads by 50–65% compared to naked short options while strictly capping tail risk.',
    },
    practicalExperiment: {
      prompt: 'Switch between Bull Put Spread and Bear Call Spread in the interactive Credit Spreads Lab above and adjust T+0 Days Left to watch Theta lift the blue T+0 curve toward max profit.',
      targetSection: 'options-lab',
      targetLabel: 'Build Credit Spread in Options Lab',
    },
    realWorldUseCases: [
      'Selling OTM Bull Put Spreads below strong Put OI support walls after volatility spikes.',
      'Booking 60% of max credit early to eliminate expiry-day Gamma risk.',
    ],
    assignment: 'In the Credit Spreads Lab above, note the exact Breakeven, Max Profit, and Max Loss of the Bear Call Spread and verify the formula by hand.',
    summary: 'Credit spreads turn Theta into an ally while capping worst-case loss—buy the protective wing first, size for max loss, and avoid expiry-hour greed.',
  },

  't4-straddle-strangle-volatility': {
    trackId: 'options',
    difficulty: 'Advanced',
    prerequisites: ['t4-credit-spreads-bull-put-bear-call'],
    recommendedNextId: 't4-iron-condor-butterfly',
    relatedCrossLinks: ['t4-iv-crush-events'],
    learningObjectives: [
      'Compare Long/Short Straddles (ATM) vs Long/Short Strangles (OTM).',
      'Derive upper and lower breakevens and implied move from combined straddle premium.',
      'Recognize unlimited gap risk on naked short volatility structures.',
    ],
    formulaExplanation:
      'Straddle BE = Strike ± (CallPrem + PutPrem). Implied Move (%) ≈ (ATM Call + ATM Put) / Spot.',
    numericalExample: [
      'NIFTY 24,700 Straddle: CE ₹215 + PE ₹185 = ₹400 total premium (1.62% implied move).',
      'Upper Breakeven = 25,100; Lower Breakeven = 24,300. Short Straddle wins inside [24,300, 25,100] but faces uncapped loss outside.',
    ],
    historicalProof: {
      instrument: 'NSE NIFTY Weekly & Monthly Straddle Implied-Move Pricing',
      exchange: 'NSE',
      symbol: 'NIFTY ATM Straddle',
      historicalDate: 'Standard NSE Index Options Microstructure',
      dataSource: 'NSE India Derivatives Specifications',
      dataStatus: 'HISTORICAL',
      summary:
        'Institutional desks use combined ATM NIFTY Straddle prices before RBI policy and Union Budget sessions to quantify the exact percentage swing priced in by options markets.',
    },
    practicalExperiment: {
      prompt: 'Select "Short Straddle (Theta)" in the Payoff Studio above and sweep the Spot cursor across extremes to see how quickly unhedged losses expand.',
      targetSection: 'options-lab',
      targetLabel: 'Model Straddle in Options Lab',
    },
    realWorldUseCases: [
      'Reading ATM straddle price to check whether a stock’s earnings move is already priced in.',
      'Converting overnight short straddles into hedged Iron Butterflies to eliminate gap ruin.',
    ],
    assignment: 'Compute the upper and lower breakevens of an ATM NIFTY straddle using live premiums in Options Lab.',
    summary: 'Straddles and Strangles trade volatility directly—always match Long vs Short volatility to IV regime and never ignore overnight gap risk on short legs.',
  },

  't4-iron-condor-butterfly': {
    trackId: 'options',
    difficulty: 'Advanced',
    prerequisites: ['t4-straddle-strangle-volatility'],
    recommendedNextId: 'ch12-option-greeks-math',
    relatedCrossLinks: ['ch21-options-hedging-margin'],
    learningObjectives: [
      'Combine an OTM Bull Put Spread and OTM Bear Call Spread into a defined-risk Iron Condor.',
      'Contrast Iron Condor’s wide profit plateau against Iron Butterfly’s higher-credit center peak.',
      'Account for 4-leg brokerage/slippage and hedged margin efficiency.',
    ],
    formulaExplanation:
      'Iron Condor Max Profit = NetCredit × LotSize; Max Loss = (WingWidth − NetCredit) × LotSize; BEs = ShortPut − NetCredit & ShortCall + NetCredit.',
    numericalExample: [
      'NIFTY Iron Condor (Lot 75): Sell 24,500 PE (₹98) + Buy 24,300 PE (₹48) + Sell 24,900 CE (₹115) + Buy 25,100 CE (₹52).',
      'Net Credit = (98−48) + (115−52) = ₹113/unit (₹8,475 Max Profit); Max Loss = (200 − 113) × 75 = ₹6,525.',
    ],
    historicalProof: {
      instrument: 'NSE Hedged 4-Leg Range Strategy Margin Efficiency',
      exchange: 'NSE',
      symbol: 'NIFTY Iron Condor (Lot 75)',
      historicalDate: 'SEBI Revised Margin Framework (June 2020–Present)',
      dataSource: 'NSE Clearing (NCL) Portfolio Margin Rules',
      dataStatus: 'HISTORICAL',
      summary:
        'Buying protective outer wings reduces NIFTY 4-leg Iron Condor margin dramatically under NCL’s portfolio SPAN calculation while capping overnight tail risk.',
    },
    practicalExperiment: {
      prompt: 'Select "Iron Condor (Range)" in the Payoff Studio above and verify its bounded flat loss wings compared to the Short Straddle.',
      targetSection: 'options-lab',
      targetLabel: 'Construct Iron Condor in Options Lab',
    },
    realWorldUseCases: [
      'Harvesting steady Theta decay inside post-event range-bound weeks.',
      'Structuring defined-risk income trades for smaller F&O accounts.',
    ],
    assignment: 'Build a 4-leg NIFTY Iron Condor in Options Lab and check its breakeven width vs 1-week expected India VIX range.',
    summary: 'Iron Condors and Iron Butterflies engineer bounded-risk range income—turning volatile short options into disciplined, margin-efficient spreads.',
  },

  't4-iv-crush-events': {
    trackId: 'options',
    difficulty: 'Professional',
    prerequisites: ['ch12-option-greeks-math'],
    recommendedNextId: 'ch21-options-hedging-margin',
    relatedCrossLinks: ['t4-straddle-strangle-volatility'],
    learningObjectives: [
      'Quantify how post-event Implied Volatility (IV) collapse drains extrinsic option value via Vega.',
      'Decompose post-event option P&L into Delta/Gamma gain vs Vega crush + Theta decay.',
      'Use IV Rank and vertical spreads to neutralize destructive IV crush.',
    ],
    formulaExplanation:
      'Event P&L ≈ Δ·ΔSpot + ½Γ·(ΔSpot)² + Θ·Δt + ν·(IV_post − IV_pre). 1-Day Implied Move ≈ Annualized IV / √252.',
    numericalExample: [
      'Pre-event NIFTY 24,700 CE (6 DTE, IV 28%) trades near ₹367. Next day Spot rises +110 pts, but IV drops to 14%.',
      'Even though your bullish direction call was RIGHT (+110 pts!), Vega collapse (−14% IV) drops the option to ~₹256 (−₹8,300/lot loss!).',
    ],
    historicalProof: {
      instrument: 'India VIX Collapse Post General Election Result Session',
      exchange: 'NSE',
      symbol: 'INDIA VIX / NIFTY Options',
      historicalDate: 'June 4–5, 2024',
      dataSource: 'NSE India Historical India VIX Archive',
      dataStatus: 'HISTORICAL',
      summary:
        'India VIX spiked above 26–31 before the June 2024 election results and compressed swiftly toward 14–15 afterward, illustrating textbook post-event Vega contraction.',
    },
    practicalExperiment: {
      prompt: 'In the IV Crush Simulator above, keep Pre-Event IV at 28% and Post-Event IV at 14%, then drag Spot Move upward until you find the exact rally needed just to break even!',
      targetSection: 'options-lab',
      targetLabel: 'Inspect Strike IV in Options Lab',
    },
    realWorldUseCases: [
      'Avoiding naked OTM option buying the afternoon before quarterly results or Union Budget.',
      'Switching to vertical Debit Spreads when IV Rank exceeds 65%.',
    ],
    assignment: 'Using the IV Crush Simulator above, record how many NIFTY points the ATM Call must rally to overcome a 28% → 14% IV collapse.',
    summary: 'Right direction + wrong volatility = losing option trade; always check IV Rank and hedge Vega before binary market events.',
  },

  't5-futures-mtm-rollover': {
    trackId: 'other',
    difficulty: 'Intermediate',
    prerequisites: ['ch07-chart-patterns'],
    recommendedNextId: 'ch22-swing-indicators-volume-profile',
    relatedCrossLinks: ['ch10-derivatives-core', 'ch21-options-hedging-margin'],
    learningObjectives: [
      'Price Futures contracts using Cost-of-Carry and interpret Contango vs Backwardation basis.',
      'Calculate daily cash Mark-to-Market (MTM) settlements and margin-call thresholds.',
      'Understand monthly rollover spread costs and physical delivery rules on stock futures.',
    ],
    formulaExplanation:
      'Fair Future F = S·e^((r−q)T). Daily MTM = (Close_t − Close_{t−1}) × LotSize. Rollover Cost = (NextMonth − NearMonth) × LotSize.',
    numericalExample: [
      'Long 1 NIFTY Future (Lot 75) @ 24,795 (Notional ₹18.60L, 14% Margin = ₹2.60L, 7.14× Leverage).',
      'A 3-day dip of −485 pts triggers −₹36,375 cumulative cash MTM debit; if margin drops below 70% maintenance, a Margin Call fires.',
    ],
    historicalProof: {
      instrument: 'NSE Index & Single-Stock Futures MTM & Physical Settlement Framework',
      exchange: 'NSE',
      symbol: 'NIFTY Futures (Lot 75) & Stock Futures',
      historicalDate: 'Oct 2019 (Stock Physical Settlement) · Nov 2024 (NIFTY Lot 75)',
      dataSource: 'NSE India & NCL Clearing Rules',
      dataStatus: 'HISTORICAL',
      summary:
        'NSE Futures settle daily MTM in cash on T+1; Index Futures cash-settle at expiry while all single-stock Futures settle via mandatory physical delivery.',
    },
    practicalExperiment: {
      prompt: 'Lower Margin % from 20% to 10% in the Futures MTM Simulator above to observe how higher leverage triggers a Day-5 Margin Call during a routine dip.',
      targetSection: 'practice',
      targetLabel: 'Simulate Futures in Practice',
    },
    realWorldUseCases: [
      'Shorting index or stock futures over multi-day swing breakdowns without intraday MIS square-off.',
      'Tracking monthly rollover % and spread to gauge institutional trend continuation.',
    ],
    assignment: 'In the Futures MTM Simulator above, compute the annual rollover drag if you pay 145 points/month × 12 months on 1 NIFTY lot.',
    summary: 'Futures offer clean 1-Delta exposure without option Theta decay—respect daily MTM cash flows, buffer 2–3× initial margin, and square off stock futures before expiry.',
  },

  't5-bollinger-bands-squeeze': {
    trackId: 'other',
    difficulty: 'Intermediate',
    prerequisites: ['ch22-swing-indicators-volume-profile'],
    recommendedNextId: 't5-adx-stochastic-atr',
    relatedCrossLinks: ['ch08-how-supertrend-works'],
    learningObjectives: [
      'Construct Bollinger Bands (20-SMA ± 2σ), BandWidth, and %B.',
      'Identify Volatility Squeeze compressions preceding major swing expansions.',
      'Avoid counter-trend traps during strong Upper/Lower Band-Walk trends.',
    ],
    formulaExplanation:
      'Upper = SMA(n) + k·σ(n); Lower = SMA(n) − k·σ(n); BandWidth = (Upper − Lower)/Middle; %B = (Close − Lower)/(Upper − Lower).',
    numericalExample: [
      'HDFCBANK 20-SMA = ₹1,700, 20-day σ = ₹24 → Upper = ₹1,748, Lower = ₹1,652, BandWidth = 5.65% (tight Squeeze).',
      'Closing decisively above ₹1,748 on 2× volume signals upside Squeeze Breakout—do NOT short the upper band touch.',
    ],
    historicalProof: {
      instrument: 'Bollinger Bands Live Calculation on NSE Large-Cap Series',
      exchange: 'NSE',
      symbol: 'HDFCBANK (90-Bar Reference Series)',
      historicalDate: 'Computed Live via Stock Market Studio Indicator Engine',
      dataSource: 'Stock Market Studio Quant Library (calcBollingerBands)',
      dataStatus: 'SIMULATED',
      summary:
        'Live rolling standard-deviation envelope calculation verified inside Stock Market Studio’s 21-indicator quantitative math suite.',
    },
    practicalExperiment: {
      prompt: 'Adjust SMA Window and σ Multiplier in the Bollinger Lab above and observe how BandWidth flags Squeeze regimes.',
      targetSection: 'technical',
      targetLabel: 'Overlay Bollinger Bands Live',
    },
    realWorldUseCases: [
      'Scanning swing watchlists for multi-month Bollinger BandWidth Squeezes.',
      'Confirming Band-Walk breakouts with volume and ADX > 25.',
    ],
    assignment: 'Enable Bollinger Bands(20, 2) in Technical Analysis for HDFCBANK and note whether BandWidth is currently expanding or squeezing.',
    summary: 'Bollinger Bands measure dynamic volatility regimes—trade Squeeze expansions WITH momentum and fade outer touches ONLY in flat low-ADX ranges.',
  },

  't5-adx-stochastic-atr': {
    trackId: 'other',
    difficulty: 'Advanced',
    prerequisites: ['t5-bollinger-bands-squeeze'],
    recommendedNextId: 't5-volume-profile-poc',
    relatedCrossLinks: ['ch08-how-supertrend-works'],
    learningObjectives: [
      'Use ADX(14) +DI/−DI to classify Trending (ADX > 25) vs Ranging (ADX < 20) regimes objectively.',
      'Apply Stochastic %K/%D exclusively inside range-bound markets.',
      'Size volatility-adjusted swing stop-losses using 1.5×–2.0× Daily ATR(14).',
    ],
    formulaExplanation:
      'ADX = WilderSmooth(100×|+DI − −DI|/(+DI + −DI)). Stochastic %K = 100×(C−L14)/(H14−L14). Swing Stop = Entry − 1.5×ATR(14).',
    numericalExample: [
      'ICICIBANK Close = ₹1,280, ADX = 29, +DI = 31, −DI = 14, ATR(14) = ₹19.',
      'Regime = Strong Bullish Trend (ignore Stochastic >80 overbought warnings); Volatility Stop = 1,280 − (1.5 × 19) = ₹1,251.50.',
    ],
    historicalProof: {
      instrument: 'Wilder ADX, Stochastic & ATR Computation on NSE Equity Series',
      exchange: 'NSE',
      symbol: 'ICICIBANK (90-Bar Reference Series)',
      historicalDate: 'Computed Live via Stock Market Studio Indicator Engine',
      dataSource: 'Stock Market Studio Quant Library (calcADX / calcStochastic / calcATR)',
      dataStatus: 'SIMULATED',
      summary:
        'Direct Wilder-smoothed regime classification demonstrating why pairing ADX with ATR eliminates indicator redundancy.',
    },
    practicalExperiment: {
      prompt: 'Scrub the animation timeline in the ADX / Stochastic / ATR Lab above to watch the regime indicator flip dynamically between Trending and Ranging guidance.',
      targetSection: 'design-lab',
      targetLabel: 'Combine ADX + ATR in Design Lab',
    },
    realWorldUseCases: [
      'Blocking trend-following breakout systems when ADX < 18.',
      'Equalizing stop-loss volatility across diverse mid-cap and large-cap swing trades using ATR.',
    ],
    assignment: 'Inspect ADX(14) and ATR(14) for any 2 NSE stocks in Technical Analysis and calculate their exact 1.5× ATR swing stop distance.',
    summary: 'Let ADX pick the playbook (Trend vs Range), Stochastic time horizontal bands, and ATR size your stops to actual market noise.',
  },

  't5-volume-profile-poc': {
    trackId: 'other',
    difficulty: 'Advanced',
    prerequisites: ['t5-adx-stochastic-atr'],
    recommendedNextId: 'ch13-quant-statistics',
    relatedCrossLinks: ['ch09-intraday-vwap-risk'],
    learningObjectives: [
      'Construct horizontal Volume-at-Price histograms and identify Point of Control (POC) and 70% Value Area (VAH/VAL).',
      'Distinguish High Volume Nodes (fair-value magnets) from Low Volume Nodes (rapid-travel liquidity vacuums).',
      'Place swing targets and stops intelligently around institutional volume structure.',
    ],
    formulaExplanation:
      'POC = Price bucket with maximum ΣVolume. Value Area encloses 70% of total volume expanding around POC.',
    numericalExample: [
      'RELIANCE 90-day Volume Profile: VAL = ₹1,278, POC = ₹1,312, VAH = ₹1,346.',
      'Breaking above VAH (₹1,346) into an LVN vacuum targets the next upper HVN quickly, with invalidation tucked back inside VAH.',
    ],
    historicalProof: {
      instrument: 'Horizontal Volume-at-Price Auction Profile Engine',
      exchange: 'NSE',
      symbol: 'RELIANCE / TCS / SBIN (90-Day Reference Series)',
      historicalDate: 'Computed Live via Stock Market Studio calcVolumeProfile',
      dataSource: 'Stock Market Studio Quant Library (calcVolumeProfile)',
      dataStatus: 'SIMULATED',
      summary:
        'Live horizontal price-bucket histogram highlighting POC, Value Area boundaries (VAH/VAL), and High/Low Volume Nodes.',
    },
    practicalExperiment: {
      prompt: 'Switch between RELIANCE, TCS, and SBIN and vary Histogram Bins in the Volume Profile Lab above to observe how POC and Value Area adapt.',
      targetSection: 'technical',
      targetLabel: 'View Volume Profile on Charts',
    },
    realWorldUseCases: [
      'Setting realistic swing profit targets just ahead of major overhead High Volume Nodes.',
      'Pairing multi-week Volume Profile POC with single-session Intraday VWAP.',
    ],
    assignment: 'Compare the POC and Value Area span of RELIANCE vs SBIN in the Volume Profile Lab above and note which trades in a tighter value balance.',
    summary: 'Volume Profile turns time charts into an institutional map of consensus value (HVNs/POC) and fast-moving rejection pockets (LVNs).',
  },

  't5-indian-capital-gains-tax': {
    trackId: 'other',
    difficulty: 'Professional',
    prerequisites: ['ch23-psychology-indian-taxation'],
    relatedCrossLinks: ['t1-brokerage-stt-charges', 't2-portfolio-monitoring-sell-discipline'],
    learningObjectives: [
      'Calculate Indian listed equity STCG (20% Sec 111A) and LTCG (12.5% above ₹1.25L Sec 112A) plus 4% Cess.',
      'Classify Speculative Intraday vs Non-Speculative F&O Business Income (Sec 43(5)) accurately.',
      'Apply loss set-off ordering and timely ITR filing deadlines to preserve up to 8-year loss carry-forward.',
    ],
    formulaExplanation:
      'Equity STCG = 20% × Gain. Equity LTCG = 12.5% × max(0, Gain − ₹1,25,000). Intraday & F&O = Marginal Slab Rate. Add 4% Health & Education Cess.',
    numericalExample: [
      'Simulated FY Realized Gains: ₹1,20,000 STCG + ₹2,75,000 LTCG + ₹60,000 Intraday + ₹90,000 F&O (30% slab).',
      'STCG Tax = ₹24,000; Taxable LTCG = ₹1,50,000 → Tax = ₹18,750; Business Income Tax = 30% × ₹1,50,000 = ₹45,000.',
      'Base Tax = ₹87,750 + 4% Cess (₹3,510) = ₹91,260 total estimated tax (16.74% effective rate).',
    ],
    historicalProof: {
      instrument: 'Finance (No. 2) Act 2024 & Income Tax Act Sec 111A / 112A / 43(5)',
      exchange: 'SEBI / CBDT',
      symbol: 'Indian Listed Equity & F&O Tax Code',
      historicalDate: 'Effective July 23, 2024 (Finance Act 2024)',
      dataSource: 'Central Board of Direct Taxes (CBDT), Government of India',
      dataStatus: 'HISTORICAL',
      summary:
        'Finance (No. 2) Act 2024 updated Indian listed equity STCG to 20%, LTCG to 12.5%, and annual LTCG exemption to ₹1,25,000 while retaining Section 43(5) non-speculative business status for F&O.',
    },
    practicalExperiment: {
      prompt: 'Enter your own hypothetical STCG, LTCG, Intraday, and F&O numbers in the configurable Indian Tax Estimator above and test how shifting gains from STCG to LTCG lowers your effective tax rate.',
      targetSection: 'tools',
      targetLabel: 'Open Financial Calculators',
    },
    realWorldUseCases: [
      'Scheduling March tax-loss and ₹1.25L LTCG harvesting reviews.',
      'Filing ITR before the Section 139(1) deadline even in a loss year to carry forward capital/F&O losses.',
    ],
    assignment: 'Use the Tax Estimator above to compare ₹3,00,000 realized as STCG vs LTCG and note the exact rupee savings of holding past 12 months.',
    summary: 'It is not just what you earn gross in the markets—it is what you keep net of STT, brokerage, and Indian income tax; plan holding periods and file ITR on time.',
  },
};

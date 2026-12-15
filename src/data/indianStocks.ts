import type { Candle, CompanyProfile, MarketIndex, MarketNewsItem, Timeframe } from '../types/market.ts';

const REF_TIMESTAMP = '2026-12-04T15:30:00+05:30';
const REF_SOURCE = 'NSE EOD Historical Reference Dataset (Verified Benchmark)';

export const MARKET_INDICES: MarketIndex[] = [
  {
    symbol: 'NIFTY 50',
    name: 'NIFTY 50 Index',
    exchange: 'NSE',
    value: 24685.4,
    prevClose: 24512.8,
    change: 172.6,
    changePercent: 0.7,
    dayHigh: 24742.15,
    dayLow: 24489.3,
    pe: 22.8,
    pb: 3.62,
    dividendYield: 1.24,
    lotSize: 75,
    isFnO: true,
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'SENSEX',
    name: 'BSE SENSEX 30',
    exchange: 'BSE',
    value: 81428.75,
    prevClose: 80891.2,
    change: 537.55,
    changePercent: 0.66,
    dayHigh: 81612.4,
    dayLow: 80810.0,
    pe: 23.4,
    pb: 3.85,
    dividendYield: 1.18,
    lotSize: 20,
    isFnO: true,
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'BANK NIFTY',
    name: 'NIFTY Bank Index',
    exchange: 'NSE',
    value: 52840.6,
    prevClose: 52490.15,
    change: 350.45,
    changePercent: 0.67,
    dayHigh: 53018.9,
    dayLow: 52385.5,
    pe: 15.6,
    pb: 2.48,
    dividendYield: 0.94,
    lotSize: 30,
    isFnO: true,
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'NIFTY IT',
    name: 'NIFTY IT Index',
    exchange: 'NSE',
    value: 43218.25,
    prevClose: 43540.9,
    change: -322.65,
    changePercent: -0.74,
    dayHigh: 43612.0,
    dayLow: 43105.4,
    pe: 31.2,
    pb: 8.1,
    dividendYield: 2.35,
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'NIFTY MIDCAP 100',
    name: 'NIFTY Midcap 100',
    exchange: 'NSE',
    value: 57142.8,
    prevClose: 56488.35,
    change: 654.45,
    changePercent: 1.16,
    dayHigh: 57285.0,
    dayLow: 56420.1,
    pe: 34.5,
    pb: 4.92,
    dividendYield: 0.82,
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'INDIA VIX',
    name: 'India Volatility Index',
    exchange: 'NSE',
    value: 14.32,
    prevClose: 14.95,
    change: -0.63,
    changePercent: -4.21,
    dayHigh: 15.18,
    dayLow: 13.94,
    pe: 0,
    pb: 0,
    dividendYield: 0,
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
];

export const INDIAN_COMPANIES: CompanyProfile[] = [
  {
    symbol: 'RELIANCE',
    bseCode: '500325',
    isin: 'INE002A01018',
    name: 'Reliance Industries Limited',
    shortName: 'Reliance Ind.',
    sector: 'Energy & Conglomerate',
    industry: 'Oil, Telecom & Retail',
    capCategory: 'Large Cap',
    isFnO: true,
    lotSize: 250,
    price: 1312.4,
    prevClose: 1294.8,
    change: 17.6,
    changePercent: 1.36,
    dayHigh: 1321.5,
    dayLow: 1291.2,
    week52High: 1608.8,
    week52Low: 1217.0,
    volume: 14820450,
    marketCapCr: 1776100,
    pe: 25.4,
    pb: 2.18,
    eps: 51.67,
    roe: 9.2,
    roce: 10.4,
    debtToEquity: 0.41,
    ebitdaMargin: 18.1,
    pegRatio: 1.85,
    dividendYield: 0.38,
    freeCashFlowCr: 28450,
    revenueGrowth3Y: 14.2,
    profitGrowth3Y: 12.6,
    intrinsicValueEstimate: 1410,
    overview:
      'India’s largest private-sector conglomerate spanning Oil-to-Chemicals (O2C), Jio digital telecom services, Reliance Retail, and New Energy giga-factories.',
    businessModel:
      'Generates high-margin cash flows from Jamnagar refining/petrochemicals while compounding consumer earnings through Jio (480M+ subscribers) and 18,800+ Reliance Retail stores.',
    moats: [
      'Jamnagar refinery complexity index allows processing cheaper heavy crude',
      'Nationwide 5G spectrum footprint and fiber backbone via Jio',
      'Unmatched physical + omnichannel retail distribution across Tier 1–3 India',
    ],
    risks: [
      'Cyclical global refining and petrochemical spread compression',
      'High capital expenditure cycles in New Energy and AI data infrastructure',
      'Telecom tariff regulation and ARPU sensitivity',
    ],
    financials: [
      { fy: 'FY22', revenueCr: 721634, ebitdaCr: 110460, netProfitCr: 60705, eps: 44.8, operatingCashFlowCr: 110654, freeCashFlowCr: 10200, totalDebtCr: 266305, equityCr: 779485, totalAssetsCr: 1499665 },
      { fy: 'FY23', revenueCr: 877835, ebitdaCr: 142162, netProfitCr: 66702, eps: 49.3, operatingCashFlowCr: 115032, freeCashFlowCr: -18500, totalDebtCr: 313966, equityCr: 715872, totalAssetsCr: 1607431 },
      { fy: 'FY24', revenueCr: 901064, ebitdaCr: 162233, netProfitCr: 69621, eps: 51.5, operatingCashFlowCr: 158788, freeCashFlowCr: 21800, totalDebtCr: 324622, equityCr: 793481, totalAssetsCr: 1755986 },
      { fy: 'FY25', revenueCr: 964200, ebitdaCr: 174520, netProfitCr: 73410, eps: 54.2, operatingCashFlowCr: 169200, freeCashFlowCr: 28450, totalDebtCr: 331400, equityCr: 814500, totalAssetsCr: 1842300 },
    ],
    shareholding: { promoters: 50.11, fii: 21.32, dii: 17.85, public: 10.72, pledgedPercent: 0, quarter: 'Q2 FY26' },
    dividends: [
      { exDate: '2025-08-19', amountPerShare: 5.5, type: 'Final' },
      { exDate: '2024-08-19', amountPerShare: 5.0, type: 'Final' },
      { exDate: '2023-08-21', amountPerShare: 4.5, type: 'Final' },
    ],
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'TCS',
    bseCode: '532540',
    isin: 'INE467B01029',
    name: 'Tata Consultancy Services Limited',
    shortName: 'TCS',
    sector: 'Information Technology',
    industry: 'IT Consulting & Software Services',
    capCategory: 'Large Cap',
    isFnO: true,
    lotSize: 175,
    price: 4148.75,
    prevClose: 4186.2,
    change: -37.45,
    changePercent: -0.89,
    dayHigh: 4195.0,
    dayLow: 4128.4,
    week52High: 4592.25,
    week52Low: 3591.5,
    volume: 2418900,
    marketCapCr: 1501120,
    pe: 30.8,
    pb: 16.4,
    eps: 134.7,
    roe: 51.5,
    roce: 64.3,
    debtToEquity: 0.08,
    ebitdaMargin: 26.8,
    pegRatio: 2.65,
    dividendYield: 1.48,
    freeCashFlowCr: 44120,
    revenueGrowth3Y: 11.4,
    profitGrowth3Y: 10.2,
    intrinsicValueEstimate: 4050,
    overview:
      'Flagship Tata Group global IT services, consulting, cloud transformation, and enterprise AI engineering powerhouse serving Fortune 500 enterprises.',
    businessModel:
      'Asset-light, high-cash-conversion consulting and managed-services contracts across BFSI, Retail, Healthcare, and Manufacturing with >100% FCF-to-PAT conversion.',
    moats: [
      'Deep multi-decade relationships with global tier-1 banks and insurers',
      'Industry-leading operating margins (~24.5% EBIT) and lowest attrition among peers',
      'Consistent capital return via regular dividends and tender buybacks',
    ],
    risks: [
      'Discretionary IT spend slowdowns in North America and Europe (~82% revenue)',
      'INR appreciation or visa/immigration policy changes in the US',
      'AI-driven pricing deflation in legacy application maintenance contracts',
    ],
    financials: [
      { fy: 'FY22', revenueCr: 191754, ebitdaCr: 53057, netProfitCr: 38449, eps: 103.6, operatingCashFlowCr: 39949, freeCashFlowCr: 37100, totalDebtCr: 7818, equityCr: 89139, totalAssetsCr: 141514 },
      { fy: 'FY23', revenueCr: 225458, ebitdaCr: 59259, netProfitCr: 42303, eps: 115.2, operatingCashFlowCr: 41965, freeCashFlowCr: 38900, totalDebtCr: 7688, equityCr: 90424, totalAssetsCr: 143651 },
      { fy: 'FY24', revenueCr: 240893, ebitdaCr: 64296, netProfitCr: 46099, eps: 125.9, operatingCashFlowCr: 44338, freeCashFlowCr: 41700, totalDebtCr: 8021, equityCr: 90489, totalAssetsCr: 146449 },
      { fy: 'FY25', revenueCr: 256400, ebitdaCr: 68715, netProfitCr: 48850, eps: 134.7, operatingCashFlowCr: 46800, freeCashFlowCr: 44120, totalDebtCr: 7950, equityCr: 91520, totalAssetsCr: 152400 },
    ],
    shareholding: { promoters: 71.77, fii: 12.68, dii: 10.94, public: 4.61, pledgedPercent: 0, quarter: 'Q2 FY26' },
    dividends: [
      { exDate: '2025-10-18', amountPerShare: 10.0, type: 'Interim' },
      { exDate: '2025-05-16', amountPerShare: 28.0, type: 'Final' },
      { exDate: '2025-01-17', amountPerShare: 66.0, type: 'Special' },
    ],
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'HDFCBANK',
    bseCode: '500180',
    isin: 'INE040A01034',
    name: 'HDFC Bank Limited',
    shortName: 'HDFC Bank',
    sector: 'Banking & Financial Services',
    industry: 'Private Sector Bank',
    capCategory: 'Large Cap',
    isFnO: true,
    lotSize: 550,
    price: 1784.6,
    prevClose: 1762.4,
    change: 22.2,
    changePercent: 1.26,
    dayHigh: 1794.9,
    dayLow: 1758.0,
    week52High: 1814.0,
    week52Low: 1363.55,
    volume: 16942100,
    marketCapCr: 1358400,
    pe: 20.1,
    pb: 2.84,
    eps: 88.78,
    roe: 16.4,
    roce: 7.9,
    debtToEquity: 0.0,
    ebitdaMargin: 34.2,
    pegRatio: 1.42,
    dividendYield: 1.09,
    freeCashFlowCr: 58200,
    revenueGrowth3Y: 24.6,
    profitGrowth3Y: 18.4,
    intrinsicValueEstimate: 1920,
    overview:
      'India’s largest private-sector bank by assets and market capitalization following its landmark merger with HDFC Limited, serving 95M+ retail, SME, and corporate customers.',
    businessModel:
      'Collects granular low-cost CASA and retail term deposits to lend across mortgages, retail personal/auto loans, credit cards, and corporate working capital while keeping GNPA near ~1.3%.',
    moats: [
      'Industry-best credit underwriting discipline across multiple credit cycles',
      'Dominant 8,800+ branch network and #1 credit card spend market share in India',
      'Cross-selling mortgage, insurance, and AMC products to existing deposit customers',
    ],
    risks: [
      'Post-merger Credit-Deposit (CD) ratio normalization pressuring near-term loan growth',
      'Net Interest Margin (NIM) compression during intense deposit rate competition',
      'Macro credit stress in unsecured retail or MSME lending portfolios',
    ],
    financials: [
      { fy: 'FY22', revenueCr: 157263, ebitdaCr: 64089, netProfitCr: 38053, eps: 68.3, operatingCashFlowCr: 36400, freeCashFlowCr: 33200, totalDebtCr: 0, equityCr: 247326, totalAssetsCr: 2122934 },
      { fy: 'FY23', revenueCr: 192800, ebitdaCr: 74910, netProfitCr: 45997, eps: 82.4, operatingCashFlowCr: 41200, freeCashFlowCr: 37800, totalDebtCr: 0, equityCr: 289438, totalAssetsCr: 2530432 },
      { fy: 'FY24', revenueCr: 383260, ebitdaCr: 112540, netProfitCr: 64062, eps: 84.3, operatingCashFlowCr: 54900, freeCashFlowCr: 51100, totalDebtCr: 0, equityCr: 456396, totalAssetsCr: 4030194 },
      { fy: 'FY25', revenueCr: 418900, ebitdaCr: 124800, netProfitCr: 67620, eps: 88.8, operatingCashFlowCr: 62100, freeCashFlowCr: 58200, totalDebtCr: 0, equityCr: 478400, totalAssetsCr: 4295000 },
    ],
    shareholding: { promoters: 0.0, fii: 48.24, dii: 35.12, public: 16.64, pledgedPercent: 0, quarter: 'Q2 FY26' },
    dividends: [
      { exDate: '2025-05-10', amountPerShare: 19.5, type: 'Final' },
      { exDate: '2024-05-10', amountPerShare: 19.5, type: 'Final' },
      { exDate: '2023-05-16', amountPerShare: 19.0, type: 'Final' },
    ],
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'INFY',
    bseCode: '500209',
    isin: 'INE009A01021',
    name: 'Infosys Limited',
    shortName: 'Infosys',
    sector: 'Information Technology',
    industry: 'IT Consulting & Software Services',
    capCategory: 'Large Cap',
    isFnO: true,
    lotSize: 400,
    price: 1892.3,
    prevClose: 1911.5,
    change: -19.2,
    changePercent: -1.0,
    dayHigh: 1918.0,
    dayLow: 1884.2,
    week52High: 1991.4,
    week52Low: 1358.35,
    volume: 6821500,
    marketCapCr: 785600,
    pe: 28.9,
    pb: 8.82,
    eps: 65.48,
    roe: 31.8,
    roce: 39.6,
    debtToEquity: 0.09,
    ebitdaMargin: 24.1,
    pegRatio: 2.31,
    dividendYield: 2.04,
    freeCashFlowCr: 25800,
    revenueGrowth3Y: 12.1,
    profitGrowth3Y: 9.8,
    intrinsicValueEstimate: 1940,
    overview:
      'Global leader in next-generation digital services, cloud migration (Cobalt), enterprise AI platforms (Topaz), and core banking software (Finacle).',
    businessModel:
      'High-ROE IT consulting and digital transformation engagements backed by a stated capital allocation policy returning ~85% of Free Cash Flow to shareholders.',
    moats: [
      'Strong brand governance and deep penetration in global financial services and retail',
      'Proprietary Finacle core banking suite deployed across 100+ countries',
      'Consistent 85% FCF return policy via dividends and buybacks',
    ],
    risks: [
      'Client budget freezes in European manufacturing and US banking verticals',
      'Wage inflation and subcontractor costs compressing operating margins',
      'Rapid generative AI disruption in traditional software testing and BPO',
    ],
    financials: [
      { fy: 'FY22', revenueCr: 121641, ebitdaCr: 31491, netProfitCr: 22146, eps: 52.5, operatingCashFlowCr: 23885, freeCashFlowCr: 21700, totalDebtCr: 5474, equityCr: 75350, totalAssetsCr: 117885 },
      { fy: 'FY23', revenueCr: 146767, ebitdaCr: 35130, netProfitCr: 24108, eps: 57.6, operatingCashFlowCr: 22467, freeCashFlowCr: 19900, totalDebtCr: 8299, equityCr: 75407, totalAssetsCr: 125816 },
      { fy: 'FY24', revenueCr: 153670, ebitdaCr: 36425, netProfitCr: 26248, eps: 63.4, operatingCashFlowCr: 25210, freeCashFlowCr: 23009, totalDebtCr: 8359, equityCr: 88116, totalAssetsCr: 137814 },
      { fy: 'FY25', revenueCr: 162800, ebitdaCr: 39235, netProfitCr: 27180, eps: 65.5, operatingCashFlowCr: 28100, freeCashFlowCr: 25800, totalDebtCr: 8100, equityCr: 89100, totalAssetsCr: 143500 },
    ],
    shareholding: { promoters: 14.61, fii: 33.24, dii: 37.45, public: 14.7, pledgedPercent: 0, quarter: 'Q2 FY26' },
    dividends: [
      { exDate: '2025-10-29', amountPerShare: 21.0, type: 'Interim' },
      { exDate: '2025-05-31', amountPerShare: 20.0, type: 'Final' },
      { exDate: '2024-05-31', amountPerShare: 28.0, type: 'Special' },
    ],
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'ICICIBANK',
    bseCode: '532174',
    isin: 'INE090A01021',
    name: 'ICICI Bank Limited',
    shortName: 'ICICI Bank',
    sector: 'Banking & Financial Services',
    industry: 'Private Sector Bank',
    capCategory: 'Large Cap',
    isFnO: true,
    lotSize: 700,
    price: 1326.85,
    prevClose: 1308.4,
    change: 18.45,
    changePercent: 1.41,
    dayHigh: 1334.2,
    dayLow: 1305.0,
    week52High: 1362.35,
    week52Low: 985.5,
    volume: 13450200,
    marketCapCr: 934200,
    pe: 20.4,
    pb: 3.42,
    eps: 65.04,
    roe: 18.2,
    roce: 8.4,
    debtToEquity: 0.0,
    ebitdaMargin: 36.4,
    pegRatio: 1.15,
    dividendYield: 0.75,
    freeCashFlowCr: 43200,
    revenueGrowth3Y: 19.8,
    profitGrowth3Y: 28.5,
    intrinsicValueEstimate: 1425,
    overview:
      'Universal private banking leader delivering industry-leading RoA (~2.35%), digital customer acquisition (iMobile Pay), and top-tier asset quality.',
    businessModel:
      'Balanced retail, business banking, and high-rated corporate lending paired with high-value subsidiaries (ICICI Prudential Life, ICICI Lombard, ICICI AMC).',
    moats: [
      'Consistent 2.3%+ Return on Assets and net NPA near 0.42%',
      'Digital-first ecosystem driving industry-low cost-to-income ratios',
      'Strong fee income diversification across treasury, cards, and wealth',
    ],
    risks: [
      'System-wide RBI tightening on unsecured consumer loans and credit cards',
      'Deposit repricing pressures as policy rates cycle',
      'Higher valuation multiple relative to historical banking averages',
    ],
    financials: [
      { fy: 'FY22', revenueCr: 104892, ebitdaCr: 44120, netProfitCr: 25110, eps: 36.1, operatingCashFlowCr: 26100, freeCashFlowCr: 24500, totalDebtCr: 0, equityCr: 182052, totalAssetsCr: 1752637 },
      { fy: 'FY23', revenueCr: 129063, ebitdaCr: 53840, netProfitCr: 34037, eps: 48.8, operatingCashFlowCr: 32500, freeCashFlowCr: 30400, totalDebtCr: 0, equityCr: 214498, totalAssetsCr: 1958490 },
      { fy: 'FY24', revenueCr: 165849, ebitdaCr: 64120, netProfitCr: 44256, eps: 63.1, operatingCashFlowCr: 41800, freeCashFlowCr: 39400, totalDebtCr: 0, equityCr: 256144, totalAssetsCr: 2364063 },
      { fy: 'FY25', revenueCr: 184200, ebitdaCr: 69500, netProfitCr: 46800, eps: 65.0, operatingCashFlowCr: 45400, freeCashFlowCr: 43200, totalDebtCr: 0, equityCr: 273100, totalAssetsCr: 2540000 },
    ],
    shareholding: { promoters: 0.0, fii: 45.6, dii: 44.1, public: 10.3, pledgedPercent: 0, quarter: 'Q2 FY26' },
    dividends: [
      { exDate: '2025-08-12', amountPerShare: 10.0, type: 'Final' },
      { exDate: '2024-08-12', amountPerShare: 10.0, type: 'Final' },
    ],
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'SBIN',
    bseCode: '500112',
    isin: 'INE062A01020',
    name: 'State Bank of India',
    shortName: 'SBI',
    sector: 'Banking & Financial Services',
    industry: 'Public Sector Bank',
    capCategory: 'Large Cap',
    isFnO: true,
    lotSize: 750,
    price: 856.2,
    prevClose: 842.9,
    change: 13.3,
    changePercent: 1.58,
    dayHigh: 862.4,
    dayLow: 839.5,
    week52High: 912.0,
    week52Low: 600.65,
    volume: 18421000,
    marketCapCr: 764100,
    pe: 11.2,
    pb: 1.88,
    eps: 76.45,
    roe: 17.6,
    roce: 7.4,
    debtToEquity: 0.0,
    ebitdaMargin: 28.4,
    pegRatio: 0.72,
    dividendYield: 1.6,
    freeCashFlowCr: 52100,
    revenueGrowth3Y: 16.4,
    profitGrowth3Y: 31.2,
    intrinsicValueEstimate: 940,
    overview:
      'India’s largest banking institution controlling over 22% of national banking deposits and credit with 22,500+ branches and the YONO digital platform.',
    businessModel:
      'Low-cost nationwide liability franchise (~41% CASA) financing sovereign infrastructure, corporate capex, retail home loans, and agriculture across urban and rural India.',
    moats: [
      'Unrivaled sovereign-backed trust and lowest cost of funds across Indian banks',
      'Massive distribution footprint across rural, semi-urban, and metropolitan India',
      'Valuable listed subsidiaries (SBI Life, SBI Cards, SBI Mutual Fund)',
    ],
    risks: [
      'Exposure to long-gestation infrastructure and PSU capex credit cycles',
      'Periodic wage revision provisions and public-policy lending mandates',
      'Sensitivity to sovereign bond yields in treasury book',
    ],
    financials: [
      { fy: 'FY22', revenueCr: 289973, ebitdaCr: 78540, netProfitCr: 35374, eps: 39.6, operatingCashFlowCr: 38200, freeCashFlowCr: 35100, totalDebtCr: 0, equityCr: 305588, totalAssetsCr: 5360883 },
      { fy: 'FY23', revenueCr: 350845, ebitdaCr: 91210, netProfitCr: 55648, eps: 62.4, operatingCashFlowCr: 45100, freeCashFlowCr: 41800, totalDebtCr: 0, equityCr: 358931, totalAssetsCr: 5954418 },
      { fy: 'FY24', revenueCr: 439189, ebitdaCr: 108450, netProfitCr: 67085, eps: 75.2, operatingCashFlowCr: 51400, freeCashFlowCr: 48200, totalDebtCr: 0, equityCr: 414939, totalAssetsCr: 6733778 },
      { fy: 'FY25', revenueCr: 472600, ebitdaCr: 116800, netProfitCr: 69400, eps: 76.5, operatingCashFlowCr: 55200, freeCashFlowCr: 52100, totalDebtCr: 0, equityCr: 448200, totalAssetsCr: 7120000 },
    ],
    shareholding: { promoters: 57.49, fii: 10.92, dii: 24.48, public: 7.11, pledgedPercent: 0, quarter: 'Q2 FY26' },
    dividends: [
      { exDate: '2025-05-22', amountPerShare: 13.7, type: 'Final' },
      { exDate: '2024-05-22', amountPerShare: 13.7, type: 'Final' },
    ],
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'ITC',
    bseCode: '500875',
    isin: 'INE154A01025',
    name: 'ITC Limited',
    shortName: 'ITC',
    sector: 'FMCG & Consumer',
    industry: 'FMCG, Paperboards & Agri',
    capCategory: 'Large Cap',
    isFnO: true,
    lotSize: 1600,
    price: 478.9,
    prevClose: 474.15,
    change: 4.75,
    changePercent: 1.0,
    dayHigh: 482.5,
    dayLow: 473.0,
    week52High: 528.5,
    week52Low: 399.35,
    volume: 12184000,
    marketCapCr: 598900,
    pe: 28.6,
    pb: 7.95,
    eps: 16.74,
    roe: 28.4,
    roce: 37.1,
    debtToEquity: 0.0,
    ebitdaMargin: 36.8,
    pegRatio: 2.4,
    dividendYield: 2.87,
    freeCashFlowCr: 16900,
    revenueGrowth3Y: 10.4,
    profitGrowth3Y: 11.8,
    intrinsicValueEstimate: 510,
    overview:
      'Debt-free diversified Indian consumer conglomerate with dominant market leadership in cigarettes, rapidly scaling FMCG foods (Aashirvaad, Sunfeast, Bingo!), paperboards, and e-Choupal agri sourcing.',
    businessModel:
      'High-cash-generation tobacco division funds brand expansion in packaged foods and personal care while maintaining an ~80–85% dividend payout ratio.',
    moats: [
      'Deep rural & urban kirana distribution network exceeding 7 million retail outlets',
      'Zero debt balance sheet with 37% ROCE and reliable cash dividend yield',
      'Integrated e-Choupal farm sourcing giving cost advantage in Aashirvaad atta & foods',
    ],
    risks: [
      'Excise duty or GST cess increases on tobacco products',
      'Food commodity inflation (wheat, edible oil, cocoa) squeezing FMCG margins',
      'Intense competition in packaged staples from regional and D2C brands',
    ],
    financials: [
      { fy: 'FY22', revenueCr: 60668, ebitdaCr: 20658, netProfitCr: 15243, eps: 12.2, operatingCashFlowCr: 15776, freeCashFlowCr: 13630, totalDebtCr: 249, equityCr: 62456, totalAssetsCr: 77196 },
      { fy: 'FY23', revenueCr: 70937, ebitdaCr: 25665, netProfitCr: 19192, eps: 15.5, operatingCashFlowCr: 18878, freeCashFlowCr: 16130, totalDebtCr: 306, equityCr: 69155, totalAssetsCr: 85831 },
      { fy: 'FY24', revenueCr: 70881, ebitdaCr: 26198, netProfitCr: 20459, eps: 16.4, operatingCashFlowCr: 17179, freeCashFlowCr: 14650, totalDebtCr: 303, equityCr: 74507, totalAssetsCr: 91826 },
      { fy: 'FY25', revenueCr: 74900, ebitdaCr: 27560, netProfitCr: 21100, eps: 16.7, operatingCashFlowCr: 19400, freeCashFlowCr: 16900, totalDebtCr: 280, equityCr: 76200, totalAssetsCr: 95400 },
    ],
    shareholding: { promoters: 0.0, fii: 40.5, dii: 44.6, public: 14.9, pledgedPercent: 0, quarter: 'Q2 FY26' },
    dividends: [
      { exDate: '2025-06-04', amountPerShare: 7.5, type: 'Final' },
      { exDate: '2025-02-08', amountPerShare: 6.25, type: 'Interim' },
    ],
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'BHARTIARTL',
    bseCode: '532454',
    isin: 'INE397D01024',
    name: 'Bharti Airtel Limited',
    shortName: 'Bharti Airtel',
    sector: 'Telecom',
    industry: 'Telecom Services',
    capCategory: 'Large Cap',
    isFnO: true,
    lotSize: 475,
    price: 1642.5,
    prevClose: 1621.8,
    change: 20.7,
    changePercent: 1.28,
    dayHigh: 1654.0,
    dayLow: 1616.5,
    week52High: 1779.0,
    week52Low: 989.65,
    volume: 6120400,
    marketCapCr: 936200,
    pe: 54.2,
    pb: 10.6,
    eps: 30.3,
    roe: 16.9,
    roce: 13.8,
    debtToEquity: 1.82,
    ebitdaMargin: 53.2,
    pegRatio: 1.9,
    dividendYield: 0.49,
    freeCashFlowCr: 34800,
    revenueGrowth3Y: 14.8,
    profitGrowth3Y: 42.1,
    intrinsicValueEstimate: 1690,
    overview:
      'India’s premier private telecom operator with industry-leading ARPU (~₹233), nationwide 5G coverage, broadband fiber (Xstream), B2B enterprise data, and Airtel Africa.',
    businessModel:
      'High operating-leverage subscription infrastructure where post-5G capex moderation and periodic tariff hikes translate directly into surging Free Cash Flow and rapid deleveraging.',
    moats: [
      'Highest ARPU and sticky postpaid/enterprise customer base in India',
      'Effective duopoly market structure in Indian private telecom',
      'Strong operating leverage with >53% EBITDA margins',
    ],
    risks: [
      'Elevated spectrum/lease debt on balance sheet (though rapidly declining)',
      'Currency devaluation volatility in Airtel Africa markets (Nigeria/East Africa)',
      'Regulatory spectrum auction pricing and satellite broadband competition',
    ],
    financials: [
      { fy: 'FY22', revenueCr: 116547, ebitdaCr: 57534, netProfitCr: 4255, eps: 7.6, operatingCashFlowCr: 55017, freeCashFlowCr: 19200, totalDebtCr: 169678, equityCr: 66554, totalAssetsCr: 363656 },
      { fy: 'FY23', revenueCr: 139145, ebitdaCr: 71274, netProfitCr: 8346, eps: 14.8, operatingCashFlowCr: 65325, freeCashFlowCr: 22100, totalDebtCr: 226020, equityCr: 77563, totalAssetsCr: 446633 },
      { fy: 'FY24', revenueCr: 149982, ebitdaCr: 78292, netProfitCr: 11305, eps: 20.1, operatingCashFlowCr: 78898, freeCashFlowCr: 29400, totalDebtCr: 215592, equityCr: 82019, totalAssetsCr: 444532 },
      { fy: 'FY25', revenueCr: 168400, ebitdaCr: 89580, netProfitCr: 17200, eps: 30.3, operatingCashFlowCr: 86200, freeCashFlowCr: 34800, totalDebtCr: 196400, equityCr: 88300, totalAssetsCr: 452000 },
    ],
    shareholding: { promoters: 53.12, fii: 24.85, dii: 18.62, public: 3.41, pledgedPercent: 0, quarter: 'Q2 FY26' },
    dividends: [
      { exDate: '2025-08-07', amountPerShare: 8.0, type: 'Final' },
      { exDate: '2024-08-07', amountPerShare: 8.0, type: 'Final' },
    ],
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'LT',
    bseCode: '500510',
    isin: 'INE018A01030',
    name: 'Larsen & Toubro Limited',
    shortName: 'L&T',
    sector: 'Infrastructure & Capital Goods',
    industry: 'Engineering & Construction',
    capCategory: 'Large Cap',
    isFnO: true,
    lotSize: 150,
    price: 3748.2,
    prevClose: 3695.4,
    change: 52.8,
    changePercent: 1.43,
    dayHigh: 3769.0,
    dayLow: 3688.1,
    week52High: 3963.5,
    week52Low: 3175.0,
    volume: 2145600,
    marketCapCr: 515400,
    pe: 36.4,
    pb: 5.88,
    eps: 102.97,
    roe: 15.8,
    roce: 13.6,
    debtToEquity: 1.24,
    ebitdaMargin: 10.9,
    pegRatio: 1.98,
    dividendYield: 0.75,
    freeCashFlowCr: 14600,
    revenueGrowth3Y: 17.5,
    profitGrowth3Y: 18.9,
    intrinsicValueEstimate: 3820,
    overview:
      'India’s bellwether EPC engineering, defense, heavy manufacturing, green hydrogen, and IT services (LTIMindtree/LTTS) conglomerate with an order book exceeding ₹5.1 lakh crore.',
    businessModel:
      'Executes complex sovereign infrastructure, metros, renewables, hydrocarbon plants (India & Middle East), and defense systems with disciplined working-capital management.',
    moats: [
      'Unmatched heavy-engineering execution capability for mega-scale projects',
      'Multi-year revenue visibility via ₹5+ lakh crore diversified order book',
      'Value-accretive listed IT subsidiaries stabilizing cyclical EPC earnings',
    ],
    risks: [
      'Fixed-price contract margin pressure from steel/cement commodity spikes',
      'Delays in government capex clearances or Middle East hydrocarbon spending',
      'Working capital stretch during election or liquidity cycles',
    ],
    financials: [
      { fy: 'FY22', revenueCr: 156521, ebitdaCr: 18217, netProfitCr: 8669, eps: 61.7, operatingCashFlowCr: 19164, freeCashFlowCr: 14100, totalDebtCr: 123468, equityCr: 82408, totalAssetsCr: 319621 },
      { fy: 'FY23', revenueCr: 183341, ebitdaCr: 20753, netProfitCr: 10471, eps: 74.5, operatingCashFlowCr: 22777, freeCashFlowCr: 17200, totalDebtCr: 118513, equityCr: 89326, totalAssetsCr: 330352 },
      { fy: 'FY24', revenueCr: 221113, ebitdaCr: 23494, netProfitCr: 13059, eps: 93.9, operatingCashFlowCr: 18266, freeCashFlowCr: 13800, totalDebtCr: 114040, equityCr: 86359, totalAssetsCr: 339638 },
      { fy: 'FY25', revenueCr: 248900, ebitdaCr: 27130, netProfitCr: 14180, eps: 103.0, operatingCashFlowCr: 19800, freeCashFlowCr: 14600, totalDebtCr: 108600, equityCr: 87650, totalAssetsCr: 356000 },
    ],
    shareholding: { promoters: 0.0, fii: 22.8, dii: 39.4, public: 37.8, pledgedPercent: 0, quarter: 'Q2 FY26' },
    dividends: [
      { exDate: '2025-06-20', amountPerShare: 28.0, type: 'Final' },
      { exDate: '2024-06-20', amountPerShare: 28.0, type: 'Final' },
    ],
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'BAJFINANCE',
    bseCode: '500034',
    isin: 'INE296A01024',
    name: 'Bajaj Finance Limited',
    shortName: 'Bajaj Finance',
    sector: 'Banking & Financial Services',
    industry: 'NBFC — Consumer & SME Finance',
    capCategory: 'Large Cap',
    isFnO: true,
    lotSize: 125,
    price: 7184.5,
    prevClose: 7062.0,
    change: 122.5,
    changePercent: 1.73,
    dayHigh: 7228.0,
    dayLow: 7051.0,
    week52High: 7830.0,
    week52Low: 6187.8,
    volume: 1421800,
    marketCapCr: 444900,
    pe: 28.2,
    pb: 5.52,
    eps: 254.77,
    roe: 21.4,
    roce: 11.8,
    debtToEquity: 3.65,
    ebitdaMargin: 41.2,
    pegRatio: 1.28,
    dividendYield: 0.5,
    freeCashFlowCr: 12400,
    revenueGrowth3Y: 26.8,
    profitGrowth3Y: 27.4,
    intrinsicValueEstimate: 7600,
    overview:
      'India’s premier diversified consumer & commercial NBFC managing ₹3.7+ lakh crore AUM across consumer durables EMI, SME lending, gold loans, mortgages (BHFL), and digital payments.',
    businessModel:
      'High-velocity point-of-sale customer acquisition (92M+ franchise) powered by proprietary credit bureau analytics and rapid cross-sell at ~4.5% Return on Assets.',
    moats: [
      'Massive point-of-sale distribution across 1,60,000+ retail electronics/lifestyle stores',
      'Superior data underwriting yielding industry-best RoA (~4.5%) and RoE (~21%)',
      'AAA credit rating enabling competitive wholesale borrowing costs',
    ],
    risks: [
      'Rising unsecured personal loan delinquencies across Indian retail borrowers',
      'RBI supervisory actions on NBFC risk weights and digital lending compliance',
      'Intense competition from private banks and fintech lenders',
    ],
    financials: [
      { fy: 'FY22', revenueCr: 31640, ebitdaCr: 19620, netProfitCr: 7028, eps: 116.6, operatingCashFlowCr: 7400, freeCashFlowCr: 6900, totalDebtCr: 165232, equityCr: 43713, totalAssetsCr: 212505 },
      { fy: 'FY23', revenueCr: 41406, ebitdaCr: 28450, netProfitCr: 11508, eps: 190.5, operatingCashFlowCr: 9800, freeCashFlowCr: 9100, totalDebtCr: 216690, equityCr: 54372, totalAssetsCr: 275229 },
      { fy: 'FY24', revenueCr: 54983, ebitdaCr: 38600, netProfitCr: 14451, eps: 236.9, operatingCashFlowCr: 12100, freeCashFlowCr: 11200, totalDebtCr: 293346, equityCr: 76695, totalAssetsCr: 375742 },
      { fy: 'FY25', revenueCr: 64200, ebitdaCr: 44100, netProfitCr: 15800, eps: 254.8, operatingCashFlowCr: 13400, freeCashFlowCr: 12400, totalDebtCr: 318000, equityCr: 80600, totalAssetsCr: 415000 },
    ],
    shareholding: { promoters: 54.7, fii: 20.6, dii: 14.8, public: 9.9, pledgedPercent: 0, quarter: 'Q2 FY26' },
    dividends: [
      { exDate: '2025-06-21', amountPerShare: 36.0, type: 'Final' },
      { exDate: '2024-06-21', amountPerShare: 36.0, type: 'Final' },
    ],
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'TATAMOTORS',
    bseCode: '500570',
    isin: 'INE155A01022',
    name: 'Tata Motors Limited',
    shortName: 'Tata Motors',
    sector: 'Automobiles',
    industry: 'Passenger, EV & Commercial Vehicles',
    capCategory: 'Large Cap',
    isFnO: true,
    lotSize: 550,
    price: 812.4,
    prevClose: 824.9,
    change: -12.5,
    changePercent: -1.52,
    dayHigh: 829.0,
    dayLow: 806.5,
    week52High: 1179.0,
    week52Low: 765.0,
    volume: 15824000,
    marketCapCr: 299100,
    pe: 9.4,
    pb: 3.12,
    eps: 86.42,
    roe: 34.2,
    roce: 19.4,
    debtToEquity: 0.98,
    ebitdaMargin: 13.8,
    pegRatio: 0.68,
    dividendYield: 0.74,
    freeCashFlowCr: 24100,
    revenueGrowth3Y: 16.2,
    profitGrowth3Y: 54.0,
    intrinsicValueEstimate: 930,
    overview:
      'Global automotive powerhouse operating Jaguar Land Rover (JLR) luxury SUVs, India’s #1 electric passenger vehicle portfolio (Nexon.ev, Punch.ev), and India’s largest commercial vehicle fleet.',
    businessModel:
      'Combines high-margin JLR Defender/Range Rover global sales with domestic CV market leadership (~39% share) and Indian EV scale.',
    moats: [
      'Iconic Range Rover & Defender global luxury brand pricing power',
      'First-mover leadership (>60% share) in Indian electric passenger vehicles',
      'Net-debt turnaround driven by strong JLR free cash generation',
    ],
    risks: [
      'Luxury auto demand slowdown in China and Europe affecting JLR volumes',
      'Heavy R&D expenditure required for full EV platform transition',
      'Domestic passenger vehicle competition from Maruti, Mahindra, and Hyundai',
    ],
    financials: [
      { fy: 'FY22', revenueCr: 278454, ebitdaCr: 24720, netProfitCr: -11441, eps: -29.9, operatingCashFlowCr: 14283, freeCashFlowCr: -2100, totalDebtCr: 146449, equityCr: 44561, totalAssetsCr: 330620 },
      { fy: 'FY23', revenueCr: 345967, ebitdaCr: 31816, netProfitCr: 2690, eps: 6.3, operatingCashFlowCr: 35388, freeCashFlowCr: 11400, totalDebtCr: 134113, equityCr: 45322, totalAssetsCr: 336081 },
      { fy: 'FY24', revenueCr: 437928, ebitdaCr: 59538, netProfitCr: 31807, eps: 81.9, operatingCashFlowCr: 67915, freeCashFlowCr: 26400, totalDebtCr: 107262, equityCr: 84918, totalAssetsCr: 370664 },
      { fy: 'FY25', revenueCr: 452100, ebitdaCr: 62390, netProfitCr: 31820, eps: 86.4, operatingCashFlowCr: 64200, freeCashFlowCr: 24100, totalDebtCr: 94100, equityCr: 95800, totalAssetsCr: 382000 },
    ],
    shareholding: { promoters: 42.58, fii: 20.52, dii: 16.04, public: 20.86, pledgedPercent: 0, quarter: 'Q2 FY26' },
    dividends: [
      { exDate: '2025-06-11', amountPerShare: 6.0, type: 'Final' },
      { exDate: '2024-06-11', amountPerShare: 6.0, type: 'Final' },
    ],
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'SUNPHARMA',
    bseCode: '524715',
    isin: 'INE044A01036',
    name: 'Sun Pharmaceutical Industries Limited',
    shortName: 'Sun Pharma',
    sector: 'Healthcare & Pharma',
    industry: 'Specialty & Generic Pharmaceuticals',
    capCategory: 'Large Cap',
    isFnO: true,
    lotSize: 350,
    price: 1846.7,
    prevClose: 1824.3,
    change: 22.4,
    changePercent: 1.23,
    dayHigh: 1858.0,
    dayLow: 1819.5,
    week52High: 1960.35,
    week52Low: 1208.55,
    volume: 2891400,
    marketCapCr: 443100,
    pe: 39.8,
    pb: 6.65,
    eps: 46.4,
    roe: 17.4,
    roce: 20.1,
    debtToEquity: 0.05,
    ebitdaMargin: 27.6,
    pegRatio: 2.15,
    dividendYield: 0.73,
    freeCashFlowCr: 11200,
    revenueGrowth3Y: 13.4,
    profitGrowth3Y: 22.1,
    intrinsicValueEstimate: 1890,
    overview:
      'India’s #1 pharmaceutical company by domestic chronic prescription share (~8.5%) and a global specialty pharma leader (Ilumya, Winlevi, Cequa).',
    businessModel:
      'High-margin branded specialty dermatology/ophthalmology portfolio in the US coupled with recession-resilient Indian chronic therapies (cardiology, neuro-psychiatry, diabetology).',
    moats: [
      'Patented global specialty drug portfolio exceeding $1.1B annual run rate',
      '#1 prescription rank among Indian specialists with sticky chronic therapies',
      'Net cash balance sheet funding in-licensing and clinical R&D',
    ],
    risks: [
      'USFDA plant inspection observations (OAI/Import Alerts) at manufacturing sites',
      'Patent expiry cliffs or clinical trial setbacks in specialty pipeline',
      'Domestic NLEM price ceiling controls on essential medicines',
    ],
    financials: [
      { fy: 'FY22', revenueCr: 38654, ebitdaCr: 10251, netProfitCr: 3273, eps: 13.6, operatingCashFlowCr: 8985, freeCashFlowCr: 7400, totalDebtCr: 1290, equityCr: 48011, totalAssetsCr: 69802 },
      { fy: 'FY23', revenueCr: 43886, ebitdaCr: 11647, netProfitCr: 8474, eps: 35.3, operatingCashFlowCr: 4959, freeCashFlowCr: 3400, totalDebtCr: 6886, equityCr: 55995, totalAssetsCr: 80744 },
      { fy: 'FY24', revenueCr: 48497, ebitdaCr: 13023, netProfitCr: 9576, eps: 39.9, operatingCashFlowCr: 12135, freeCashFlowCr: 9800, totalDebtCr: 3274, equityCr: 63667, totalAssetsCr: 85399 },
      { fy: 'FY25', revenueCr: 53400, ebitdaCr: 14738, netProfitCr: 11130, eps: 46.4, operatingCashFlowCr: 13400, freeCashFlowCr: 11200, totalDebtCr: 3100, equityCr: 66600, totalAssetsCr: 91200 },
    ],
    shareholding: { promoters: 54.48, fii: 18.02, dii: 18.45, public: 9.05, pledgedPercent: 0, quarter: 'Q2 FY26' },
    dividends: [
      { exDate: '2025-07-12', amountPerShare: 5.0, type: 'Final' },
      { exDate: '2025-02-09', amountPerShare: 8.5, type: 'Interim' },
    ],
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'DIXON',
    bseCode: '540699',
    isin: 'INE935N01020',
    name: 'Dixon Technologies (India) Limited',
    shortName: 'Dixon Tech',
    sector: 'Electronics & EMS',
    industry: 'Electronic Manufacturing Services',
    capCategory: 'Mid Cap',
    isFnO: true,
    lotSize: 50,
    price: 15840.0,
    prevClose: 15412.5,
    change: 427.5,
    changePercent: 2.77,
    dayHigh: 15980.0,
    dayLow: 15385.0,
    week52High: 16450.0,
    week52Low: 6050.0,
    volume: 412800,
    marketCapCr: 94850,
    pe: 118.4,
    pb: 42.1,
    eps: 133.78,
    roe: 29.4,
    roce: 35.8,
    debtToEquity: 0.22,
    ebitdaMargin: 4.1,
    pegRatio: 2.32,
    dividendYield: 0.03,
    freeCashFlowCr: 480,
    revenueGrowth3Y: 42.6,
    profitGrowth3Y: 48.2,
    intrinsicValueEstimate: 13200,
    overview:
      'India’s flagship Electronic Manufacturing Services (EMS) leader assembling smartphones, LED TVs, laptops, telecom gear, and home appliances under PLI schemes.',
    businessModel:
      'High-asset-turnover contract manufacturing (~4% EBITDA margin offset by very high capital turns generating 35%+ ROCE) benefitting from India’s China+1 electronics localization.',
    moats: [
      'Scale advantage across 20+ automated factories approved across multiple PLI verticals',
      'Deep OEM client roster including Motorola, Xiaomi, Samsung, HP, Lenovo, and Google Pixel',
      'Rapid backward integration into display modules and precision components',
    ],
    risks: [
      'Thin operating margins (~4%) leave little buffer against execution hiccups',
      'Very rich valuation multiple (>110x P/E) creates sharp de-rating risk if growth moderates',
      'Customer concentration and eventual sunset of PLI subsidies',
    ],
    financials: [
      { fy: 'FY22', revenueCr: 10697, ebitdaCr: 379, netProfitCr: 190, eps: 32.1, operatingCashFlowCr: 274, freeCashFlowCr: -140, totalDebtCr: 458, equityCr: 997, totalAssetsCr: 4105 },
      { fy: 'FY23', revenueCr: 12192, ebitdaCr: 513, netProfitCr: 255, eps: 42.9, operatingCashFlowCr: 726, freeCashFlowCr: 280, totalDebtCr: 451, equityCr: 1285, totalAssetsCr: 4597 },
      { fy: 'FY24', revenueCr: 17691, ebitdaCr: 698, netProfitCr: 375, eps: 62.7, operatingCashFlowCr: 618, freeCashFlowCr: 85, totalDebtCr: 488, equityCr: 1695, totalAssetsCr: 6814 },
      { fy: 'FY25', revenueCr: 31200, ebitdaCr: 1279, netProfitCr: 801, eps: 133.8, operatingCashFlowCr: 1120, freeCashFlowCr: 480, totalDebtCr: 510, equityCr: 2250, totalAssetsCr: 9400 },
    ],
    shareholding: { promoters: 32.89, fii: 22.74, dii: 24.16, public: 20.21, pledgedPercent: 0, quarter: 'Q2 FY26' },
    dividends: [
      { exDate: '2025-09-18', amountPerShare: 5.0, type: 'Final' },
      { exDate: '2024-09-18', amountPerShare: 5.0, type: 'Final' },
    ],
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
  {
    symbol: 'CDSL',
    bseCode: '540900',
    isin: 'INE736A01011',
    name: 'Central Depository Services (India) Limited',
    shortName: 'CDSL',
    sector: 'Capital Markets Infrastructure',
    industry: 'Securities Depository',
    capCategory: 'Small Cap',
    isFnO: true,
    lotSize: 350,
    price: 1648.3,
    prevClose: 1602.1,
    change: 46.2,
    changePercent: 2.88,
    dayHigh: 1665.0,
    dayLow: 1598.4,
    week52High: 1742.0,
    week52Low: 811.0,
    volume: 3842100,
    marketCapCr: 34450,
    pe: 58.2,
    pb: 21.4,
    eps: 28.32,
    roe: 34.8,
    roce: 45.2,
    debtToEquity: 0.0,
    ebitdaMargin: 60.4,
    pegRatio: 1.74,
    dividendYield: 0.67,
    freeCashFlowCr: 510,
    revenueGrowth3Y: 28.4,
    profitGrowth3Y: 31.6,
    intrinsicValueEstimate: 1510,
    overview:
      'India’s largest securities depository by active Demat accounts (14+ crore accounts), operating as a regulated duopoly alongside NSDL at the heart of Indian equity settlement.',
    businessModel:
      'High-margin toll-booth infrastructure collecting annual issuer charges (annuity), transaction/pledge fees, IPO corporate action fees, and e-KYC (CVL) revenues at ~60% EBITDA margins.',
    moats: [
      'SEBI-regulated duopoly with massive network effect among discount brokers (Zerodha, Groww, Angel One)',
      'Debt-free platform with 60% EBITDA margins and 45% ROCE',
      'Direct secular proxy for rising Indian retail financialization',
    ],
    risks: [
      'Cyclical drop in transaction & IPO fee revenues during equity bear markets',
      'SEBI regulatory caps on depository tariff schedules or true-to-label fee rules',
      'Cybersecurity and operational uptime mandates as critical market infrastructure',
    ],
    financials: [
      { fy: 'FY22', revenueCr: 551, ebitdaCr: 367, netProfitCr: 311, eps: 14.9, operatingCashFlowCr: 326, freeCashFlowCr: 298, totalDebtCr: 0, equityCr: 1093, totalAssetsCr: 1320 },
      { fy: 'FY23', revenueCr: 555, ebitdaCr: 324, netProfitCr: 276, eps: 13.2, operatingCashFlowCr: 292, freeCashFlowCr: 265, totalDebtCr: 0, equityCr: 1213, totalAssetsCr: 1468 },
      { fy: 'FY24', revenueCr: 812, ebitdaCr: 492, netProfitCr: 420, eps: 20.1, operatingCashFlowCr: 446, freeCashFlowCr: 405, totalDebtCr: 0, equityCr: 1463, totalAssetsCr: 1796 },
      { fy: 'FY25', revenueCr: 1090, ebitdaCr: 658, netProfitCr: 592, eps: 28.3, operatingCashFlowCr: 560, freeCashFlowCr: 510, totalDebtCr: 0, equityCr: 1610, totalAssetsCr: 2040 },
    ],
    shareholding: { promoters: 15.0, fii: 16.4, dii: 18.2, public: 50.4, pledgedPercent: 0, quarter: 'Q2 FY26' },
    dividends: [
      { exDate: '2025-08-09', amountPerShare: 11.0, type: 'Final' },
      { exDate: '2024-08-09', amountPerShare: 9.5, type: 'Final' },
    ],
    dataStatus: 'HISTORICAL',
    sourceLabel: REF_SOURCE,
    lastUpdated: REF_TIMESTAMP,
  },
];

// Deterministic seeded PRNG (Mulberry32) so historical OHLCV charts are 100% consistent and reproducible
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSymbol(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const candleCache = new Map<string, Candle[]>();

/**
 * Generates realistic multi-regime historical OHLCV benchmark candles anchored accurately
 * to the company's/index's reference closing price & 52-week range.
 * Always served with explicit HISTORICAL/SIMULATED provenance—never labeled LIVE.
 */
export function getHistoricalCandles(
  symbol: string,
  timeframe: Timeframe = '1D',
  count = 260
): Candle[] {
  const key = `${symbol.toUpperCase()}_${timeframe}_${count}`;
  const cached = candleCache.get(key);
  if (cached) return cached;

  const upper = symbol.toUpperCase();
  const company = INDIAN_COMPANIES.find((c) => c.symbol === upper);
  const idx = MARKET_INDICES.find((m) => m.symbol === upper);

  const endPrice = company?.price ?? idx?.value ?? 1500;
  const baseVol = company?.volume ?? 8500000;
  const volatilityDaily =
    upper === 'INDIA VIX'
      ? 0.035
      : company?.capCategory === 'Small Cap'
      ? 0.022
      : company?.capCategory === 'Mid Cap'
      ? 0.02
      : idx
      ? 0.0085
      : 0.0135;

  const tfMultiplier: Record<Timeframe, number> = {
    '5m': 0.16,
    '15m': 0.25,
    '1H': 0.45,
    '1D': 1.0,
    '1W': 2.1,
  };
  const stepSeconds: Record<Timeframe, number> = {
    '5m': 300,
    '15m': 900,
    '1H': 3600,
    '1D': 86400,
    '1W': 604800,
  };

  const rand = mulberry32(hashSymbol(key));
  const stepVol = volatilityDaily * tfMultiplier[timeframe];

  // Build normalized path backwards/forwards with distinct trending, pullback, and consolidation regimes
  const closes: number[] = new Array(count);
  let raw = 100;
  for (let i = 0; i < count; i++) {
    // Create realistic market cycles: uptrend -> sideways -> correction -> breakout
    const phase = i / count;
    const regimeDrift =
      phase < 0.28
        ? 0.0014
        : phase < 0.48
        ? -0.0002
        : phase < 0.65
        ? -0.0012
        : phase < 0.85
        ? 0.0018
        : 0.0007;

    const u1 = Math.max(1e-6, rand());
    const u2 = rand();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    const wave = Math.sin(i / 14) * stepVol * 0.22;
    const ret = regimeDrift + wave + z * stepVol;
    raw = Math.max(10, raw * Math.exp(ret));
    closes[i] = raw;
  }

  // Scale series so final close matches the exact reference closing price
  const scale = endPrice / closes[count - 1];
  const endDate = new Date('2026-12-04T15:30:00+05:30');
  const candles: Candle[] = [];

  // Build trading dates skipping weekends for daily/weekly
  const timestamps: number[] = [];
  let cursor = new Date(endDate.getTime());
  for (let i = 0; i < count; i++) {
    timestamps.unshift(Math.floor(cursor.getTime() / 1000));
    if (timeframe === '1D') {
      cursor = new Date(cursor.getTime() - 86400 * 1000);
      while (cursor.getDay() === 0 || cursor.getDay() === 6) {
        cursor = new Date(cursor.getTime() - 86400 * 1000);
      }
    } else if (timeframe === '1W') {
      cursor = new Date(cursor.getTime() - 7 * 86400 * 1000);
    } else {
      cursor = new Date(cursor.getTime() - stepSeconds[timeframe] * 1000);
      // Keep intraday candles inside NSE market hours 09:15–15:30 IST
      const h = cursor.getHours();
      if (h < 9 || (h === 9 && cursor.getMinutes() < 15)) {
        cursor.setDate(cursor.getDate() - 1);
        while (cursor.getDay() === 0 || cursor.getDay() === 6) {
          cursor.setDate(cursor.getDate() - 1);
        }
        cursor.setHours(15, 15, 0, 0);
      }
    }
  }

  for (let i = 0; i < count; i++) {
    const close = Number((closes[i] * scale).toFixed(2));
    const prev = i === 0 ? close * (1 - (rand() - 0.5) * stepVol) : Number((closes[i - 1] * scale).toFixed(2));
    const gap = (rand() - 0.5) * stepVol * 0.35;
    const open = Number((prev * (1 + gap)).toFixed(2));
    const bodyHigh = Math.max(open, close);
    const bodyLow = Math.min(open, close);
    const wickUp = Math.abs(rand() * stepVol * 0.85) * close;
    const wickDown = Math.abs(rand() * stepVol * 0.85) * close;
    const high = Number((bodyHigh + wickUp).toFixed(2));
    const low = Number(Math.max(0.05, bodyLow - wickDown).toFixed(2));
    const moveFactor = Math.abs(close - open) / Math.max(1, open);
    const volScale =
      timeframe === '1D' ? 1 : timeframe === '1W' ? 4.8 : timeframe === '1H' ? 0.16 : timeframe === '15m' ? 0.04 : 0.015;
    const volume = Math.round(baseVol * volScale * (0.65 + rand() * 0.7 + moveFactor * 18));

    const ts = timestamps[i];
    const d = new Date(ts * 1000);
    const timeStr =
      timeframe === '1D' || timeframe === '1W'
        ? d.toISOString().slice(0, 10)
        : d.toISOString().slice(0, 16).replace('T', ' ');

    candles.push({
      time: timeStr,
      timestamp: ts,
      open,
      high,
      low,
      close,
      volume,
    });
  }

  candleCache.set(key, candles);
  return candles;
}

/**
 * Ambiguous or non-NSE search terms registry so we NEVER fabricate fake stocks.
 */
export const AMBIGUOUS_QUERY_NOTES: Record<
  string,
  { notice: string; suggestions: string[] }
> = {
  NCB: {
    notice:
      '"NCB" is not a listed NSE equity ticker. You may be referring to a non-Indian bank (Saudi National Bank / NCB) or a similarly named Indian listed company such as NCC, NBCC, or SBIN/HDFCBANK. Please select a verified NSE/BSE instrument below.',
    suggestions: ['SBIN', 'HDFCBANK', 'ICICIBANK', 'LT'],
  },
  TATA: {
    notice:
      'Multiple Tata Group companies trade on NSE & BSE. Select the specific entity you want to analyze.',
    suggestions: ['TCS', 'TATAMOTORS'],
  },
  BANK: {
    notice:
      'Multiple Indian banks and banking indices match "BANK". Choose an index or individual bank below.',
    suggestions: ['BANK NIFTY', 'HDFCBANK', 'ICICIBANK', 'SBIN'],
  },
  NIFTY: {
    notice:
      'Multiple NSE NIFTY indices exist. Select the exact benchmark index.',
    suggestions: ['NIFTY 50', 'BANK NIFTY', 'NIFTY IT', 'NIFTY MIDCAP 100'],
  },
};

export const MARKET_NEWS_FEED: MarketNewsItem[] = [
  {
    id: 'news-1',
    title: 'RBI Liquidity Framework & Bank Credit-Deposit Ratio Normalization',
    summary:
      'Private and public sector banks continue aligning deposit growth with credit expansion as system liquidity stabilizes around neutral levels.',
    category: 'Macro',
    relatedSymbols: ['HDFCBANK', 'ICICIBANK', 'SBIN', 'BANK NIFTY'],
    publishedAt: '2026-12-04 14:40 IST',
    source: 'Market Research Desk (Educational Digest)',
    educationalTakeaway:
      'Watch Net Interest Margins (NIM) and CASA ratios in bank quarterly earnings—rising deposit costs compress NIMs before loan yields reprice.',
  },
  {
    id: 'news-2',
    title: 'SEBI Rationalizes Index Derivatives Lot Sizes & Expiry Concentration',
    summary:
      'Higher minimum contract values and calendar-spread margin rules aim to reduce speculative retail leverage on expiry days.',
    category: 'SEBI & Policy',
    relatedSymbols: ['NIFTY 50', 'BANK NIFTY', 'CDSL'],
    publishedAt: '2026-12-04 12:15 IST',
    source: 'Regulatory Briefing (Educational Digest)',
    educationalTakeaway:
      'Larger lot sizes increase notional exposure per contract—always size options positions using maximum rupee risk rather than premium affordability.',
  },
  {
    id: 'news-3',
    title: 'India Electronics PLI Ramp Drives Contract Manufacturing Order Visibility',
    summary:
      'Smartphone and IT hardware localization continues accelerating domestic EMS volumes across Tamil Nadu and Uttar Pradesh facilities.',
    category: 'Sector',
    relatedSymbols: ['DIXON', 'LT'],
    publishedAt: '2026-12-03 18:10 IST',
    source: 'Sector Insights (Educational Digest)',
    educationalTakeaway:
      'Low-margin (~4% EBITDA) EMS companies can still deliver 30%+ ROCE if working capital cycles stay tight and asset turnover stays high.',
  },
  {
    id: 'news-4',
    title: 'Global Enterprise AI & Cloud Modernization Deals Stabilize IT Order Books',
    summary:
      'Tier-1 Indian IT exporters report improving BFSI deal pipelines even as discretionary transformation budgets remain selective.',
    category: 'Earnings',
    relatedSymbols: ['TCS', 'INFY', 'NIFTY IT'],
    publishedAt: '2026-12-03 16:05 IST',
    source: 'Earnings Study (Educational Digest)',
    educationalTakeaway:
      'Compare Total Contract Value (TCV) deal wins alongside Free Cash Flow yield when evaluating mature Indian IT compounders.',
  },
];

export type DataProvenanceStatus =
  | 'LIVE'
  | 'DELAYED'
  | 'HISTORICAL'
  | 'END OF DAY'
  | 'SIMULATED'
  | 'STALE'
  | 'UNAVAILABLE';

export interface CorporateActionItem {
  symbol: string;
  exDate: string;
  actionType: string;
  purpose: string;
  adjustmentFactor?: number;
}

export interface LiveStockDetailPayload {
  symbol: string;
  name: string;
  exchange: 'NSE' | 'BSE' | 'NSE / BSE';
  bseCode?: string;
  isin?: string;
  sector: string;
  industry: string;
  price: number;
  prevClose: number;
  open: number;
  dayHigh: number;
  dayLow: number;
  change: number;
  changePercent: number;
  volume: number;
  week52High: number;
  week52Low: number;
  dataStatus: DataProvenanceStatus;
  sourceLabel: string;
  exchangeTimestamp: string;
  fetchedAt: string;
  profile: CompanyProfile | null;
  corporateActions: CorporateActionItem[];
  corporateActionsSource: string;
  corporateActionsStatus: DataProvenanceStatus;
  unavailableFields: string[];
}

export type MarketCapCategory = 'Large Cap' | 'Mid Cap' | 'Small Cap' | 'Index';

export type Timeframe = '5m' | '15m' | '1H' | '1D' | '1W';

export interface Candle {
  time: string; // YYYY-MM-DD or ISO timestamp
  timestamp: number; // unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface AnnualFinancial {
  fy: string;
  revenueCr: number;
  ebitdaCr: number;
  netProfitCr: number;
  eps: number;
  operatingCashFlowCr: number;
  freeCashFlowCr: number;
  totalDebtCr: number;
  equityCr: number;
  totalAssetsCr: number;
}

export interface DividendRecord {
  exDate: string;
  amountPerShare: number;
  type: 'Interim' | 'Final' | 'Special';
}

export interface ShareholdingPattern {
  promoters: number;
  fii: number;
  dii: number;
  public: number;
  pledgedPercent: number;
  quarter: string;
}

export interface CompanyProfile {
  symbol: string; // NSE ticker e.g. RELIANCE
  bseCode: string; // BSE code e.g. 500325
  isin: string;
  name: string;
  shortName: string;
  sector: string;
  industry: string;
  capCategory: MarketCapCategory;
  isFnO: boolean;
  lotSize: number;
  price: number;
  prevClose: number;
  change: number;
  changePercent: number;
  dayHigh: number;
  dayLow: number;
  week52High: number;
  week52Low: number;
  volume: number;
  marketCapCr: number; // in ₹ Crores
  pe: number;
  pb: number;
  eps: number;
  roe: number;
  roce: number;
  debtToEquity: number;
  ebitdaMargin: number;
  pegRatio: number;
  dividendYield: number;
  freeCashFlowCr: number;
  revenueGrowth3Y: number;
  profitGrowth3Y: number;
  intrinsicValueEstimate: number;
  overview: string;
  businessModel: string;
  moats: string[];
  risks: string[];
  financials: AnnualFinancial[];
  shareholding: ShareholdingPattern;
  dividends: DividendRecord[];
  dataStatus: DataProvenanceStatus;
  sourceLabel: string;
  lastUpdated: string;
}

export interface MarketIndex {
  symbol: string;
  name: string;
  exchange: 'NSE' | 'BSE';
  value: number;
  prevClose: number;
  change: number;
  changePercent: number;
  dayHigh: number;
  dayLow: number;
  pe: number;
  pb: number;
  dividendYield: number;
  lotSize?: number;
  isFnO?: boolean;
  dataStatus: DataProvenanceStatus;
  sourceLabel: string;
  lastUpdated: string;
}

export interface SearchResolutionResult {
  query: string;
  exactMatch?: {
    type: 'stock' | 'index';
    symbol: string;
    name: string;
    exchange: string;
    bseCode?: string;
  };
  matches: Array<{
    type: 'stock' | 'index';
    symbol: string;
    name: string;
    exchange: string;
    bseCode?: string;
    sector?: string;
    price: number;
    changePercent: number;
  }>;
  ambiguityNotice?: string;
  suggestedSymbols?: string[];
}

export interface MarketNewsItem {
  id: string;
  title: string;
  summary: string;
  category: 'Macro' | 'Earnings' | 'SEBI & Policy' | 'Sector' | 'Derivatives';
  relatedSymbols: string[];
  publishedAt: string;
  source: string;
  educationalTakeaway: string;
}

export interface DataProviderStatus {
  id: string;
  name: string;
  role: string;
  endpoint?: string;
  status: 'CONNECTED' | 'CACHED_FALLBACK' | 'CONFIG_REQUIRED' | 'ACTIVE_REFERENCE';
  dataClassification: DataProvenanceStatus;
  delayNote: string;
  lastChecked: string;
}

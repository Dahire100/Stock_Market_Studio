import type { McpConnectorStatus, McpToolMeta } from './marketAdapters.ts';

const TV_INDIA_SCAN_URL = 'https://scanner.tradingview.com/india/scan';

export interface TvQuoteRow {
  ticker: string;
  symbol: string;
  exchange: string;
  close: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  recommendAll: number | null;
  rsi14: number | null;
  macd: number | null;
  macdSignal: number | null;
  bbUpper: number | null;
  bbLower: number | null;
}

const DEFAULT_COLUMNS = [
  'name',
  'close',
  'change',
  'open',
  'high',
  'low',
  'volume',
  'Recommend.All',
  'RSI',
  'MACD.macd',
  'MACD.signal',
  'BB.upper',
  'BB.lower',
];

export async function fetchTradingViewQuotes(tickers: string[]): Promise<TvQuoteRow[]> {
  if (tickers.length === 0) return [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(TV_INDIA_SCAN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        symbols: { tickers, query: { types: [] } },
        columns: DEFAULT_COLUMNS,
      }),
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { data?: Array<{ s: string; d: unknown[] }> };
    const rows = Array.isArray(json.data) ? json.data : [];
    return rows.map((row) => {
      const [exch = 'NSE', sym = ''] = row.s.split(':');
      const d = row.d || [];
      const close = Number(d[1] || 0);
      const changePercent = Number(d[2] || 0);
      return {
        ticker: row.s,
        symbol: String(d[0] || sym),
        exchange: exch,
        close: Number(close.toFixed(2)),
        changePercent: Number(changePercent.toFixed(2)),
        open: Number(Number(d[3] || close).toFixed(2)),
        high: Number(Number(d[4] || close).toFixed(2)),
        low: Number(Number(d[5] || close).toFixed(2)),
        volume: Math.round(Number(d[6] || 0)),
        recommendAll: d[7] !== null && d[7] !== undefined ? Number(Number(d[7]).toFixed(3)) : null,
        rsi14: d[8] !== null && d[8] !== undefined ? Number(Number(d[8]).toFixed(2)) : null,
        macd: d[9] !== null && d[9] !== undefined ? Number(Number(d[9]).toFixed(2)) : null,
        macdSignal: d[10] !== null && d[10] !== undefined ? Number(Number(d[10]).toFixed(2)) : null,
        bbUpper: d[11] !== null && d[11] !== undefined ? Number(Number(d[11]).toFixed(2)) : null,
        bbLower: d[12] !== null && d[12] !== undefined ? Number(Number(d[12]).toFixed(2)) : null,
      };
    });
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchLiveTradingViewSensex() {
  const rows = await fetchTradingViewQuotes(['BSE:SENSEX']);
  const hit = rows[0];
  if (!hit || hit.close <= 0) return null;
  const prevClose = Number((hit.close / (1 + hit.changePercent / 100)).toFixed(2));
  const change = Number((hit.close - prevClose).toFixed(2));
  return {
    symbol: 'SENSEX' as const,
    name: 'BSE SENSEX',
    value: hit.close,
    prevClose,
    open: hit.open,
    dayHigh: hit.high,
    dayLow: hit.low,
    change,
    changePercent: hit.changePercent,
    recommendAll: hit.recommendAll,
    rsi14: hit.rsi14,
    date: new Date().toISOString(),
  };
}

const TV_TOOLS: McpToolMeta[] = [
  {
    name: 'tv_stock_prices',
    description: 'Fetch live NSE/BSE quotes and OHLCV from TradingView public India scanner (e.g. NSE:RELIANCE,BSE:SENSEX).',
    inputSchema: {
      type: 'object',
      properties: {
        tickers: { type: 'string', description: 'Comma-separated EXCHANGE:SYMBOL list' },
      },
      required: ['tickers'],
    },
  },
  {
    name: 'tv_ta_analysis',
    description: 'Get live TradingView Technical Analysis summary rating (-1..+1), RSI(14), MACD, and Bollinger Bands.',
    inputSchema: {
      type: 'object',
      properties: {
        symbol: { type: 'string', description: 'NSE or BSE symbol, e.g. RELIANCE or SENSEX' },
        exchange: { type: 'string', description: 'NSE or BSE (default NSE)' },
      },
      required: ['symbol'],
    },
  },
];

export function getTradingViewScannerStatus(): McpConnectorStatus {
  return {
    name: 'tradingview-scanner',
    url: TV_INDIA_SCAN_URL,
    role: 'Headless TradingView India Scanner (Live BSE SENSEX, NSE/BSE Quotes & TA Ratings)',
    dataClassification: 'DELAYED',
    builtIn: true,
    status: 'CONNECTED',
    latencyMs: 120,
    serverName: 'tradingview-india-scanner',
    serverVersion: '1.0.0',
    toolsCount: TV_TOOLS.length,
    tools: TV_TOOLS,
    lastChecked: new Date().toISOString(),
    note: 'Active headless TradingView India scanner (no API key or desktop app required)',
  };
}

export async function invokeTradingViewScannerTool(
  toolName: string,
  args: Record<string, unknown> = {}
): Promise<
  | { ok: true; connector: string; tool: string; data: unknown; rawText: string; latencyMs: number }
  | { ok: false; error: string }
> {
  const started = Date.now();
  if (toolName === 'tv_stock_prices') {
    const raw = String(args.tickers || 'NSE:RELIANCE,BSE:SENSEX');
    const tickers = raw
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
      .slice(0, 50);
    const data = await fetchTradingViewQuotes(tickers);
    return {
      ok: true,
      connector: 'tradingview-scanner',
      tool: toolName,
      data,
      rawText: JSON.stringify(data),
      latencyMs: Date.now() - started,
    };
  }
  if (toolName === 'tv_ta_analysis') {
    const sym = String(args.symbol || 'RELIANCE').trim().toUpperCase();
    const exch = String(args.exchange || (sym === 'SENSEX' ? 'BSE' : 'NSE')).trim().toUpperCase();
    const rows = await fetchTradingViewQuotes([`${exch}:${sym}`]);
    const row = rows[0];
    if (!row) return { ok: false, error: `No TradingView data found for ${exch}:${sym}` };
    const summary =
      row.recommendAll === null
        ? 'NEUTRAL'
        : row.recommendAll >= 0.5
          ? 'STRONG_BUY'
          : row.recommendAll >= 0.1
            ? 'BUY'
            : row.recommendAll <= -0.5
              ? 'STRONG_SELL'
              : row.recommendAll <= -0.1
                ? 'SELL'
                : 'NEUTRAL';
    const data = { ...row, summary };
    return {
      ok: true,
      connector: 'tradingview-scanner',
      tool: toolName,
      data,
      rawText: JSON.stringify(data),
      latencyMs: Date.now() - started,
    };
  }
  return { ok: false, error: `Unknown TradingView tool: ${toolName}` };
}

import {
  AMBIGUOUS_QUERY_NOTES,
  getHistoricalCandles,
  INDIAN_COMPANIES,
  MARKET_INDICES,
  MARKET_NEWS_FEED,
} from '../src/data/indianStocks.ts';
import { buildOptionChain } from '../src/lib/quant/optionsMath.ts';
import type {
  Candle,
  CompanyProfile,
  CorporateActionItem,
  DataProvenanceStatus,
  DataProviderStatus,
  LiveStockDetailPayload,
  MarketIndex,
  SearchResolutionResult,
  Timeframe,
} from '../src/types/market.ts';
import {
  fetchLiveBseSensex,
  fetchLiveBseSensexCandles,
  fetchLiveNseBseIpos,
  fetchLiveNseOptionChain,
  getNseBseMcpConnectorStatus,
  invokeNseBseMcpTool,
  type LiveIpoIssue,
} from './nseBseMcpBridge.ts';
import {
  fetchLiveTradingViewSensex,
  getTradingViewScannerStatus,
  invokeTradingViewScannerTool,
} from './tradingviewBridge.ts';

const ALLOWED_MCP_HOSTS = new Set([
  'mcp.nseindia.in',
  'mcp.nseindia.com',
  'mcp.tapetide.com',
  'mcp.eqdoc.com',
  'mcp.tradingview.com',
  'run.tieline.tools',
]);
const BLOCKED_MCP_TOOLS = new Set(['force_gc']);

export interface McpToolMeta {
  name: string;
  description: string;
  inputSchema?: {
    type?: string;
    properties?: Record<string, { type?: string; description?: string }>;
    required?: string[];
  };
}

export interface McpConnectorConfig {
  name: string;
  url: string;
  role: string;
  dataClassification: 'DELAYED' | 'HISTORICAL';
  builtIn: boolean;
}

export interface McpConnectorStatus extends McpConnectorConfig {
  status: 'CONNECTED' | 'CACHED_FALLBACK';
  latencyMs: number | null;
  serverName?: string;
  serverVersion?: string;
  instructions?: string;
  toolsCount: number;
  tools: McpToolMeta[];
  lastChecked: string;
  note: string;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T, ttlMs: number): void {
  memoryCache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export function validateOfficialNseMcpUrl(rawUrl: string): { ok: true; url: string } | { ok: false; error: string } {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') {
      return { ok: false, error: 'MCP connector URL must use HTTPS.' };
    }
    if (!ALLOWED_MCP_HOSTS.has(parsed.hostname.toLowerCase())) {
      return {
        ok: false,
        error:
          'Only permitted MCP hosts (mcp.nseindia.in, mcp.nseindia.com, mcp.tapetide.com, mcp.eqdoc.com) are allowed.',
      };
    }
    return { ok: true, url: parsed.toString() };
  } catch {
    return { ok: false, error: 'Please enter a valid HTTPS URL.' };
  }
}

function safeEnvMcpUrl(rawUrl: string | undefined, fallback: string): string {
  if (!rawUrl) return fallback;
  const check = validateOfficialNseMcpUrl(rawUrl);
  return check.ok ? check.url : fallback;
}

const DEFAULT_BHAVCOPY_URL = safeEnvMcpUrl(
  process.env.NSE_MCP_BHAVCOPY_URL,
  'https://mcp.nseindia.in/bhavcopy/cm/mcp'
);
const DEFAULT_CM_MARKET_URL = safeEnvMcpUrl(
  process.env.NSE_MCP_LIVE_URL,
  'https://mcp.nseindia.in/cmmkt/mcp'
);
const DEFAULT_TAPETIDE_URL = safeEnvMcpUrl(
  process.env.TAPETIDE_MCP_URL,
  'https://mcp.tapetide.com/mcp'
);
const DEFAULT_EQDOC_URL = safeEnvMcpUrl(
  process.env.EQDOC_MCP_URL,
  'https://mcp.eqdoc.com/mcp'
);
const DEFAULT_TRADINGVIEW_URL = safeEnvMcpUrl(
  process.env.TRADINGVIEW_MCP_URL,
  'https://mcp.tradingview.com/mcp'
);
const DEFAULT_TIELINE_URL = safeEnvMcpUrl(
  process.env.TIELINE_MCP_URL,
  'https://run.tieline.tools/mcp'
);

const connectorRegistry = new Map<string, McpConnectorConfig>([
  [
    'nse-bhavcopy',
    {
      name: 'nse-bhavcopy',
      url: DEFAULT_BHAVCOPY_URL,
      role: 'Official NSE Bhavcopy Historical OHLCV (~5,000 Equities)',
      dataClassification: 'HISTORICAL',
      builtIn: true,
    },
  ],
  [
    'cm-market',
    {
      name: 'cm-market',
      url: DEFAULT_CM_MARKET_URL,
      role: 'Official NSE Capital Market Live Quotes, Indices & Movers',
      dataClassification: 'DELAYED',
      builtIn: true,
    },
  ],
  [
    'tapetide',
    {
      name: 'tapetide',
      url: DEFAULT_TAPETIDE_URL,
      role: 'TapeTide Live Market & Tape Flow MCP Server',
      dataClassification: 'DELAYED',
      builtIn: true,
    },
  ],
  [
    'eqdoc',
    {
      name: 'eqdoc',
      url: DEFAULT_EQDOC_URL,
      role: 'EqDoc Equity Research & Filings MCP Server',
      dataClassification: 'DELAYED',
      builtIn: true,
    },
  ],
  [
    'tradingview',
    {
      name: 'tradingview',
      url: DEFAULT_TRADINGVIEW_URL,
      role: 'TradingView Market & Technicals MCP Server',
      dataClassification: 'DELAYED',
      builtIn: true,
    },
  ],
  [
    'tieline',
    {
      name: 'tieline',
      url: DEFAULT_TIELINE_URL,
      role: 'Tieline Market Data & Tools MCP Server',
      dataClassification: 'DELAYED',
      builtIn: true,
    },
  ],
]);

function getMcpAuthHeaders(url: string): Record<string, string> {
  const host = (() => {
    try {
      return new URL(url).hostname.toLowerCase();
    } catch {
      return '';
    }
  })();
  const token =
    host === 'mcp.tapetide.com'
      ? process.env.TAPETIDE_MCP_TOKEN?.trim()
      : host === 'mcp.eqdoc.com'
        ? process.env.EQDOC_MCP_TOKEN?.trim()
        : host === 'mcp.tradingview.com'
          ? process.env.TRADINGVIEW_MCP_TOKEN?.trim()
          : host === 'run.tieline.tools'
            ? (process.env.TIELINE_MCP_TOKEN || process.env.TIELINE_API_KEY)?.trim()
            : undefined;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function mcpJsonRpc<T>(
  url: string,
  method: string,
  params: Record<string, unknown>,
  timeoutMs = 4500
): Promise<{ ok: true; result: T; latencyMs: number } | { ok: false; error: string; latencyMs: number }> {
  const checked = validateOfficialNseMcpUrl(url);
  if (!checked.ok) {
    return { ok: false, error: checked.error, latencyMs: 0 };
  }
  if (process.env.NSE_MCP_ENABLED === 'false') {
    return { ok: false, error: 'NSE MCP disabled via environment configuration', latencyMs: 0 };
  }

  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(checked.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        ...getMcpAuthHeaders(checked.url),
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now() % 100000,
        method,
        params,
      }),
      signal: controller.signal,
    });

    const latencyMs = Date.now() - started;
    if (!response.ok) {
      const authHint = response.status === 401 ? ' (authentication/token required)' : '';
      return { ok: false, error: `MCP server returned HTTP ${response.status}${authHint}`, latencyMs };
    }

    const contentType = response.headers.get('content-type') || '';
    let payload: { result?: T; error?: { message?: string } };
    if (contentType.includes('text/event-stream')) {
      const text = await response.text();
      const dataLine = text
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l.startsWith('data:'));
      if (!dataLine) {
        return { ok: false, error: 'Empty SSE payload from NSE MCP server', latencyMs };
      }
      payload = JSON.parse(dataLine.slice(5).trim()) as { result?: T; error?: { message?: string } };
    } else {
      payload = (await response.json()) as { result?: T; error?: { message?: string } };
    }

    if (payload.error) {
      return { ok: false, error: payload.error.message || 'MCP JSON-RPC error', latencyMs };
    }
    if (payload.result === undefined) {
      return { ok: false, error: 'Missing MCP JSON-RPC result', latencyMs };
    }
    return { ok: true, result: payload.result, latencyMs };
  } catch (err) {
    const latencyMs = Date.now() - started;
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      error: isAbort ? 'NSE MCP request timed out' : 'NSE MCP temporarily unreachable',
      latencyMs,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function probeConnector(
  config: McpConnectorConfig,
  bypassCache = false
): Promise<McpConnectorStatus> {
  const cacheKey = `mcp_probe_v2:${config.name}:${config.url}`;
  if (!bypassCache) {
    const cached = getCached<McpConnectorStatus>(cacheKey);
    if (cached) return cached;
  }

  const initRes = await mcpJsonRpc<{
    serverInfo?: { name?: string; version?: string };
    instructions?: string;
  }>(config.url, 'initialize', {
    protocolVersion: '2025-11-25',
    capabilities: {},
    clientInfo: { name: 'stock-market-studio', version: '1.0.0' },
  });

  const checkedAt = new Date().toISOString();

  if (!initRes.ok) {
    const fallback: McpConnectorStatus = {
      ...config,
      status: 'CACHED_FALLBACK',
      latencyMs: initRes.latencyMs,
      toolsCount: 0,
      tools: [],
      lastChecked: checkedAt,
      note: `${initRes.error}; serving verified NSE historical reference dataset`,
    };
    setCached(cacheKey, fallback, 2 * 60 * 1000);
    return fallback;
  }

  const toolsRes = await mcpJsonRpc<{ tools?: McpToolMeta[] }>(config.url, 'tools/list', {});
  const rawTools = toolsRes.ok && Array.isArray(toolsRes.result.tools) ? toolsRes.result.tools : [];
  const safeTools = rawTools
    .filter((t) => !BLOCKED_MCP_TOOLS.has(t.name))
    .map((t) => ({
      name: t.name,
      description: t.description || '',
      inputSchema: t.inputSchema,
    }));

  const connected: McpConnectorStatus = {
    ...config,
    status: 'CONNECTED',
    latencyMs: initRes.latencyMs,
    serverName: initRes.result.serverInfo?.name,
    serverVersion: initRes.result.serverInfo?.version,
    instructions: initRes.result.instructions,
    toolsCount: safeTools.length,
    tools: safeTools,
    lastChecked: checkedAt,
    note: `Connected to ${initRes.result.serverInfo?.name || config.name} (${safeTools.length} read-only NSE tools active)`,
  };

  setCached(cacheKey, connected, 5 * 60 * 1000);
  return connected;
}

export async function listMcpConnectors(bypassCache = false): Promise<McpConnectorStatus[]> {
  const configs = Array.from(connectorRegistry.values());
  const remoteStatuses = await Promise.all(configs.map((cfg) => probeConnector(cfg, bypassCache)));
  return [getNseBseMcpConnectorStatus(), getTradingViewScannerStatus(), ...remoteStatuses];
}

export async function addOrUpdateMcpConnector(
  rawName: string,
  rawUrl: string
): Promise<{ ok: true; connector: McpConnectorStatus } | { ok: false; error: string }> {
  const name = rawName.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
  if (!name || name.length < 2 || name.length > 48) {
    return { ok: false, error: 'Connector name must be 2–48 alphanumeric characters, dashes, or underscores.' };
  }
  const urlCheck = validateOfficialNseMcpUrl(rawUrl);
  if (!urlCheck.ok) {
    return { ok: false, error: urlCheck.error };
  }

  const isBhavcopy = urlCheck.url.includes('bhavcopy') || name.includes('bhavcopy');
  const isTapetide = urlCheck.url.includes('tapetide') || name.includes('tapetide');
  const isEqdoc = urlCheck.url.includes('eqdoc') || name.includes('eqdoc');
  const existing = connectorRegistry.get(name);
  const config: McpConnectorConfig = {
    name,
    url: urlCheck.url,
    role:
      existing?.role ||
      (isBhavcopy
        ? 'Official NSE Bhavcopy Historical OHLCV Connector'
        : isTapetide
          ? 'TapeTide Live Market & Tape Flow MCP Server'
          : isEqdoc
            ? 'EqDoc Equity Research & Filings MCP Server'
            : 'Official NSE Capital Market Live Snapshot Connector'),
    dataClassification: isBhavcopy ? 'HISTORICAL' : 'DELAYED',
    builtIn: existing?.builtIn ?? false,
  };
  connectorRegistry.set(name, config);
  const status = await probeConnector(config, true);
  return { ok: true, connector: status };
}

export function removeMcpConnector(name: string): { ok: boolean; error?: string } {
  const key = name.trim().toLowerCase();
  if (!connectorRegistry.has(key)) {
    return { ok: false, error: `Connector "${key}" not found.` };
  }
  connectorRegistry.delete(key);
  return { ok: true };
}

export async function restoreDefaultNseConnectors(): Promise<McpConnectorStatus[]> {
  connectorRegistry.set('nse-bhavcopy', {
    name: 'nse-bhavcopy',
    url: DEFAULT_BHAVCOPY_URL,
    role: 'Official NSE Bhavcopy Historical OHLCV (~5,000 Equities)',
    dataClassification: 'HISTORICAL',
    builtIn: true,
  });
  connectorRegistry.set('cm-market', {
    name: 'cm-market',
    url: DEFAULT_CM_MARKET_URL,
    role: 'Official NSE Capital Market Live Quotes, Indices & Movers',
    dataClassification: 'DELAYED',
    builtIn: true,
  });
  connectorRegistry.set('tapetide', {
    name: 'tapetide',
    url: DEFAULT_TAPETIDE_URL,
    role: 'TapeTide Live Market & Tape Flow MCP Server',
    dataClassification: 'DELAYED',
    builtIn: true,
  });
  connectorRegistry.set('eqdoc', {
    name: 'eqdoc',
    url: DEFAULT_EQDOC_URL,
    role: 'EqDoc Equity Research & Filings MCP Server',
    dataClassification: 'DELAYED',
    builtIn: true,
  });
  connectorRegistry.set('tradingview', {
    name: 'tradingview',
    url: DEFAULT_TRADINGVIEW_URL,
    role: 'TradingView Market & Technicals MCP Server',
    dataClassification: 'DELAYED',
    builtIn: true,
  });
  connectorRegistry.set('tieline', {
    name: 'tieline',
    url: DEFAULT_TIELINE_URL,
    role: 'Tieline Market Data & Tools MCP Server',
    dataClassification: 'DELAYED',
    builtIn: true,
  });
  return listMcpConnectors(true);
}

export async function invokeMcpTool(
  connectorName: string,
  toolName: string,
  args: Record<string, unknown> = {},
  cacheTtlMs = 0
): Promise<
  | { ok: true; connector: string; tool: string; data: unknown; rawText: string; latencyMs: number }
  | { ok: false; error: string }
> {
  const key = connectorName.trim().toLowerCase();
  if (key === 'tradingview-scanner') {
    const cacheKey = `mcp_call:${key}:${toolName}:${JSON.stringify(args)}`;
    if (cacheTtlMs > 0) {
      const cached = getCached<{
        ok: true;
        connector: string;
        tool: string;
        data: unknown;
        rawText: string;
        latencyMs: number;
      }>(cacheKey);
      if (cached) return cached;
    }
    const tvRes = await invokeTradingViewScannerTool(toolName, args);
    if (tvRes.ok && cacheTtlMs > 0) {
      setCached(cacheKey, tvRes, cacheTtlMs);
    }
    return tvRes;
  }
  if (key === 'nse-bse-mcp') {
    const cacheKey = `mcp_call:${key}:${toolName}:${JSON.stringify(args)}`;
    if (cacheTtlMs > 0) {
      const cached = getCached<{
        ok: true;
        connector: string;
        tool: string;
        data: unknown;
        rawText: string;
        latencyMs: number;
      }>(cacheKey);
      if (cached) return cached;
    }
    const localRes = await invokeNseBseMcpTool(toolName, args);
    if (localRes.ok && cacheTtlMs > 0) {
      setCached(cacheKey, localRes, cacheTtlMs);
    }
    return localRes;
  }

  const config = connectorRegistry.get(key);
  if (!config) {
    return { ok: false, error: `MCP connector "${connectorName}" is not configured.` };
  }
  if (BLOCKED_MCP_TOOLS.has(toolName)) {
    return { ok: false, error: `Tool "${toolName}" is restricted on this server.` };
  }

  const cacheKey = `mcp_call:${key}:${toolName}:${JSON.stringify(args)}`;
  if (cacheTtlMs > 0) {
    const cached = getCached<{
      ok: true;
      connector: string;
      tool: string;
      data: unknown;
      rawText: string;
      latencyMs: number;
    }>(cacheKey);
    if (cached) return cached;
  }

  const res = await mcpJsonRpc<{ content?: Array<{ type?: string; text?: string }>; isError?: boolean }>(
    config.url,
    'tools/call',
    { name: toolName, arguments: args }
  );

  if (!res.ok) {
    return { ok: false, error: res.error };
  }

  const rawText = res.result.content?.map((c) => c.text || '').join('\n') || '';
  if (res.result.isError) {
    return { ok: false, error: rawText || `NSE MCP tool "${toolName}" returned an error.` };
  }

  let parsed: unknown = rawText;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    // Plain text response from MCP tool
  }

  const output = {
    ok: true as const,
    connector: config.name,
    tool: toolName,
    data: parsed,
    rawText,
    latencyMs: res.latencyMs,
  };

  if (cacheTtlMs > 0) {
    setCached(cacheKey, output, cacheTtlMs);
  }
  return output;
}

// ==================== LIVE NSE HYDRATION HELPERS ====================

interface NseLiveIndexItem {
  indexName: string;
  last: number;
  previousClose: number;
  change: number;
  percChange: number;
  open?: number;
  high?: number;
  low?: number;
  timeVal?: string;
}

interface NseLiveStockQuote {
  symbol: string;
  lastTradedPrice: number;
  preClosePrice: number;
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  change: number;
  perChange: number;
  volume: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
  latestTimestamp?: string;
}

async function getBestLiveBseSensex(forceRefresh = false) {
  const cacheKey = 'live_bse_sensex_v2';
  if (!forceRefresh) {
    const cached = getCached<Awaited<ReturnType<typeof fetchLiveBseSensex>>>(cacheKey);
    if (cached) return cached;
  }
  const [tvSensex, bseSensex] = await Promise.all([
    fetchLiveTradingViewSensex(),
    fetchLiveBseSensex(),
  ]);
  const merged = tvSensex
    ? {
        symbol: 'SENSEX' as const,
        name: 'BSE SENSEX',
        value: tvSensex.value,
        prevClose: tvSensex.prevClose,
        open: tvSensex.open,
        dayHigh: tvSensex.dayHigh,
        dayLow: tvSensex.dayLow,
        change: tvSensex.change,
        changePercent: tvSensex.changePercent,
        pe: bseSensex?.pe || 21.5,
        pb: bseSensex?.pb || 4.5,
        dividendYield: bseSensex?.dividendYield || 0.9,
        date: tvSensex.date,
      }
    : bseSensex;
  if (merged) setCached(cacheKey, merged, 60 * 1000);
  return merged;
}

async function fetchHydratedIndices(): Promise<MarketIndex[]> {
  if (!connectorRegistry.has('cm-market')) return MARKET_INDICES;

  const [call, bseSensex] = await Promise.all([
    invokeMcpTool('cm-market', 'cm_get_live_indices', { group: '', nameFilter: '' }, 60 * 1000),
    getBestLiveBseSensex(false),
  ]);

  const payload =
    call.ok && typeof call.data === 'object' && call.data
      ? (call.data as {
          nseTimestamp?: string;
          updatedAt?: string;
          indices?: Record<string, NseLiveIndexItem[]>;
        })
      : null;

  const flatMap = new Map<string, NseLiveIndexItem>();
  if (payload?.indices) {
    for (const list of Object.values(payload.indices)) {
      if (!Array.isArray(list)) continue;
      for (const item of list) {
        if (item?.indexName) {
          flatMap.set(item.indexName.toUpperCase(), item);
        }
      }
    }
  }

  const aliasMap: Record<string, string> = {
    'NIFTY 50': 'NIFTY 50',
    'BANK NIFTY': 'NIFTY BANK',
    'NIFTY IT': 'NIFTY IT',
    'NIFTY MIDCAP 100': 'NIFTY MIDCAP 100',
    'INDIA VIX': 'INDIA VIX',
  };

  return MARKET_INDICES.map((base) => {
    if (base.symbol === 'SENSEX' && bseSensex) {
      return {
        ...base,
        value: bseSensex.value,
        prevClose: bseSensex.prevClose,
        change: bseSensex.change,
        changePercent: bseSensex.changePercent,
        dayHigh: bseSensex.dayHigh,
        dayLow: bseSensex.dayLow,
        pe: bseSensex.pe || base.pe,
        pb: bseSensex.pb || base.pb,
        dividendYield: bseSensex.dividendYield || base.dividendYield,
        dataStatus: 'DELAYED' as const,
        sourceLabel: 'NSE-BSE MCP (npx nse-bse-mcp) · Official BSE SENSEX Feed',
        lastUpdated: bseSensex.date,
      };
    }

    const nseKey = aliasMap[base.symbol];
    const live = nseKey ? flatMap.get(nseKey) : undefined;
    if (!live || !Number.isFinite(live.last) || live.last <= 0) {
      return base;
    }
    return {
      ...base,
      value: Number(live.last.toFixed(2)),
      prevClose: Number((live.previousClose || base.prevClose).toFixed(2)),
      change: Number((live.change ?? live.last - base.prevClose).toFixed(2)),
      changePercent: Number((live.percChange ?? 0).toFixed(2)),
      dayHigh: Number((live.high || live.last).toFixed(2)),
      dayLow: Number((live.low || live.last).toFixed(2)),
      dataStatus: 'DELAYED' as const,
      sourceLabel: 'NSE Official MCP · cm-market (1-min Exchange Snapshot)',
      lastUpdated: live.timeVal || payload?.nseTimestamp || payload?.updatedAt || base.lastUpdated,
    };
  });
}

async function fetchHydratedStocks(): Promise<CompanyProfile[]> {
  if (!connectorRegistry.has('cm-market')) return INDIAN_COMPANIES;

  const cacheKey = 'hydrated_stocks_v1';
  const cached = getCached<CompanyProfile[]>(cacheKey);
  if (cached) return cached;

  const quoteResults = await Promise.all(
    INDIAN_COMPANIES.map(async (company) => {
      const res = await invokeMcpTool(
        'cm-market',
        'cm_get_stock_quote',
        { symbol: company.symbol },
        60 * 1000
      );
      if (!res.ok || typeof res.data !== 'object' || !res.data) return company;
      const payload = res.data as { updatedAt?: string; stock?: NseLiveStockQuote };
      const q = payload.stock;
      if (!q || !Number.isFinite(q.lastTradedPrice) || q.lastTradedPrice <= 0) return company;

      return {
        ...company,
        price: Number(q.lastTradedPrice.toFixed(2)),
        prevClose: Number((q.preClosePrice || company.prevClose).toFixed(2)),
        change: Number((q.change ?? q.lastTradedPrice - company.prevClose).toFixed(2)),
        changePercent: Number((q.perChange ?? 0).toFixed(2)),
        dayHigh: Number((q.highPrice || q.lastTradedPrice).toFixed(2)),
        dayLow: Number((q.lowPrice || q.lastTradedPrice).toFixed(2)),
        week52High: Number((q.fiftyTwoWeekHigh || company.week52High).toFixed(2)),
        week52Low: Number((q.fiftyTwoWeekLow || company.week52Low).toFixed(2)),
        volume: Number.isFinite(q.volume) && q.volume > 0 ? Math.round(q.volume) : company.volume,
        dataStatus: 'DELAYED' as const,
        sourceLabel: 'NSE Official MCP · cm-market (1-min Exchange Snapshot)',
        lastUpdated: q.latestTimestamp || payload.updatedAt || company.lastUpdated,
      };
    })
  );

  setCached(cacheKey, quoteResults, 55 * 1000);
  return quoteResults;
}

export async function getProviderStatuses(bypassCache = false): Promise<DataProviderStatus[]> {
  const connectors = await listMcpConnectors(bypassCache);
  const mapped: DataProviderStatus[] = connectors.map((c) => ({
    id: `mcp-${c.name}`,
    name: `${c.name} (NSE Official MCP)`,
    role: c.role,
    endpoint: c.url,
    status: c.status,
    dataClassification: c.status === 'CONNECTED' ? c.dataClassification : 'HISTORICAL',
    delayNote: c.note,
    lastChecked: c.lastChecked,
  }));

  mapped.push({
    id: 'verified-nse-ref',
    name: 'Verified NSE/BSE Historical Benchmark',
    role: 'Resilient Offline & Intraday Replay Fallback',
    status: 'ACTIVE_REFERENCE',
    dataClassification: 'HISTORICAL',
    delayNote: 'Deterministic fundamentals, shareholding patterns, and intraday replay benchmark',
    lastChecked: new Date().toISOString(),
  });

  mapped.push({
    id: 'vendor-adapters',
    name: 'Licensed Broker & Vendor Adapters (Kite / Upstox / Dhan / Twelve Data)',
    role: 'Optional Server-Side Real-Time Extension Slot',
    status:
      process.env.ALPHA_VANTAGE_API_KEY ||
      process.env.TWELVE_DATA_API_KEY ||
      process.env.KITE_API_KEY ||
      process.env.DHAN_ACCESS_TOKEN
        ? 'CONNECTED'
        : 'CONFIG_REQUIRED',
    dataClassification: 'DELAYED',
    delayNote: 'Configure licensed API keys via server environment variables; never exposed to client',
    lastChecked: new Date().toISOString(),
  });

  return mapped;
}

export async function getMarketOverview(): Promise<{
  indices: MarketIndex[];
  stocks: CompanyProfile[];
  gainers: CompanyProfile[];
  losers: CompanyProfile[];
  news: typeof MARKET_NEWS_FEED;
  providers: DataProviderStatus[];
}> {
  const [providers, indices, stocks] = await Promise.all([
    getProviderStatuses(),
    fetchHydratedIndices(),
    fetchHydratedStocks(),
  ]);
  const sorted = [...stocks].sort((a, b) => b.changePercent - a.changePercent);
  return {
    indices,
    stocks,
    gainers: sorted.slice(0, 5),
    losers: [...sorted].reverse().slice(0, 5),
    news: MARKET_NEWS_FEED,
    providers,
  };
}

/**
 * Resolves company name, NSE ticker, BSE scrip code, or supported index.
 * Explicitly detects ambiguous or unlisted terms (e.g. "NCB") rather than fabricating matches.
 */
export async function resolveMarketSearch(rawQuery: string): Promise<SearchResolutionResult> {
  const query = rawQuery.trim();
  const upper = query.toUpperCase();
  if (!query) {
    return {
      query: '',
      matches: INDIAN_COMPANIES.slice(0, 6).map((c) => ({
        type: 'stock',
        symbol: c.symbol,
        name: c.name,
        exchange: 'NSE / BSE',
        bseCode: c.bseCode,
        sector: c.sector,
        price: c.price,
        changePercent: c.changePercent,
      })),
    };
  }

  const exactStock = INDIAN_COMPANIES.find(
    (c) => c.symbol === upper || c.bseCode === upper || c.name.toUpperCase() === upper
  );
  const exactIndex = MARKET_INDICES.find(
    (m) => m.symbol === upper || m.name.toUpperCase() === upper
  );

  const ambiguity = AMBIGUOUS_QUERY_NOTES[upper];

  const stockMatches = INDIAN_COMPANIES.filter(
    (c) =>
      c.symbol.includes(upper) ||
      c.bseCode.includes(upper) ||
      c.name.toUpperCase().includes(upper) ||
      c.shortName.toUpperCase().includes(upper) ||
      c.sector.toUpperCase().includes(upper)
  ).map((c) => ({
    type: 'stock' as const,
    symbol: c.symbol,
    name: c.name,
    exchange: 'NSE / BSE',
    bseCode: c.bseCode,
    sector: c.sector,
    price: c.price,
    changePercent: c.changePercent,
  }));

  const indexMatches = MARKET_INDICES.filter(
    (m) => m.symbol.includes(upper) || m.name.toUpperCase().includes(upper)
  ).map((m) => ({
    type: 'index' as const,
    symbol: m.symbol,
    name: m.name,
    exchange: m.exchange,
    sector: 'Market Index',
    price: m.value,
    changePercent: m.changePercent,
  }));

  let matches = [...indexMatches, ...stockMatches];

  if (query.length >= 2 && upper !== 'NCB') {
    try {
      const lookup = await invokeMcpTool(
        'nse-bhavcopy',
        'nse_lookup_symbol',
        { query: upper },
        5 * 60 * 1000
      );
      if (lookup.ok && lookup.data && typeof lookup.data === 'object') {
        const syms = (lookup.data as { symbols?: unknown }).symbols;
        if (Array.isArray(syms)) {
          const seen = new Set(matches.map((m) => m.symbol.toUpperCase()));
          for (const rawSym of syms.slice(0, 20)) {
            const sym = String(rawSym).trim().toUpperCase();
            if (!sym || seen.has(sym)) continue;
            seen.add(sym);
            matches.push({
              type: 'stock',
              symbol: sym,
              name: `${sym} (NSE Listed Equity)`,
              exchange: 'NSE',
              bseCode: '',
              sector: 'NSE Equity',
              price: 0,
              changePercent: 0,
            });
          }
        }
      }
    } catch {
      // Fallback gracefully to local benchmark matches
    }
  }

  if (ambiguity && matches.length === 0) {
    const suggested = ambiguity.suggestions
      .map((sym) => {
        const s = INDIAN_COMPANIES.find((c) => c.symbol === sym);
        if (s) {
          return {
            type: 'stock' as const,
            symbol: s.symbol,
            name: s.name,
            exchange: 'NSE / BSE',
            bseCode: s.bseCode,
            sector: s.sector,
            price: s.price,
            changePercent: s.changePercent,
          };
        }
        const m = MARKET_INDICES.find((i) => i.symbol === sym);
        if (m) {
          return {
            type: 'index' as const,
            symbol: m.symbol,
            name: m.name,
            exchange: m.exchange,
            sector: 'Market Index',
            price: m.value,
            changePercent: m.changePercent,
          };
        }
        return null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    matches = suggested;
  }

  return {
    query,
    exactMatch: exactStock
      ? {
          type: 'stock',
          symbol: exactStock.symbol,
          name: exactStock.name,
          exchange: 'NSE / BSE',
          bseCode: exactStock.bseCode,
        }
      : exactIndex
      ? {
          type: 'index',
          symbol: exactIndex.symbol,
          name: exactIndex.name,
          exchange: exactIndex.exchange,
        }
      : undefined,
    matches,
    ambiguityNotice:
      ambiguity?.notice ??
      (matches.length === 0
        ? `No verified NSE/BSE equity or index matched "${query}". Stock Market Studio does not fabricate unlisted company data—try searching an NSE ticker (e.g., RELIANCE, TCS, HDFCBANK), BSE code (e.g., 500325), or index (NIFTY 50).`
        : matches.length > 1 && !exactStock && !exactIndex
        ? `Multiple NSE/BSE instruments matched "${query}". Select the exact company or index below.`
        : undefined),
    suggestedSymbols: ambiguity?.suggestions,
  };
}

export function getCompanyBySymbol(symbol: string): CompanyProfile | undefined {
  const upper = symbol.trim().toUpperCase();
  return INDIAN_COMPANIES.find((c) => c.symbol === upper || c.bseCode === upper);
}

interface BhavcopyRow {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

function aggregateWeeklyCandles(daily: Candle[]): Candle[] {
  const buckets = new Map<string, Candle>();
  for (const bar of daily) {
    const dt = new Date(bar.timestamp * 1000);
    const day = dt.getUTCDay();
    const diff = day === 0 ? -6 : 1 - day; // Monday of week
    const monday = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate() + diff));
    const key = monday.toISOString().slice(0, 10);
    const existing = buckets.get(key);
    if (!existing) {
      buckets.set(key, {
        time: key,
        timestamp: Math.floor(monday.getTime() / 1000),
        open: bar.open,
        high: bar.high,
        low: bar.low,
        close: bar.close,
        volume: bar.volume,
      });
    } else {
      existing.high = Math.max(existing.high, bar.high);
      existing.low = Math.min(existing.low, bar.low);
      existing.close = bar.close;
      existing.volume += bar.volume;
    }
  }
  return Array.from(buckets.values()).sort((a, b) => a.timestamp - b.timestamp);
}

export async function getCandlesResponse(
  symbol: string,
  timeframe: Timeframe = '1D',
  count = 240
): Promise<{
  symbol: string;
  timeframe: Timeframe;
  dataStatus: DataProvenanceStatus;
  sourceLabel: string;
  exchangeTimestamp: string;
  lastUpdated: string;
  fetchedAt: string;
  error?: string;
  candles: Candle[];
}> {
  const upper = symbol.trim().toUpperCase();
  const clampedCount = Math.min(500, Math.max(30, count));
  const fetchedAt = new Date().toISOString();

  // Official NSE Bhavcopy MCP for authentic Daily / Weekly EOD OHLCV history (and BSE SENSEX via nse-bse-mcp)
  if (timeframe === '1D' || timeframe === '1W') {
    if (upper === 'BSE SENSEX' || upper === 'SENSEX' || upper === 'S&P BSE SENSEX') {
      const months = timeframe === '1W' ? 36 : 18;
      const cacheKey = `bse_sensex_candles_v1:${months}`;
      let dailyCandles = getCached<Candle[]>(cacheKey);
      if (!dailyCandles) {
        dailyCandles = await fetchLiveBseSensexCandles(months);
        if (dailyCandles.length > 0) setCached(cacheKey, dailyCandles, 10 * 60 * 1000);
      }
      if (dailyCandles.length >= 10) {
        const finalCandles =
          timeframe === '1W'
            ? aggregateWeeklyCandles(dailyCandles).slice(-clampedCount)
            : dailyCandles.slice(-clampedCount);
        const latestDate = finalCandles[finalCandles.length - 1]?.time || '';
        const exchangeTimestamp = latestDate ? `${latestDate}T15:30:00+05:30` : fetchedAt;
        return {
          symbol: upper,
          timeframe,
          dataStatus: 'END OF DAY',
          sourceLabel: 'NSE-BSE MCP (npx nse-bse-mcp) · Official BSE SENSEX EOD History',
          exchangeTimestamp,
          lastUpdated: exchangeTimestamp,
          fetchedAt,
          candles: finalCandles,
        };
      }
    }

    if (!connectorRegistry.has('nse-bhavcopy')) {
      return {
        symbol: upper,
        timeframe,
        dataStatus: 'UNAVAILABLE',
        sourceLabel: 'NSE Official MCP · nse-bhavcopy (Connector Disabled)',
        exchangeTimestamp: '',
        lastUpdated: fetchedAt,
        fetchedAt,
        error: 'The official nse-bhavcopy MCP connector is not active. Re-enable it in Live Market.',
        candles: [],
      };
    }

    const isIndex = MARKET_INDICES.some((m) => m.symbol === upper) || upper.startsWith('NIFTY') || upper === 'INDIA VIX';
    const nseIndexName = upper === 'BANK NIFTY' ? 'NIFTY BANK' : upper;
    const months = timeframe === '1W' ? 36 : 18;

    const toolCall = isIndex
      ? await invokeMcpTool(
          'nse-bhavcopy',
          'get_index_history',
          { indexName: nseIndexName, months, endDate: '' },
          10 * 60 * 1000
        )
      : await invokeMcpTool(
          'nse-bhavcopy',
          'get_stock_history',
          { symbol: upper, months, endDate: '' },
          10 * 60 * 1000
        );

    if (toolCall.ok && typeof toolCall.data === 'object' && toolCall.data) {
      const payload = toolCall.data as { to_date?: string; data?: BhavcopyRow[] };
      const rows = Array.isArray(payload.data) ? payload.data : [];
      const dailyCandles: Candle[] = [];
      for (const r of rows) {
        const ts = Date.parse(`${r.date}T00:00:00Z`);
        if (!Number.isFinite(ts) || !Number.isFinite(r.close) || r.close <= 0) continue;
        const open = Number.isFinite(r.open) && r.open > 0 ? r.open : r.close;
        const high = Number.isFinite(r.high) && r.high > 0 ? r.high : Math.max(open, r.close);
        const low = Number.isFinite(r.low) && r.low > 0 ? r.low : Math.min(open, r.close);
        dailyCandles.push({
          time: r.date,
          timestamp: Math.floor(ts / 1000),
          open: Number(open.toFixed(2)),
          high: Number(high.toFixed(2)),
          low: Number(low.toFixed(2)),
          close: Number(r.close.toFixed(2)),
          volume: Math.max(0, Math.round(r.volume || 0)),
        });
      }
      dailyCandles.sort((a, b) => a.timestamp - b.timestamp);

      if (dailyCandles.length >= 10) {
        const finalCandles =
          timeframe === '1W'
            ? aggregateWeeklyCandles(dailyCandles).slice(-clampedCount)
            : dailyCandles.slice(-clampedCount);
        const latestDate = payload.to_date || finalCandles[finalCandles.length - 1]?.time || '';
        const exchangeTimestamp = latestDate ? `${latestDate}T15:30:00+05:30` : fetchedAt;

        return {
          symbol: upper,
          timeframe,
          dataStatus: 'END OF DAY',
          sourceLabel: 'NSE Official MCP · nse-bhavcopy (Official EOD Bhavcopy)',
          exchangeTimestamp,
          lastUpdated: exchangeTimestamp,
          fetchedAt,
          candles: finalCandles,
        };
      }
    }

    // Do NOT silently replace missing real NSE EOD data with fabricated prices
    return {
      symbol: upper,
      timeframe,
      dataStatus: 'UNAVAILABLE',
      sourceLabel: 'NSE Official MCP · nse-bhavcopy',
      exchangeTimestamp: '',
      lastUpdated: fetchedAt,
      fetchedAt,
      error: !toolCall.ok
        ? `Official NSE Bhavcopy MCP failed for ${upper}: ${toolCall.error}. No synthetic prices were fabricated.`
        : `No verified NSE Bhavcopy EOD history found for "${upper}". Note: BSE-only indices like SENSEX require a licensed BSE feed.`,
      candles: [],
    };
  }

  // Intraday (5m / 15m / 1H) is not provided by NSE free EOD Bhavcopy MCP; explicitly marked SIMULATED
  const candles = getHistoricalCandles(upper, timeframe, clampedCount);
  return {
    symbol: upper,
    timeframe,
    dataStatus: 'SIMULATED',
    sourceLabel: 'Simulated Intraday Educational Replay (NSE Free MCP Provides Daily EOD Only)',
    exchangeTimestamp: '2026-12-04T15:30:00+05:30',
    lastUpdated: '2026-12-04T15:30:00+05:30',
    fetchedAt,
    candles,
  };
}

export async function getOptionChainResponse(symbol: string, expiryDays = 7, baseIv = 0.145) {
  const upper = symbol.trim().toUpperCase();
  const ocCacheKey = `live_nse_oc_v1:${upper}`;

  // Try live NSE V3 Option Chain via nse-bse-mcp when using default expiry/IV view
  const cachedLive = getCached<Awaited<ReturnType<typeof fetchLiveNseOptionChain>>>(ocCacheKey);
  const liveChain = cachedLive ?? (await fetchLiveNseOptionChain(upper));
  if (liveChain) {
    if (!cachedLive) setCached(ocCacheKey, liveChain, 60 * 1000);
    // If user hasn't explicitly dragged custom educational IV/expiry sliders far from live values, serve live NSE V3 chain
    const useLiveChain = Math.abs(baseIv - 0.145) < 0.001 && expiryDays === 7;
    if (useLiveChain) {
      return {
        symbol: liveChain.symbol,
        spot: liveChain.spot,
        atmStrike: liveChain.atmStrike,
        step: liveChain.step,
        lotSize: liveChain.lotSize,
        expiryDays: liveChain.expiryDays,
        expiryDate: liveChain.expiryDate,
        baseIv: liveChain.baseIv,
        pcr: liveChain.pcr,
        maxPain: liveChain.maxPain,
        rows: liveChain.rows,
        dataStatus: 'DELAYED' as const,
        sourceLabel: `NSE-BSE MCP (npx nse-bse-mcp) · Live NSE V3 Option Chain (${liveChain.expiryDate}) + Analytical Greeks`,
        lastUpdated: liveChain.timestamp,
      };
    }
  }

  const [indices, stocks] = await Promise.all([fetchHydratedIndices(), fetchHydratedStocks()]);
  const idx = indices.find((m) => m.symbol === upper);
  const stock = stocks.find((c) => c.symbol === upper);
  const spot = liveChain?.spot ?? idx?.value ?? stock?.price ?? 24685.4;

  const chain = buildOptionChain(upper, spot, expiryDays, baseIv);
  return {
    ...chain,
    dataStatus: 'SIMULATED' as const,
    sourceLabel:
      liveChain || idx?.dataStatus === 'DELAYED' || stock?.dataStatus === 'DELAYED'
        ? 'Black-Scholes-Merton Educational Option Chain (Anchored to Live NSE Spot · Custom IV/Expiry Simulation)'
        : 'Black-Scholes-Merton Educational Option Chain (Anchored to NSE Reference Spot)',
    lastUpdated: liveChain?.timestamp || idx?.lastUpdated || stock?.lastUpdated || '2026-12-04T15:30:00+05:30',
  };
}

export interface TickerIndexQuote {
  symbol: string;
  last: number;
  previousClose: number;
  change: number;
  percChange: number;
  high?: number;
  low?: number;
  timeVal?: string;
  dataStatus: 'DELAYED' | 'HISTORICAL';
}

const MAJOR_TICKER_INDEX_ORDER = [
  'NIFTY 50',
  'NIFTY BANK',
  'NIFTY IT',
  'NIFTY FIN SERVICE',
  'NIFTY MIDCAP 100',
  'NIFTY MIDCAP 150',
  'NIFTY SMALLCAP 250',
  'NIFTY 500',
  'NIFTY AUTO',
  'NIFTY PHARMA',
  'NIFTY FMCG',
  'NIFTY METAL',
  'NIFTY REALTY',
  'INDIA VIX',
];

export async function getLiveMcpSnapshot(forceRefresh = false): Promise<{
  connected: boolean;
  dataStatus: 'DELAYED' | 'HISTORICAL';
  sourceLabel: string;
  nseTimestamp: string;
  updatedAt: string;
  tickerIndices: TickerIndexQuote[];
  marketWrap: Record<string, unknown> | null;
}> {
  const cacheKey = 'live_mcp_snapshot_v1';
  if (!forceRefresh) {
    const cached = getCached<{
      connected: boolean;
      dataStatus: 'DELAYED' | 'HISTORICAL';
      sourceLabel: string;
      nseTimestamp: string;
      updatedAt: string;
      tickerIndices: TickerIndexQuote[];
      marketWrap: Record<string, unknown> | null;
    }>(cacheKey);
    if (cached) return cached;
  }

  const ttl = forceRefresh ? 0 : 45 * 1000;
  const [indicesCall, wrapCall, liveSensex] = await Promise.all([
    invokeMcpTool('cm-market', 'cm_get_live_indices', { group: '', nameFilter: '' }, ttl),
    invokeMcpTool('cm-market', 'cm_get_market_wrap', {}, ttl),
    getBestLiveBseSensex(forceRefresh),
  ]);

  const tickerIndices: TickerIndexQuote[] = [];
  let nseTimestamp = '2026-12-04 15:30';
  let updatedAt = new Date().toISOString();
  let connected = false;

  if (indicesCall.ok && typeof indicesCall.data === 'object' && indicesCall.data) {
    connected = true;
    const payload = indicesCall.data as {
      nseTimestamp?: string;
      updatedAt?: string;
      indices?: Record<string, NseLiveIndexItem[]>;
    };
    if (payload.nseTimestamp) nseTimestamp = payload.nseTimestamp;
    if (payload.updatedAt) updatedAt = payload.updatedAt;

    const byName = new Map<string, NseLiveIndexItem>();
    for (const list of Object.values(payload.indices || {})) {
      if (!Array.isArray(list)) continue;
      for (const item of list) {
        if (item?.indexName && Number.isFinite(item.last) && item.last > 0) {
          byName.set(item.indexName.toUpperCase(), item);
        }
      }
    }

    for (const key of MAJOR_TICKER_INDEX_ORDER) {
      const hit = byName.get(key);
      if (hit) {
        tickerIndices.push({
          symbol: hit.indexName,
          last: Number(hit.last.toFixed(2)),
          previousClose: Number((hit.previousClose || hit.last).toFixed(2)),
          change: Number((hit.change || 0).toFixed(2)),
          percChange: Number((hit.percChange || 0).toFixed(2)),
          high: hit.high ? Number(hit.high.toFixed(2)) : undefined,
          low: hit.low ? Number(hit.low.toFixed(2)) : undefined,
          timeVal: hit.timeVal,
          dataStatus: 'DELAYED',
        });
      }
    }
  }

  // Insert live BSE SENSEX from nse-bse-mcp right after NIFTY 50!
  if (liveSensex) {
    connected = true;
    const sensexQuote: TickerIndexQuote = {
      symbol: 'BSE SENSEX',
      last: liveSensex.value,
      previousClose: liveSensex.prevClose,
      change: liveSensex.change,
      percChange: liveSensex.changePercent,
      high: liveSensex.dayHigh,
      low: liveSensex.dayLow,
      timeVal: liveSensex.date,
      dataStatus: 'DELAYED',
    };
    if (tickerIndices.length > 0) {
      tickerIndices.splice(1, 0, sensexQuote);
    } else {
      tickerIndices.push(sensexQuote);
    }
  }

  if (tickerIndices.length === 0) {
    for (const idx of MARKET_INDICES) {
      tickerIndices.push({
        symbol: idx.symbol,
        last: idx.value,
        previousClose: idx.prevClose,
        change: idx.change,
        percChange: idx.changePercent,
        high: idx.dayHigh,
        low: idx.dayLow,
        dataStatus: 'HISTORICAL',
      });
    }
  }

  const marketWrap =
    wrapCall.ok && typeof wrapCall.data === 'object' && wrapCall.data
      ? (wrapCall.data as Record<string, unknown>)
      : null;
  if (marketWrap && typeof marketWrap.nseTimestamp === 'string') {
    nseTimestamp = marketWrap.nseTimestamp;
    connected = true;
  }

  const result = {
    connected,
    dataStatus: connected ? ('DELAYED' as const) : ('HISTORICAL' as const),
    sourceLabel: connected
      ? 'NSE Official MCP (cm-market) + NSE-BSE MCP (npx nse-bse-mcp · Live SENSEX)'
      : 'Verified NSE/BSE Historical Benchmark (Fallback)',
    nseTimestamp,
    updatedAt,
    tickerIndices,
    marketWrap,
  };

  setCached(cacheKey, result, 45 * 1000);
  return result;
}

export interface LiveSegmentStock {
  symbol: string;
  series: string;
  segment: 'SME' | 'CALL_AUCTION';
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  preClosePrice: number;
  lastTradedPrice: number;
  change: number;
  perChange: number;
  volume: number;
  valueCr: number;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  perChange30d?: number;
  latestTimestamp?: string;
}

export async function getIpoAndSmeFeed(forceRefresh = false): Promise<{
  connected: boolean;
  dataStatus: 'DELAYED' | 'HISTORICAL';
  sourceLabel: string;
  updatedAt: string;
  currentIpos: LiveIpoIssue[];
  upcomingIpos: LiveIpoIssue[];
  smeStocks: LiveSegmentStock[];
  callAuctionStocks: LiveSegmentStock[];
}> {
  const cacheKey = 'live_ipo_sme_feed_v2';
  if (!forceRefresh) {
    const cached = getCached<{
      connected: boolean;
      dataStatus: 'DELAYED' | 'HISTORICAL';
      sourceLabel: string;
      updatedAt: string;
      currentIpos: LiveIpoIssue[];
      upcomingIpos: LiveIpoIssue[];
      smeStocks: LiveSegmentStock[];
      callAuctionStocks: LiveSegmentStock[];
    }>(cacheKey);
    if (cached) return cached;
  }

  const ttl = forceRefresh ? 0 : 60 * 1000;
  const [smeCall, callAuctionCall, ipoIssues] = await Promise.all([
    invokeMcpTool('cm-market', 'cm_get_sme_stocks', { limit: 60, symbolFilter: '' }, ttl),
    invokeMcpTool('cm-market', 'cm_get_call_auction_stocks', { limit: 40, symbolFilter: '' }, ttl),
    fetchLiveNseBseIpos(),
  ]);

  const mapRows = (raw: unknown, segment: 'SME' | 'CALL_AUCTION'): LiveSegmentStock[] => {
    if (!raw || typeof raw !== 'object') return [];
    const list = (raw as { stocks?: Array<Record<string, unknown>> }).stocks;
    if (!Array.isArray(list)) return [];
    return list
      .filter((s) => typeof s.symbol === 'string' && Number(s.lastTradedPrice) > 0)
      .map((s) => ({
        symbol: String(s.symbol),
        series: String(s.series || (segment === 'SME' ? 'SM' : 'BE')),
        segment,
        openPrice: Number(s.openPrice || 0),
        highPrice: Number(s.highPrice || 0),
        lowPrice: Number(s.lowPrice || 0),
        preClosePrice: Number(s.preClosePrice || 0),
        lastTradedPrice: Number(s.lastTradedPrice || 0),
        change: Number(s.change || 0),
        perChange: Number(s.perChange || 0),
        volume: Math.round(Number(s.volume || 0)),
        valueCr: Number(s.value || 0),
        fiftyTwoWeekHigh: Number(s.fiftyTwoWeekHigh || 0),
        fiftyTwoWeekLow: Number(s.fiftyTwoWeekLow || 0),
        perChange30d: typeof s.perChange30d === 'number' ? s.perChange30d : undefined,
        latestTimestamp: typeof s.latestTimestamp === 'string' ? s.latestTimestamp : undefined,
      }))
      .sort((a, b) => b.volume - a.volume || Math.abs(b.perChange) - Math.abs(a.perChange));
  };

  const smeStocks = smeCall.ok ? mapRows(smeCall.data, 'SME') : [];
  const callAuctionStocks = callAuctionCall.ok ? mapRows(callAuctionCall.data, 'CALL_AUCTION') : [];
  const currentIpos = ipoIssues.currentIpos;
  const upcomingIpos = ipoIssues.upcomingIpos;
  const connected = smeCall.ok || callAuctionCall.ok || currentIpos.length > 0 || upcomingIpos.length > 0;

  const updatedAt =
    (smeCall.ok && (smeCall.data as { updatedAt?: string })?.updatedAt) ||
    (callAuctionCall.ok && (callAuctionCall.data as { updatedAt?: string })?.updatedAt) ||
    new Date().toISOString();

  const result = {
    connected,
    dataStatus: connected ? ('DELAYED' as const) : ('HISTORICAL' as const),
    sourceLabel: connected
      ? 'NSE-BSE MCP (npx nse-bse-mcp · Live Active/Upcoming IPOs) + NSE cm-market (SME & Call Auction)'
      : 'NSE Official MCP temporarily unavailable',
    updatedAt,
    currentIpos,
    upcomingIpos,
    smeStocks,
    callAuctionStocks,
  };

  setCached(cacheKey, result, 60 * 1000);
  return result;
}

/**
 * Live Stock Detail Resolver for ANY NSE-listed symbol:
 * Combines live `cm_get_stock_quote` (cm-market), live `get_corporate_actions` (nse-bhavcopy),
 * and our verified fundamental profile when available. Never fabricates financials for unlisted or unverified symbols.
 */
export async function getStockDetailResponse(rawSymbol: string): Promise<LiveStockDetailPayload | null> {
  const upper = rawSymbol.trim().toUpperCase();
  if (!upper || upper.length > 32) return null;

  const cacheKey = `stock_detail_v1:${upper}`;
  const cached = getCached<LiveStockDetailPayload>(cacheKey);
  if (cached) return cached;

  const fetchedAt = new Date().toISOString();
  const profile = getCompanyBySymbol(upper) ?? null;

  const now = new Date();
  const fromYear = now.getUTCFullYear() - 2;
  const fromDate = `${fromYear}-01-01`;
  const toDate = `${now.getUTCFullYear() + 1}-12-31`;

  const [quoteCall, actionsCall] = await Promise.all([
    invokeMcpTool('cm-market', 'cm_get_stock_quote', { symbol: upper }, 45 * 1000),
    invokeMcpTool(
      'nse-bhavcopy',
      'get_corporate_actions',
      { symbol: upper, fromDate, toDate },
      30 * 60 * 1000
    ),
  ]);

  const quotePayload =
    quoteCall.ok && typeof quoteCall.data === 'object' && quoteCall.data
      ? (quoteCall.data as {
          updatedAt?: string;
          stock?: NseLiveStockQuote & {
            companyName?: string;
            isin?: string;
            industry?: string;
            sector?: string;
          };
        })
      : null;

  const liveQuote = quotePayload?.stock;
  const hasLiveQuote = Boolean(liveQuote && Number.isFinite(liveQuote.lastTradedPrice) && liveQuote.lastTradedPrice > 0);

  if (!hasLiveQuote && !profile) {
    return null;
  }

  let corporateActions: CorporateActionItem[] = [];
  let corporateActionsStatus: DataProvenanceStatus = 'UNAVAILABLE';
  let corporateActionsSource = 'NSE Official MCP · nse-bhavcopy (Unavailable)';

  if (actionsCall.ok && typeof actionsCall.data === 'object' && actionsCall.data) {
    const rawActions = (actionsCall.data as { actions?: Array<Record<string, unknown>> }).actions;
    if (Array.isArray(rawActions)) {
      corporateActions = rawActions
        .filter((a) => typeof a.exDate === 'string' && typeof a.purpose === 'string')
        .map((a) => ({
          symbol: upper,
          exDate: String(a.exDate),
          actionType: String(a.actionType || 'CORPORATE ACTION'),
          purpose: String(a.purpose),
          adjustmentFactor: typeof a.adjustmentFactor === 'number' ? a.adjustmentFactor : undefined,
        }))
        .sort((a, b) => b.exDate.localeCompare(a.exDate));
      corporateActionsStatus = 'END OF DAY';
      corporateActionsSource = 'NSE Official MCP · nse-bhavcopy (Official Exchange Corporate Actions)';
    }
  } else if (profile?.dividends?.length) {
    corporateActions = profile.dividends.map((d) => ({
      symbol: profile.symbol,
      exDate: d.exDate,
      actionType: 'DIVIDEND',
      purpose: `${d.type} Dividend - Rs ${d.amountPerShare} Per Share`,
    }));
    corporateActionsStatus = 'HISTORICAL';
    corporateActionsSource = 'Verified NSE Historical Dividend Reference';
  }

  const unavailableFields: string[] = [];
  if (!profile) {
    unavailableFields.push(
      'Audited Annual Financial Statements (requires licensed fundamental vendor feed for symbols outside core 14 NSE benchmark registry)',
      'Quarterly Shareholding Pattern & Promoter Pledge Breakdown',
      'Valuation Ratios (P/E, P/B, ROE, ROCE, Intrinsic Value DCF)'
    );
  }
  unavailableFields.push(
    'Live Level-2 Market Depth / Bid-Ask Order Book (requires licensed exchange tick feed)',
    'Live NSE Option Chain Open Interest & Exchange Premiums (Option Chain tab uses Black-Scholes-Merton anchored to live spot)'
  );

  const price = hasLiveQuote ? Number(liveQuote!.lastTradedPrice.toFixed(2)) : profile!.price;
  const prevClose = hasLiveQuote
    ? Number((liveQuote!.preClosePrice || profile?.prevClose || price).toFixed(2))
    : profile!.prevClose;
  const open = hasLiveQuote
    ? Number((liveQuote!.openPrice || prevClose).toFixed(2))
    : profile!.prevClose;
  const dayHigh = hasLiveQuote
    ? Number((liveQuote!.highPrice || price).toFixed(2))
    : profile!.dayHigh;
  const dayLow = hasLiveQuote
    ? Number((liveQuote!.lowPrice || price).toFixed(2))
    : profile!.dayLow;
  const change = hasLiveQuote
    ? Number((liveQuote!.change ?? price - prevClose).toFixed(2))
    : profile!.change;
  const changePercent = hasLiveQuote
    ? Number((liveQuote!.perChange ?? (prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0)).toFixed(2))
    : profile!.changePercent;
  const volume = hasLiveQuote && Number.isFinite(liveQuote!.volume) && liveQuote!.volume > 0
    ? Math.round(liveQuote!.volume)
    : profile?.volume ?? 0;
  const week52High = hasLiveQuote && Number.isFinite(liveQuote!.fiftyTwoWeekHigh) && (liveQuote!.fiftyTwoWeekHigh ?? 0) > 0
    ? Number(liveQuote!.fiftyTwoWeekHigh!.toFixed(2))
    : profile?.week52High ?? dayHigh;
  const week52Low = hasLiveQuote && Number.isFinite(liveQuote!.fiftyTwoWeekLow) && (liveQuote!.fiftyTwoWeekLow ?? 0) > 0
    ? Number(liveQuote!.fiftyTwoWeekLow!.toFixed(2))
    : profile?.week52Low ?? dayLow;

  const hydratedProfile: CompanyProfile | null = profile
    ? {
        ...profile,
        price,
        prevClose,
        change,
        changePercent,
        dayHigh,
        dayLow,
        volume,
        week52High,
        week52Low,
        dataStatus: hasLiveQuote ? 'DELAYED' : profile.dataStatus,
        sourceLabel: hasLiveQuote
          ? 'NSE Official MCP · cm-market (1-min Exchange Snapshot)'
          : profile.sourceLabel,
        lastUpdated: liveQuote?.latestTimestamp || quotePayload?.updatedAt || profile.lastUpdated,
      }
    : null;

  const detail: LiveStockDetailPayload = {
    symbol: upper,
    name: profile?.name || liveQuote?.companyName || `${upper} (NSE Listed Equity)`,
    exchange: profile ? 'NSE / BSE' : 'NSE',
    bseCode: profile?.bseCode,
    isin: profile?.isin || liveQuote?.isin,
    sector: profile?.sector || liveQuote?.sector || 'NSE Capital Market Equity',
    industry: profile?.industry || liveQuote?.industry || 'Listed Equity (NSE)',
    price,
    prevClose,
    open,
    dayHigh,
    dayLow,
    change,
    changePercent,
    volume,
    week52High,
    week52Low,
    dataStatus: hasLiveQuote ? 'DELAYED' : 'HISTORICAL',
    sourceLabel: hasLiveQuote
      ? 'NSE Official MCP · cm-market (1-min Exchange Snapshot)'
      : 'Verified NSE/BSE Historical Benchmark',
    exchangeTimestamp: liveQuote?.latestTimestamp || quotePayload?.updatedAt || profile?.lastUpdated || fetchedAt,
    fetchedAt,
    profile: hydratedProfile,
    corporateActions,
    corporateActionsSource,
    corporateActionsStatus,
    unavailableFields,
  };

  setCached(cacheKey, detail, 45 * 1000);
  return detail;
}

const CALENDAR_CORP_SYMBOLS = ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ITC', 'SBIN', 'ICICIBANK', 'LT', 'BHARTIARTL', 'SUNPHARMA'];

export async function getCorporateActionsCalendar(forceRefresh = false): Promise<{
  dataStatus: DataProvenanceStatus;
  sourceLabel: string;
  fetchedAt: string;
  actions: CorporateActionItem[];
  error?: string;
}> {
  const cacheKey = 'corp_actions_calendar_v1';
  if (!forceRefresh) {
    const cached = getCached<{
      dataStatus: DataProvenanceStatus;
      sourceLabel: string;
      fetchedAt: string;
      actions: CorporateActionItem[];
      error?: string;
    }>(cacheKey);
    if (cached) return cached;
  }

  const fetchedAt = new Date().toISOString();
  const now = new Date();
  const fromDate = `${now.getUTCFullYear() - 1}-01-01`;
  const toDate = `${now.getUTCFullYear() + 1}-12-31`;

  const results = await Promise.all(
    CALENDAR_CORP_SYMBOLS.map(async (sym) => {
      const res = await invokeMcpTool(
        'nse-bhavcopy',
        'get_corporate_actions',
        { symbol: sym, fromDate, toDate },
        30 * 60 * 1000
      );
      if (!res.ok || typeof res.data !== 'object' || !res.data) return [];
      const rawActions = (res.data as { actions?: Array<Record<string, unknown>> }).actions;
      if (!Array.isArray(rawActions)) return [];
      return rawActions
        .filter((a) => typeof a.exDate === 'string' && typeof a.purpose === 'string')
        .map((a) => ({
          symbol: sym,
          exDate: String(a.exDate),
          actionType: String(a.actionType || 'CORPORATE ACTION'),
          purpose: String(a.purpose),
          adjustmentFactor: typeof a.adjustmentFactor === 'number' ? a.adjustmentFactor : undefined,
        }));
    })
  );

  const merged = results.flat().sort((a, b) => b.exDate.localeCompare(a.exDate));
  if (merged.length === 0) {
    return {
      dataStatus: 'UNAVAILABLE',
      sourceLabel: 'NSE Official MCP · nse-bhavcopy',
      fetchedAt,
      actions: [],
      error: 'Unable to fetch corporate actions from official NSE Bhavcopy MCP right now.',
    };
  }

  const payload = {
    dataStatus: 'END OF DAY' as DataProvenanceStatus,
    sourceLabel: 'NSE Official MCP · nse-bhavcopy (Official Exchange Corporate Actions)',
    fetchedAt,
    actions: merged,
  };
  setCached(cacheKey, payload, 30 * 60 * 1000);
  return payload;
}



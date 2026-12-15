import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { BSE, NSE } from 'nse-bse-api';
import { blackScholes, type OptionChainRow } from '../src/lib/quant/optionsMath.ts';
import type { Candle } from '../src/types/market.ts';
import type { McpConnectorStatus, McpToolMeta } from './marketAdapters.ts';

const require = createRequire(import.meta.url);
let handleBseTool: ((tool: string, args: Record<string, unknown>, client: unknown) => Promise<unknown>) | null = null;
let handleNseTool: ((tool: string, args: Record<string, unknown>, client: unknown) => Promise<unknown>) | null = null;
let bseTools: Array<{ name: string; description?: string; inputSchema?: unknown }> = [];
let nseTools: Array<{ name: string; description?: string; inputSchema?: unknown }> = [];

try {
  ({ handleBseTool } = require('nse-bse-mcp/dist/handlers/bse-handler.js'));
  ({ handleNseTool } = require('nse-bse-mcp/dist/handlers/nse-handler.js'));
  ({ bseTools } = require('nse-bse-mcp/dist/tools/bse-tools.js'));
  ({ nseTools } = require('nse-bse-mcp/dist/tools/nse-tools.js'));
} catch {
  // Graceful fallback on serverless environments if deep nse-bse-mcp subpaths are not traced
}

// Safe read-only tool filter: block disk-download tools for server filesystem hygiene
const BLOCKED_NSE_BSE_TOOLS = new Set([
  'download_document',
  'nse_download_equity_bhavcopy',
  'nse_download_delivery_bhavcopy',
  'nse_download_indices_bhavcopy',
  'nse_download_fno_bhavcopy',
  'bse_download_bhavcopy',
  'bse_download_delivery',
]);

const CACHE_DIR = path.join(os.tmpdir(), 'nse-bse-mcp-cache');
const nseClient = new NSE(CACHE_DIR);
const bseClient = new BSE({ downloadFolder: CACHE_DIR });

const SAFE_NSE_BSE_TOOLS: McpToolMeta[] = [...nseTools, ...bseTools]
  .filter((t) => !BLOCKED_NSE_BSE_TOOLS.has(t.name))
  .map((t) => ({
    name: t.name,
    description: t.description || '',
    inputSchema: t.inputSchema as McpToolMeta['inputSchema'],
  }));

const ALLOWED_TOOL_SET = new Set(SAFE_NSE_BSE_TOOLS.map((t) => t.name));

export function getNseBseMcpConnectorStatus(): McpConnectorStatus {
  return {
    name: 'nse-bse-mcp',
    url: 'npx://nse-bse-mcp',
    role: 'Live NSE + BSE MCP Server (SENSEX, V3 Option Chain, Active IPOs, BSE Results & Corporate Filings)',
    dataClassification: 'DELAYED',
    builtIn: true,
    status: 'CONNECTED',
    latencyMs: 1,
    serverName: 'nse-bse-mcp-server',
    serverVersion: '0.1.5',
    toolsCount: SAFE_NSE_BSE_TOOLS.length,
    tools: SAFE_NSE_BSE_TOOLS,
    lastChecked: new Date().toISOString(),
    note: `Active local bridge to nse-bse-mcp@0.1.5 (${SAFE_NSE_BSE_TOOLS.length} read-only NSE & BSE tools)`,
  };
}

function parseMcpTextPayload(rawText: string): unknown {
  const trimmed = rawText.trim();
  if (!trimmed) return '';
  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip nse-bse-mcp metadata banner if present
    const jsonStart = trimmed.indexOf('{');
    const arrStart = trimmed.indexOf('[');
    const startIdx =
      jsonStart !== -1 && arrStart !== -1
        ? Math.min(jsonStart, arrStart)
        : Math.max(jsonStart, arrStart);
    if (startIdx > 0) {
      try {
        return JSON.parse(trimmed.slice(startIdx));
      } catch {
        // fall through to plain text
      }
    }
    return rawText;
  }
}

export async function invokeNseBseMcpTool(
  toolName: string,
  args: Record<string, unknown> = {}
): Promise<
  | { ok: true; connector: string; tool: string; data: unknown; rawText: string; latencyMs: number }
  | { ok: false; error: string }
> {
  if (!ALLOWED_TOOL_SET.has(toolName)) {
    return {
      ok: false,
      error: `Tool "${toolName}" is not available or restricted on nse-bse-mcp.`,
    };
  }

  if (!handleNseTool || !handleBseTool) {
    return {
      ok: false,
      error: 'nse-bse-mcp tool handlers are unavailable in this runtime.',
    };
  }

  const started = Date.now();
  try {
    const execPromise = toolName.startsWith('nse_')
      ? handleNseTool(toolName, args, nseClient)
      : handleBseTool(toolName, args, bseClient);

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`nse-bse-mcp tool "${toolName}" timed out after 10s`)), 10000)
    );

    const res = (await Promise.race([execPromise, timeoutPromise])) as {
      content?: Array<{ type?: string; text?: string }>;
      isError?: boolean;
    };

    const latencyMs = Date.now() - started;
    const rawText = res?.content?.map((c) => c.text || '').join('\n') || '';
    if (res?.isError) {
      return { ok: false, error: rawText || `nse-bse-mcp tool "${toolName}" failed.` };
    }

    return {
      ok: true,
      connector: 'nse-bse-mcp',
      tool: toolName,
      data: parseMcpTextPayload(rawText),
      rawText,
      latencyMs,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : `Failed to invoke nse-bse-mcp tool "${toolName}".`,
    };
  }
}

// ==================== DIRECT STRUCTURED LIVE DATA ADAPTERS ====================

export interface LiveBseSensexQuote {
  symbol: 'SENSEX';
  name: string;
  value: number;
  prevClose: number;
  open: number;
  dayHigh: number;
  dayLow: number;
  change: number;
  changePercent: number;
  pe: number;
  pb: number;
  dividendYield: number;
  date: string;
}

export async function fetchLiveBseSensex(): Promise<LiveBseSensexQuote | null> {
  // Query last 5 calendar days in parallel (handles weekends & holidays in 1 round trip)
  const offsets = [0, 1, 2, 3, 4];
  const results = await Promise.allSettled(
    offsets.map(async (offset) => {
      const targetDate = new Date(Date.now() - offset * 24 * 60 * 60 * 1000);
      const raw = (await Promise.race([
        bseClient.fetchAllIndicesDataByDate(targetDate),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('BSE timeout')), 4500)),
      ])) as { Table?: Array<Record<string, unknown>> };
      const rows = Array.isArray(raw?.Table) ? raw.Table : [];
      const hit = rows.find((r) => {
        const nm = String(r.I_name || r.indxnm || '').toUpperCase().trim();
        return nm === 'BSE SENSEX' || nm === 'SENSEX' || nm === 'S&P BSE SENSEX';
      });
      if (!hit || !(Number(hit.I_close) > 0)) return null;
      const value = Number(Number(hit.I_close).toFixed(2));
      const prevClose = Number(Number(hit.Prev_Close || value).toFixed(2));
      const change = Number(Number(hit.Chg ?? value - prevClose).toFixed(2));
      const changePercent = Number(
        Number(hit.ChgPer ?? (prevClose > 0 ? (change / prevClose) * 100 : 0)).toFixed(2)
      );
      return {
        symbol: 'SENSEX' as const,
        name: 'BSE SENSEX',
        value,
        prevClose,
        open: Number(Number(hit.I_open || value).toFixed(2)),
        dayHigh: Number(Number(hit.I_high || value).toFixed(2)),
        dayLow: Number(Number(hit.I_low || value).toFixed(2)),
        change,
        changePercent,
        pe: Number(Number(hit.I_pe || 0).toFixed(2)),
        pb: Number(Number(hit.I_pb || 0).toFixed(2)),
        dividendYield: Number(Number(hit.I_yl || 0).toFixed(2)),
        date: String(hit.date || targetDate.toISOString().slice(0, 10)),
      };
    })
  );

  for (const res of results) {
    if (res.status === 'fulfilled' && res.value) {
      return res.value;
    }
  }
  return null;
}

const MONTH_MAP: Record<string, string> = {
  january: '01',
  jan: '01',
  february: '02',
  feb: '02',
  march: '03',
  mar: '03',
  april: '04',
  apr: '04',
  may: '05',
  june: '06',
  jun: '06',
  july: '07',
  jul: '07',
  august: '08',
  aug: '08',
  september: '09',
  sep: '09',
  sept: '09',
  october: '10',
  oct: '10',
  november: '11',
  nov: '11',
  december: '12',
  dec: '12',
};

function parseBseCsvDate(raw: string): string | null {
  const parts = raw.trim().split('-');
  if (parts.length !== 3) return null;
  const day = parts[0].padStart(2, '0');
  const month = MONTH_MAP[parts[1].toLowerCase()];
  const year = parts[2];
  if (!month || !/^\d{4}$/.test(year) || !/^\d{2}$/.test(day)) return null;
  return `${year}-${month}-${day}`;
}

export async function fetchLiveBseSensexCandles(months = 18): Promise<Candle[]> {
  try {
    const toDate = new Date();
    const fromDate = new Date(Date.now() - months * 30 * 24 * 60 * 60 * 1000);
    const csvPath = await bseClient.fetchHistoricalIndexData({
      index: 'SENSEX',
      fromDate,
      toDate,
      period: 'D',
    });
    if (typeof csvPath !== 'string' || !fs.existsSync(csvPath)) return [];
    const lines = fs.readFileSync(csvPath, 'utf8').split(/\r?\n/).filter(Boolean);
    const candles: Candle[] = [];
    for (let i = 1; i < lines.length; i++) {
      const [rawDate, rawO, rawH, rawL, rawC] = lines[i].split(',');
      if (!rawDate || !rawC) continue;
      const isoDate = parseBseCsvDate(rawDate);
      if (!isoDate) continue;
      const close = Number(rawC);
      const open = Number(rawO) || close;
      const high = Number(rawH) || Math.max(open, close);
      const low = Number(rawL) || Math.min(open, close);
      const ts = Date.parse(`${isoDate}T00:00:00Z`);
      if (!Number.isFinite(ts) || !Number.isFinite(close) || close <= 0) continue;
      candles.push({
        time: isoDate,
        timestamp: Math.floor(ts / 1000),
        open: Number(open.toFixed(2)),
        high: Number(high.toFixed(2)),
        low: Number(low.toFixed(2)),
        close: Number(close.toFixed(2)),
        volume: 0,
      });
    }
    candles.sort((a, b) => a.timestamp - b.timestamp);
    return candles;
  } catch {
    return [];
  }
}

export interface LiveIpoIssue {
  symbol: string;
  companyName: string;
  issueStartDate: string;
  issueEndDate: string;
  issuePrice: string;
  issueSize: string;
  issueType: string;
  series: string;
  status: string;
  bucket: 'CURRENT' | 'UPCOMING';
}

export async function fetchLiveNseBseIpos(): Promise<{
  currentIpos: LiveIpoIssue[];
  upcomingIpos: LiveIpoIssue[];
}> {
  const [curRes, upRes] = await Promise.allSettled([
    nseClient.listCurrentIPO(),
    nseClient.listUpcomingIPO(),
  ]);

  const mapIssues = (raw: unknown, bucket: 'CURRENT' | 'UPCOMING'): LiveIpoIssue[] => {
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    const out: LiveIpoIssue[] = [];
    for (const item of raw as Array<Record<string, unknown>>) {
      const symbol = String(item.symbol || '').trim();
      const companyName = String(item.companyName || symbol).trim();
      if (!companyName || seen.has(`${bucket}:${symbol || companyName}`)) continue;
      seen.add(`${bucket}:${symbol || companyName}`);
      out.push({
        symbol: symbol || 'TBD',
        companyName,
        issueStartDate: String(item.issueStartDate || '—'),
        issueEndDate: String(item.issueEndDate || '—'),
        issuePrice: String(item.issuePrice || '—'),
        issueSize: String(item.issueSize || '—'),
        issueType: String(item.issueType || 'Book Building'),
        series: String(item.series || 'EQ'),
        status: String(item.status || (bucket === 'CURRENT' ? 'Active' : 'Upcoming')),
        bucket,
      });
    }
    return out;
  };

  return {
    currentIpos: curRes.status === 'fulfilled' ? mapIssues(curRes.value, 'CURRENT') : [],
    upcomingIpos: upRes.status === 'fulfilled' ? mapIssues(upRes.value, 'UPCOMING') : [],
  };
}

export interface LiveOptionChainBundle {
  symbol: string;
  spot: number;
  atmStrike: number;
  step: number;
  lotSize: number;
  expiryDays: number;
  expiryDate: string;
  timestamp: string;
  baseIv: number;
  pcr: number;
  maxPain: number;
  rows: OptionChainRow[];
}

const OPTION_SYMBOL_ALIASES: Record<string, string> = {
  'NIFTY 50': 'NIFTY',
  NIFTY50: 'NIFTY',
  'NIFTY BANK': 'BANKNIFTY',
  'NIFTY FIN SERVICE': 'FINNIFTY',
};

const LOT_SIZE_MAP: Record<string, number> = {
  NIFTY: 75,
  BANKNIFTY: 30,
  FINNIFTY: 65,
  RELIANCE: 500,
  TCS: 175,
  HDFCBANK: 550,
  INFY: 400,
  ICICIBANK: 700,
  SBIN: 750,
};

export async function fetchLiveNseOptionChain(rawSymbol: string): Promise<LiveOptionChainBundle | null> {
  const upper = rawSymbol.trim().toUpperCase();
  const nseSym = OPTION_SYMBOL_ALIASES[upper] || upper;
  try {
    const expiries = await nseClient.getExpiryDatesV3(nseSym);
    const nearestExpiry = Array.isArray(expiries) && expiries.length > 0 ? expiries[0] : '';
    if (!nearestExpiry) return null;

    const compiled = (await nseClient.compileOptionChainV3(nseSym, nearestExpiry)) as {
      expiry?: string;
      timestamp?: string;
      underlying?: number;
      atm?: number;
      maxpain?: number;
      pcr?: number;
      chain?: Record<string, Record<string, Record<string, number>>>;
    };

    const spot = Number(compiled?.underlying || 0);
    if (!spot || !compiled?.chain) return null;

    const entries = Object.entries(compiled.chain)
      .map(([k, v]) => ({ strike: Number(k), data: v }))
      .filter((e) => Number.isFinite(e.strike) && e.strike > 0)
      .sort((a, b) => a.strike - b.strike);

    if (entries.length < 5) return null;

    // Pick 17 strikes centered around ATM
    let atmIdx = 0;
    let minDiff = Infinity;
    entries.forEach((e, idx) => {
      const diff = Math.abs(e.strike - spot);
      if (diff < minDiff) {
        minDiff = diff;
        atmIdx = idx;
      }
    });
    const startIdx = Math.max(0, atmIdx - 8);
    const endIdx = Math.min(entries.length, startIdx + 17);
    const windowEntries = entries.slice(startIdx, endIdx);

    const step =
      windowEntries.length >= 2
        ? Math.max(1, Math.round(windowEntries[1].strike - windowEntries[0].strike))
        : 50;
    const atmStrike = Number(compiled.atm || windowEntries[Math.floor(windowEntries.length / 2)].strike);

    let expiryDays = 7;
    if (compiled.expiry) {
      const parsedExp = Date.parse(compiled.expiry);
      if (Number.isFinite(parsedExp)) {
        expiryDays = Math.max(1, Math.ceil((parsedExp - Date.now()) / (1000 * 60 * 60 * 24)));
      }
    }
    const T = expiryDays / 365;
    const r = 0.068;

    let ivSum = 0;
    let ivCount = 0;

    const rows: OptionChainRow[] = windowEntries.map(({ strike, data }) => {
      const ceRaw = data.CE || data.ce || {};
      const peRaw = data.PE || data.pe || {};
      const ceIvRaw = Number(ceRaw.iv ?? ceRaw.impliedVolatility ?? 0);
      const peIvRaw = Number(peRaw.iv ?? peRaw.impliedVolatility ?? 0);
      const ceIv = ceIvRaw > 1 ? ceIvRaw / 100 : ceIvRaw > 0 ? ceIvRaw : 0.145;
      const peIv = peIvRaw > 1 ? peIvRaw / 100 : peIvRaw > 0 ? peIvRaw : 0.145;
      if (ceIvRaw > 0) {
        ivSum += ceIv;
        ivCount += 1;
      }

      const ceGreeks = blackScholes(spot, strike, T, r, ceIv, 'CE');
      const peGreeks = blackScholes(spot, strike, T, r, peIv, 'PE');

      const ceLtp = Number(ceRaw.lastPrice ?? ceRaw.ltp ?? ceGreeks.price);
      const peLtp = Number(peRaw.lastPrice ?? peRaw.ltp ?? peGreeks.price);

      return {
        strike,
        moneynessCE: strike === atmStrike ? 'ATM' : strike < atmStrike ? 'ITM' : 'OTM',
        moneynessPE: strike === atmStrike ? 'ATM' : strike > atmStrike ? 'ITM' : 'OTM',
        call: {
          ltp: Number(ceLtp.toFixed(2)),
          iv: Number((ceIv * 100).toFixed(2)),
          oi: Math.round(Number(ceRaw.oi ?? ceRaw.openInterest ?? 0)),
          changeOi: Math.round(Number(ceRaw.changeinOpenInterest ?? ceRaw.chgOi ?? 0)),
          volume: Math.round(Number(ceRaw.volume ?? ceRaw.totalTradedVolume ?? 0)),
          greeks: ceGreeks,
        },
        put: {
          ltp: Number(peLtp.toFixed(2)),
          iv: Number((peIv * 100).toFixed(2)),
          oi: Math.round(Number(peRaw.oi ?? peRaw.openInterest ?? 0)),
          changeOi: Math.round(Number(peRaw.changeinOpenInterest ?? peRaw.chgOi ?? 0)),
          volume: Math.round(Number(peRaw.volume ?? peRaw.totalTradedVolume ?? 0)),
          greeks: peGreeks,
        },
      };
    });

    return {
      symbol: upper,
      spot: Number(spot.toFixed(2)),
      atmStrike,
      step,
      lotSize: LOT_SIZE_MAP[nseSym] || 100,
      expiryDays,
      expiryDate: String(compiled.expiry || 'Current Expiry'),
      timestamp: String(compiled.timestamp || new Date().toISOString()),
      baseIv: ivCount > 0 ? Number((ivSum / ivCount).toFixed(4)) : 0.145,
      pcr: Number(Number(compiled.pcr || 1).toFixed(2)),
      maxPain: Number(compiled.maxpain || atmStrike),
      rows,
    };
  } catch {
    return null;
  }
}

import {
  Play,
  Plug,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Star,
  Terminal,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useStudio } from '../../context/StudioContext.tsx';
import { formatCompactINR, formatINR, formatSignedPct } from '../../lib/utils.ts';

interface McpToolMeta {
  name: string;
  description: string;
  inputSchema?: {
    properties?: Record<string, { type?: string; description?: string }>;
    required?: string[];
  };
}

interface McpConnectorStatus {
  name: string;
  url: string;
  role: string;
  dataClassification: 'DELAYED' | 'HISTORICAL';
  builtIn: boolean;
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

interface QuickPreset {
  label: string;
  connectorName: string;
  toolName: string;
  args: Record<string, unknown>;
}

const QUICK_PRESETS: QuickPreset[] = [
  { label: 'Live Market Wrap', connectorName: 'cm-market', toolName: 'cm_get_market_wrap', args: {} },
  { label: 'Top Gainers (10)', connectorName: 'cm-market', toolName: 'nse_get_gainers', args: { limit: 10 } },
  { label: 'Top Losers (10)', connectorName: 'cm-market', toolName: 'nse_get_losers', args: { limit: 10 } },
  { label: 'RELIANCE Live Quote', connectorName: 'cm-market', toolName: 'cm_get_stock_quote', args: { symbol: 'RELIANCE' } },
  { label: 'NIFTY Broad Indices', connectorName: 'cm-market', toolName: 'cm_get_live_indices', args: { group: 'broad', nameFilter: '' } },
  { label: 'RELIANCE 6M Bhavcopy', connectorName: 'nse-bhavcopy', toolName: 'get_stock_history', args: { symbol: 'RELIANCE', months: 6, endDate: '' } },
  { label: 'NSE Market Mood', connectorName: 'nse-bhavcopy', toolName: 'get_market_mood', args: { date: new Date().toISOString().slice(0, 10) } },
  { label: 'RELIANCE 52W Range', connectorName: 'nse-bhavcopy', toolName: 'get_52_week_high_low', args: { symbol: 'RELIANCE' } },
  { label: 'Lookup TATA Symbols', connectorName: 'nse-bhavcopy', toolName: 'nse_lookup_symbol', args: { query: 'TATA' } },
  { label: 'BSE Top Gainers', connectorName: 'nse-bse-mcp', toolName: 'bse_gainers', args: {} },
  { label: 'BSE Top Losers', connectorName: 'nse-bse-mcp', toolName: 'bse_losers', args: {} },
  { label: 'BSE Advance/Decline', connectorName: 'nse-bse-mcp', toolName: 'bse_advance_decline', args: {} },
  { label: 'BSE All Indices', connectorName: 'nse-bse-mcp', toolName: 'bse_all_indices_by_date', args: {} },
];

function buildDefaultArgsForTool(tool: McpToolMeta | undefined): Record<string, unknown> {
  if (!tool?.inputSchema?.properties) return {};
  const today = new Date().toISOString().slice(0, 10);
  const out: Record<string, unknown> = {};
  for (const [key, spec] of Object.entries(tool.inputSchema.properties)) {
    if (key === 'symbol') out[key] = 'RELIANCE';
    else if (key === 'symbols') out[key] = ['RELIANCE', 'TCS', 'HDFCBANK'];
    else if (key === 'indexName') out[key] = 'NIFTY 50';
    else if (key === 'indexNames') out[key] = ['NIFTY 50', 'NIFTY BANK'];
    else if (key === 'query') out[key] = 'TATA';
    else if (key === 'date' || key === 'toDate') out[key] = today;
    else if (key === 'fromDate') out[key] = '2024-01-01';
    else if (key === 'endDate' || key === 'symbolFilter' || key === 'nameFilter' || key === 'filter' || key === 'group') out[key] = '';
    else if (key === 'months') out[key] = 6;
    else if (key === 'days') out[key] = 20;
    else if (key === 'limit' || key === 'n') out[key] = 10;
    else if (key === 'index') out[key] = 'gainers';
    else if (key === 'direction') out[key] = 'gain';
    else if (key === 'sortBy') out[key] = 'volume';
    else if (key === 'period') out[key] = '1d';
    else if (key === 'scope') out[key] = 'broad';
    else if (spec.type === 'integer' || spec.type === 'number') out[key] = 10;
    else out[key] = '';
  }
  return out;
}

export function LiveMarketView() {
  const { indices, stocks, marketLoading, refreshMarket, openStockIn, workspace, toggleWatchlist } =
    useStudio();
  const [sectorFilter, setSectorFilter] = useState<string>('All');
  const [boardSearch, setBoardSearch] = useState<string>('');
  const [remoteMatches, setRemoteMatches] = useState<Array<{ symbol: string; name: string; exchange: string; sector: string; price: number; changePercent: number }>>([]);
  const [showAdminDiagnostics, setShowAdminDiagnostics] = useState(false);

  // Official NSE MCP Connectors State
  const [connectors, setConnectors] = useState<McpConnectorStatus[]>([]);
  const [connectorsLoading, setConnectorsLoading] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [addBusy, setAddBusy] = useState(false);

  // Live MCP Tool Console State
  const [selectedConnectorName, setSelectedConnectorName] = useState<string>('cm-market');
  const [selectedToolName, setSelectedToolName] = useState<string>('cm_get_stock_quote');
  const [toolArgsText, setToolArgsText] = useState<string>('{\n  "symbol": "RELIANCE"\n}');
  const [toolRunning, setToolRunning] = useState(false);
  const [toolError, setToolError] = useState<string | null>(null);
  const [toolResult, setToolResult] = useState<{
    connector: string;
    tool: string;
    latencyMs: number;
    data: unknown;
  } | null>(null);

  const fetchConnectors = useCallback(async (forceRefresh = false) => {
    setConnectorsLoading(true);
    try {
      const res = await fetch(`/api/mcp/connectors${forceRefresh ? '?refresh=1' : ''}`);
      if (res.ok) {
        const payload = (await res.json()) as { connectors: McpConnectorStatus[] };
        setConnectors(payload.connectors || []);
      }
    } catch {
      // ignore transient network error
    } finally {
      setConnectorsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConnectors(false);
  }, [fetchConnectors]);

  useEffect(() => {
    const q = boardSearch.trim();
    if (q.length < 2) {
      setRemoteMatches([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/market/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (res.ok) {
          const data = (await res.json()) as { matches?: Array<{ type: string; symbol: string; name: string; exchange: string; sector: string; price: number; changePercent: number }> };
          setRemoteMatches((data.matches || []).filter((m) => m.type === 'stock'));
        }
      } catch {
        // ignore abort
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [boardSearch]);

  const activeConnector = useMemo(
    () => connectors.find((c) => c.name === selectedConnectorName) ?? connectors[0] ?? null,
    [connectors, selectedConnectorName]
  );

  const activeToolMeta = useMemo(
    () => activeConnector?.tools.find((t) => t.name === selectedToolName) ?? activeConnector?.tools[0],
    [activeConnector, selectedToolName]
  );

  const handleRefreshAll = async () => {
    await Promise.all([fetchConnectors(true), refreshMarket()]);
  };

  const handleAddConnector = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    setAddBusy(true);
    try {
      const res = await fetch('/api/mcp/connectors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName, url: newUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddError(data.error || 'Could not add NSE MCP connector.');
      } else {
        setConnectors(data.connectors || []);
        setNewName('');
        setNewUrl('');
        setAddModalOpen(false);
        await refreshMarket();
      }
    } catch {
      setAddError('Network error while adding custom connector.');
    } finally {
      setAddBusy(false);
    }
  };

  const handleRemoveConnector = async (name: string) => {
    try {
      const res = await fetch(`/api/mcp/connectors/${encodeURIComponent(name)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const data = await res.json();
        setConnectors(data.connectors || []);
      }
    } catch {
      // ignore
    }
  };

  const handleRestoreDefaults = async () => {
    setConnectorsLoading(true);
    try {
      const res = await fetch('/api/mcp/connectors/restore', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setConnectors(data.connectors || []);
        await refreshMarket();
      }
    } finally {
      setConnectorsLoading(false);
    }
  };

  const runTool = async (
    connectorName: string,
    toolName: string,
    argsObj: Record<string, unknown>
  ) => {
    setToolRunning(true);
    setToolError(null);
    try {
      const res = await fetch('/api/mcp/tools/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connectorName, toolName, arguments: argsObj }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToolError(data.error || 'Tool call failed.');
      } else {
        setToolResult({
          connector: data.connector,
          tool: data.tool,
          latencyMs: data.latencyMs,
          data: data.data,
        });
      }
    } catch {
      setToolError('Failed to execute NSE MCP tool.');
    } finally {
      setToolRunning(false);
    }
  };

  const handleRunCustomTool = async () => {
    if (!activeConnector || !activeToolMeta) return;
    let parsedArgs: Record<string, unknown> = {};
    try {
      const raw = toolArgsText.trim();
      parsedArgs = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    } catch {
      setToolError('Arguments must be valid JSON.');
      return;
    }
    await runTool(activeConnector.name, activeToolMeta.name, parsedArgs);
  };

  const handlePresetClick = async (preset: QuickPreset) => {
    setSelectedConnectorName(preset.connectorName);
    setSelectedToolName(preset.toolName);
    setToolArgsText(JSON.stringify(preset.args, null, 2));
    await runTool(preset.connectorName, preset.toolName, preset.args);
  };

  const sectors = ['All', ...Array.from(new Set(stocks.map((s) => s.sector)))];
  const filteredStocks = useMemo(() => {
    const q = boardSearch.trim().toUpperCase();
    return stocks
      .filter((s) => (sectorFilter === 'All' ? true : s.sector === sectorFilter))
      .filter((s) => (!q ? true : s.symbol.includes(q) || s.shortName.toUpperCase().includes(q) || s.name.toUpperCase().includes(q)));
  }, [stocks, sectorFilter, boardSearch]);
  const extraRemoteStocks = useMemo(() => {
    const localSet = new Set(stocks.map((s) => s.symbol.toUpperCase()));
    return remoteMatches.filter((m) => !localSet.has(m.symbol.toUpperCase()));
  }, [stocks, remoteMatches]);
  const advancers = stocks.filter((s) => s.changePercent > 0).length;
  const decliners = stocks.filter((s) => s.changePercent < 0).length;

  return (
    <div className="space-y-6">
      {/* Header + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Live Market — NSE &amp; BSE
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real-time delayed NSE &amp; BSE benchmark indices, market breadth, and equity quotes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/30 text-xs font-mono text-emerald-700 dark:text-emerald-300">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            NSE &amp; BSE Live Feed
          </span>
          <button
            onClick={handleRefreshAll}
            disabled={marketLoading || connectorsLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${marketLoading || connectorsLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Market</span>
          </button>
        </div>
      </div>

      {/* Data Provenance & Regulatory Licensing Transparency Banner */}
      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex items-start gap-3">
        <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <span className="font-semibold text-slate-900 dark:text-slate-100">Market Data Notice: </span>
          Exchange quotes &amp; indices are 1–5 minute delayed (<span className="font-mono font-semibold">DELAYED</span>) and EOD history is <span className="font-mono font-semibold">HISTORICAL</span>. Educational and research use only — not investment advice.
        </div>
      </div>

      {/* Hidden by default: Internal MCP Diagnostics (only shown when toggled) */}
      {showAdminDiagnostics && (
        <>
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Plug className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Configured Data Connectors ({connectors.length})
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              <Plus className="w-3 h-3" /> Add Connector
            </button>
            {connectors.length < 2 && (
              <button
                onClick={handleRestoreDefaults}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restore Defaults
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {connectors.map((c) => (
            <div
              key={c.name}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                      {c.name}
                    </span>
                    {c.serverVersion && (
                      <span className="font-mono text-[11px] text-slate-400">v{c.serverVersion}</span>
                    )}
                  </div>
                  <span
                    className={`font-mono font-semibold shrink-0 ${
                      c.status === 'CONNECTED'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {c.dataClassification} · {c.status === 'CONNECTED' ? 'CONNECTED' : 'FALLBACK'}
                  </span>
                </div>

                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{c.role}</div>
                <div className="mt-1.5 font-mono text-[11px] text-blue-600 dark:text-blue-400 break-all">
                  {c.url}
                </div>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{c.note}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <span>
                  {c.toolsCount} tools{c.latencyMs !== null ? ` · ${c.latencyMs}ms` : ''}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedConnectorName(c.name);
                      if (c.tools[0]) {
                        setSelectedToolName(c.tools[0].name);
                        setToolArgsText(JSON.stringify(buildDefaultArgsForTool(c.tools[0]), null, 2));
                      }
                    }}
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Inspect Tools
                  </button>
                  <button
                    onClick={() => handleRemoveConnector(c.name)}
                    className="p-1 rounded text-slate-400 hover:text-rose-500 transition-colors"
                    title={`Remove ${c.name}`}
                    aria-label={`Remove ${c.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Live NSE MCP Tool Explorer */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Live NSE MCP Tool Console
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Execute read-only queries directly against <span className="font-mono">cm-market</span> &amp; <span className="font-mono">nse-bhavcopy</span>
          </span>
        </div>

        <div className="p-4 space-y-4">
          {/* One-Click Presets */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.label}
                onClick={() => handlePresetClick(preset)}
                disabled={toolRunning}
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] hover:border-blue-500 text-xs text-slate-700 dark:text-slate-200 transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left: Connector + Tool + JSON Args */}
            <div className="lg:col-span-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    MCP Connector
                  </label>
                  <select
                    value={activeConnector?.name || ''}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setSelectedConnectorName(nextName);
                      const nextConn = connectors.find((c) => c.name === nextName);
                      const firstTool = nextConn?.tools[0];
                      if (firstTool) {
                        setSelectedToolName(firstTool.name);
                        setToolArgsText(JSON.stringify(buildDefaultArgsForTool(firstTool), null, 2));
                      }
                    }}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-xs font-mono"
                  >
                    {connectors.map((c) => (
                      <option key={c.name} value={c.name}>
                        {c.name} ({c.toolsCount})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    NSE MCP Tool
                  </label>
                  <select
                    value={activeToolMeta?.name || ''}
                    onChange={(e) => {
                      const nextToolName = e.target.value;
                      setSelectedToolName(nextToolName);
                      const meta = activeConnector?.tools.find((t) => t.name === nextToolName);
                      setToolArgsText(JSON.stringify(buildDefaultArgsForTool(meta), null, 2));
                    }}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-xs font-mono"
                  >
                    {(activeConnector?.tools || []).map((t) => (
                      <option key={t.name} value={t.name}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {activeToolMeta?.description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3">
                  {activeToolMeta.description.split('\n')[0]}
                </p>
              )}

              <div>
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Arguments (JSON)
                </label>
                <textarea
                  rows={4}
                  value={toolArgsText}
                  onChange={(e) => setToolArgsText(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <button
                onClick={handleRunCustomTool}
                disabled={toolRunning || !activeToolMeta}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-medium transition-colors"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{toolRunning ? 'Querying NSE MCP...' : 'Run Tool'}</span>
              </button>

              {toolError && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {toolError}
                </div>
              )}
            </div>

            {/* Right: Live JSON Response Viewer */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                <span>
                  {toolResult
                    ? `Response · ${toolResult.connector} → ${toolResult.tool}`
                    : 'Live NSE MCP Response Output'}
                </span>
                {toolResult && <span>{toolResult.latencyMs}ms</span>}
              </div>
              <pre className="flex-1 min-h-[210px] max-h-[320px] overflow-auto p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1120] font-mono text-[11px] leading-relaxed text-slate-800 dark:text-slate-200">
                {toolResult
                  ? typeof toolResult.data === 'string'
                    ? toolResult.data
                    : JSON.stringify(toolResult.data, null, 2)
                  : '// Click any quick preset above (e.g. "Live Market Wrap" or "RELIANCE 6M Bhavcopy") or select an NSE MCP tool to query live data.'}
              </pre>
            </div>
          </div>
        </div>
      </section>
      </>
      )}

      {/* All Supported Market Indices */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Indian Benchmark Indices</h2>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Market Breadth: <span className="text-emerald-600 dark:text-emerald-400">{advancers} Adv</span> /{' '}
            <span className="text-rose-600 dark:text-rose-400">{decliners} Dec</span>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {indices.map((idx) => {
            const up = idx.change >= 0;
            return (
              <div
                key={idx.symbol}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
              >
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{idx.symbol}</span>
                  <span className="font-mono">
                    {idx.exchange} · {idx.dataStatus}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="font-mono tabular-nums text-xl font-bold">
                    {idx.value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-mono tabular-nums text-xs font-medium ${
                      up ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {up ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                    {formatSignedPct(idx.changePercent)}
                  </span>
                </div>
                <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  <span>H: {idx.dayHigh.toLocaleString('en-IN')}</span>
                  <span>L: {idx.dayLow.toLocaleString('en-IN')}</span>
                  {idx.pe > 0 && <span>P/E: {idx.pe}</span>}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Equity Market Board with Sector Filters */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">NSE / BSE Equity Board</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Search any of ~5,000 NSE stocks or filter by sector and jump to Research, Charts, or Trading.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={boardSearch}
              onChange={(e) => setBoardSearch(e.target.value)}
              placeholder="Search any NSE stock (e.g. ZOMATO, TRENT, TATAPOWER)..."
              className="h-8 w-64 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-xs font-mono text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {sectors.map((sec) => (
              <button
                key={sec}
                onClick={() => setSectorFilter(sec)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  sectorFilter === sec
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-4">Symbol / BSE</th>
                <th className="py-2.5 px-3">Sector</th>
                <th className="py-2.5 px-3 text-right">LTP (₹)</th>
                <th className="py-2.5 px-3 text-right">Change</th>
                <th className="py-2.5 px-3 text-right">Market Cap</th>
                <th className="py-2.5 px-3 text-right hidden md:table-cell">Volume</th>
                <th className="py-2.5 px-3 text-right">Status</th>
                <th className="py-2.5 px-4 text-right">Open In</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredStocks.map((s) => {
                const up = s.changePercent >= 0;
                const starred = workspace.watchlist.includes(s.symbol);
                return (
                  <tr key={s.symbol} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleWatchlist(s.symbol)}
                          className={starred ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600 hover:text-amber-400'}
                          title="Toggle watchlist"
                        >
                          <Star className={`w-3.5 h-3.5 ${starred ? 'fill-current' : ''}`} />
                        </button>
                        <div>
                          <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">{s.symbol}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {s.shortName} · BSE {s.bseCode}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{s.sector}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium">{formatINR(s.price)}</td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono tabular-nums font-medium ${
                        up ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {formatSignedPct(s.changePercent)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {formatCompactINR(s.marketCapCr)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400 hidden md:table-cell">
                      {(s.volume / 100000).toFixed(2)} L
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {s.dataStatus}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        <button
                          onClick={() => openStockIn(s.symbol, 'research')}
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Research
                        </button>
                        <button
                          onClick={() => openStockIn(s.symbol, 'technical')}
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Chart
                        </button>
                        <button
                          onClick={() => openStockIn(s.symbol, 'practice')}
                          className="px-2 py-1 rounded border border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
                        >
                          Trade
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {extraRemoteStocks.map((m) => (
                <tr key={`remote-${m.symbol}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 bg-blue-50/20 dark:bg-blue-950/10">
                  <td className="py-2.5 px-4">
                    <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">{m.symbol}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{m.name}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{m.sector}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-xs text-blue-600 dark:text-blue-400">Live Lookup</td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-400">—</td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-400">—</td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-400 hidden md:table-cell">—</td>
                  <td className="py-2.5 px-3 text-right font-mono text-[11px] text-emerald-600 dark:text-emerald-400">NSE LIVE</td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex gap-1.5">
                      <button
                        onClick={() => openStockIn(m.symbol, 'research')}
                        className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Research
                      </button>
                      <button
                        onClick={() => openStockIn(m.symbol, 'technical')}
                        className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        Chart
                      </button>
                      <button
                        onClick={() => openStockIn(m.symbol, 'practice')}
                        className="px-2 py-1 rounded border border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
                      >
                        Trade
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Subtle developer diagnostics toggle at bottom */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowAdminDiagnostics((v) => !v)}
          className="text-[11px] font-mono text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
        >
          {showAdminDiagnostics ? 'Hide Feed Diagnostics' : 'Feed Diagnostics'}
        </button>
      </div>

      {/* Add Custom NSE MCP Connector Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Add Custom NSE MCP Connector
              </h2>
              <button
                onClick={() => {
                  setAddModalOpen(false);
                  setAddError(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Connect official NSE Streamable HTTP MCP endpoints. Leave advanced settings blank — no API key is required.
            </p>

            {/* Quick-fill official presets */}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setNewName('nse-bhavcopy');
                  setNewUrl('https://mcp.nseindia.in/bhavcopy/cm/mcp');
                  setAddError(null);
                }}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-700 dark:text-slate-300 hover:border-blue-500"
              >
                Fill nse-bhavcopy
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewName('cm-market');
                  setNewUrl('https://mcp.nseindia.in/cmmkt/mcp');
                  setAddError(null);
                }}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-700 dark:text-slate-300 hover:border-blue-500"
              >
                Fill cm-market
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewName('tapetide');
                  setNewUrl('https://mcp.tapetide.com/mcp');
                  setAddError(null);
                }}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-700 dark:text-slate-300 hover:border-blue-500"
              >
                Fill tapetide
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewName('eqdoc');
                  setNewUrl('https://mcp.eqdoc.com/mcp');
                  setAddError(null);
                }}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-700 dark:text-slate-300 hover:border-blue-500"
              >
                Fill eqdoc
              </button>
            </div>

            <form onSubmit={handleAddConnector} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Connector Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="nse-bhavcopy or cm-market"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Server URL (Official NSE HTTPS)
                </label>
                <input
                  type="url"
                  required
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://mcp.nseindia.in/bhavcopy/cm/mcp"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-sm font-mono"
                />
              </div>

              {addError && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {addError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addBusy}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-medium transition-colors"
                >
                  {addBusy ? 'Connecting...' : 'Add Connector'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

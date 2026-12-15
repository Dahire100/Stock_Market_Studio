import { AlertTriangle, BrainCircuit, KeyRound, Search, Sparkles, TrendingDown, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStudio } from '../../context/StudioContext.tsx';
import { formatINR } from '../../lib/utils.ts';

interface AiStatusPayload {
  authenticated?: boolean;
  role?: 'admin' | 'user';
  geminiKeysConfigured: number;
  groqKeysConfigured: number;
  nvidiaKeysConfigured: number;
  models: { gemini: string; groq: string; nvidia: string };
}

interface AiPredictionPayload {
  symbol: string;
  companyName: string;
  currentPrice: number;
  direction: 'UP' | 'DOWN' | 'SIDEWAYS';
  confidence: number;
  horizon: string;
  summary: string;
  chartAnalysis: string;
  fundamentalAnalysis: string;
  newsAndCatalystsAnalysis: string;
  bullCase: string;
  bearCase: string;
  keyLevels: { support: number; resistance: number; invalidation: number };
  riskFactors: string[];
  quantitativeSnapshot: {
    rsi14: number | null;
    ema20: number | null;
    ema50: number | null;
    sma200: number | null;
    macdHistogram: number | null;
    supertrendDirection: 'BULLISH' | 'BEARISH' | 'UNKNOWN';
    atr14: number | null;
    return1M: number | null;
    return3M: number | null;
    pe: number | null;
    pb: number | null;
    roe: number | null;
    roce: number | null;
    debtToEquity: number | null;
  };
  providerUsed: string;
  modelUsed: string;
  failoverTrace: Array<{ provider: string; slot: string; status: string; latencyMs: number; error?: string }>;
  generatedAt: string;
  disclaimer: string;
}

const QUICK_PICKS = ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'TATAMOTORS', 'ZOMATO', 'TRENT', 'SBIN'];

export function AiResearchView() {
  const { selectedSymbol, setSelectedSymbol, openStockIn, user, authToken, setAuthModalOpen } = useStudio();
  const [symbolInput, setSymbolInput] = useState(selectedSymbol || 'RELIANCE');
  const [searchResults, setSearchResults] = useState<Array<{ symbol: string; name: string }>>([]);
  const [horizon, setHorizon] = useState('2–6 Weeks (Swing / Positional)');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<AiPredictionPayload | null>(null);
  const [status, setStatus] = useState<AiStatusPayload | null>(null);
  const [showKeys, setShowKeys] = useState(false);
  const [savedKeys, setSavedKeys] = useState<Array<{ id: string; provider: string; label: string; maskedPreview: string; sha256Hash: string }>>([]);
  const [newKeyProvider, setNewKeyProvider] = useState<'groq' | 'gemini' | 'nvidia'>('groq');
  const [newKeyLabel, setNewKeyLabel] = useState('');
  const [newKeyValue, setNewKeyValue] = useState('');
  const [keyMsg, setKeyMsg] = useState<string | null>(null);
  const [customGeminiKeys, setCustomGeminiKeys] = useState(['', '', '']);
  const [customGroqKeys, setCustomGroqKeys] = useState(['', '', '']);

  useEffect(() => {
    fetch('/api/ai/status', {
      credentials: 'include',
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setStatus(d))
      .catch(() => {});
  }, [authToken, user]);

  useEffect(() => {
    if (!user) {
      setSavedKeys([]);
      return;
    }
    fetch('/api/user/api-keys', {
      credentials: 'include',
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.keys && setSavedKeys(d.keys))
      .catch(() => {});
  }, [user, authToken]);

  const handleSavePersonalKey = async () => {
    if (!newKeyValue.trim()) return;
    setKeyMsg(null);
    try {
      const res = await fetch('/api/user/api-keys', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ provider: newKeyProvider, apiKey: newKeyValue.trim(), label: newKeyLabel.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setSavedKeys(data.keys || []);
        setNewKeyValue('');
        setNewKeyLabel('');
        setKeyMsg('Encrypted & saved to your profile (AES-256-GCM + SHA-256 hash).');
      } else {
        setKeyMsg(data.error || 'Could not save API key.');
      }
    } catch {
      setKeyMsg('Network error saving API key.');
    }
  };

  const handleDeletePersonalKey = async (id: string) => {
    try {
      const res = await fetch(`/api/user/api-keys/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      const data = await res.json();
      if (res.ok) setSavedKeys(data.keys || []);
    } catch {}
  };

  useEffect(() => {
    const q = symbolInput.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/market/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (res.ok) {
          const data = (await res.json()) as { matches?: Array<{ type: string; symbol: string; name: string }> };
          setSearchResults((data.matches || []).filter((m) => m.type === 'stock').slice(0, 8));
        }
      } catch {
        // ignore abort
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [symbolInput]);

  const runPrediction = async (targetSymbol = symbolInput) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    const clean = targetSymbol.trim().toUpperCase();
    if (!clean) return;
    setSelectedSymbol(clean);
    setSymbolInput(clean);
    setSearchResults([]);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          symbol: clean,
          horizon,
          customGeminiKeys: status?.role === 'admin' ? customGeminiKeys.map((k) => k.trim()).filter(Boolean) : undefined,
          customGroqKeys: status?.role === 'admin' ? customGroqKeys.map((k) => k.trim()).filter(Boolean) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to generate AI prediction.');
      } else {
        setPrediction(data);
      }
    } catch {
      setError('Unable to reach AI research endpoint.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-blue-600 dark:text-blue-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>OpenStock Multi-Provider AI Failover Engine</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            AI Stock Research &amp; Prediction
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Analyzes live NSE charts, technical indicators, P/E &amp; ROCE fundamentals, corporate actions, and news to forecast directional bias (UP / DOWN / SIDEWAYS).
          </p>
        </div>

        <div className="hidden" aria-hidden="true" />
      </div>

      {!user ? (
        <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Sign In Required for AI Stock Research
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Sign in with your account to run multi-factor AI stock research and directional outlook analysis.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap"
          >
            Sign In / Register
          </button>
        </div>
      ) : (
        <>

      {/* Control Deck */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={symbolInput}
              onChange={(e) => setSymbolInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === 'Enter') runPrediction(symbolInput);
              }}
              placeholder="Search any NSE stock (RELIANCE, TATAPOWER, ZOMATO)..."
              className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-sm font-mono"
            />
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 mt-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] shadow-xl z-30 max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {searchResults.map((r) => (
                  <button
                    key={r.symbol}
                    type="button"
                    onClick={() => runPrediction(r.symbol)}
                    className="w-full text-left px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs flex justify-between"
                  >
                    <span className="font-mono font-semibold">{r.symbol}</span>
                    <span className="text-slate-500 truncate ml-2">{r.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <select
            value={horizon}
            onChange={(e) => setHorizon(e.target.value)}
            className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-xs"
          >
            <option value="1–2 Weeks (Short-Term)">1–2 Weeks (Short-Term)</option>
            <option value="2–6 Weeks (Swing / Positional)">2–6 Weeks (Swing / Positional)</option>
            <option value="3–6 Months (Medium-Term)">3–6 Months (Medium-Term)</option>
          </select>

          <button
            type="button"
            onClick={() => setShowKeys((v) => !v)}
            className="h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>My API Keys ({savedKeys.length})</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => runPrediction(symbolInput)}
            className="h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2"
          >
            <BrainCircuit className="w-4 h-4" />
            <span>{loading ? 'Analyzing...' : 'Predict Stock (UP / DOWN)'}</span>
          </button>
        </div>

        {/* Quick-Pick Symbols */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-400 mr-1">Quick Picks:</span>
          {QUICK_PICKS.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => runPrediction(sym)}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] hover:border-blue-500 font-mono text-[11px]"
            >
              {sym}
            </button>
          ))}
        </div>

        {showKeys && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-4 text-xs">
            {/* Personal Encrypted API Keys (All Logged-in Users) */}
            <div className="space-y-2">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Save Your Personal API Key (Encrypted with AES-256-GCM + SHA-256 Fingerprint)
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={newKeyProvider}
                  onChange={(e) => setNewKeyProvider(e.target.value as 'groq' | 'gemini' | 'nvidia')}
                  className="h-8 px-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                >
                  <option value="groq">Groq</option>
                  <option value="gemini">Gemini</option>
                  <option value="nvidia">NVIDIA NIM</option>
                </select>
                <input
                  type="text"
                  value={newKeyLabel}
                  onChange={(e) => setNewKeyLabel(e.target.value)}
                  placeholder="Label (e.g. My Groq Key)"
                  className="h-8 px-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120]"
                />
                <input
                  type="password"
                  value={newKeyValue}
                  onChange={(e) => setNewKeyValue(e.target.value)}
                  placeholder="Paste API key (stored encrypted, never shown again)"
                  className="flex-1 min-w-[220px] h-8 px-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono"
                />
                <button
                  type="button"
                  onClick={handleSavePersonalKey}
                  className="h-8 px-3.5 rounded bg-blue-600 hover:bg-blue-700 text-white font-medium"
                >
                  Encrypt &amp; Save
                </button>
              </div>
              {keyMsg && <div className="text-emerald-600 dark:text-emerald-400 font-mono text-[11px]">{keyMsg}</div>}
              {savedKeys.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {savedKeys.map((sk) => (
                    <div
                      key={sk.id}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono text-[11px] flex items-center gap-2"
                    >
                      <span className="uppercase font-semibold text-blue-600 dark:text-blue-400">{sk.provider}</span>
                      <span>{sk.label}: {sk.maskedPreview}</span>
                      <span className="text-slate-400">sha256:{sk.sha256Hash.slice(0, 8)}</span>
                      <button
                        type="button"
                        onClick={() => handleDeletePersonalKey(sk.id)}
                        className="text-rose-500 hover:underline ml-1"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {status?.role === 'admin' && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="font-mono text-[11px] text-blue-600 dark:text-blue-400">Admin Session Override — Gemini (#1–#3)</div>
                  {customGeminiKeys.map((k, idx) => (
                    <input
                      key={`g-${idx}`}
                      type="password"
                      value={k}
                      onChange={(e) => {
                        const next = [...customGeminiKeys];
                        next[idx] = e.target.value;
                        setCustomGeminiKeys(next);
                      }}
                      placeholder={`Gemini Key #${idx + 1} (optional override)`}
                      className="w-full h-8 px-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono text-xs"
                    />
                  ))}
                </div>
                <div className="space-y-1.5">
                  <div className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">Admin Session Override — Groq (#1–#3)</div>
                  {customGroqKeys.map((k, idx) => (
                    <input
                      key={`gr-${idx}`}
                      type="password"
                      value={k}
                      onChange={(e) => {
                        const next = [...customGroqKeys];
                        next[idx] = e.target.value;
                        setCustomGroqKeys(next);
                      }}
                      placeholder={`Groq Key #${idx + 1} (optional override)`}
                      className="w-full h-8 px-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] font-mono text-xs"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {prediction && (
        <div className="space-y-4">
          {/* Headline Outlook */}
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className={`px-4 py-2 rounded-lg font-mono text-sm font-bold inline-flex items-center gap-2 ${
                  prediction.direction === 'UP'
                    ? 'bg-emerald-600 text-white'
                    : prediction.direction === 'DOWN'
                      ? 'bg-rose-600 text-white'
                      : 'bg-amber-500 text-white'
                }`}
              >
                {prediction.direction === 'UP' ? (
                  <TrendingUp className="w-4 h-4" />
                ) : prediction.direction === 'DOWN' ? (
                  <TrendingDown className="w-4 h-4" />
                ) : null}
                <span>
                  {prediction.symbol}: {prediction.direction} ({prediction.confidence}%)
                </span>
              </div>
              <div className="text-xs">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {prediction.companyName} · LTP {formatINR(prediction.currentPrice)}
                </div>
                <div className="font-mono text-[11px] text-slate-500">
                  {prediction.horizon} · {prediction.providerUsed} ({prediction.modelUsed})
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
              <span>Support: <strong className="text-emerald-600">{formatINR(prediction.keyLevels.support)}</strong></span>
              <span>Resistance: <strong className="text-blue-600">{formatINR(prediction.keyLevels.resistance)}</strong></span>
              <span>Invalidation: <strong className="text-rose-600">{formatINR(prediction.keyLevels.invalidation)}</strong></span>
              <button
                type="button"
                onClick={() => openStockIn(prediction.symbol, 'technical')}
                className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-sans"
              >
                Open Chart
              </button>
            </div>
          </div>

          {/* Quantitative Snapshot Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-xs">
            {[
              { label: 'RSI (14)', val: prediction.quantitativeSnapshot.rsi14 ?? 'N/A' },
              { label: 'EMA 20', val: prediction.quantitativeSnapshot.ema20 ? formatINR(prediction.quantitativeSnapshot.ema20) : 'N/A' },
              { label: 'EMA 50', val: prediction.quantitativeSnapshot.ema50 ? formatINR(prediction.quantitativeSnapshot.ema50) : 'N/A' },
              { label: 'Supertrend', val: prediction.quantitativeSnapshot.supertrendDirection },
              { label: 'P/E Ratio', val: prediction.quantitativeSnapshot.pe ? `${prediction.quantitativeSnapshot.pe}×` : 'N/A' },
              { label: 'ROE / ROCE', val: prediction.quantitativeSnapshot.roe ? `${prediction.quantitativeSnapshot.roe}% / ${prediction.quantitativeSnapshot.roce}%` : 'N/A' },
              { label: 'Debt / Eq', val: prediction.quantitativeSnapshot.debtToEquity ?? 'N/A' },
              { label: '1M Return', val: prediction.quantitativeSnapshot.return1M !== null ? `${prediction.quantitativeSnapshot.return1M}%` : 'N/A' },
            ].map((item) => (
              <div key={item.label} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
                <div className="text-[11px] text-slate-500">{item.label}</div>
                <div className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100">{item.val}</div>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
            {prediction.summary}
          </div>

          {/* 3-Pillar Analysis */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-1.5">
              <div className="font-semibold text-blue-600 dark:text-blue-400">Chart &amp; Technicals</div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{prediction.chartAnalysis}</p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-1.5">
              <div className="font-semibold text-emerald-600 dark:text-emerald-400">Fundamentals &amp; Valuation</div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{prediction.fundamentalAnalysis}</p>
            </div>
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] space-y-1.5">
              <div className="font-semibold text-amber-600 dark:text-amber-400">News &amp; Corporate Catalysts</div>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{prediction.newsAndCatalystsAnalysis}</p>
            </div>
          </div>

          {/* Bull / Bear + Risks */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20">
              <div className="font-semibold text-emerald-700 dark:text-emerald-400">Bullish Scenario</div>
              <p className="mt-1 text-slate-700 dark:text-slate-300 leading-relaxed">{prediction.bullCase}</p>
            </div>
            <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20">
              <div className="font-semibold text-rose-700 dark:text-rose-400">Bearish Scenario</div>
              <p className="mt-1 text-slate-700 dark:text-slate-300 leading-relaxed">{prediction.bearCase}</p>
            </div>
          </div>

          {prediction.riskFactors.length > 0 && (
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-xs space-y-1">
              <div className="font-semibold flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Key Risk Factors</span>
              </div>
              <ul className="list-disc pl-5 text-slate-600 dark:text-slate-300 space-y-0.5">
                {prediction.riskFactors.map((rf, i) => (
                  <li key={i}>{rf}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="text-[11px] font-mono text-slate-500 flex flex-wrap justify-between gap-2">
            <span>{prediction.disclaimer}</span>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}

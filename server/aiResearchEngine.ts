import { GoogleGenAI } from '@google/genai';
import { MARKET_NEWS_FEED } from '../src/data/indianStocks.ts';
import {
  calcATR,
  calcEMA,
  calcMACD,
  calcRSI,
  calcSMA,
  calcSupertrend,
} from '../src/lib/quant/indicators.ts';
import type { Candle, CompanyProfile } from '../src/types/market.ts';
import { getDecryptedUserApiKeys } from './authStore.ts';
import { getCandlesResponse, getStockDetailResponse } from './marketAdapters.ts';

export interface FailoverAttempt {
  provider: 'gemini' | 'groq' | 'nvidia' | 'quant-fallback';
  slot: string;
  status: 'ok' | 'failed' | 'skipped';
  latencyMs: number;
  error?: string;
}

export interface AiStockPrediction {
  symbol: string;
  companyName: string;
  currentPrice: number;
  direction: 'UP' | 'DOWN' | 'SIDEWAYS';
  confidence: number; // 0-100
  horizon: string;
  summary: string;
  chartAnalysis: string;
  fundamentalAnalysis: string;
  newsAndCatalystsAnalysis: string;
  bullCase: string;
  bearCase: string;
  keyLevels: {
    support: number;
    resistance: number;
    invalidation: number;
  };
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
  failoverTrace: FailoverAttempt[];
  generatedAt: string;
  disclaimer: string;
}

const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
const GROQ_MODEL = process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b';
const NVIDIA_MODEL = process.env.NVIDIA_MODEL?.trim() || 'qwen/qwen4-35b-a3b';

function collectKeys(singleVars: Array<string | undefined>, csvVar?: string, extra: string[] = []): string[] {
  const raw: string[] = [...extra];
  for (const v of singleVars) {
    if (v && v.trim()) raw.push(v.trim());
  }
  if (csvVar && csvVar.trim()) {
    for (const part of csvVar.split(',')) {
      if (part.trim()) raw.push(part.trim());
    }
  }
  return Array.from(new Set(raw));
}

export function getAiKeyStatus(role: 'admin' | 'user' = 'user') {
  const geminiKeys = collectKeys(
    [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_2, process.env.GEMINI_API_KEY_3],
    process.env.GEMINI_API_KEYS
  );
  const adminGroqKeys = collectKeys(
    [process.env.GROQ_API_KEY, process.env.GROQ_API_KEY_2, process.env.GROQ_API_KEY_3],
    process.env.GROQ_API_KEYS
  );
  const userGroqKeys = collectKeys([
    process.env.GROQ_USER_API_KEY,
    process.env.GROQ_USER_API_KEY_2,
  ]);
  const nvidiaKeys = collectKeys(
    [process.env.NVIDIA_API_KEY, process.env.NVIDIA_API_KEY_2, process.env.NVDIA_APPI_KEY],
    process.env.NVIDIA_API_KEYS
  );
  return {
    role,
    geminiKeysConfigured: role === 'admin' ? geminiKeys.length : 0,
    groqKeysConfigured: role === 'admin' ? adminGroqKeys.length : userGroqKeys.length,
    nvidiaKeysConfigured: role === 'admin' ? nvidiaKeys.length : 0,
    models: {
      gemini: GEMINI_MODEL,
      groq: GROQ_MODEL,
      nvidia: NVIDIA_MODEL,
    },
  };
}

function buildQuantitativeSnapshot(
  candles: Candle[],
  company: CompanyProfile | null
) {
  const closes = candles.map((c) => c.close);
  const lastIdx = closes.length - 1;
  const ema20Arr = closes.length >= 20 ? calcEMA(closes, 20) : [];
  const ema50Arr = closes.length >= 50 ? calcEMA(closes, 50) : [];
  const sma200Arr = closes.length >= 200 ? calcSMA(closes, 200) : [];
  const rsiArr = closes.length >= 15 ? calcRSI(candles, 14) : [];
  const macdObj = closes.length >= 35 ? calcMACD(candles, 12, 26, 9) : null;
  const stArr = closes.length >= 15 ? calcSupertrend(candles, 10, 3) : [];
  const atrArr = closes.length >= 15 ? calcATR(candles, 14) : [];

  const last = <T,>(arr: (T | null)[]): T | null => (arr.length > 0 ? arr[arr.length - 1] : null);
  const rsi14 = last(rsiArr);
  const ema20 = last(ema20Arr);
  const ema50 = last(ema50Arr);
  const sma200 = last(sma200Arr);
  const macdHistogram = macdObj ? last(macdObj.histogram) : null;
  const stLast = stArr.length > 0 ? stArr[stArr.length - 1] : null;
  const atr14 = last(atrArr);

  const curClose = lastIdx >= 0 ? closes[lastIdx] : 0;
  const return1M =
    lastIdx >= 21 && closes[lastIdx - 21] > 0
      ? Number((((curClose - closes[lastIdx - 21]) / closes[lastIdx - 21]) * 100).toFixed(2))
      : null;
  const return3M =
    lastIdx >= 63 && closes[lastIdx - 63] > 0
      ? Number((((curClose - closes[lastIdx - 63]) / closes[lastIdx - 63]) * 100).toFixed(2))
      : null;

  const recent20 = candles.slice(-20);
  const support20 = recent20.length > 0 ? Math.min(...recent20.map((c) => c.low)) : curClose * 0.95;
  const resistance20 = recent20.length > 0 ? Math.max(...recent20.map((c) => c.high)) : curClose * 1.05;

  return {
    snapshot: {
      rsi14: rsi14 !== null ? Number(rsi14.toFixed(2)) : null,
      ema20: ema20 !== null ? Number(ema20.toFixed(2)) : null,
      ema50: ema50 !== null ? Number(ema50.toFixed(2)) : null,
      sma200: sma200 !== null ? Number(sma200.toFixed(2)) : null,
      macdHistogram: macdHistogram !== null ? Number(macdHistogram.toFixed(2)) : null,
      supertrendDirection: stLast ? (stLast.direction === 1 ? ('BULLISH' as const) : ('BEARISH' as const)) : ('UNKNOWN' as const),
      atr14: atr14 !== null ? Number(atr14.toFixed(2)) : null,
      return1M,
      return3M,
      pe: company?.pe ?? null,
      pb: company?.pb ?? null,
      roe: company?.roe ?? null,
      roce: company?.roce ?? null,
      debtToEquity: company?.debtToEquity ?? null,
    },
    support20: Number(support20.toFixed(2)),
    resistance20: Number(resistance20.toFixed(2)),
  };
}

function buildDeterministicFallback(params: {
  symbol: string;
  companyName: string;
  currentPrice: number;
  horizon: string;
  snap: AiStockPrediction['quantitativeSnapshot'];
  support20: number;
  resistance20: number;
  newsCount: number;
  corpActionsCount: number;
  failoverTrace: FailoverAttempt[];
}): AiStockPrediction {
  const { symbol, companyName, currentPrice, horizon, snap, support20, resistance20, newsCount, corpActionsCount, failoverTrace } = params;
  let score = 0;
  if (snap.ema20 && currentPrice > snap.ema20) score += 1.5;
  else if (snap.ema20) score -= 1.5;
  if (snap.ema50 && currentPrice > snap.ema50) score += 1.5;
  else if (snap.ema50) score -= 1.5;
  if (snap.supertrendDirection === 'BULLISH') score += 2;
  else if (snap.supertrendDirection === 'BEARISH') score -= 2;
  if (snap.macdHistogram !== null) score += snap.macdHistogram > 0 ? 1 : -1;
  if (snap.rsi14 !== null) {
    if (snap.rsi14 > 55 && snap.rsi14 < 72) score += 1;
    else if (snap.rsi14 >= 75) score -= 0.5;
    else if (snap.rsi14 < 40) score -= 1;
  }
  if (snap.roce !== null && snap.roce >= 18) score += 1;
  if (snap.debtToEquity !== null && snap.debtToEquity <= 0.5) score += 0.5;

  const direction: 'UP' | 'DOWN' | 'SIDEWAYS' = score >= 1.5 ? 'UP' : score <= -1.5 ? 'DOWN' : 'SIDEWAYS';
  const confidence = Math.min(84, Math.max(48, Math.round(52 + Math.abs(score) * 4.5)));

  return {
    symbol,
    companyName,
    currentPrice,
    direction,
    confidence,
    horizon,
    summary: `Multi-factor quantitative synthesis for ${symbol} (${companyName}) indicates a ${direction} bias (${confidence}% model confidence) based on live price action vs EMA(20/50), Supertrend(10,3), RSI(14), MACD momentum, and available valuation/news context.`,
    chartAnalysis: `LTP ₹${currentPrice.toFixed(2)} | EMA20: ${snap.ema20 ?? 'N/A'} | EMA50: ${snap.ema50 ?? 'N/A'} | Supertrend: ${snap.supertrendDirection} | RSI(14): ${snap.rsi14 ?? 'N/A'} | MACD Hist: ${snap.macdHistogram ?? 'N/A'} | 1M Return: ${snap.return1M ?? 'N/A'}%.`,
    fundamentalAnalysis:
      snap.pe !== null
        ? `P/E: ${snap.pe}×, P/B: ${snap.pb}×, ROE: ${snap.roe}%, ROCE: ${snap.roce}%, Debt/Equity: ${snap.debtToEquity}.`
        : `Audited valuation multiples are not bundled for ${symbol}; directional bias relies on live NSE price structure and corporate disclosures.`,
    newsAndCatalystsAnalysis: `Evaluated ${newsCount} recent market headlines and ${corpActionsCount} NSE corporate actions for ${symbol}.`,
    bullCase: `Sustaining above ${resistance20} with rising volume and RSI holding >55 opens continuation toward ₹${(resistance20 * 1.05).toFixed(2)}.`,
    bearCase: `Breaking below 20-day support ₹${support20} invalidates bullish structure and risks a pullback toward ₹${(support20 * 0.96).toFixed(2)}.`,
    keyLevels: {
      support: support20,
      resistance: resistance20,
      invalidation: Number((support20 * 0.985).toFixed(2)),
    },
    riskFactors: [
      'Macro & RBI rate expectations or FII flow reversals can override single-stock technicals.',
      'Add Gemini or Groq API keys in .env to enable full LLM narrative reasoning across news & filings.',
    ],
    quantitativeSnapshot: snap,
    providerUsed: 'Deterministic Quant Engine (Fallback)',
    modelUsed: 'multi-factor-rules-v1',
    failoverTrace,
    generatedAt: new Date().toISOString(),
    disclaimer:
      'Probabilistic educational & research analysis only. Not SEBI-registered investment advice; markets involve risk.',
  };
}

function parseJsonResponse(raw: string): Record<string, unknown> | null {
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function runAiStockResearch(params: {
  symbol: string;
  horizon?: string;
  role?: 'admin' | 'user';
  userEmail?: string;
  customGeminiKeys?: string[];
  customGroqKeys?: string[];
}): Promise<AiStockPrediction> {
  const role = params.role ?? 'user';
  const upper = params.symbol.trim().toUpperCase();
  const horizon = params.horizon?.trim() || '2–6 Weeks (Swing / Positional)';

  const [detail, candleRes] = await Promise.all([
    getStockDetailResponse(upper),
    getCandlesResponse(upper, '1D', 200),
  ]);

  const company = detail?.profile ?? null;
  const candles = candleRes.candles || [];
  const currentPrice =
    detail?.price ?? company?.price ?? (candles.length > 0 ? candles[candles.length - 1].close : 0);
  const companyName = company?.name ?? detail?.name ?? `${upper} (NSE)`;

  const { snapshot, support20, resistance20 } = buildQuantitativeSnapshot(candles, company);
  const relevantNews = MARKET_NEWS_FEED.filter(
    (n) =>
      n.relatedSymbols.includes(upper) ||
      (company?.sector && n.summary.toLowerCase().includes(company.sector.toLowerCase().split(' ')[0]))
  ).slice(0, 6);
  const corpActions = (detail?.corporateActions || []).slice(0, 6);

  const prompt = `You are an institutional Indian equity research analyst. Analyze ${upper} (${companyName}) holistically across ALL factors — do NOT rely on P/E alone.

CURRENT MARKET & CHART DATA:
- LTP: ₹${currentPrice}
- 52W High/Low: ₹${detail?.week52High ?? company?.week52High ?? 'N/A'} / ₹${detail?.week52Low ?? company?.week52Low ?? 'N/A'}
- EMA20: ${snapshot.ema20}, EMA50: ${snapshot.ema50}, SMA200: ${snapshot.sma200}
- RSI(14): ${snapshot.rsi14}, MACD Histogram: ${snapshot.macdHistogram}, Supertrend(10,3): ${snapshot.supertrendDirection}, ATR(14): ${snapshot.atr14}
- 1M Return: ${snapshot.return1M}%, 3M Return: ${snapshot.return3M}%
- 20-Day Support: ₹${support20}, 20-Day Resistance: ₹${resistance20}

FUNDAMENTALS & VALUATION:
${
  company
    ? `- Sector: ${company.sector} | Market Cap: ₹${company.marketCapCr} Cr
- P/E: ${company.pe}x | P/B: ${company.pb}x | ROE: ${company.roe}% | ROCE: ${company.roce}% | Debt/Equity: ${company.debtToEquity}
- 3Y Revenue Growth: ${company.revenueGrowth3Y}% | 3Y Profit Growth: ${company.profitGrowth3Y}% | Div Yield: ${company.dividendYield}%
- Shareholding: Promoter ${company.shareholding.promoters}%, FII ${company.shareholding.fii}%, DII ${company.shareholding.dii}%`
    : '- Bundled audited fundamentals unavailable for this symbol; focus on chart structure, momentum, and corporate actions.'
}

CORPORATE ACTIONS & NEWS:
- Corporate Actions: ${corpActions.length ? corpActions.map((a) => `${a.exDate}: ${a.purpose}`).join(' | ') : 'None recent'}
- News Headlines: ${relevantNews.length ? relevantNews.map((n) => `[${n.category}] ${n.title}`).join(' | ') : 'No symbol-specific headline in feed'}

TASK: Predict the probabilistic directional outlook for horizon "${horizon}" (UP, DOWN, or SIDEWAYS).
Return ONLY valid JSON with these exact keys:
{
  "direction": "UP" | "DOWN" | "SIDEWAYS",
  "confidence": <integer 40-92>,
  "summary": "<2-3 sentence synthesis combining charts, fundamentals, and news>",
  "chartAnalysis": "<detailed technical/chart structure assessment>",
  "fundamentalAnalysis": "<valuation P/E, P/B, ROE, ROCE, leverage & growth assessment>",
  "newsAndCatalystsAnalysis": "<news sentiment & corporate action impact>",
  "bullCase": "<upside trigger & target>",
  "bearCase": "<downside risk & target>",
  "keyLevels": { "support": <number>, "resistance": <number>, "invalidation": <number> },
  "riskFactors": ["<risk 1>", "<risk 2>", "<risk 3>"]
}`;

  const personalGeminiKeys = params.userEmail ? getDecryptedUserApiKeys(params.userEmail, 'gemini') : [];
  const personalGroqKeys = params.userEmail ? getDecryptedUserApiKeys(params.userEmail, 'groq') : [];
  const personalNvidiaKeys = params.userEmail ? getDecryptedUserApiKeys(params.userEmail, 'nvidia') : [];

  const geminiKeys =
    role === 'admin'
      ? collectKeys(
          [process.env.GEMINI_API_KEY, process.env.GEMINI_API_KEY_2, process.env.GEMINI_API_KEY_3],
          process.env.GEMINI_API_KEYS,
          [...personalGeminiKeys, ...(params.customGeminiKeys || [])]
        )
      : personalGeminiKeys;
  const groqKeys =
    role === 'admin'
      ? collectKeys(
          [process.env.GROQ_API_KEY, process.env.GROQ_API_KEY_2, process.env.GROQ_API_KEY_3],
          process.env.GROQ_API_KEYS,
          [...personalGroqKeys, ...(params.customGroqKeys || [])]
        )
      : collectKeys([process.env.GROQ_USER_API_KEY, process.env.GROQ_USER_API_KEY_2], undefined, personalGroqKeys);
  const nvidiaKeys =
    role === 'admin'
      ? collectKeys(
          [process.env.NVIDIA_API_KEY, process.env.NVIDIA_API_KEY_2, process.env.NVDIA_APPI_KEY],
          process.env.NVIDIA_API_KEYS,
          personalNvidiaKeys
        )
      : personalNvidiaKeys;

  const failoverTrace: FailoverAttempt[] = [];

  // 1. Try Gemini API Keys (up to 3+)
  for (let i = 0; i < geminiKeys.length; i++) {
    const started = Date.now();
    const slot = `Gemini Key #${i + 1}`;
    try {
      const ai = new GoogleGenAI({ apiKey: geminiKeys[i] });
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });
      const text = response.text || '';
      const parsed = parseJsonResponse(text);
      if (!parsed) throw new Error('Invalid JSON from Gemini');
      failoverTrace.push({ provider: 'gemini', slot, status: 'ok', latencyMs: Date.now() - started });
      return normalizeAiOutput(parsed, {
        symbol: upper,
        companyName,
        currentPrice,
        horizon,
        snapshot,
        support20,
        resistance20,
        providerUsed: slot,
        modelUsed: GEMINI_MODEL,
        failoverTrace,
      });
    } catch (err) {
      failoverTrace.push({
        provider: 'gemini',
        slot,
        status: 'failed',
        latencyMs: Date.now() - started,
        error: err instanceof Error ? err.message.slice(0, 120) : 'Gemini request failed',
      });
    }
  }

  // 2. Failover to Groq API Keys (up to 3+)
  for (let i = 0; i < groqKeys.length; i++) {
    const started = Date.now();
    const slot = `Groq Key #${i + 1}`;
    try {
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqKeys[i]}`,
        },
        body: JSON.stringify({
          model: GROQ_MODEL,
          temperature: 0.25,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: 'You are an Indian equity research analyst. Output strictly valid JSON.' },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (!resp.ok) {
        throw new Error(`Groq HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const text = data.choices?.[0]?.message?.content || '';
      const parsed = parseJsonResponse(text);
      if (!parsed) throw new Error('Invalid JSON from Groq');
      failoverTrace.push({ provider: 'groq', slot, status: 'ok', latencyMs: Date.now() - started });
      return normalizeAiOutput(parsed, {
        symbol: upper,
        companyName,
        currentPrice,
        horizon,
        snapshot,
        support20,
        resistance20,
        providerUsed: slot,
        modelUsed: GROQ_MODEL,
        failoverTrace,
      });
    } catch (err) {
      failoverTrace.push({
        provider: 'groq',
        slot,
        status: 'failed',
        latencyMs: Date.now() - started,
        error: err instanceof Error ? err.message.slice(0, 120) : 'Groq request failed',
      });
    }
  }

  // 3. Failover to NVIDIA NIM API Keys
  for (let i = 0; i < nvidiaKeys.length; i++) {
    const started = Date.now();
    const slot = `NVIDIA Key #${i + 1}`;
    try {
      const resp = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${nvidiaKeys[i]}`,
        },
        body: JSON.stringify({
          model: NVIDIA_MODEL,
          temperature: 0.25,
          max_tokens: 1200,
          messages: [
            { role: 'system', content: 'You are an Indian equity research analyst. Output strictly valid JSON.' },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (!resp.ok) {
        throw new Error(`NVIDIA HTTP ${resp.status}`);
      }
      const data = (await resp.json()) as { choices?: Array<{ message?: { content?: string } }> };
      const text = data.choices?.[0]?.message?.content || '';
      const parsed = parseJsonResponse(text);
      if (!parsed) throw new Error('Invalid JSON from NVIDIA NIM');
      failoverTrace.push({ provider: 'nvidia', slot, status: 'ok', latencyMs: Date.now() - started });
      return normalizeAiOutput(parsed, {
        symbol: upper,
        companyName,
        currentPrice,
        horizon,
        snapshot,
        support20,
        resistance20,
        providerUsed: slot,
        modelUsed: NVIDIA_MODEL,
        failoverTrace,
      });
    } catch (err) {
      failoverTrace.push({
        provider: 'nvidia',
        slot,
        status: 'failed',
        latencyMs: Date.now() - started,
        error: err instanceof Error ? err.message.slice(0, 120) : 'NVIDIA NIM request failed',
      });
    }
  }

  // 4. Deterministic Quant Fallback if no keys or all keys failed
  failoverTrace.push({ provider: 'quant-fallback', slot: 'Quant Rule Engine', status: 'ok', latencyMs: 1 });
  return buildDeterministicFallback({
    symbol: upper,
    companyName,
    currentPrice,
    horizon,
    snap: snapshot,
    support20,
    resistance20,
    newsCount: relevantNews.length,
    corpActionsCount: corpActions.length,
    failoverTrace,
  });
}

function normalizeAiOutput(
  parsed: Record<string, unknown>,
  ctx: {
    symbol: string;
    companyName: string;
    currentPrice: number;
    horizon: string;
    snapshot: AiStockPrediction['quantitativeSnapshot'];
    support20: number;
    resistance20: number;
    providerUsed: string;
    modelUsed: string;
    failoverTrace: FailoverAttempt[];
  }
): AiStockPrediction {
  const dirRaw = String(parsed.direction || 'SIDEWAYS').toUpperCase();
  const direction: 'UP' | 'DOWN' | 'SIDEWAYS' =
    dirRaw === 'UP' || dirRaw === 'BULLISH' ? 'UP' : dirRaw === 'DOWN' || dirRaw === 'BEARISH' ? 'DOWN' : 'SIDEWAYS';
  const confidence = Math.min(95, Math.max(35, Math.round(Number(parsed.confidence) || 62)));
  const kl = (parsed.keyLevels || {}) as Record<string, unknown>;
  return {
    symbol: ctx.symbol,
    companyName: ctx.companyName,
    currentPrice: ctx.currentPrice,
    direction,
    confidence,
    horizon: ctx.horizon,
    summary: String(parsed.summary || ''),
    chartAnalysis: String(parsed.chartAnalysis || ''),
    fundamentalAnalysis: String(parsed.fundamentalAnalysis || ''),
    newsAndCatalystsAnalysis: String(parsed.newsAndCatalystsAnalysis || ''),
    bullCase: String(parsed.bullCase || ''),
    bearCase: String(parsed.bearCase || ''),
    keyLevels: {
      support: Number(kl.support) || ctx.support20,
      resistance: Number(kl.resistance) || ctx.resistance20,
      invalidation: Number(kl.invalidation) || Number((ctx.support20 * 0.985).toFixed(2)),
    },
    riskFactors: Array.isArray(parsed.riskFactors) ? parsed.riskFactors.map(String) : [],
    quantitativeSnapshot: ctx.snapshot,
    providerUsed: ctx.providerUsed,
    modelUsed: ctx.modelUsed,
    failoverTrace: ctx.failoverTrace,
    generatedAt: new Date().toISOString(),
    disclaimer:
      'Probabilistic educational & research analysis only. Not SEBI-registered investment advice; markets involve risk.',
  };
}

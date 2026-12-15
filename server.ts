import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { z } from 'zod';
import { getAiKeyStatus, runAiStockResearch } from './server/aiResearchEngine.ts';
import {
  authenticateUser,
  changeUserPassword,
  createDefaultWorkspace,
  deleteUserApiKey,
  getUserByEmail,
  initAuthPersistence,
  listUserApiKeys,
  registerUser,
  resolveUserRole,
  saveUserApiKey,
  updateUserWorkspace,
  type UserWorkspaceState,
  verifyToken,
} from './server/authStore.ts';
import {
  addOrUpdateMcpConnector,
  getCandlesResponse,
  getCompanyBySymbol,
  getCorporateActionsCalendar,
  getIpoAndSmeFeed,
  getLiveMcpSnapshot,
  getMarketOverview,
  getOptionChainResponse,
  getProviderStatuses,
  getStockDetailResponse,
  invokeMcpTool,
  listMcpConnectors,
  removeMcpConnector,
  resolveMarketSearch,
  restoreDefaultNseConnectors,
} from './server/marketAdapters.ts';
import { calculateIndianOrderCharges, type TradeSegment } from './src/lib/quant/charges.ts';
import type { Timeframe } from './src/types/market.ts';

function parseCliArg(flag: string): string | undefined {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  const prefix = `${flag}=`;
  const matched = process.argv.find((arg) => arg.startsWith(prefix));
  return matched ? matched.slice(prefix.length) : undefined;
}

const PORT = Number(parseCliArg('--port')) || Number(process.env.PORT) || 3000;
const HOST = parseCliArg('--host') || '0.0.0.0';
const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', port: PORT, timestamp: new Date().toISOString() });
});

// Sliding-window API rate limiter (protects auth, MCP tool proxy, and market endpoints)
const rateLimitBuckets = new Map<string, number[]>();

function createRateLimiter(bucketName: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = (req.ip || req.socket.remoteAddress || 'unknown').toString();
    const key = `${bucketName}:${ip}`;
    const now = Date.now();
    const recent = (rateLimitBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      res.setHeader('Retry-After', String(Math.ceil(windowMs / 1000)));
      res.status(429).json({
        error: `Rate limit exceeded for ${bucketName}. Please retry shortly.`,
      });
      return;
    }
    recent.push(now);
    rateLimitBuckets.set(key, recent);
    next();
  };
}

app.use('/api/auth', createRateLimiter('auth', 30, 60 * 1000));
app.use('/api/mcp', createRateLimiter('mcp', 60, 60 * 1000));
app.use('/api/ai', createRateLimiter('ai', 30, 60 * 1000));
app.use('/api/market', createRateLimiter('market', 120, 60 * 1000));

interface AuthRequest extends Request {
  authUser?: { uid: string; email: string; role: 'admin' | 'user' };
}

const AUTH_COOKIE_NAME = 'sms_auth_token';

function extractTokenFromRequest(req: Request): string {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    for (const part of cookieHeader.split(';')) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k === AUTH_COOKIE_NAME && v) {
        return decodeURIComponent(v);
      }
    }
  }
  return '';
}

function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = extractTokenFromRequest(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const decoded = verifyToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Invalid or expired session token.' });
    return;
  }
  req.authUser = decoded;
  next();
}

// ==================== MARKET DATA ROUTES ====================

app.get('/api/market/overview', async (_req, res) => {
  try {
    const overview = await getMarketOverview();
    res.json(overview);
  } catch (err) {
    console.error('Market overview error:', err);
    res.status(500).json({ error: 'Failed to load market overview.' });
  }
});

app.get('/api/market/providers', async (_req, res) => {
  try {
    const providers = await getProviderStatuses();
    res.json({ providers });
  } catch (err) {
    console.error('Provider status error:', err);
    res.status(500).json({ error: 'Failed to check market providers.' });
  }
});

app.get('/api/market/mcp-live', async (req, res) => {
  try {
    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const snapshot = await getLiveMcpSnapshot(refresh);
    res.json(snapshot);
  } catch (err) {
    console.error('Live MCP snapshot error:', err);
    res.status(500).json({ error: 'Failed to load live NSE MCP snapshot.' });
  }
});

app.get('/api/market/ipo', async (req, res) => {
  try {
    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const feed = await getIpoAndSmeFeed(refresh);
    res.json(feed);
  } catch (err) {
    console.error('IPO/SME feed error:', err);
    res.status(500).json({ error: 'Failed to load NSE SME & Call Auction feed.' });
  }
});

app.get('/api/market/search', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 64) : '';
  res.json(await resolveMarketSearch(q));
});

app.get('/api/market/stock/:symbol', async (req, res) => {
  const company = getCompanyBySymbol(req.params.symbol);
  if (!company) {
    const resolution = await resolveMarketSearch(req.params.symbol);
    res.status(404).json({
      error: `Stock "${req.params.symbol}" not found in verified NSE/BSE registry.`,
      resolution,
    });
    return;
  }
  res.json(company);
});

app.get('/api/market/stock-detail/:symbol', async (req, res) => {
  try {
    const detail = await getStockDetailResponse(req.params.symbol);
    if (!detail) {
      const resolution = await resolveMarketSearch(req.params.symbol);
      res.status(404).json({
        error: `No verified NSE equity found for "${req.params.symbol}". Stock Market Studio does not fabricate unlisted company data.`,
        resolution,
      });
      return;
    }
    res.json(detail);
  } catch (err) {
    console.error('Stock detail error:', err);
    res.status(500).json({ error: 'Failed to load live NSE stock detail.' });
  }
});

app.get('/api/market/corporate-actions', async (req, res) => {
  try {
    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const data = await getCorporateActionsCalendar(refresh);
    res.json(data);
  } catch (err) {
    console.error('Corporate actions calendar error:', err);
    res.status(500).json({ error: 'Failed to load NSE corporate actions calendar.' });
  }
});

app.get('/api/market/candles/:symbol', async (req, res) => {
  try {
    const validTfs: Timeframe[] = ['5m', '15m', '1H', '1D', '1W'];
    const rawTf = typeof req.query.timeframe === 'string' ? (req.query.timeframe as Timeframe) : '1D';
    const tf = validTfs.includes(rawTf) ? rawTf : '1D';
    const count = Number(req.query.count) || 240;
    const data = await getCandlesResponse(req.params.symbol, tf, count);
    res.json(data);
  } catch (err) {
    console.error('Candles error:', err);
    res.status(500).json({ error: 'Failed to load candle data.' });
  }
});

app.get('/api/market/option-chain/:symbol', async (req, res) => {
  try {
    const expiryDays = Math.min(90, Math.max(1, Number(req.query.expiryDays) || 7));
    const baseIv = Math.min(0.8, Math.max(0.05, Number(req.query.iv) || 0.145));
    const chain = await getOptionChainResponse(req.params.symbol, expiryDays, baseIv);
    res.json(chain);
  } catch (err) {
    console.error('Option chain error:', err);
    res.status(500).json({ error: 'Failed to load option chain.' });
  }
});

// ==================== OFFICIAL NSE MCP CONNECTOR ROUTES ====================

const mcpConnectorSchema = z.object({
  name: z.string().trim().min(2).max(48),
  url: z.string().trim().url().max(256),
});

const mcpToolCallSchema = z.object({
  connectorName: z.string().trim().min(2).max(48),
  toolName: z.string().trim().min(2).max(80),
  arguments: z.record(z.string().max(64), z.unknown()).optional(),
});

app.get('/api/mcp/connectors', async (req, res) => {
  try {
    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const connectors = await listMcpConnectors(refresh);
    res.json({ connectors });
  } catch (err) {
    console.error('MCP connectors error:', err);
    res.status(500).json({ error: 'Failed to load NSE MCP connectors.' });
  }
});

app.post('/api/mcp/connectors', async (req, res) => {
  const parsed = mcpConnectorSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid connector name and official NSE HTTPS URL.' });
    return;
  }
  const result = await addOrUpdateMcpConnector(parsed.data.name, parsed.data.url);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  const connectors = await listMcpConnectors(false);
  res.status(201).json({ connector: result.connector, connectors });
});

app.post('/api/mcp/connectors/restore', async (_req, res) => {
  const connectors = await restoreDefaultNseConnectors();
  res.json({ connectors });
});

app.delete('/api/mcp/connectors/:name', async (req, res) => {
  const removed = removeMcpConnector(req.params.name);
  if (!removed.ok) {
    res.status(404).json({ error: removed.error });
    return;
  }
  const connectors = await listMcpConnectors(false);
  res.json({ connectors });
});

app.post('/api/mcp/tools/call', async (req, res) => {
  const parsed = mcpToolCallSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid MCP tool request parameters.' });
    return;
  }
  const result = await invokeMcpTool(
    parsed.data.connectorName,
    parsed.data.toolName,
    parsed.data.arguments ?? {}
  );
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }
  res.json(result);
});

// ==================== AI MULTI-FACTOR RESEARCH & PREDICTION ROUTES ====================

const aiAnalyzeSchema = z.object({
  symbol: z.string().trim().min(1).max(32),
  horizon: z.string().trim().max(64).optional(),
  customGeminiKeys: z.array(z.string().trim().max(256)).max(3).optional(),
  customGroqKeys: z.array(z.string().trim().max(256)).max(3).optional(),
});

function isAdminEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const configured = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (configured.includes(normalized)) return true;
  return normalized.startsWith('admin@');
}

app.get('/api/ai/status', (req: AuthRequest, res) => {
  const token = extractTokenFromRequest(req);
  const decoded = token ? verifyToken(token) : null;
  if (!decoded) {
    res.json({ authenticated: false, ...getAiKeyStatus('user') });
    return;
  }
  const role = resolveUserRole(decoded.email);
  res.json({ authenticated: true, ...getAiKeyStatus(role) });
});

app.post('/api/ai/analyze', requireAuth, async (req: AuthRequest, res) => {
  const parsed = aiAnalyzeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid NSE stock symbol.' });
    return;
  }
  const role = resolveUserRole(req.authUser!.email);
  try {
    const prediction = await runAiStockResearch({
      symbol: parsed.data.symbol,
      horizon: parsed.data.horizon,
      role,
      userEmail: req.authUser!.email,
      customGeminiKeys: role === 'admin' ? parsed.data.customGeminiKeys : undefined,
      customGroqKeys: role === 'admin' ? parsed.data.customGroqKeys : undefined,
    });
    res.json(prediction);
  } catch (err) {
    console.error('AI research error:', err);
    res.status(500).json({ error: 'Failed to generate AI stock research prediction.' });
  }
});

const userApiKeySchema = z.object({
  provider: z.enum(['groq', 'gemini', 'nvidia']),
  apiKey: z.string().trim().min(8).max(256),
  label: z.string().trim().max(48).optional(),
});

app.get('/api/user/api-keys', requireAuth, (req: AuthRequest, res) => {
  res.json({ keys: listUserApiKeys(req.authUser!.email) });
});

app.post('/api/user/api-keys', requireAuth, (req: AuthRequest, res) => {
  const parsed = userApiKeySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid provider and API key.' });
    return;
  }
  const saved = saveUserApiKey(
    req.authUser!.email,
    parsed.data.provider,
    parsed.data.apiKey,
    parsed.data.label
  );
  if (!saved) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }
  res.status(201).json({ key: saved, keys: listUserApiKeys(req.authUser!.email) });
});

app.delete('/api/user/api-keys/:id', requireAuth, (req: AuthRequest, res) => {
  const deleted = deleteUserApiKey(req.authUser!.email, req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'API key not found.' });
    return;
  }
  res.json({ keys: listUserApiKeys(req.authUser!.email) });
});

// ==================== AUTH & PERSISTENT WORKSPACE ROUTES ====================

const registerSchema = z.object({
  email: z.string().email().max(120),
  password: z.string().min(6).max(100),
  name: z.string().min(2).max(80),
});

const loginSchema = z.object({
  email: z.string().email().max(120),
  password: z.string().min(1).max(100),
});

app.post('/api/auth/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid name, email, and password (min 6 characters).' });
    return;
  }
  try {
    const { user, token } = registerUser(parsed.data.email, parsed.data.password, parsed.data.name);
    setAuthCookie(res, token);
    res.status(201).json({
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role || resolveUserRole(user.email) },
      workspace: user.workspace,
    });
  } catch (err) {
    res.status(409).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email and password.' });
    return;
  }
  const result = authenticateUser(parsed.data.email, parsed.data.password);
  if (!result) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }
  setAuthCookie(res, result.token);
  res.json({
    token: result.token,
    user: {
      id: result.user.id,
      email: result.user.email,
      name: result.user.name,
      role: result.user.role || resolveUserRole(result.user.email),
    },
    workspace: result.user.workspace,
  });
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  const user = getUserByEmail(req.authUser!.email);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role || resolveUserRole(user.email) },
    workspace: user.workspace,
  });
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(100),
  newPassword: z.string().min(6).max(100),
});

app.post('/api/auth/change-password', requireAuth, (req: AuthRequest, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    return;
  }
  const outcome = changeUserPassword(
    req.authUser!.email,
    parsed.data.currentPassword,
    parsed.data.newPassword
  );
  if (!outcome.ok) {
    res.status(400).json({ error: outcome.error });
    return;
  }
  res.json({ ok: true, message: 'Password updated successfully.' });
});

const workspacePatchSchema = z.object({
  completedSteps: z.record(z.string().max(120), z.boolean()).optional(),
  quizScores: z
    .record(
      z.string().max(120),
      z.object({
        score: z.number().int().min(0).max(100),
        total: z.number().int().min(1).max(100),
        passed: z.boolean(),
      })
    )
    .optional(),
  lessonNotes: z.record(z.string().max(120), z.string().max(4000)).optional(),
  watchlist: z.array(z.string().min(1).max(32)).max(50).optional(),
  priceAlerts: z
    .array(
      z.object({
        id: z.string().max(64),
        symbol: z.string().min(1).max(32),
        condition: z.enum(['ABOVE', 'BELOW']),
        targetPrice: z.number().positive().finite(),
        note: z.string().max(240).optional(),
        active: z.boolean(),
        createdAt: z.string().max(64),
      })
    )
    .max(100)
    .optional(),
  streakDays: z.number().int().min(0).max(10000).optional(),
  lastStudyDate: z.string().max(32).optional(),
  journal: z
    .array(
      z.object({
        id: z.string().max(64),
        symbol: z.string().min(1).max(32),
        setup: z.string().max(120),
        side: z.enum(['BUY', 'SELL']),
        pnl: z.number().finite(),
        emotion: z.enum(['Disciplined', 'FOMO', 'Revenge', 'Hesitant', 'Confident']),
        lessonLearned: z.string().max(1000),
        createdAt: z.string().max(64),
      })
    )
    .max(500)
    .optional(),
  contestScores: z
    .record(
      z.string().max(120),
      z.object({
        score: z.number().int().min(0).max(100),
        total: z.number().int().min(1).max(100),
        completedAt: z.string().max(64),
      })
    )
    .optional(),
  flashcardSrs: z
    .record(
      z.string().max(120),
      z.object({
        cardId: z.string().max(120),
        box: z.number().int().min(1).max(5),
        nextReviewAt: z.string().max(64),
        correctCount: z.number().int().min(0),
        incorrectCount: z.number().int().min(0),
      })
    )
    .optional(),
  bookmarkedLessons: z.array(z.string().max(120)).max(200).optional(),
  completedAssignments: z.record(z.string().max(120), z.boolean()).optional(),
  unlockedLessons: z.record(z.string().max(120), z.boolean()).optional(),
  lastOpenedLessonId: z.string().max(120).optional(),
});

app.put('/api/user/workspace', requireAuth, (req: AuthRequest, res) => {
  const parsed = workspacePatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid workspace payload.' });
    return;
  }
  const existing = getUserByEmail(req.authUser!.email);
  if (!existing) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const data = parsed.data;
  const merged: UserWorkspaceState = {
    ...existing.workspace,
    ...(data.completedSteps !== undefined ? { completedSteps: data.completedSteps } : {}),
    ...(data.quizScores !== undefined ? { quizScores: data.quizScores } : {}),
    ...(data.lessonNotes !== undefined ? { lessonNotes: data.lessonNotes } : {}),
    ...(data.watchlist !== undefined ? { watchlist: data.watchlist } : {}),
    ...(data.priceAlerts !== undefined ? { priceAlerts: data.priceAlerts } : {}),
    ...(data.streakDays !== undefined ? { streakDays: data.streakDays } : {}),
    ...(data.lastStudyDate !== undefined ? { lastStudyDate: data.lastStudyDate } : {}),
    ...(data.journal !== undefined ? { journal: data.journal } : {}),
    ...(data.contestScores !== undefined ? { contestScores: data.contestScores } : {}),
    ...(data.flashcardSrs !== undefined ? { flashcardSrs: data.flashcardSrs } : {}),
    ...(data.bookmarkedLessons !== undefined ? { bookmarkedLessons: data.bookmarkedLessons } : {}),
    ...(data.completedAssignments !== undefined ? { completedAssignments: data.completedAssignments } : {}),
    ...(data.unlockedLessons !== undefined ? { unlockedLessons: data.unlockedLessons } : {}),
    ...(data.lastOpenedLessonId !== undefined ? { lastOpenedLessonId: data.lastOpenedLessonId } : {}),
  };
  const updated = updateUserWorkspace(req.authUser!.email, merged);
  res.json({ workspace: updated });
});

const orderSchema = z.object({
  symbol: z.string().min(1).max(32),
  mode: z.enum(['investment', 'intraday', 'swing', 'options', 'futures']),
  side: z.enum(['BUY', 'SELL']),
  orderType: z.enum(['MARKET', 'LIMIT', 'SL']),
  quantity: z.number().int().positive().max(100000),
  price: z.number().positive(),
  stopLoss: z.number().positive().optional(),
  target: z.number().positive().optional(),
});

app.post('/api/trading/order', requireAuth, (req: AuthRequest, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid simulated order parameters.' });
    return;
  }
  const user = getUserByEmail(req.authUser!.email);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  const { symbol, mode, side, orderType, quantity, price, stopLoss, target } = parsed.data;
  const segment: TradeSegment =
    mode === 'investment' || mode === 'swing'
      ? 'equity_delivery'
      : mode === 'intraday'
      ? 'equity_intraday'
      : mode === 'futures'
      ? 'futures'
      : 'options';

  const charges = calculateIndianOrderCharges(segment, side, price, quantity);
  const ws = structuredClone(user.workspace);

  if (side === 'BUY') {
    if (charges.netCashImpact > ws.virtualBalance) {
      res.status(400).json({ error: 'Insufficient virtual balance for this simulated order.' });
      return;
    }
    ws.virtualBalance = Number((ws.virtualBalance - charges.netCashImpact).toFixed(2));
    const existingHolding = ws.holdings.find((h) => h.symbol === symbol && h.mode === mode);
    if (existingHolding) {
      const totalCost = existingHolding.avgPrice * existingHolding.quantity + charges.executionPrice * quantity;
      existingHolding.quantity += quantity;
      existingHolding.avgPrice = Number((totalCost / existingHolding.quantity).toFixed(2));
      if (stopLoss) existingHolding.stopLoss = stopLoss;
      if (target) existingHolding.target = target;
    } else {
      ws.holdings.push({
        symbol,
        mode,
        quantity,
        avgPrice: charges.executionPrice,
        stopLoss,
        target,
        openedAt: new Date().toISOString(),
      });
    }
    ws.orders.unshift({
      id: `SIM-${Date.now()}`,
      symbol,
      mode,
      side,
      orderType,
      quantity,
      price,
      executionPrice: charges.executionPrice,
      stopLoss,
      target,
      charges,
      status: 'EXECUTED',
      timestamp: new Date().toISOString(),
    });
  } else {
    const idx = ws.holdings.findIndex((h) => h.symbol === symbol && h.mode === mode);
    if (idx === -1 || ws.holdings[idx].quantity < quantity) {
      res.status(400).json({ error: `Insufficient simulated quantity in ${symbol} to sell.` });
      return;
    }
    const holding = ws.holdings[idx];
    const realizedPnl = Number(((charges.executionPrice - holding.avgPrice) * quantity - charges.totalCharges).toFixed(2));
    ws.virtualBalance = Number((ws.virtualBalance + charges.netCashImpact).toFixed(2));
    ws.realizedPnl = Number((ws.realizedPnl + realizedPnl).toFixed(2));
    holding.quantity -= quantity;
    if (holding.quantity <= 0) {
      ws.holdings.splice(idx, 1);
    }
    ws.orders.unshift({
      id: `SIM-${Date.now()}`,
      symbol,
      mode,
      side,
      orderType,
      quantity,
      price,
      executionPrice: charges.executionPrice,
      charges,
      status: 'EXECUTED',
      realizedPnl,
      timestamp: new Date().toISOString(),
    });
  }

  updateUserWorkspace(req.authUser!.email, ws);
  res.json({ workspace: ws });
});

app.post('/api/trading/reset', requireAuth, (req: AuthRequest, res) => {
  const user = getUserByEmail(req.authUser!.email);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  const fresh = createDefaultWorkspace();
  const ws: UserWorkspaceState = {
    ...user.workspace,
    virtualBalance: fresh.virtualBalance,
    startingBalance: fresh.startingBalance,
    realizedPnl: 0,
    holdings: [],
    orders: [],
  };
  updateUserWorkspace(req.authUser!.email, ws);
  res.json({ workspace: ws });
});

// ==================== VITE / STATIC SERVER ====================

let initPromise: Promise<unknown> | null = null;
export function ensureInitialized() {
  if (!initPromise) {
    initPromise = initAuthPersistence()
      .then((dbStatus) => {
        console.log(`Auth & Workspace persistence: ${dbStatus.backend} (${dbStatus.usersLoaded} users loaded)`);
        return dbStatus;
      })
      .catch((err) => {
        console.error('Auth persistence init warning:', err);
        return { backend: 'local-file', usersLoaded: 0 };
      });
  }
  return initPromise;
}

async function startServer() {
  await ensureInitialized();
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const httpServer = app.listen(PORT, HOST, () => {
    console.log(`Stock Market Studio running on http://${HOST}:${PORT}`);
  });
  httpServer.on('error', (err) => {
    console.error('Failed to bind Stock Market Studio server:', err);
    process.exit(1);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Fatal server startup error:', err);
    process.exit(1);
  });
}

export default app;

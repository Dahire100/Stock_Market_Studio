import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INDIAN_COMPANIES, MARKET_INDICES, MARKET_NEWS_FEED } from '../data/indianStocks.ts';
import { calculateIndianOrderCharges, TradeSegment } from '../lib/quant/charges.ts';
import { CompanyProfile, DataProviderStatus, MarketIndex, MarketNewsItem } from '../types/market.ts';

export type NavSectionId =
  | 'dashboard'
  | 'seekho'
  | 'practice'
  | 'research'
  | 'ai-research'
  | 'technical'
  | 'design-lab'
  | 'options-lab'
  | 'backtesting'
  | 'live-market'
  | 'ipo'
  | 'screener'
  | 'tools'
  | 'contests'
  | 'cheatsheets'
  | 'flashcards'
  | 'profile';

export interface VirtualOrder {
  id: string;
  symbol: string;
  mode: 'investment' | 'intraday' | 'swing' | 'options' | 'futures';
  side: 'BUY' | 'SELL';
  orderType: 'MARKET' | 'LIMIT' | 'SL';
  quantity: number;
  price: number;
  executionPrice: number;
  stopLoss?: number;
  target?: number;
  charges: {
    brokerage: number;
    stt: number;
    exchangeTxnCharge: number;
    sebiCharge: number;
    stampDuty: number;
    gst: number;
    slippageCost: number;
    totalCharges: number;
  };
  status: 'EXECUTED' | 'CANCELLED';
  realizedPnl?: number;
  timestamp: string;
}

export interface VirtualHolding {
  symbol: string;
  mode: 'investment' | 'intraday' | 'swing' | 'options' | 'futures';
  quantity: number;
  avgPrice: number;
  stopLoss?: number;
  target?: number;
  openedAt: string;
}

export interface TradingJournalEntry {
  id: string;
  symbol: string;
  setup: string;
  side: 'BUY' | 'SELL';
  pnl: number;
  emotion: 'Disciplined' | 'FOMO' | 'Revenge' | 'Hesitant' | 'Confident';
  lessonLearned: string;
  createdAt: string;
}

export interface FlashcardSrsRecord {
  cardId: string;
  box: number;
  nextReviewAt: string;
  correctCount: number;
  incorrectCount: number;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  condition: 'ABOVE' | 'BELOW';
  targetPrice: number;
  note?: string;
  active: boolean;
  createdAt: string;
}

export interface WorkspaceState {
  completedSteps: Record<string, boolean>;
  quizScores: Record<string, { score: number; total: number; passed: boolean }>;
  lessonNotes: Record<string, string>;
  bookmarkedLessons: string[];
  completedAssignments: Record<string, boolean>;
  unlockedLessons: Record<string, boolean>;
  lastOpenedLessonId?: string;
  watchlist: string[];
  priceAlerts: PriceAlert[];
  streakDays: number;
  lastStudyDate: string;
  virtualBalance: number;
  startingBalance: number;
  realizedPnl: number;
  holdings: VirtualHolding[];
  orders: VirtualOrder[];
  journal: TradingJournalEntry[];
  contestScores: Record<string, { score: number; total: number; completedAt: string }>;
  flashcardSrs: Record<string, FlashcardSrsRecord>;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

const LOCAL_WS_KEY = 'sms_workspace_v1';

const DEFAULT_WORKSPACE: WorkspaceState = {
  completedSteps: {},
  quizScores: {},
  lessonNotes: {},
  bookmarkedLessons: [],
  completedAssignments: {},
  unlockedLessons: {},
  lastOpenedLessonId: 'ch01-how-market-works',
  watchlist: ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK', 'SBIN'],
  priceAlerts: [],
  streakDays: 1,
  lastStudyDate: new Date().toISOString().slice(0, 10),
  virtualBalance: 100000,
  startingBalance: 100000,
  realizedPnl: 0,
  holdings: [],
  orders: [],
  journal: [],
  contestScores: {},
  flashcardSrs: {},
};

function loadLocalWorkspace(): WorkspaceState {
  try {
    const raw = localStorage.getItem(LOCAL_WS_KEY);
    if (!raw) return DEFAULT_WORKSPACE;
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    return {
      ...DEFAULT_WORKSPACE,
      ...parsed,
      bookmarkedLessons: Array.isArray(parsed.bookmarkedLessons) ? parsed.bookmarkedLessons : [],
      completedAssignments:
        parsed.completedAssignments && typeof parsed.completedAssignments === 'object'
          ? parsed.completedAssignments
          : {},
      unlockedLessons:
        parsed.unlockedLessons && typeof parsed.unlockedLessons === 'object'
          ? parsed.unlockedLessons
          : {},
      priceAlerts: Array.isArray(parsed.priceAlerts) ? parsed.priceAlerts : [],
      streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : 1,
      lastStudyDate: typeof parsed.lastStudyDate === 'string' ? parsed.lastStudyDate : DEFAULT_WORKSPACE.lastStudyDate,
    };
  } catch {
    return DEFAULT_WORKSPACE;
  }
}

function computeNextStreak(prev: WorkspaceState): { streakDays: number; lastStudyDate: string } {
  const today = new Date().toISOString().slice(0, 10);
  if (prev.lastStudyDate === today) {
    return { streakDays: Math.max(1, prev.streakDays || 1), lastStudyDate: today };
  }
  const yesterday = new Date(Date.now() - 86400 * 1000).toISOString().slice(0, 10);
  if (prev.lastStudyDate === yesterday) {
    return { streakDays: (prev.streakDays || 1) + 1, lastStudyDate: today };
  }
  return { streakDays: 1, lastStudyDate: today };
}

interface StudioContextValue {
  activeSection: NavSectionId;
  setActiveSection: (section: NavSectionId) => void;
  selectedSymbol: string;
  setSelectedSymbol: (symbol: string) => void;
  openStockIn: (symbol: string, section: 'research' | 'ai-research' | 'technical' | 'design-lab' | 'practice' | 'options-lab') => void;
  activeLessonId: string;
  setActiveLessonId: (lessonId: string) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  // Market data from server adapters
  indices: MarketIndex[];
  stocks: CompanyProfile[];
  news: MarketNewsItem[];
  providers: DataProviderStatus[];
  marketLoading: boolean;
  refreshMarket: () => Promise<void>;
  // Auth (Bearer token kept strictly in JS memory, never localStorage)
  user: AuthUser | null;
  authToken: string | null;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  // Workspace state & actions
  workspace: WorkspaceState;
  markStepComplete: (lessonId: string, stepIndex: number) => void;
  saveQuizScore: (lessonId: string, score: number, total: number) => void;
  saveLessonNote: (lessonId: string, note: string) => void;
  toggleBookmarkLesson: (lessonId: string) => void;
  toggleAssignmentComplete: (lessonId: string) => void;
  unlockLesson: (lessonId: string) => void;
  toggleWatchlist: (symbol: string) => void;
  addPriceAlert: (alert: { symbol: string; condition: 'ABOVE' | 'BELOW'; targetPrice: number; note?: string }) => void;
  removePriceAlert: (id: string) => void;
  togglePriceAlert: (id: string) => void;
  placeSimulatedOrder: (order: {
    symbol: string;
    mode: 'investment' | 'intraday' | 'swing' | 'options' | 'futures';
    side: 'BUY' | 'SELL';
    orderType: 'MARKET' | 'LIMIT' | 'SL';
    quantity: number;
    price: number;
    stopLoss?: number;
    target?: number;
  }) => Promise<{ ok: boolean; error?: string }>;
  resetVirtualPortfolio: () => Promise<void>;
  addJournalEntry: (entry: Omit<TradingJournalEntry, 'id' | 'createdAt'>) => void;
  saveContestScore: (contestId: string, score: number, total: number) => void;
  recordFlashcardReview: (cardId: string, known: boolean) => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export function StudioProvider({ children }: { children: React.ReactNode }) {
  const [activeSection, setActiveSection] = useState<NavSectionId>('dashboard');
  const [selectedSymbol, setSelectedSymbol] = useState<string>('RELIANCE');
  const [activeLessonId, setActiveLessonIdState] = useState<string>(() => {
    const ws = loadLocalWorkspace();
    return ws.lastOpenedLessonId || 'ch06-candlestick-mastery';
  });
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('sms_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [indices, setIndices] = useState<MarketIndex[]>(MARKET_INDICES);
  const [stocks, setStocks] = useState<CompanyProfile[]>(INDIAN_COMPANIES);
  const [news, setNews] = useState<MarketNewsItem[]>(MARKET_NEWS_FEED);
  const [providers, setProviders] = useState<DataProviderStatus[]>([]);
  const [marketLoading, setMarketLoading] = useState<boolean>(true);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null); // Memory only!
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [workspace, setWorkspace] = useState<WorkspaceState>(loadLocalWorkspace);

  // Sync theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('sms_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const refreshMarket = useCallback(async () => {
    setMarketLoading(true);
    try {
      const res = await fetch('/api/market/overview');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.indices)) setIndices(data.indices);
        if (Array.isArray(data.stocks)) setStocks(data.stocks);
        if (Array.isArray(data.news)) setNews(data.news);
        if (Array.isArray(data.providers)) setProviders(data.providers);
      }
    } catch {
      // Fall back silently to bundled reference dataset
    } finally {
      setMarketLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMarket();
  }, [refreshMarket]);

  // Persist workspace to localStorage AND sync to server if authenticated
  const persistWorkspace = useCallback(
    (updater: (prev: WorkspaceState) => WorkspaceState) => {
      setWorkspace((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(LOCAL_WS_KEY, JSON.stringify(next));
        } catch {
          // ignore quota error
        }
        if (authToken) {
          fetch('/api/user/workspace', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify(next),
          }).catch(() => {});
        }
        return next;
      });
    },
    [authToken]
  );

  // Restore authenticated session from HttpOnly JWT cookie on mount
  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          if (data.workspace) {
            setWorkspace({ ...DEFAULT_WORKSPACE, ...data.workspace });
          }
        }
      })
      .catch(() => {});
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error || 'Login failed.' };
      setAuthToken(data.token);
      setUser(data.user);
      if (data.workspace) {
        const mergedWs: WorkspaceState = {
          ...DEFAULT_WORKSPACE,
          ...data.workspace,
          bookmarkedLessons: Array.isArray(data.workspace.bookmarkedLessons) ? data.workspace.bookmarkedLessons : [],
          completedAssignments:
            data.workspace.completedAssignments && typeof data.workspace.completedAssignments === 'object'
              ? data.workspace.completedAssignments
              : {},
          unlockedLessons:
            data.workspace.unlockedLessons && typeof data.workspace.unlockedLessons === 'object'
              ? data.workspace.unlockedLessons
              : {},
          priceAlerts: Array.isArray(data.workspace.priceAlerts) ? data.workspace.priceAlerts : [],
        };
        setWorkspace(mergedWs);
        if (mergedWs.lastOpenedLessonId) setActiveLessonIdState(mergedWs.lastOpenedLessonId);
        try {
          localStorage.setItem(LOCAL_WS_KEY, JSON.stringify(mergedWs));
        } catch {}
      }
      setAuthModalOpen(false);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while signing in.' };
    }
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error || 'Registration failed.' };
      setAuthToken(data.token);
      setUser(data.user);
      if (data.workspace) {
        const mergedWs: WorkspaceState = {
          ...DEFAULT_WORKSPACE,
          ...data.workspace,
          bookmarkedLessons: Array.isArray(data.workspace.bookmarkedLessons) ? data.workspace.bookmarkedLessons : [],
          completedAssignments:
            data.workspace.completedAssignments && typeof data.workspace.completedAssignments === 'object'
              ? data.workspace.completedAssignments
              : {},
          unlockedLessons:
            data.workspace.unlockedLessons && typeof data.workspace.unlockedLessons === 'object'
              ? data.workspace.unlockedLessons
              : {},
          priceAlerts: Array.isArray(data.workspace.priceAlerts) ? data.workspace.priceAlerts : [],
        };
        setWorkspace(mergedWs);
        try {
          localStorage.setItem(LOCAL_WS_KEY, JSON.stringify(mergedWs));
        } catch {}
      }
      setAuthModalOpen(false);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while creating account.' };
    }
  }, []);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      try {
        const res = await fetch('/api/auth/change-password', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          },
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        const data = await res.json();
        if (!res.ok) return { ok: false, error: data.error || 'Failed to update password.' };
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while updating password.' };
      }
    },
    [authToken]
  );

  const logout = useCallback(() => {
    void fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    setAuthToken(null);
    setUser(null);
  }, []);

  const openStockIn = useCallback(
    (symbol: string, section: 'research' | 'ai-research' | 'technical' | 'design-lab' | 'practice' | 'options-lab') => {
      setSelectedSymbol(symbol.toUpperCase());
      setActiveSection(section);
    },
    []
  );

  const markStepComplete = useCallback(
    (lessonId: string, stepIndex: number) => {
      persistWorkspace((prev) => ({
        ...prev,
        ...computeNextStreak(prev),
        completedSteps: { ...prev.completedSteps, [`${lessonId}:${stepIndex}`]: true },
      }));
    },
    [persistWorkspace]
  );

  const saveQuizScore = useCallback(
    (lessonId: string, score: number, total: number) => {
      persistWorkspace((prev) => ({
        ...prev,
        ...computeNextStreak(prev),
        quizScores: {
          ...prev.quizScores,
          [lessonId]: { score, total, passed: score / Math.max(1, total) >= 0.5 },
        },
      }));
    },
    [persistWorkspace]
  );

  const setActiveLessonId = useCallback(
    (lessonId: string) => {
      setActiveLessonIdState(lessonId);
      persistWorkspace((prev) =>
        prev.lastOpenedLessonId === lessonId ? prev : { ...prev, lastOpenedLessonId: lessonId }
      );
    },
    [persistWorkspace]
  );

  const saveLessonNote = useCallback(
    (lessonId: string, note: string) => {
      persistWorkspace((prev) => ({
        ...prev,
        lessonNotes: { ...prev.lessonNotes, [lessonId]: note },
      }));
    },
    [persistWorkspace]
  );

  const toggleBookmarkLesson = useCallback(
    (lessonId: string) => {
      persistWorkspace((prev) => {
        const current = prev.bookmarkedLessons ?? [];
        const exists = current.includes(lessonId);
        return {
          ...prev,
          bookmarkedLessons: exists ? current.filter((id) => id !== lessonId) : [...current, lessonId],
        };
      });
    },
    [persistWorkspace]
  );

  const toggleAssignmentComplete = useCallback(
    (lessonId: string) => {
      persistWorkspace((prev) => {
        const curr = prev.completedAssignments ?? {};
        return {
          ...prev,
          ...computeNextStreak(prev),
          completedAssignments: { ...curr, [lessonId]: !curr[lessonId] },
        };
      });
    },
    [persistWorkspace]
  );

  const unlockLesson = useCallback(
    (lessonId: string) => {
      persistWorkspace((prev) => {
        const curr = prev.unlockedLessons ?? {};
        if (curr[lessonId]) return prev;
        return {
          ...prev,
          unlockedLessons: { ...curr, [lessonId]: true },
        };
      });
    },
    [persistWorkspace]
  );

  const toggleWatchlist = useCallback(
    (symbol: string) => {
      const upper = symbol.toUpperCase();
      persistWorkspace((prev) => {
        const exists = prev.watchlist.includes(upper);
        return {
          ...prev,
          watchlist: exists ? prev.watchlist.filter((s) => s !== upper) : [...prev.watchlist, upper],
        };
      });
    },
    [persistWorkspace]
  );

  const addPriceAlert = useCallback(
    (alert: { symbol: string; condition: 'ABOVE' | 'BELOW'; targetPrice: number; note?: string }) => {
      persistWorkspace((prev) => ({
        ...prev,
        priceAlerts: [
          {
            id: `ALT-${Date.now()}`,
            symbol: alert.symbol.trim().toUpperCase(),
            condition: alert.condition,
            targetPrice: Number(alert.targetPrice.toFixed(2)),
            note: alert.note?.trim() || undefined,
            active: true,
            createdAt: new Date().toISOString(),
          },
          ...(prev.priceAlerts || []),
        ],
      }));
    },
    [persistWorkspace]
  );

  const removePriceAlert = useCallback(
    (id: string) => {
      persistWorkspace((prev) => ({
        ...prev,
        priceAlerts: (prev.priceAlerts || []).filter((a) => a.id !== id),
      }));
    },
    [persistWorkspace]
  );

  const togglePriceAlert = useCallback(
    (id: string) => {
      persistWorkspace((prev) => ({
        ...prev,
        priceAlerts: (prev.priceAlerts || []).map((a) => (a.id === id ? { ...a, active: !a.active } : a)),
      }));
    },
    [persistWorkspace]
  );

  const placeSimulatedOrder: StudioContextValue['placeSimulatedOrder'] = useCallback(
    async (order) => {
      if (authToken) {
        try {
          const res = await fetch('/api/trading/order', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify(order),
          });
          const data = await res.json();
          if (!res.ok) return { ok: false, error: data.error || 'Order rejected.' };
          setWorkspace({
            ...DEFAULT_WORKSPACE,
            ...data.workspace,
            priceAlerts: Array.isArray(data.workspace.priceAlerts) ? data.workspace.priceAlerts : [],
          });
          try {
            localStorage.setItem(LOCAL_WS_KEY, JSON.stringify(data.workspace));
          } catch {}
          return { ok: true };
        } catch {
          return { ok: false, error: 'Failed to connect to virtual trading engine.' };
        }
      }

      // Guest local execution using the exact same mathematical Indian statutory charge engine
      const segment: TradeSegment =
        order.mode === 'investment' || order.mode === 'swing'
          ? 'equity_delivery'
          : order.mode === 'intraday'
          ? 'equity_intraday'
          : order.mode === 'futures'
          ? 'futures'
          : 'options';
      const charges = calculateIndianOrderCharges(segment, order.side, order.price, order.quantity);

      let result: { ok: boolean; error?: string } = { ok: true };
      persistWorkspace((prev) => {
        const ws: WorkspaceState = {
          ...prev,
          holdings: prev.holdings.map((h) => ({ ...h })),
          orders: [...prev.orders],
        };
        if (order.side === 'BUY') {
          if (charges.netCashImpact > ws.virtualBalance) {
            result = { ok: false, error: 'Insufficient virtual cash balance for this simulated order.' };
            return prev;
          }
          ws.virtualBalance = Number((ws.virtualBalance - charges.netCashImpact).toFixed(2));
          const existing = ws.holdings.find((h) => h.symbol === order.symbol && h.mode === order.mode);
          if (existing) {
            const totalCost = existing.avgPrice * existing.quantity + charges.executionPrice * order.quantity;
            existing.quantity += order.quantity;
            existing.avgPrice = Number((totalCost / existing.quantity).toFixed(2));
            if (order.stopLoss) existing.stopLoss = order.stopLoss;
            if (order.target) existing.target = order.target;
          } else {
            ws.holdings.push({
              symbol: order.symbol,
              mode: order.mode,
              quantity: order.quantity,
              avgPrice: charges.executionPrice,
              stopLoss: order.stopLoss,
              target: order.target,
              openedAt: new Date().toISOString(),
            });
          }
          ws.orders.unshift({
            id: `SIM-${Date.now()}`,
            symbol: order.symbol,
            mode: order.mode,
            side: 'BUY',
            orderType: order.orderType,
            quantity: order.quantity,
            price: order.price,
            executionPrice: charges.executionPrice,
            stopLoss: order.stopLoss,
            target: order.target,
            charges,
            status: 'EXECUTED',
            timestamp: new Date().toISOString(),
          });
        } else {
          const idx = ws.holdings.findIndex((h) => h.symbol === order.symbol && h.mode === order.mode);
          if (idx === -1 || ws.holdings[idx].quantity < order.quantity) {
            result = { ok: false, error: `Insufficient simulated ${order.symbol} quantity in ${order.mode} mode.` };
            return prev;
          }
          const h = ws.holdings[idx];
          const realizedPnl = Number(((charges.executionPrice - h.avgPrice) * order.quantity - charges.totalCharges).toFixed(2));
          ws.virtualBalance = Number((ws.virtualBalance + charges.netCashImpact).toFixed(2));
          ws.realizedPnl = Number((ws.realizedPnl + realizedPnl).toFixed(2));
          h.quantity -= order.quantity;
          if (h.quantity <= 0) ws.holdings.splice(idx, 1);
          ws.orders.unshift({
            id: `SIM-${Date.now()}`,
            symbol: order.symbol,
            mode: order.mode,
            side: 'SELL',
            orderType: order.orderType,
            quantity: order.quantity,
            price: order.price,
            executionPrice: charges.executionPrice,
            charges,
            status: 'EXECUTED',
            realizedPnl,
            timestamp: new Date().toISOString(),
          });
        }
        return ws;
      });
      return result;
    },
    [authToken, persistWorkspace]
  );

  const resetVirtualPortfolio = useCallback(async () => {
    if (authToken) {
      const res = await fetch('/api/trading/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setWorkspace(data.workspace);
        return;
      }
    }
    persistWorkspace((prev) => ({
      ...prev,
      virtualBalance: 100000,
      startingBalance: 100000,
      realizedPnl: 0,
      holdings: [],
      orders: [],
    }));
  }, [authToken, persistWorkspace]);

  const addJournalEntry = useCallback(
    (entry: Omit<TradingJournalEntry, 'id' | 'createdAt'>) => {
      persistWorkspace((prev) => ({
        ...prev,
        journal: [
          {
            ...entry,
            id: `JRN-${Date.now()}`,
            createdAt: new Date().toISOString(),
          },
          ...prev.journal,
        ],
      }));
    },
    [persistWorkspace]
  );

  const saveContestScore = useCallback(
    (contestId: string, score: number, total: number) => {
      persistWorkspace((prev) => ({
        ...prev,
        contestScores: {
          ...prev.contestScores,
          [contestId]: { score, total, completedAt: new Date().toISOString() },
        },
      }));
    },
    [persistWorkspace]
  );

  const recordFlashcardReview = useCallback(
    (cardId: string, known: boolean) => {
      persistWorkspace((prev) => {
        const curr = prev.flashcardSrs[cardId] ?? {
          cardId,
          box: 1,
          nextReviewAt: new Date().toISOString(),
          correctCount: 0,
          incorrectCount: 0,
        };
        const nextBox = known ? Math.min(5, curr.box + 1) : 1;
        const intervalDays = [0, 1, 3, 7, 14, 30][nextBox];
        const nextDate = new Date(Date.now() + intervalDays * 86400 * 1000).toISOString();
        return {
          ...prev,
          flashcardSrs: {
            ...prev.flashcardSrs,
            [cardId]: {
              cardId,
              box: nextBox,
              nextReviewAt: nextDate,
              correctCount: curr.correctCount + (known ? 1 : 0),
              incorrectCount: curr.incorrectCount + (known ? 0 : 1),
            },
          },
        };
      });
    },
    [persistWorkspace]
  );

  const value = useMemo<StudioContextValue>(
    () => ({
      activeSection,
      setActiveSection,
      selectedSymbol,
      setSelectedSymbol,
      openStockIn,
      activeLessonId,
      setActiveLessonId,
      theme,
      toggleTheme,
      indices,
      stocks,
      news,
      providers,
      marketLoading,
      refreshMarket,
      user,
      authToken,
      authModalOpen,
      setAuthModalOpen,
      login,
      register,
      changePassword,
      logout,
      workspace,
      markStepComplete,
      saveQuizScore,
      saveLessonNote,
      toggleBookmarkLesson,
      toggleAssignmentComplete,
      unlockLesson,
      toggleWatchlist,
      addPriceAlert,
      removePriceAlert,
      togglePriceAlert,
      placeSimulatedOrder,
      resetVirtualPortfolio,
      addJournalEntry,
      saveContestScore,
      recordFlashcardReview,
    }),
    [
      activeSection,
      selectedSymbol,
      openStockIn,
      activeLessonId,
      setActiveLessonId,
      theme,
      toggleTheme,
      indices,
      stocks,
      news,
      providers,
      marketLoading,
      refreshMarket,
      user,
      authModalOpen,
      login,
      register,
      changePassword,
      logout,
      workspace,
      markStepComplete,
      saveQuizScore,
      saveLessonNote,
      toggleBookmarkLesson,
      toggleAssignmentComplete,
      unlockLesson,
      toggleWatchlist,
      addPriceAlert,
      removePriceAlert,
      togglePriceAlert,
      placeSimulatedOrder,
      resetVirtualPortfolio,
      addJournalEntry,
      saveContestScore,
      recordFlashcardReview,
    ]
  );

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
}

export function useStudio() {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}

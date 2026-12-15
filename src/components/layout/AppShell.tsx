import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  Calculator,
  CandlestickChart,
  ChevronDown,
  ChevronRight,
  FileSpreadsheet,
  Filter,
  FlaskConical,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Rocket,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { NavSectionId, useStudio } from '../../context/StudioContext.tsx';
import { cn, formatINR, formatSignedPct } from '../../lib/utils.ts';
import { SearchResolutionResult } from '../../types/market.ts';
import { MarketTicker } from './MarketTicker.tsx';

interface NavGroup {
  id: string;
  label: string;
  items: Array<{
    id: NavSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    label: 'Markets & Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'live-market', label: 'Live Market', icon: Activity },
      { id: 'ipo', label: 'IPO Center', icon: Rocket },
    ],
  },
  {
    id: 'learn',
    label: 'Seekho Academy',
    items: [
      { id: 'seekho', label: 'Seekho Academy', icon: BookOpen },
      { id: 'cheatsheets', label: 'Cheatsheets', icon: FileSpreadsheet },
      { id: 'flashcards', label: 'Flashcards', icon: Layers },
      { id: 'contests', label: 'Contests', icon: Award },
    ],
  },
  {
    id: 'analyze',
    label: 'Research & Charts',
    items: [
      { id: 'research', label: 'Research Studio', icon: Search },
      { id: 'ai-research', label: 'AI Research & Predict', icon: Sparkles },
      { id: 'technical', label: 'Technical Analysis', icon: CandlestickChart },
      { id: 'screener', label: 'Stock Screener', icon: Filter },
    ],
  },
  {
    id: 'labs',
    label: 'Simulation & Quant Labs',
    items: [
      { id: 'design-lab', label: 'Design Lab', icon: FlaskConical },
      { id: 'options-lab', label: 'Options Lab', icon: SlidersHorizontal },
      { id: 'backtesting', label: 'Backtesting Studio', icon: History },
      { id: 'practice', label: 'Practice Trading', icon: Briefcase },
      { id: 'tools', label: 'Tools & Calculators', icon: Calculator },
    ],
  },
  {
    id: 'account',
    label: 'Account',
    items: [{ id: 'profile', label: 'Profile & Progress', icon: User }],
  },
];

const SECTION_LABELS: Record<NavSectionId, string> = {
  dashboard: 'Dashboard',
  seekho: 'Seekho — Learning Academy',
  practice: 'Practice — Virtual Trading & Replay',
  research: 'Research — Live NSE Stock Detail & Fundamentals',
  'ai-research': 'AI Research & Multi-Factor Stock Prediction',
  technical: 'Technical Analysis',
  'design-lab': 'Design Lab — Strategy & Indicator Experiments',
  'options-lab': 'Options Lab',
  backtesting: 'Backtesting Studio',
  'live-market': 'Live Market — NSE & BSE',
  ipo: 'IPO Center — NSE SME, Call Auction & Analyzer',
  screener: 'Stock Screener',
  contests: 'Contests & Challenges',
  cheatsheets: 'Cheatsheets',
  flashcards: 'Flashcards (Spaced Repetition)',
  tools: 'Tools — Calculators, NSE Calendars, Glossary & Alerts',
  profile: 'Profile & Progress',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeSection,
    setActiveSection,
    openStockIn,
    theme,
    toggleTheme,
    user,
    logout,
    authModalOpen,
    setAuthModalOpen,
    login,
    register,
    workspace,
  } = useStudio();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<SearchResolutionResult | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Auth modal local form state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Global keyboard shortcut Cmd/Ctrl + K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close search dropdown on outside click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Entity-resolved global search query
  useEffect(() => {
    if (!searchOpen) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/market/search?q=${encodeURIComponent(searchQuery)}`, {
          signal: ctrl.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as SearchResolutionResult;
          setSearchResult(data);
        }
      } catch {
        // ignore abort
      }
    }, 120);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [searchQuery, searchOpen]);

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    const res =
      authMode === 'login'
        ? await login(authEmail, authPassword)
        : await register(authName, authEmail, authPassword);
    setAuthBusy(false);
    if (!res.ok) {
      setAuthError(res.error || 'Authentication failed.');
    } else {
      setAuthPassword('');
    }
  };

  const renderSidebarNav = () => (
    <div className="flex flex-col h-full bg-white dark:bg-[#0F172A] border-r border-slate-200 dark:border-slate-800">
      {/* Brand mark */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <button
          onClick={() => {
            setActiveSection('dashboard');
            setMobileOpen(false);
          }}
          className="flex items-center gap-2.5 text-left group"
        >
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <span className="font-semibold text-[15px] tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            Stock Market Studio
          </span>
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Collapsible categories */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {NAV_GROUPS.map((group) => {
          const isCollapsed = !!collapsedGroups[group.id];
          return (
            <div key={group.id}>
              <button
                onClick={() => toggleGroup(group.id)}
                className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                <span>{group.label}</span>
                {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {!isCollapsed && (
                <div className="mt-1 space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveSection(item.id);
                          setMobileOpen(false);
                        }}
                        className={cn(
                          'w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm font-medium transition-colors text-left whitespace-nowrap',
                          active
                            ? 'bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                        )}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Virtual Balance Summary Footer inside Sidebar */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1120]/60 shrink-0">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>Virtual Cash</span>
          <span>Paper Only</span>
        </div>
        <div className="mt-1 font-mono tabular-nums text-base font-semibold text-slate-900 dark:text-slate-100">
          {formatINR(workspace.virtualBalance)}
        </div>
        <button
          onClick={() => {
            setActiveSection('practice');
            setMobileOpen(false);
          }}
          className="mt-2 w-full py-1.5 px-3 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          Open Virtual Trading
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{renderSidebarNav()}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{renderSidebarNav()}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Horizontal Live NSE MCP Index Ticker */}
        <MarketTicker />

        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-14 px-4 lg:px-6 flex items-center justify-between gap-4 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate">
              {SECTION_LABELS[activeSection]}
            </div>
          </div>

          {/* Global Entity-Resolved Stock Search */}
          <div ref={searchBoxRef} className="relative flex-1 max-w-md">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search NSE ticker, BSE code, company, or index (try RELIANCE, 500325, NCB)..."
                className="w-full h-9 pl-9 pr-12 text-xs sm:text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
              />
              <span className="hidden sm:inline absolute right-3 text-[11px] font-mono text-slate-400 pointer-events-none">
                ⌘K
              </span>
            </div>

            {searchOpen && searchResult && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] shadow-xl overflow-hidden z-50">
                {searchResult.ambiguityNotice && (
                  <div className="px-3.5 py-2.5 text-xs bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 border-b border-amber-200/70 dark:border-amber-800/50">
                    {searchResult.ambiguityNotice}
                  </div>
                )}

                {searchResult.matches.length > 0 ? (
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {searchResult.matches.map((m) => (
                      <div
                        key={`${m.type}-${m.symbol}`}
                        className="px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between gap-3"
                      >
                        <button
                          onClick={() => {
                            openStockIn(m.symbol, m.type === 'stock' ? 'research' : 'technical');
                            setSearchOpen(false);
                          }}
                          className="text-left min-w-0 flex-1"
                        >
                          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                            <span className="font-mono">{m.symbol}</span>
                            <span className="text-xs font-normal text-slate-400">·</span>
                            <span className="text-xs font-normal text-slate-500 dark:text-slate-400 truncate">
                              {m.exchange}
                              {m.bseCode ? ` / BSE ${m.bseCode}` : ''}
                            </span>
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{m.name}</div>
                        </button>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-right font-mono tabular-nums text-xs">
                            {m.price > 0 ? (
                              <>
                                <div className="text-slate-900 dark:text-slate-100 font-medium">
                                  {formatINR(m.price)}
                                </div>
                                <div
                                  className={
                                    m.changePercent >= 0
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-rose-600 dark:text-rose-400'
                                  }
                                >
                                  {formatSignedPct(m.changePercent)}
                                </div>
                              </>
                            ) : (
                              <div className="text-blue-600 dark:text-blue-400 font-medium">Live Quote →</div>
                            )}
                          </div>
                          <button
                            onClick={() => {
                              openStockIn(m.symbol, 'technical');
                              setSearchOpen(false);
                            }}
                            className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
                          >
                            Chart
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="px-3.5 py-4 text-xs text-slate-500 dark:text-slate-400">
                    No direct matches found. Try searching RELIANCE, TCS, HDFCBANK, INFY, 500325, or NIFTY 50.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right controls: Theme toggle + Auth */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={toggleTheme}
              className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveSection('profile')}
                  className="hidden sm:flex items-center gap-2 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{user.name}</span>
                </button>
                <button
                  onClick={logout}
                  className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="h-9 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        {/* Main Scroll Viewport */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">{children}</main>

        {/* Educational Compliance Footer */}
        <footer className="px-4 lg:px-6 py-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            Stock Market Studio · Educational & Virtual Paper Trading Simulation Only · Not SEBI-registered investment advice · Zero real-money order execution.
          </div>
          <div className="font-mono">NSE / BSE Reference Framework · Market Risk Applies</div>
        </footer>
      </div>

      {/* Sign-In / Register Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {authMode === 'login' ? 'Sign In to Sync Progress' : 'Create Learning Account'}
              </h2>
              <button
                onClick={() => setAuthModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Sync your Seekho Academy steps, ₹1,00,000 virtual portfolio, watchlist, and trading journal on the server.
            </p>

            <form onSubmit={handleAuthSubmit} className="mt-5 space-y-3.5">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-sm"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-sm"
                />
              </div>

              {authError && (
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-10 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium transition-colors"
              >
                {authBusy ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
              {authMode === 'login' ? (
                <>
                  New to Stock Market Studio?{' '}
                  <button
                    onClick={() => {
                      setAuthMode('register');
                      setAuthError(null);
                    }}
                    className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    onClick={() => {
                      setAuthMode('login');
                      setAuthError(null);
                    }}
                    className="text-blue-600 dark:text-blue-400 font-medium hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

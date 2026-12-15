# Stock Market Studio — Interactive Indian Stock Market Learning, Research & Virtual Trading Platform

Stock Market Studio is an end-to-end educational, analytical, and paper-trading platform designed to take learners from zero market knowledge to quantitative fluency across Indian equities, technical indicators, fundamental valuation, options strategies, historical replay, and backtesting—with zero real-money execution.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Please review the confirmed choices below and two architectural notes before we begin building.

- **Confirmed Visual Identity**: Dark-first Institutional Slate theme (`#0B1120` deep slate canvas) with a full crisp Light Mode (`#F8FAFC` canvas) toggle.
- **Confirmed Milestone Scope**: Full interactive foundation across all 14 core modules (Dashboard, Seekho Academy, Virtual Trading & Replay, Research Studio, Technical Analysis, Design Lab, Options Lab, Backtesting Studio, Live Market, Stock Screener, Contests, Cheatsheets, Flashcards, and Profile & Progress).
- **Confirmed Market Data Strategy (NSE MCP)**: Server-side adapter connecting directly to official NSE Model Context Protocol endpoints (`mcp.nseindia.in/cmmkt/mcp` for near-live delayed snapshots and `mcp.nseindia.in/bhavcopy/cm/mcp` for up to 5 years of EOD historical OHLCV), backed by response caching, explicit `DELAYED` / `HISTORICAL` / `SIMULATED` data-provenance indicators with timestamps, and a verified historical Indian market dataset fallback whenever upstream NSE MCP calls are rate-limited or offline—never mislabeling simulated data as live.
- **Database Persistence Note (Neon / PostgreSQL)**: You requested Neon (hosted PostgreSQL). In this workspace environment, managed PostgreSQL is provisioned natively via **Cloud SQL for PostgreSQL** with **Drizzle ORM** and **Firebase Authentication (Google Sign-In)**—providing the same relational PostgreSQL schema, ACID virtual trading ledger, and user progress sync with zero external credential friction. Upon your approval of this plan, the Cloud SQL confirmation card will appear as our first setup step (and if you opt out, the platform gracefully falls back to browser-local persistence).
- **Runtime Architecture Note**: The workspace runs a unified **React 19 + TypeScript + Vite + Express** full-stack architecture on port 3000. Implementing quantitative engines (21 technical indicators, Black-Scholes Greeks/payoffs, Indian brokerage/statutory charge calculator, and zero-look-ahead backtester) directly in strongly typed TypeScript modules avoids unnecessary microservices while keeping calculations fast, deterministic, and unit-testable.

---

## 1. Overview & Core Concept

- **What It Does**: Combines four proven FinTech/EdTech experiences into one cohesive workspace:
  1. **Step-by-Step Interactive Academy (Seekho)** modeled after the System Design Studio learning pattern—15 structured chapters across 4 proficiency levels (Beginner to Professional), where every lesson walks through Concept, Everyday Indian Analogy, Animated Visual Diagram, Internal Math, Real-World Use, Historical Example, Pros/Cons, Common Pitfalls, Interactive Experiment, and Quiz.
  2. **Quantitative Charting & Indicator Sandboxes** (Technical Analysis, Design Lab, Backtesting Studio) powered by real mathematical formulas—zero random or hardcoded buy/sell signals.
  3. **Fundamental Research & Screening** (Research Studio & Stock Screener) with strict entity resolution (disambiguating ambiguous queries such as `NCB` rather than fabricating NSE listings), 8 company deep-dive tabs, and multi-company side-by-side comparison (e.g., Reliance vs. TCS).
  4. **Risk-Free Simulation & Derivatives Lab** (Virtual Trading with ₹1,00,000 balance, candle-by-candle Historical Market Replay hiding future bars, and an interactive NIFTY/BANK NIFTY Options Lab with Black-Scholes Greeks and multi-leg payoff curves).
- **Target Audience**: Complete beginners learning how NSE/BSE, Demat accounts, and compounding work; retail investors evaluating company fundamentals; and intermediate-to-advanced learners studying price action, intraday risk management, options Greeks, and rule-based backtesting.
- **Key Value**: Bridges passive textbook reading and risky live trading by pairing transparent, verifiable math and real Indian market mechanics (STT, GST, stamp duty, SEBI/exchange charges, lot sizes, margin risks) with interactive experimentation.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Onboarding & Dashboard**: Users land on a clean executive workspace showing NIFTY 50, SENSEX, BANK NIFTY, and INDIA VIX market cards (each stamped with source status and last-updated timestamp), their Watchlist, Top Gainers/Losers, Seekho Academy progress + recommended next lesson, and their ₹1,00,000 Virtual Account equity & recent simulated trades.
2. **Global Entity-Resolved Stock Search (`⌘K` / Top Bar)**: Typing a company name, NSE symbol, BSE scrip code, or index resolves exact matches and presents a disambiguation picker when a query is ambiguous (e.g., searching `NCB` explicitly notes no direct NSE equity listing exists and prompts selection among relevant matches or educational notes rather than inventing data).
3. **Seekho Multi-Step Lesson Flow**:
   - Collapsible 4-level curriculum sidebar (Chapters 01–15) showing completion checks.
   - Inside any lesson (e.g., *How Supertrend Works* — Steps 1 to 10), a two-zone interactive stage pairs a live animated SVG/canvas chart or diagram (60–65% width) with a guided step deck (35–40% width).
   - Learners switch between **Guided Mode** (step-by-step progressive reveal with Previous/Next and step completion) and **Explore Mode** (free parameter manipulation), control animations (`Play`, `Pause`, `Replay`, `0.5x`, `1x`, `2x`, `3x`), toggle browser **Read-Aloud** narration, expand **Deep-Dive** math drawers, save personal **Notes**, and pass a **Knowledge Check Quiz**.
4. **Design Lab & Technical Analysis**: Users select a stock and timeframe, toggle any combination of 21 mathematically computed indicators across Trend, Momentum, Volume, and Volatility categories, adjust live parameters (e.g., ATR period & multiplier on Supertrend, RSI thresholds, EMA lengths), inspect formula breakdowns and trending vs. sideways behavior, and compare stocks side by side.
5. **Options Lab**: Users pick NIFTY, BANK NIFTY, or F&O equities, inspect a live-calculated Option Chain (Calls left, Strikes center, Puts right with LTP, OI, Change in OI, Volume, IV, and Delta/Gamma/Theta/Vega), click strikes to add multi-leg Buy/Sell Call/Put legs (or load presets like Bull Call Spread, Iron Condor, Straddle), and drag **Spot Price**, **Days to Expiry**, and **Implied Volatility** sliders to watch the expiry vs. T+0 payoff curve, breakevens, max profit/loss, margin requirement, and net Greeks update instantaneously.
6. **Practice Virtual Trading & Historical Replay**: Users switch between **Investment**, **Intraday**, **Swing**, and **Options** practice modes, place Market/Limit/Stop-Loss simulated orders with a full pre-trade Indian statutory charge breakdown, log reflections in a **Trading Journal**, or launch **Historical Market Replay**—picking a stock, historical start date, and timeframe to step candle by candle while future bars remain strictly hidden.
7. **Backtesting Studio & Revision Suite**: Users assemble no-code IF/THEN entry and Stop-Loss/Target exit rules, execute a zero-look-ahead simulation with transaction costs, and inspect equity curve vs. NIFTY benchmark, CAGR, win rate, profit factor, and max drawdown. Dedicated **Contests**, **Cheatsheets**, and spaced-repetition **Flashcards** reinforce retention.

### Visual Identity & Theme

- **Aesthetic Direction**: Institutional FinTech Precision meets Editorial Clarity—inspired by TradingView's crisp chart focus, Screener.in's tabular financial density, Zerodha Varsity's calm educational prose, and System Design Studio's animated step-by-step diagrams.
- **Color Palette & Tokens (60-30-10 Discipline)**:
  - *Dark Mode (Default)*: `--background: #0B1120` (deep slate canvas, 60%), `--surface: #111827` / `--surface-elevated: #162032` (30%), `--border: #1E293B` (hairline dividers), `--foreground: #F1F5F9`, `--muted-foreground: #94A3B8`.
  - *Light Mode*: `--background: #F8FAFC` (crisp off-white canvas, 60%), `--surface: #FFFFFF` (30%), `--border: #E2E8F0`, `--foreground: #0F172A`, `--muted-foreground: #475569`.
  - *High-Intent Accent & Semantic Market Palette (10%)*: `--primary: #2563EB` / `#3B82F6` (indigo-cobalt action focal accent), Bullish/Gain `#10B981` (dark) / `#059669` (light), Bearish/Loss `#EF4444` (dark) / `#DC2626` (light), Caution/Delayed `#F59E0B` (dark) / `#D97706` (light). Every semantic color is paired with directional icons or explicit text (`+1.42%`, `BULLISH`, `DELAYED`) so state is never conveyed by hue alone.
- **Typography & Hierarchy (2+1 Rule)**:
  - *Display & Navigation*: `Plus Jakarta Sans` (SemiBold 600 / Bold 700, `text-wrap: balance` on headings).
  - *Body & Lesson Prose*: `DM Sans` (Regular 400 / Medium 500, 15px–16px at 1.65 line-height, 65–72ch comfortable reading measure).
  - *Financial Data, Formulas & Tickers*: `JetBrains Mono` with `font-variant-numeric: tabular-nums` enforced across all prices, percentages, option chains, order books, and ratios.
- **Component Styling & Restraint**:
  - Built with Tailwind CSS v4 (`@custom-variant dark (&:where(.dark, .dark *));`) and clean `shadcn/ui` primitives.
  - Collapsible left sidebar (`256px` expanded / `68px` compact on desktop; slide-over drawer on mobile) organized into 4 clear groups (Overview, Seekho Academy, Research & Charts, Trading & Labs).
  - Strict zero-pill metadata discipline (unboxed quiet text separated by `·` and `/`), single-elevation flat containers with 1px hairline borders, no nested cards-within-cards, no decorative pulsing dots, and no left-stripe callout bars.
- **Interactive Feedback & Motion**:
  - Compositor-only animations (`transform`, `opacity`) settling in `<= 200ms`, respecting `prefers-reduced-motion`.
  - Explicit skeleton loaders matching table geometry, informative empty states with direct actions (e.g., placing a first paper trade), and clear error/offline banners indicating data provenance.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Official NSE MCP Adapter + Verified Historical Fallback**
  - *Chosen Approach*: Build a server-side provider adapter architecture (`/api/market/*`) whose primary adapter communicates with NSE's official Streamable HTTP MCP endpoints (`https://mcp.nseindia.in/cmmkt/mcp` and `https://mcp.nseindia.in/bhavcopy/cm/mcp`) with in-memory TTL caching and strict host allowlisting, while keeping clean adapter interfaces ready for Zerodha Kite, Upstox, Dhan, Angel One, Alpha Vantage, and Twelve Data. When an upstream endpoint is throttled, after-hours, or unreachable from the container, the adapter serves curated historical NSE reference datasets explicitly tagged `HISTORICAL` or `SIMULATED` with exact timestamps.
  - *Why*: Respects NSE licensing and rate limits, eliminates brittle web-scraping failures, and guarantees 100% educational reliability with honest provenance badges.
  - *Alternatives Considered*: Scraping `nseindia.com` directly (fragile against Akamai/Cloudflare WAFs) or fabricating live ticks (violates financial safety standards).

- **Decision 2: Pure TypeScript Quantitative Engines (No Separate Python Microservice)**
  - *Chosen Approach*: Implement all 21 technical indicators, Black-Scholes-Merton option pricing + 5 Greeks (Delta, Gamma, Theta, Vega, Rho), Indian statutory fee engine (Brokerage, STT, GST, NSE/BSE transaction fee, SEBI turnover fee, stamp duty, slippage), and zero-look-ahead backtester as modular, pure TypeScript libraries shared across server verification and responsive client labs, accompanied by automated verification tests.
  - *Why*: Gives instant sub-10ms interactive slider updates in Design Lab and Options Lab, eliminates cross-runtime deployment overhead, and satisfies deterministic mathematical accuracy.
  - *Alternatives Considered*: Separate Python FastAPI service (adds multi-container latency and deployment complexity without benefit for vectorized daily/intraday JS arrays).

- **Decision 3: Cloud SQL for PostgreSQL + Drizzle ORM + Google Sign-In**
  - *Chosen Approach*: Persist users, lesson step progress, quiz scores, flashcard spaced-repetition intervals, watchlists, virtual accounts (₹1,00,000), orders, holdings, positions, trades, trading journal entries, saved options strategies, and backtest runs in PostgreSQL via Drizzle ORM, secured by Firebase Auth ID-token verification.
  - *Why*: Enforces transactional integrity for virtual order execution and balance updates while keeping user progress synced across sessions.
  - *Alternatives Considered*: Client-only `localStorage` (loses cross-device sync and transactional order validation; retained only as a graceful guest-mode fallback before sign-in).

- **Decision 4: Deeply Interactive Flagship Lessons + Complete 15-Chapter Syllabus**
  - *Chosen Approach*: Populate all 4 levels and all 15 chapters with rich, accurate Indian market lessons following the 10-part pedagogical rubric, featuring multi-step animated interactive diagrams (including the complete 10-step *How Supertrend Works* walkthrough, animated candlestick pattern formations, order-book bid/ask simulation, compounding/SIP visualizers, and Black-Scholes Greeks simulators).
  - *Why*: Delivers complete syllabus navigation from zero to professional with zero dead chapters or empty placeholders.

---

## 4. Technical Architecture & Data Strategy

### System Architecture & Component Hierarchy

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                        Browser Client (React 19 + Vite)                    │
│                                                                            │
│  ┌──────────────────────┐   ┌──────────────────────────────────────────┐   │
│  │ App Shell & Auth     │   │ Top Bar: Global Entity Search (NSE/BSE), │   │
│  │ Collapsible Sidebar  │   │ Theme Toggle (Dark/Light), User Profile  │   │
│  │ (14 Primary Modules) │   └──────────────────────────────────────────┘   │
│  └──────────┬───────────┘                         │                        │
│             ▼                                     ▼                        │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                      Interactive Studio Modules                      │  │
│  │  • Dashboard & Live Market       • Seekho Academy (15 Ch + Animator) │  │
│  │  • Technical Analysis & Charts   • Design Lab (21 Real Indicators)   │  │
│  │  • Research Studio & Screener    • Options Lab (Black-Scholes + Payoff)│
│  │  • Virtual Trading & Replay      • Backtesting Studio (Rule Engine)  │  │
│  │  • Contests, Cheatsheets, Flashcards (SRS), Profile & Progress       │  │
│  └──────────────┬──────────────────────────────────┬────────────────────┘  │
│                 │ Pure TS Quant Engines            │ REST + Bearer Token   │
│                 ▼                                  ▼                       │
│  ┌────────────────────────────────┐  ┌──────────────────────────────────┐  │
│  │ Indicators, Black-Scholes,     │  │   Express API Server (Port 3000) │  │
│  │ Charge Calc, Backtest Runner   │  │   • Firebase Auth Middleware     │  │
│  │ (Lightweight Charts + Recharts)│  │   • Zod Input Validation         │  │
│  └────────────────────────────────┘  │   • Market Data Adapter Layer    │  │
└──────────────────────────────────────┴──────────┬──────────────┬────────┘  │
                                                  │              │           │
                         ┌────────────────────────┘              └─────────┐ │
                         ▼                                                 ▼ │
          ┌──────────────────────────────┐               ┌─────────────────┴─┴─┐
          │   Market Provider Adapters   │               │ Cloud SQL PostgreSQL│
          │ • Official NSE MCP Client    │               │   (Drizzle ORM)     │
          │   (cmmkt + bhavcopy HTTP)    │               │ • users, progress   │
          │ • TTL Cache & Rate Guard     │               │ • watchlists, notes │
          │ • Broker/Vendor Adapter APIs │               │ • virtual_accounts  │
          │ • Verified Historical Dataset│               │ • orders, positions │
          └──────────────────────────────┘               │ • trades, journals  │
                                                         │ • strategies, tests │
                                                         └─────────────────────┘
```

### Data Model & Relational Entities

- **Identity & Learning**: `users` (Firebase UID, email, display name, proficiency level), `lesson_progress` (chapter/lesson/step completion, quiz scores, timestamps), `lesson_notes` (user takeaways per lesson), `flashcard_progress` (ease factor, interval, next review date for spaced repetition), `contest_attempts` (weekly challenge scores & accuracy).
- **Market & Research**: `watchlists` (user-saved NSE/BSE instruments), `market_cache` (provider responses with provenance status `DELAYED` / `HISTORICAL` / `SIMULATED` and `fetched_at` timestamps), plus structured company fundamentals, financials, shareholding patterns, and corporate actions.
- **Virtual Trading & Quantitative Labs**: `virtual_accounts` (starting ₹1,00,000 balance, realized P&L, margin used, mode), `orders` (market/limit/SL, segment, instrument, quantity, price, statutory fee breakdown, status), `positions` & `holdings` (average cost, unrealized P&L, stop-loss/target), `trades` (immutable execution ledger), `trading_journal` (setup tag, emotion, mistake review, P&L link), `options_strategies` (saved multi-leg configs), and `backtest_runs` (rules JSON, metrics, equity curve summary).

### Interactive Component & State Mapping

- **Global Search & Entity Resolution**: Typing queries `/api/market/search?q=...` -> filters NSE/BSE/Index registry -> resolves exact symbol or shows explicit ambiguity notice (e.g., `NCB`) -> selecting an instrument opens Research Studio or Technical Analysis without losing user context.
- **Seekho Lesson Player**: Controls `currentStepIndex`, `mode` (`guided` | `explore`), `isPlaying`, `playbackSpeed` (`0.5` | `1` | `2` | `3`), `isSpeaking` (Web Speech synthesis), and interactive experiment sliders; completing a step or passing a quiz optimistically updates UI progress and persists via `/api/learning/progress`.
- **Design Lab & Technical Charts**: Switching symbol, timeframe, or indicator parameters recomputes indicator series deterministically in real time, updates TradingView Lightweight Charts overlays/sub-panes, and displays exact signal timestamps, mathematical equations, and regime notes (trending vs. sideways).
- **Virtual Trading & Historical Replay**: Order form validates quantity, margin, and limit/SL bounds -> previews exact Indian statutory charges (Brokerage, STT, GST, Exchange, SEBI, Stamp Duty, Slippage) -> submits to transactional `/api/trading/orders` (or local guest ledger before sign-in) -> updates cash balance, holdings/positions, and P&L cards immediately. Historical Replay slices OHLC arrays strictly up to `replayIndex` so future candles are never exposed to the chart or indicators.
- **Options Lab & Backtesting Studio**: Multi-leg state array feeds Black-Scholes pricing to compute strike-level Greeks, T+0 vs. Expiry payoff arrays, breakevens, max profit/loss, and margin warnings on every slider change. Backtest rule builder validates rule AST -> executes bar-by-bar simulation using only closed prior candles (`t - 1` signal -> `t` open/close fill with slippage & costs) -> renders equity curve, drawdown, and trade log.

### Security & Financial Safety Safeguards

- **Server-Side Credential & Upstream Boundaries**: All external market data API keys and NSE MCP network requests execute strictly on the Express backend with allowlisted hostnames and caching; no private keys or credentials are ever exposed to the browser.
- **Authenticated & Parameterized Persistence**: All protected user routes (`/api/learning/*`, `/api/trading/*`, `/api/watchlist/*`, `/api/backtests/*`) verify Firebase ID tokens server-side and execute parameterized Drizzle ORM queries scoped strictly to the authenticated user's records.
- **Educational & Regulatory Safeguards**: Every trading, options, and research workspace displays clear educational disclaimers, explicit data-source/delay provenance badges, options selling unlimited-loss and margin risk warnings, and strict separation from any real-money broker execution.

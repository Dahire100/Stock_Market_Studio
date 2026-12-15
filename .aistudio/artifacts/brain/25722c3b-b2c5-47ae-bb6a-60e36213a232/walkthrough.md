# Stock Market Studio — Audit & Verification Walkthrough

# Security Summary

- **Exposed External Key Advisory**: An external Tieline MCP bearer key was pasted in an earlier chat turn. That key was **never saved or hardcoded** anywhere in the codebase, config files, or runtime store. Only empty environment placeholders (`SESSION_SECRET=""`, `TIELINE_API_KEY=""`) exist in `.env.example`. You should revoke and rotate that key in your Tieline dashboard immediately.
- **Outbound Request Protection (Host Allowlist)**: Custom MCP connector registration (`POST /api/mcp/connectors`) enforces a strict HTTPS-only host allowlist permitting only official NSE MCP hosts (`mcp.nseindia.in` and `mcp.nseindia.com`). Untrusted or internal destinations are rejected with HTTP `400`.
- **Authentication & Password Security**: User passwords are never stored in plaintext — they are hashed server-side using salted `scrypt` and verified with constant-time comparison (`crypto.timingSafeEqual`). Authenticated sessions use signed HMAC-SHA256 Bearer tokens held strictly in JavaScript memory (never written to `localStorage`). Authenticated users can also rotate their passwords via `POST /api/auth/change-password`.
- **Abuse & Brute-Force Protection (Rate Limiting)**: Express sliding-window rate limiting middleware protects `/api/auth` (`30 req/min`), `/api/mcp` (`60 req/min`), and `/api/market` (`120 req/min`) against brute-force login attempts and upstream NSE MCP flooding.
- **Input Validation & Atomic Persistence**: All auth, workspace sync, and paper-trading endpoints validate payloads using strict `zod` schemas. Server-side workspace persistence (`server/authStore.ts`) writes atomically via a temporary `.tmp` file and `fs.renameSync` to prevent file corruption on concurrent writes.
- **No Raw HTML Injection**: All UI modules render market data, corporate actions, news, and lessons through React JSX bindings with zero `dangerouslySetInnerHTML` calls.
- **Dependency Hygiene**: Dependency audit (`bun audit`) confirmed `0` known vulnerabilities across all 304 installed packages.
- **Production Deployment Note**: Because managed Cloud SQL provisioning was opted out during setup, user accounts currently persist in the hardened local atomic JSON store (`.data/studio-store.json`). Before deploying to a multi-instance cloud environment, configure a persistent `SESSION_SECRET` environment variable and migrate `server/authStore.ts` to a managed PostgreSQL database.

## PoC Verification

1. **Host Allowlist Verification**:
   - Sent `POST /api/mcp/connectors` with `{"name":"evil-test","url":"https://evil.example.com/mcp"}`.
   - Verified HTTP `400`: `"Only official NSE MCP hosts (mcp.nseindia.in / mcp.nseindia.com) are permitted."`
2. **Authentication, Password Rotation & Order Accounting**:
   - Registered a disposable account via `POST /api/auth/register` (HTTP `201`).
   - Rotated password via `POST /api/auth/change-password` (HTTP `200`).
   - Verified old password login failed with HTTP `401` and new password login succeeded with HTTP `200`.
   - Executed `BUY` 10 `RELIANCE` (`investment`/CNC @ ₹1,400) → cash debited accurately to `₹85,979.19` (including slippage + STT + NSE txn fee + SEBI fee + stamp duty + 18% GST).
   - Executed `SELL` 10 `RELIANCE` (`investment`/CNC @ ₹1,450) → exact net realized P&L `₹476.48`.
   - Executed `BUY` 5 `TCS` (`futures`/FUT @ ₹3,500) → HTTP `200`, holding recorded under futures segment.
   - Removed the disposable test account immediately after verification.
3. **Live Official NSE MCP & Honest Provenance Verification**:
   - `GET /api/mcp/connectors`: Both `nse-bhavcopy` (24 live tools) and `cm-market` (18 live tools) reported `CONNECTED`.
   - `GET /api/market/mcp-live`: Returned live delayed NSE indices (`NIFTY 50`, `NIFTY BANK`, and 11 sectoral/broad indices) with official exchange timestamps.
   - `GET /api/market/candles/RELIANCE?timeframe=1D`: Returned 60 authentic NSE Bhavcopy EOD candles (`dataStatus: "END OF DAY"`).
   - `GET /api/market/candles/SENSEX?timeframe=1D`: Returned `dataStatus: "UNAVAILABLE"` and `0` candles with a clear notice that BSE-only indices require a licensed BSE feed (zero silent fabrication).
   - `GET /api/market/stock-detail/TCS`: Returned live NSE delayed quote (`₹2,643.5`) and `12` live NSE corporate actions.
   - `GET /api/market/corporate-actions`: Returned `36` live NSE corporate actions across flagship Indian equities.
   - `GET /api/market/ipo`: Returned `60` live NSE SME stocks and `40` live NSE Call Auction stocks.
   - `GET /api/market/search?q=NCB`: Returned explicit entity disambiguation warning preventing confusion with non-Indian issuers.
4. **Quantitative & Financial Math Verification (`npm run test:math`)**:
   - Verified all `21` technical indicators (`SMA`, `EMA`, `Supertrend`, `MACD`, `ADX`, `Ichimoku`, `Parabolic SAR`, `RSI`, `Stochastic`, `CCI`, `ROC`, `Williams %R`, `VWAP`, `OBV`, `Volume Profile`, `MFI`, `A/D Line`, `Bollinger Bands`, `ATR`, `Keltner Channels`, `Donchian Channels`) for boundedness, finite numbers, and ordering invariants.
   - Verified Black-Scholes-Merton Put-Call Parity (`C - P = S - K·e^(-rT)`), Delta parity, Bull Call Spread payoffs, and `UNLIMITED` short-call loss detection.
   - Verified Indian statutory charges across all 4 segments (`equity_delivery`, `equity_intraday`, `futures`, `options`).
   - Verified Zero-Look-Ahead Backtester invariance: mutating the final 25 candles drastically caused `0` changes across all historical trades completed prior to the mutation boundary.

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(value: number, decimals = 2): string {
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${value < 0 ? '-' : ''}₹${formatted}`;
}

export function formatCompactINR(crValue: number): string {
  if (crValue >= 100000) {
    return `₹${(crValue / 100000).toFixed(2)} Lakh Cr`;
  }
  return `₹${crValue.toLocaleString('en-IN')} Cr`;
}

export function formatSignedPct(val: number): string {
  return `${val > 0 ? '+' : ''}${val.toFixed(2)}%`;
}

/**
 * Formats an ISO timestamp, epoch ms, or NSE timestamp string into Asia/Kolkata (IST).
 */
export function formatIST(input?: string | number | null): string {
  if (input === undefined || input === null || input === '') return 'Unavailable';
  if (typeof input === 'string') {
    const trimmed = input.trim();
    // Already NSE human-readable format like "15-May-2026 15:30:00"
    if (/^\d{2}-[A-Za-z]{3}-\d{4}/.test(trimmed)) {
      return `${trimmed} IST`;
    }
    const parsed = Date.parse(trimmed);
    if (!Number.isFinite(parsed)) {
      return `${trimmed} (IST)`;
    }
    input = parsed;
  }
  const dt = new Date(input);
  if (Number.isNaN(dt.getTime())) return 'Unavailable';
  return (
    new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(dt) + ' IST'
  );
}

export function formatFreshness(isoOrMs?: string | number | null): string {
  if (!isoOrMs) return 'Unknown';
  const ts = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs);
  if (!Number.isFinite(ts)) return 'Exchange EOD / Snapshot';
  const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function getIndianMarketStatus(): {
  status: 'OPEN' | 'PRE_OPEN' | 'CLOSED';
  label: string;
  istClock: string;
} {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  const mins = hour * 60 + minute;
  const istClock = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} IST`;

  if (weekday === 'Sat' || weekday === 'Sun') {
    return { status: 'CLOSED', label: 'NSE/BSE Closed (Weekend)', istClock };
  }
  if (mins >= 9 * 60 && mins < 9 * 60 + 15) {
    return { status: 'PRE_OPEN', label: 'NSE Pre-Open Call Auction', istClock };
  }
  if (mins >= 9 * 60 + 15 && mins <= 15 * 60 + 30) {
    return { status: 'OPEN', label: 'NSE/BSE Regular Session Open', istClock };
  }
  return { status: 'CLOSED', label: 'NSE/BSE Post-Market / Closed', istClock };
}


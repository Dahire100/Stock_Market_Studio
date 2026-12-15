import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface StoredOrder {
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

export interface StoredHolding {
  symbol: string;
  mode: 'investment' | 'intraday' | 'swing' | 'options' | 'futures';
  quantity: number;
  avgPrice: number;
  stopLoss?: number;
  target?: number;
  openedAt: string;
}

export interface JournalEntry {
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
  box: number; // 1..5 Leitner box
  nextReviewAt: string;
  correctCount: number;
  incorrectCount: number;
}

export interface PriceAlertRecord {
  id: string;
  symbol: string;
  condition: 'ABOVE' | 'BELOW';
  targetPrice: number;
  note?: string;
  active: boolean;
  createdAt: string;
}

export interface UserWorkspaceState {
  completedSteps: Record<string, boolean>; // key: `${lessonId}:${stepIdx}`
  quizScores: Record<string, { score: number; total: number; passed: boolean }>;
  lessonNotes: Record<string, string>;
  bookmarkedLessons?: string[];
  completedAssignments?: Record<string, boolean>;
  unlockedLessons?: Record<string, boolean>;
  lastOpenedLessonId?: string;
  watchlist: string[];
  priceAlerts?: PriceAlertRecord[];
  streakDays?: number;
  lastStudyDate?: string;
  virtualBalance: number;
  startingBalance: number;
  realizedPnl: number;
  holdings: StoredHolding[];
  orders: StoredOrder[];
  journal: JournalEntry[];
  contestScores: Record<string, { score: number; total: number; completedAt: string }>;
  flashcardSrs: Record<string, FlashcardSrsRecord>;
}

export type ApiKeyProvider = 'groq' | 'gemini' | 'nvidia';

export interface StoredEncryptedApiKey {
  id: string;
  provider: ApiKeyProvider;
  label: string;
  maskedPreview: string;
  sha256Hash: string;
  iv: string;
  authTag: string;
  ciphertext: string;
  createdAt: string;
}

export interface SafeApiKeyMeta {
  id: string;
  provider: ApiKeyProvider;
  label: string;
  maskedPreview: string;
  sha256Hash: string;
  createdAt: string;
}

export interface StoredUserRecord {
  id: string;
  email: string;
  name: string;
  role?: 'admin' | 'user';
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  workspace: UserWorkspaceState;
  apiKeys?: StoredEncryptedApiKey[];
}

export function createDefaultWorkspace(): UserWorkspaceState {
  return {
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
}

// Ephemeral in-memory HMAC secret fallback if SESSION_SECRET is unset (never written to disk)
const SIGNING_SECRET = process.env.JWT_SECRET || process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ENCRYPTION_KEY = crypto
  .createHash('sha256')
  .update(process.env.API_KEY_ENCRYPTION_SECRET || SIGNING_SECRET)
  .digest();

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'studio-store.json');
const DATABASE_URL = process.env.DATABASE_URL?.trim() || '';
const neonSql = DATABASE_URL ? neon(DATABASE_URL) : null;
let neonReady = false;

export function resolveUserRole(email: string): 'admin' | 'user' {
  const normalized = email.trim().toLowerCase();
  const singleAdmin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (singleAdmin && normalized === singleAdmin) return 'admin';
  const configured = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (configured.includes(normalized)) return 'admin';
  if (normalized.startsWith('admin@')) return 'admin';
  return 'user';
}

async function syncUserToNeon(user: StoredUserRecord): Promise<void> {
  if (!neonSql || !neonReady) return;
  try {
    await neonSql`
      INSERT INTO studio_users (id, email, name, role, password_salt, password_hash, workspace, api_keys, created_at)
      VALUES (
        ${user.id},
        ${user.email},
        ${user.name},
        ${user.role || resolveUserRole(user.email)},
        ${user.passwordSalt},
        ${user.passwordHash},
        ${JSON.stringify(user.workspace)}::jsonb,
        ${JSON.stringify(user.apiKeys || [])}::jsonb,
        ${user.createdAt}
      )
      ON CONFLICT (email) DO UPDATE SET
        name = EXCLUDED.name,
        role = EXCLUDED.role,
        password_salt = EXCLUDED.password_salt,
        password_hash = EXCLUDED.password_hash,
        workspace = EXCLUDED.workspace,
        api_keys = EXCLUDED.api_keys
    `;
  } catch (err) {
    console.error('Neon sync error:', err instanceof Error ? err.message : err);
  }
}

export async function initAuthPersistence(): Promise<{ backend: 'neon' | 'local-file'; usersLoaded: number }> {
  if (neonSql) {
    try {
      await neonSql`
        CREATE TABLE IF NOT EXISTS studio_users (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'user',
          password_salt TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          workspace JSONB NOT NULL,
          api_keys JSONB NOT NULL DEFAULT '[]'::jsonb,
          created_at TEXT NOT NULL
        )
      `;
      neonReady = true;
      const rows = (await neonSql`
        SELECT id, email, name, role, password_salt, password_hash, workspace, api_keys, created_at
        FROM studio_users
      `) as Array<{
        id: string;
        email: string;
        name: string;
        role: 'admin' | 'user';
        password_salt: string;
        password_hash: string;
        workspace: UserWorkspaceState;
        api_keys: StoredEncryptedApiKey[];
        created_at: string;
      }>;
      const neonEmails = new Set<string>();
      for (const r of rows) {
        const em = r.email.toLowerCase();
        neonEmails.add(em);
        store.users[em] = {
          id: r.id,
          email: em,
          name: r.name,
          role: r.role || resolveUserRole(r.email),
          passwordSalt: r.password_salt,
          passwordHash: r.password_hash,
          workspace: r.workspace,
          apiKeys: Array.isArray(r.api_keys) ? r.api_keys : [],
          createdAt: r.created_at,
        };
      }
      // Migrate any existing local-store users (e.g., admin) into Neon if missing
      for (const localUser of Object.values(store.users)) {
        if (!neonEmails.has(localUser.email.toLowerCase())) {
          await syncUserToNeon(localUser);
        }
      }
    } catch (err) {
      console.error('Neon init failed, using local store:', err instanceof Error ? err.message : err);
      neonReady = false;
    }
  }

  // Optional admin seed from .env (ADMIN_EMAIL or first entry in ADMIN_EMAILS + ADMIN_PASSWORD)
  const firstAdminFromList = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .find(Boolean);
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || firstAdminFromList;
  const adminPass = process.env.ADMIN_PASSWORD?.trim();
  if (adminEmail && adminPass && !store.users[adminEmail]) {
    const { salt, hash } = hashPassword(adminPass);
    const adminUser: StoredUserRecord = {
      id: crypto.randomUUID(),
      email: adminEmail,
      name: 'Administrator',
      role: 'admin',
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
      workspace: createDefaultWorkspace(),
      apiKeys: [],
    };
    store.users[adminEmail] = adminUser;
    saveStore();
    await syncUserToNeon(adminUser);
  }

  return {
    backend: neonReady ? 'neon' : 'local-file',
    usersLoaded: Object.keys(store.users).length,
  };
}

interface StorePayload {
  users: Record<string, StoredUserRecord>; // keyed by normalized lowercase email
}

let store: StorePayload = { users: {} };

function loadStore(): void {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as StorePayload;
      if (parsed && typeof parsed.users === 'object') {
        store = parsed;
      }
    }
  } catch {
    store = { users: {} };
  }
}

function saveStore(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch {
    // Graceful in-memory fallback if filesystem is read-only
  }
}

loadStore();

export function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const finalSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, finalSalt, 64).toString('hex');
  return { salt: finalSalt, hash: derived };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function signToken(payload: { uid: string; email: string; role?: 'admin' | 'user' }): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const nowSec = Math.floor(Date.now() / 1000);
  const body = Buffer.from(
    JSON.stringify({
      uid: payload.uid,
      email: payload.email,
      role: payload.role || resolveUserRole(payload.email),
      iat: nowSec,
      exp: nowSec + 7 * 24 * 60 * 60,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SIGNING_SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

export function verifyToken(token: string): { uid: string; email: string; role: 'admin' | 'user' } | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      uid: string;
      email: string;
      role?: 'admin' | 'user';
      exp: number;
    };
    const nowSec = Math.floor(Date.now() / 1000);
    if (!decoded.exp || nowSec > decoded.exp) return null;
    return {
      uid: decoded.uid,
      email: decoded.email,
      role: decoded.role || resolveUserRole(decoded.email),
    };
  } catch {
    return null;
  }
}

export function registerUser(email: string, password: string, name: string): { user: StoredUserRecord; token: string } {
  const key = email.trim().toLowerCase();
  if (store.users[key]) {
    throw new Error('An account with this email already exists.');
  }
  const { salt, hash } = hashPassword(password);
  const role = resolveUserRole(key);
  const user: StoredUserRecord = {
    id: crypto.randomUUID(),
    email: key,
    name: name.trim(),
    role,
    passwordSalt: salt,
    passwordHash: hash,
    createdAt: new Date().toISOString(),
    workspace: createDefaultWorkspace(),
    apiKeys: [],
  };
  store.users[key] = user;
  saveStore();
  void syncUserToNeon(user);
  return { user, token: signToken({ uid: user.id, email: user.email, role }) };
}

export function authenticateUser(email: string, password: string): { user: StoredUserRecord; token: string } | null {
  const key = email.trim().toLowerCase();
  const user = store.users[key];
  if (!user) return null;
  if (!verifyPassword(password, user.passwordSalt, user.passwordHash)) return null;
  const role = user.role || resolveUserRole(user.email);
  return { user, token: signToken({ uid: user.id, email: user.email, role }) };
}

export function getUserByEmail(email: string): StoredUserRecord | null {
  return store.users[email.trim().toLowerCase()] ?? null;
}

export function updateUserWorkspace(email: string, nextWorkspace: UserWorkspaceState): UserWorkspaceState | null {
  const key = email.trim().toLowerCase();
  const user = store.users[key];
  if (!user) return null;
  user.workspace = nextWorkspace;
  saveStore();
  void syncUserToNeon(user);
  return user.workspace;
}

export function changeUserPassword(
  email: string,
  currentPassword: string,
  newPassword: string
): { ok: boolean; error?: string } {
  const key = email.trim().toLowerCase();
  const user = store.users[key];
  if (!user) return { ok: false, error: 'Account not found.' };
  if (!verifyPassword(currentPassword, user.passwordSalt, user.passwordHash)) {
    return { ok: false, error: 'Current password is incorrect.' };
  }
  const { salt, hash } = hashPassword(newPassword);
  user.passwordSalt = salt;
  user.passwordHash = hash;
  saveStore();
  void syncUserToNeon(user);
  return { ok: true };
}

function encryptSecret(rawKey: string): { iv: string; authTag: string; ciphertext: string } {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(rawKey, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    ciphertext: encrypted.toString('base64'),
  };
}

function decryptSecret(item: StoredEncryptedApiKey): string | null {
  try {
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      ENCRYPTION_KEY,
      Buffer.from(item.iv, 'base64')
    );
    decipher.setAuthTag(Buffer.from(item.authTag, 'base64'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(item.ciphertext, 'base64')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

export function saveUserApiKey(
  email: string,
  provider: ApiKeyProvider,
  rawKey: string,
  label = ''
): SafeApiKeyMeta | null {
  const key = email.trim().toLowerCase();
  const user = store.users[key];
  if (!user) return null;
  const trimmed = rawKey.trim();
  const sha256Hash = crypto.createHash('sha256').update(trimmed).digest('hex');
  const maskedPreview =
    trimmed.length >= 8 ? `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}` : '••••';
  const enc = encryptSecret(trimmed);
  const record: StoredEncryptedApiKey = {
    id: crypto.randomUUID(),
    provider,
    label: label.trim() || `${provider.toUpperCase()} Key`,
    maskedPreview,
    sha256Hash,
    ...enc,
    createdAt: new Date().toISOString(),
  };
  user.apiKeys = [...(user.apiKeys || []).slice(-5), record];
  saveStore();
  void syncUserToNeon(user);
  return {
    id: record.id,
    provider: record.provider,
    label: record.label,
    maskedPreview: record.maskedPreview,
    sha256Hash: record.sha256Hash,
    createdAt: record.createdAt,
  };
}

export function listUserApiKeys(email: string): SafeApiKeyMeta[] {
  const user = store.users[email.trim().toLowerCase()];
  if (!user || !Array.isArray(user.apiKeys)) return [];
  return user.apiKeys.map((k) => ({
    id: k.id,
    provider: k.provider,
    label: k.label,
    maskedPreview: k.maskedPreview,
    sha256Hash: k.sha256Hash,
    createdAt: k.createdAt,
  }));
}

export function deleteUserApiKey(email: string, keyId: string): boolean {
  const user = store.users[email.trim().toLowerCase()];
  if (!user || !Array.isArray(user.apiKeys)) return false;
  const before = user.apiKeys.length;
  user.apiKeys = user.apiKeys.filter((k) => k.id !== keyId);
  if (user.apiKeys.length === before) return false;
  saveStore();
  void syncUserToNeon(user);
  return true;
}

export function getDecryptedUserApiKeys(email: string, provider: ApiKeyProvider): string[] {
  const user = store.users[email.trim().toLowerCase()];
  if (!user || !Array.isArray(user.apiKeys)) return [];
  return user.apiKeys
    .filter((k) => k.provider === provider)
    .map(decryptSecret)
    .filter((v): v is string => Boolean(v));
}

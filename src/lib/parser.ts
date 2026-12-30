import type {
  ArchiveErrorCode,
  IgAccount,
  ParsedArchive,
  RawMetaEntry,
  RawMetaStringListItem,
} from '../types/instagram';
import { isInstagramHostname } from './url';

const VALID_USERNAME_RE = /^[a-z0-9._]{1,30}$/;
const URL_SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i;

export const FOLLOWERS_JSON_REGEX = /(?:^|\/)followers(?:_\d+)?\.json$/i;
export const FOLLOWING_JSON_REGEX = /(?:^|\/)following(?:_\d+)?\.json$/i;
export const PENDING_JSON_REGEX = /(?:^|\/)pending_follow_requests(?:_\d+)?\.json$/i;
export const HTML_EXPORT_REGEX =
  /(?:^|\/)(?:followers(?:_\d+)?|following(?:_\d+)?|pending_follow_requests(?:_\d+)?)\.html?$/i;

const RESERVED_INSTAGRAM_PATHS = new Set([
  'explore',
  'accounts',
  'p',
  'reel',
  'reels',
  'stories',
  'direct',
  'tv',
  'about',
  'legal',
  'developer',
]);

const KNOWN_WRAPPER_KEYS = [
  'relationships_followers',
  'relationships_following',
  'relationships_follow_requests_sent',
  'relationships_permanent_follow_requests',
] as const;

export type ArchiveFileRole = 'followers' | 'following' | 'pending' | 'html' | null;

export class ArchiveValidationError extends Error {
  readonly code: ArchiveErrorCode;
  readonly fileName?: string;

  constructor(code: ArchiveErrorCode, message: string, fileName?: string) {
    super(message);
    this.name = 'ArchiveValidationError';
    this.code = code;
    this.fileName = fileName;
  }
}

export function normalizePath(filePath: string): string {
  return filePath.replace(/\\/g, '/').replace(/^\/+/, '');
}

export function classifyArchivePath(filePath: string): ArchiveFileRole {
  const normalized = normalizePath(filePath);
  const lower = normalized.toLowerCase();
  const baseName = lower.split('/').pop() ?? '';

  if (!baseName || lower.includes('__macosx/') || baseName.startsWith('._')) {
    return null;
  }

  if (FOLLOWERS_JSON_REGEX.test(lower)) {
    return 'followers';
  }

  if (FOLLOWING_JSON_REGEX.test(lower)) {
    return 'following';
  }

  if (PENDING_JSON_REGEX.test(lower)) {
    return 'pending';
  }

  if (HTML_EXPORT_REGEX.test(lower)) {
    return 'html';
  }

  return null;
}

export function normalizeUsername(raw: string | undefined | null): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toLowerCase().replace(/^@/, '');
  if (!cleaned || !VALID_USERNAME_RE.test(cleaned)) {
    return null;
  }
  if (RESERVED_INSTAGRAM_PATHS.has(cleaned)) {
    return null;
  }
  return cleaned;
}

export function extractUsernameFromHref(href: string | undefined | null): string | null {
  if (typeof href !== 'string' || !href.trim()) return null;

  try {
    const trimmed = href.trim();
    const candidateUrl = URL_SCHEME_RE.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(candidateUrl);

    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return null;
    }

    if (!isInstagramHostname(url.hostname)) {
      return null;
    }

    const segments = url.pathname
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);

    if (segments.length === 0) return null;

    const candidate = segments[0] === '_u' ? segments[1] : segments[0];
    return normalizeUsername(candidate);
  } catch {
    return null;
  }
}

export function deduplicateAccounts(accounts: readonly IgAccount[]): IgAccount[] {
  const map = new Map<string, IgAccount>();

  for (const account of accounts) {
    const existing = map.get(account.username);
    if (!existing) {
      map.set(account.username, account);
      continue;
    }

    const existingTs = existing.timestamp ?? 0;
    const nextTs = account.timestamp ?? 0;
    if (nextTs > existingTs) {
      map.set(account.username, account);
    }
  }

  return Array.from(map.values());
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function extractRawEntries(parsed: unknown): RawMetaEntry[] {
  if (Array.isArray(parsed)) {
    return parsed.filter(isRecord) as RawMetaEntry[];
  }

  if (isRecord(parsed)) {
    for (const key of KNOWN_WRAPPER_KEYS) {
      const candidate = parsed[key];
      if (Array.isArray(candidate)) {
        return candidate.filter(isRecord) as RawMetaEntry[];
      }
    }

    for (const value of Object.values(parsed)) {
      if (Array.isArray(value)) {
        return value.filter(isRecord) as RawMetaEntry[];
      }
    }
  }

  return [];
}

function normalizeTimestamp(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.trunc(raw);
  }
  return null;
}

function buildAccount(
  item: RawMetaStringListItem | undefined,
  entryTitle: string | undefined
): IgAccount | null {
  // Strict fallback order: string_list_data[i].value -> entry.title -> URL href parsing
  const username =
    normalizeUsername(item?.value) ??
    normalizeUsername(entryTitle) ??
    extractUsernameFromHref(item?.href);

  if (!username) return null;

  return {
    username,
    href: `https://www.instagram.com/${username}/`,
    timestamp: normalizeTimestamp(item?.timestamp),
  };
}

export function parseMetaJsonContent(content: string, fileName = 'unknown.json'): IgAccount[] {
  let parsed: unknown;
  try {
    const cleaned = content.replace(/^\uFEFF/, '');
    parsed = JSON.parse(cleaned);
  } catch {
    throw new ArchiveValidationError(
      'INVALID_JSON',
      `File "${fileName}" tidak valid atau korup (gagal membaca JSON).`,
      fileName
    );
  }

  if (!Array.isArray(parsed) && !isRecord(parsed)) {
    throw new ArchiveValidationError(
      'INVALID_JSON',
      `Struktur file "${fileName}" bukan array atau objek JSON yang valid.`,
      fileName
    );
  }

  const entries = extractRawEntries(parsed);
  const accounts: IgAccount[] = [];

  for (const entry of entries) {
    const listData = Array.isArray(entry.string_list_data) ? entry.string_list_data : [];

    if (listData.length > 0) {
      for (const item of listData) {
        if (!isRecord(item)) continue;
        const account = buildAccount(item as RawMetaStringListItem, entry.title);
        if (account) {
          accounts.push(account);
        }
      }
    } else if (entry.title) {
      const account = buildAccount(undefined, entry.title);
      if (account) {
        accounts.push(account);
      }
    }
  }

  return deduplicateAccounts(accounts);
}

export function parseArchiveFiles(
  files: ReadonlyMap<string, string> | Record<string, string>
): ParsedArchive {
  const entriesList: Array<[string, string]> =
    files instanceof Map ? Array.from(files.entries()) : Object.entries(files);

  const followerFiles: Array<{ path: string; baseName: string; content: string }> = [];
  const followingFiles: Array<{ path: string; baseName: string; content: string }> = [];
  const pendingFiles: Array<{ path: string; baseName: string; content: string }> = [];
  const htmlFiles: string[] = [];

  for (const [rawPath, content] of entriesList) {
    const normalized = normalizePath(rawPath);
    const baseName = normalized.split('/').pop() ?? normalized;
    const role = classifyArchivePath(normalized);

    switch (role) {
      case 'followers':
        followerFiles.push({ path: normalized, baseName, content });
        break;
      case 'following':
        followingFiles.push({ path: normalized, baseName, content });
        break;
      case 'pending':
        pendingFiles.push({ path: normalized, baseName, content });
        break;
      case 'html':
        htmlFiles.push(baseName);
        break;
      default:
        break;
    }
  }

  const totalJsonMatched = followerFiles.length + followingFiles.length + pendingFiles.length;

  if (totalJsonMatched === 0 && htmlFiles.length > 0) {
    throw new ArchiveValidationError(
      'HTML_EXPORT_DETECTED',
      `Terdeteksi ekspor format HTML (${htmlFiles[0]}). Ulangi ekspor di Pusat Akun Meta dan pilih format JSON.`,
      htmlFiles[0]
    );
  }

  if (followingFiles.length === 0) {
    throw new ArchiveValidationError(
      'MISSING_REQUIRED_FILES',
      followerFiles.length === 0
        ? 'File followers_*.json dan following.json tidak ditemukan. Pastikan mencentang "Pengikut dan mengikuti" dengan format JSON di Pusat Akun Meta.'
        : 'File following.json tidak ditemukan di arsip. Pastikan mencentang "Pengikut dan mengikuti" secara lengkap di Pusat Akun Meta.'
    );
  }

  // Deterministic ordering for multi-part files (followers_1.json, followers_2.json, ...)
  const sortByPath = (a: { path: string }, b: { path: string }) =>
    a.path.localeCompare(b.path, undefined, { numeric: true });
  followerFiles.sort(sortByPath);
  followingFiles.sort(sortByPath);
  pendingFiles.sort(sortByPath);

  const followersRaw: IgAccount[] = [];
  const followingRaw: IgAccount[] = [];
  const pendingRaw: IgAccount[] = [];
  const detectedFiles: string[] = [];
  const warnings: string[] = [];

  for (const file of followerFiles) {
    followersRaw.push(...parseMetaJsonContent(file.content, file.baseName));
    detectedFiles.push(file.baseName);
  }

  for (const file of followingFiles) {
    followingRaw.push(...parseMetaJsonContent(file.content, file.baseName));
    detectedFiles.push(file.baseName);
  }

  for (const file of pendingFiles) {
    pendingRaw.push(...parseMetaJsonContent(file.content, file.baseName));
    detectedFiles.push(file.baseName);
  }

  if (followerFiles.length === 0) {
    warnings.push('File followers tidak ditemukan di arsip. Jumlah followers ditampilkan sebagai 0.');
  }

  return {
    followers: deduplicateAccounts(followersRaw),
    following: deduplicateAccounts(followingRaw),
    pendingRequests: deduplicateAccounts(pendingRaw),
    detectedFiles,
    parsedAt: Date.now(),
    warnings,
  };
}

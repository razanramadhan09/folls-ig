import type { InstagramAccount } from '../types/instagram';

interface StringListDataItem {
  href?: string;
  value?: string;
  timestamp?: number;
}

interface RawInstagramEntry {
  title?: string;
  string_list_data?: StringListDataItem[];
}

const RESERVED_PATHS = new Set([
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

/**
 * Extracts a clean lowercase Instagram username from a profile URL.
 * Supports both `instagram.com/username` and `instagram.com/_u/username`.
 */
export function extractUsernameFromHref(href: string): string | null {
  if (!href) return null;
  try {
    const url = new URL(href.startsWith('http') ? href : `https://${href}`);
    if (!url.hostname.toLowerCase().includes('instagram.com')) return null;

    const segments = url.pathname
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);

    if (segments.length === 0) return null;

    const candidate = segments[0] === '_u' ? segments[1] : segments[0];
    if (!candidate) return null;

    const cleaned = candidate.replace(/^@/, '').toLowerCase();
    if (!cleaned || RESERVED_PATHS.has(cleaned)) return null;

    return cleaned;
  } catch {
    return null;
  }
}

export function normalizeAccount(
  rawUsername: string | undefined,
  rawHref: string | undefined,
  rawTimestamp: number | undefined | null
): InstagramAccount | null {
  const fromHref = rawHref ? extractUsernameFromHref(rawHref) : null;
  const cleanedRaw = rawUsername ? rawUsername.trim().replace(/^@/, '').toLowerCase() : '';
  const username = cleanedRaw && !cleanedRaw.includes(' ') ? cleanedRaw : fromHref;

  if (!username) return null;

  const timestamp =
    typeof rawTimestamp === 'number' && Number.isFinite(rawTimestamp) && rawTimestamp > 0
      ? rawTimestamp
      : null;

  return {
    username,
    href: `https://www.instagram.com/${username}/`,
    timestamp,
  };
}

export function deduplicateAccounts(accounts: InstagramAccount[]): InstagramAccount[] {
  const map = new Map<string, InstagramAccount>();

  for (const acc of accounts) {
    const existing = map.get(acc.username);
    if (!existing) {
      map.set(acc.username, acc);
    } else if ((acc.timestamp ?? 0) > (existing.timestamp ?? 0)) {
      map.set(acc.username, acc);
    }
  }

  return Array.from(map.values());
}

function extractEntriesArray(parsed: unknown): RawInstagramEntry[] {
  if (Array.isArray(parsed)) {
    return parsed as RawInstagramEntry[];
  }

  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const knownKeys = [
      'relationships_followers',
      'relationships_following',
      'relationships_follow_requests_sent',
      'relationships_permanent_follow_requests',
      'relationships_unfollowed_users',
    ];

    for (const key of knownKeys) {
      if (Array.isArray(obj[key])) {
        return obj[key] as RawInstagramEntry[];
      }
    }

    // Fallback: pick the first array value inside the root object
    for (const value of Object.values(obj)) {
      if (Array.isArray(value)) {
        return value as RawInstagramEntry[];
      }
    }
  }

  return [];
}

/**
 * Parses any Instagram connections JSON file (followers_1.json, following.json,
 * pending_follow_requests.json, recently_unfollowed_profiles.json).
 * Handles both classic format (`string_list_data[0].value`) and newer 2025/2026
 * Meta export format where username is placed in `title` and `href` uses `/_u/`.
 */
export function parseInstagramJson(content: string): InstagramAccount[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('File JSON tidak valid atau rusak.');
  }

  const entries = extractEntriesArray(parsed);
  const accounts: InstagramAccount[] = [];

  for (const entry of entries) {
    if (!entry || typeof entry !== 'object') continue;

    const listData = Array.isArray(entry.string_list_data) ? entry.string_list_data : [];
    if (listData.length > 0) {
      for (const item of listData) {
        const account = normalizeAccount(
          item?.value || entry.title,
          item?.href,
          item?.timestamp
        );
        if (account) accounts.push(account);
      }
    } else if (entry.title) {
      const account = normalizeAccount(entry.title, undefined, null);
      if (account) accounts.push(account);
    }
  }

  return deduplicateAccounts(accounts);
}

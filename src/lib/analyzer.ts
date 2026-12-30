import type {
  AnalysisResult,
  IgAccount,
  ParsedArchive,
  Snapshot,
  SnapshotDiff,
  SortOption,
} from '../types/instagram';
import { normalizeUsername } from './parser';

export function analyzeArchive(
  archive: Pick<ParsedArchive, 'followers' | 'following' | 'pendingRequests'>,
  whitelist: Iterable<string> = []
): AnalysisResult {
  const followerSet = new Set<string>();
  for (const acc of archive.followers) {
    followerSet.add(acc.username);
  }

  const followingSet = new Set<string>();
  for (const acc of archive.following) {
    followingSet.add(acc.username);
  }

  const whitelistSet = new Set<string>();
  for (const raw of whitelist) {
    const normalized = normalizeUsername(raw);
    if (normalized) whitelistSet.add(normalized);
  }

  const mutuals: IgAccount[] = [];
  const notFollowingBack: IgAccount[] = [];
  const whitelistedAccounts: IgAccount[] = [];

  for (const acc of archive.following) {
    if (followerSet.has(acc.username)) {
      mutuals.push(acc);
    } else if (whitelistSet.has(acc.username)) {
      whitelistedAccounts.push(acc);
    } else {
      notFollowingBack.push(acc);
    }
  }

  const fans: IgAccount[] = [];
  for (const acc of archive.followers) {
    if (!followingSet.has(acc.username)) {
      fans.push(acc);
    }
  }

  const followersCount = archive.followers.length;
  const followingCount = archive.following.length;
  const mutualsCount = mutuals.length;
  const followBackRatio =
    followingCount > 0 ? Number(((mutualsCount / followingCount) * 100).toFixed(1)) : 0;

  return {
    mutuals,
    notFollowingBack,
    fans,
    pendingRequests: archive.pendingRequests,
    whitelistedAccounts,
    stats: {
      followersCount,
      followingCount,
      mutualsCount,
      notFollowingBackCount: notFollowingBack.length,
      fansCount: fans.length,
      pendingCount: archive.pendingRequests.length,
      whitelistedCount: whitelistedAccounts.length,
      followBackRatio,
    },
  };
}

export function diffSnapshots(older: Snapshot, newer: Snapshot): SnapshotDiff {
  const olderFollowers = new Map<string, IgAccount>();
  for (const acc of older.followers) {
    olderFollowers.set(acc.username, acc);
  }

  const newerFollowers = new Map<string, IgAccount>();
  for (const acc of newer.followers) {
    newerFollowers.set(acc.username, acc);
  }

  const olderFollowing = new Map<string, IgAccount>();
  for (const acc of older.following) {
    olderFollowing.set(acc.username, acc);
  }

  const newerFollowing = new Map<string, IgAccount>();
  for (const acc of newer.following) {
    newerFollowing.set(acc.username, acc);
  }

  const newFollowers: IgAccount[] = [];
  for (const [username, acc] of newerFollowers) {
    if (!olderFollowers.has(username)) {
      newFollowers.push(acc);
    }
  }

  const recentUnfollowers: IgAccount[] = [];
  for (const [username, acc] of olderFollowers) {
    if (!newerFollowers.has(username)) {
      recentUnfollowers.push(acc);
    }
  }

  const newFollowing: IgAccount[] = [];
  for (const [username, acc] of newerFollowing) {
    if (!olderFollowing.has(username)) {
      newFollowing.push(acc);
    }
  }

  const unfollowedByMe: IgAccount[] = [];
  for (const [username, acc] of olderFollowing) {
    if (!newerFollowing.has(username)) {
      unfollowedByMe.push(acc);
    }
  }

  return {
    olderId: older.id,
    olderLabel: older.label,
    olderDate: older.createdAt,
    newerId: newer.id,
    newerLabel: newer.label,
    newerDate: newer.createdAt,
    newFollowers,
    recentUnfollowers,
    newFollowing,
    unfollowedByMe,
  };
}

export function sortAccounts(accounts: readonly IgAccount[], sort: SortOption): IgAccount[] {
  const copy = [...accounts];
  switch (sort) {
    case 'az':
      return copy.sort((a, b) => a.username.localeCompare(b.username));
    case 'za':
      return copy.sort((a, b) => b.username.localeCompare(a.username));
    case 'newest':
      return copy.sort(
        (a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0) || a.username.localeCompare(b.username)
      );
    case 'oldest':
      return copy.sort((a, b) => {
        const ta = a.timestamp ?? Number.MAX_SAFE_INTEGER;
        const tb = b.timestamp ?? Number.MAX_SAFE_INTEGER;
        return ta - tb || a.username.localeCompare(b.username);
      });
    default:
      return copy;
  }
}

export function formatUnixDate(tsSeconds: number | null): string {
  if (!tsSeconds) return 'Tanggal tidak tersedia';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(tsSeconds * 1000));
  } catch {
    return 'Tanggal tidak tersedia';
  }
}

const CSV_FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

function escapeCsvCell(value: string): string {
  const neutralized = CSV_FORMULA_PREFIX_RE.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function buildAccountsCsv(accounts: readonly IgAccount[]): string {
  const headers = ['Username', 'Profil Instagram', 'Tanggal'];
  const rows = accounts.map((acc) => [
    acc.username,
    acc.href,
    formatUnixDate(acc.timestamp),
  ]);

  return (
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n')
  );
}

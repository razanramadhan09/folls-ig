import type {
  InstagramAccount,
  ParsedInstagramData,
  SnapshotRecord,
} from '../types/instagram';

const SNAPSHOTS_KEY = 'folls_snapshots_v1';
const WHITELIST_KEY = 'folls_whitelist_v1';
const DEACTIVATED_KEY = 'folls_deactivated_v1';
const CHECKED_KEY = 'folls_checked_v1';
const THEME_KEY = 'folls_theme_v2';
const MAX_SNAPSHOTS = 15;

// Compact on-disk tuple: [username, timestampOrNull] -> saves ~60% localStorage space
type CompactAccountTuple = [string, number | null];

interface CompactSnapshotRecord {
  v: 2;
  id: string;
  label: string;
  createdAt: number;
  followers: CompactAccountTuple[];
  following: CompactAccountTuple[];
  pendingRequests: CompactAccountTuple[];
  recentlyUnfollowedByYou: CompactAccountTuple[];
  sourceFormat: ParsedInstagramData['sourceFormat'];
}

export interface FollsBackupPayload {
  app: 'folls';
  version: 2;
  exportedAt: number;
  snapshots: CompactSnapshotRecord[];
  whitelist: string[];
  manualDeactivated: string[];
  checkedAccounts: string[];
}

function packAccount(acc: InstagramAccount): CompactAccountTuple {
  return [acc.username, acc.timestamp];
}

function unpackAccount(item: CompactAccountTuple | InstagramAccount): InstagramAccount | null {
  if (Array.isArray(item)) {
    const username = typeof item[0] === 'string' ? item[0].trim().toLowerCase() : '';
    if (!username) return null;
    const timestamp =
      typeof item[1] === 'number' && Number.isFinite(item[1]) && item[1] > 0 ? item[1] : null;
    return {
      username,
      href: `https://www.instagram.com/${username}/`,
      timestamp,
    };
  }

  if (item && typeof item === 'object' && typeof item.username === 'string') {
    const username = item.username.trim().toLowerCase();
    if (!username) return null;
    return {
      username,
      href: item.href || `https://www.instagram.com/${username}/`,
      timestamp:
        typeof item.timestamp === 'number' && Number.isFinite(item.timestamp) && item.timestamp > 0
          ? item.timestamp
          : null,
    };
  }

  return null;
}

function packSnapshot(snap: SnapshotRecord): CompactSnapshotRecord {
  return {
    v: 2,
    id: snap.id,
    label: snap.label,
    createdAt: snap.createdAt,
    followers: snap.followers.map(packAccount),
    following: snap.following.map(packAccount),
    pendingRequests: snap.pendingRequests.map(packAccount),
    recentlyUnfollowedByYou: snap.recentlyUnfollowedByYou.map(packAccount),
    sourceFormat: snap.sourceFormat,
  };
}

function unpackSnapshot(raw: unknown): SnapshotRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || typeof obj.label !== 'string') return null;

  const mapList = (list: unknown): InstagramAccount[] => {
    if (!Array.isArray(list)) return [];
    const out: InstagramAccount[] = [];
    for (const item of list) {
      const unpacked = unpackAccount(item as CompactAccountTuple | InstagramAccount);
      if (unpacked) out.push(unpacked);
    }
    return out;
  };

  return {
    id: obj.id,
    label: obj.label,
    createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : Date.now(),
    followers: mapList(obj.followers),
    following: mapList(obj.following),
    pendingRequests: mapList(obj.pendingRequests),
    recentlyUnfollowedByYou: mapList(obj.recentlyUnfollowedByYou),
    sourceFormat: (obj.sourceFormat as ParsedInstagramData['sourceFormat']) || 'zip-json',
  };
}

export function loadSnapshots(): SnapshotRecord[] {
  try {
    const raw = localStorage.getItem(SNAPSHOTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(unpackSnapshot)
      .filter((s): s is SnapshotRecord => s !== null);
  } catch {
    return [];
  }
}

export function saveSnapshots(snapshots: SnapshotRecord[]): boolean {
  const packed = snapshots.slice(0, MAX_SNAPSHOTS).map(packSnapshot);
  try {
    localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(packed));
    return true;
  } catch {
    for (let limit = Math.min(8, packed.length); limit >= 1; limit--) {
      try {
        localStorage.setItem(SNAPSHOTS_KEY, JSON.stringify(packed.slice(0, limit)));
        return true;
      } catch {
        continue;
      }
    }
    return false;
  }
}

export function createSnapshotFromParsed(
  data: ParsedInstagramData,
  customLabel?: string
): SnapshotRecord {
  const now = data.parsedAt || Date.now();
  const defaultLabel = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(now));

  return {
    id: `snap_${now}_${Math.random().toString(36).slice(2, 7)}`,
    label: customLabel || `Cek ${defaultLabel}`,
    createdAt: now,
    followers: data.followers,
    following: data.following,
    pendingRequests: data.pendingRequests,
    recentlyUnfollowedByYou: data.recentlyUnfollowedByYou,
    sourceFormat: data.sourceFormat,
  };
}

function loadStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').map((u) => u.toLowerCase())
      : [];
  } catch {
    return [];
  }
}

function saveStringArray(key: string, values: string[]): void {
  try {
    const unique = Array.from(new Set(values.map((u) => u.toLowerCase())));
    localStorage.setItem(key, JSON.stringify(unique));
  } catch {
    // ignore storage quota errors for small lists
  }
}

export function loadWhitelist(): string[] {
  return loadStringArray(WHITELIST_KEY);
}

export function saveWhitelist(usernames: string[]): void {
  saveStringArray(WHITELIST_KEY, usernames);
}

export function loadDeactivatedMarks(): string[] {
  return loadStringArray(DEACTIVATED_KEY);
}

export function saveDeactivatedMarks(usernames: string[]): void {
  saveStringArray(DEACTIVATED_KEY, usernames);
}

export function loadCheckedAccounts(): string[] {
  return loadStringArray(CHECKED_KEY);
}

export function saveCheckedAccounts(usernames: string[]): void {
  saveStringArray(CHECKED_KEY, usernames);
}

export function serializeBackup(data: {
  snapshots: SnapshotRecord[];
  whitelist: string[];
  manualDeactivated: string[];
  checkedAccounts: string[];
}): string {
  const payload: FollsBackupPayload = {
    app: 'folls',
    version: 2,
    exportedAt: Date.now(),
    snapshots: data.snapshots.map(packSnapshot),
    whitelist: Array.from(new Set(data.whitelist.map((u) => u.toLowerCase()))),
    manualDeactivated: Array.from(new Set(data.manualDeactivated.map((u) => u.toLowerCase()))),
    checkedAccounts: Array.from(new Set(data.checkedAccounts.map((u) => u.toLowerCase()))),
  };
  return JSON.stringify(payload);
}

export function parseBackup(jsonText: string): {
  snapshots: SnapshotRecord[];
  whitelist: string[];
  manualDeactivated: string[];
  checkedAccounts: string[];
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('File backup JSON tidak valid atau rusak.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Format file backup Folls tidak dikenali.');
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'folls' || !Array.isArray(obj.snapshots)) {
    throw new Error('File ini bukan file backup resmi dari Folls.');
  }

  const snapshots = obj.snapshots
    .map(unpackSnapshot)
    .filter((s): s is SnapshotRecord => s !== null)
    .sort((a, b) => b.createdAt - a.createdAt);

  if (snapshots.length === 0) {
    throw new Error('File backup tidak berisi riwayat snapshot yang valid.');
  }

  const cleanList = (arr: unknown): string[] =>
    Array.isArray(arr)
      ? Array.from(
          new Set(
            arr
              .filter((x): x is string => typeof x === 'string')
              .map((u) => u.trim().toLowerCase())
              .filter(Boolean)
          )
        )
      : [];

  return {
    snapshots,
    whitelist: cleanList(obj.whitelist),
    manualDeactivated: cleanList(obj.manualDeactivated),
    checkedAccounts: cleanList(obj.checkedAccounts),
  };
}

export function downloadBackupFile(data: {
  snapshots: SnapshotRecord[];
  whitelist: string[];
  manualDeactivated: string[];
  checkedAccounts: string[];
}): void {
  const content = serializeBackup(data);
  const blob = new Blob([content], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);

  link.href = url;
  link.download = `folls-backup-${dateTag}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function loadTheme(): 'dark' | 'light' {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // ignore
  }
  return 'light';
}

export function saveTheme(theme: 'dark' | 'light'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function clearAllLocalData(): void {
  try {
    localStorage.removeItem(SNAPSHOTS_KEY);
    localStorage.removeItem(WHITELIST_KEY);
    localStorage.removeItem(DEACTIVATED_KEY);
    localStorage.removeItem(CHECKED_KEY);
  } catch {
    // ignore
  }
}

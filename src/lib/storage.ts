import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { ParsedArchive, Snapshot } from '../types/instagram';
import { normalizeUsername } from './parser';

const DB_NAME = 'folls-analyzer-db';
const DB_VERSION = 1;
const SYNC_CHANNEL_NAME = 'folls-storage-sync';

export type StorageSyncKind = 'snapshots' | 'whitelist' | 'all';

function notifyStorageChange(kind: StorageSyncKind): void {
  if (typeof BroadcastChannel === 'undefined') return;
  try {
    const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    channel.postMessage({ kind, ts: Date.now() });
    channel.close();
  } catch {
    // Ignore BroadcastChannel errors in restricted contexts
  }
}

export function subscribeToStorageChanges(
  onChange: (kind: StorageSyncKind) => void
): () => void {
  if (typeof BroadcastChannel === 'undefined') {
    return () => {};
  }
  try {
    const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    const handler = (event: MessageEvent<{ kind?: StorageSyncKind }>) => {
      const kind = event.data?.kind;
      if (kind === 'snapshots' || kind === 'whitelist' || kind === 'all') {
        onChange(kind);
      }
    };
    channel.addEventListener('message', handler);
    return () => {
      channel.removeEventListener('message', handler);
      channel.close();
    };
  } catch {
    return () => {};
  }
}

interface FollsDBSchema extends DBSchema {
  snapshots: {
    key: string;
    value: Snapshot;
    indexes: { 'by-createdAt': number };
  };
  whitelist: {
    key: string;
    value: { username: string; addedAt: number };
  };
}

let dbPromise: Promise<IDBPDatabase<FollsDBSchema> | null> | null = null;
let storageUnavailable = false;

// In-memory fallback when IndexedDB is unavailable (e.g., restricted Incognito or quota failure)
const memorySnapshots = new Map<string, Snapshot>();
const memoryWhitelist = new Set<string>();

async function getDb(): Promise<IDBPDatabase<FollsDBSchema> | null> {
  if (storageUnavailable) return null;

  if (typeof indexedDB === 'undefined') {
    storageUnavailable = true;
    return null;
  }

  if (!dbPromise) {
    dbPromise = openDB<FollsDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('snapshots')) {
          const snapshotStore = db.createObjectStore('snapshots', { keyPath: 'id' });
          snapshotStore.createIndex('by-createdAt', 'createdAt');
        }
        if (!db.objectStoreNames.contains('whitelist')) {
          db.createObjectStore('whitelist', { keyPath: 'username' });
        }
      },
    }).catch(() => {
      storageUnavailable = true;
      return null;
    });
  }

  return dbPromise;
}

export function resetStorageStateForTests(): void {
  dbPromise = null;
  storageUnavailable = false;
  memorySnapshots.clear();
  memoryWhitelist.clear();
}

export async function isStorageAvailable(): Promise<boolean> {
  const db = await getDb();
  return db !== null && !storageUnavailable;
}

export function createSnapshotFromArchive(
  archive: ParsedArchive,
  customLabel?: string
): Snapshot {
  const now = archive.parsedAt || Date.now();
  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(now));

  return {
    id: `snap_${now}_${Math.random().toString(36).slice(2, 7)}`,
    label: customLabel?.trim() || `Arsip ${formattedDate}`,
    createdAt: now,
    followers: archive.followers,
    following: archive.following,
    pendingRequests: archive.pendingRequests,
    detectedFiles: archive.detectedFiles,
    warnings: archive.warnings,
  };
}

export async function listSnapshots(): Promise<{
  snapshots: Snapshot[];
  persisted: boolean;
}> {
  const db = await getDb();
  if (!db) {
    const snapshots = Array.from(memorySnapshots.values()).sort(
      (a, b) => b.createdAt - a.createdAt
    );
    return { snapshots, persisted: false };
  }

  try {
    const all = await db.getAll('snapshots');
    all.sort((a, b) => b.createdAt - a.createdAt);
    return { snapshots: all, persisted: true };
  } catch {
    storageUnavailable = true;
    const snapshots = Array.from(memorySnapshots.values()).sort(
      (a, b) => b.createdAt - a.createdAt
    );
    return { snapshots, persisted: false };
  }
}

export async function saveSnapshot(snapshot: Snapshot): Promise<{ persisted: boolean }> {
  memorySnapshots.set(snapshot.id, snapshot);

  const db = await getDb();
  if (!db) {
    return { persisted: false };
  }

  try {
    await db.put('snapshots', snapshot);
    notifyStorageChange('snapshots');
    return { persisted: true };
  } catch {
    storageUnavailable = true;
    return { persisted: false };
  }
}

export async function renameSnapshot(id: string, newLabel: string): Promise<Snapshot | null> {
  const trimmed = newLabel.trim();
  if (!trimmed) return null;

  const db = await getDb();
  if (!db) {
    const existing = memorySnapshots.get(id);
    if (!existing) return null;
    const updated: Snapshot = { ...existing, label: trimmed };
    memorySnapshots.set(id, updated);
    return updated;
  }

  try {
    const existing = await db.get('snapshots', id);
    if (!existing) return null;
    const updated: Snapshot = { ...existing, label: trimmed };
    await db.put('snapshots', updated);
    memorySnapshots.set(id, updated);
    notifyStorageChange('snapshots');
    return updated;
  } catch {
    storageUnavailable = true;
    const existing = memorySnapshots.get(id);
    if (!existing) return null;
    const updated: Snapshot = { ...existing, label: trimmed };
    memorySnapshots.set(id, updated);
    return updated;
  }
}

export async function deleteSnapshot(id: string): Promise<void> {
  memorySnapshots.delete(id);

  const db = await getDb();
  if (!db) return;

  try {
    await db.delete('snapshots', id);
    notifyStorageChange('snapshots');
  } catch {
    storageUnavailable = true;
  }
}

export async function listWhitelist(): Promise<{
  usernames: string[];
  persisted: boolean;
}> {
  const db = await getDb();
  if (!db) {
    return {
      usernames: Array.from(memoryWhitelist.values()).sort(),
      persisted: false,
    };
  }

  try {
    const rows = await db.getAll('whitelist');
    return {
      usernames: rows.map((r) => r.username).sort(),
      persisted: true,
    };
  } catch {
    storageUnavailable = true;
    return {
      usernames: Array.from(memoryWhitelist.values()).sort(),
      persisted: false,
    };
  }
}

export async function addToWhitelist(rawUsername: string): Promise<string[]> {
  const username = normalizeUsername(rawUsername);
  if (!username) {
    const current = await listWhitelist();
    return current.usernames;
  }

  memoryWhitelist.add(username);

  const db = await getDb();
  if (db) {
    try {
      await db.put('whitelist', { username, addedAt: Date.now() });
      notifyStorageChange('whitelist');
    } catch {
      storageUnavailable = true;
    }
  }

  const next = await listWhitelist();
  return next.usernames;
}

export async function removeFromWhitelist(rawUsername: string): Promise<string[]> {
  const username = normalizeUsername(rawUsername);
  if (!username) {
    const current = await listWhitelist();
    return current.usernames;
  }

  memoryWhitelist.delete(username);

  const db = await getDb();
  if (db) {
    try {
      await db.delete('whitelist', username);
      notifyStorageChange('whitelist');
    } catch {
      storageUnavailable = true;
    }
  }

  const next = await listWhitelist();
  return next.usernames;
}

export async function clearAllLocalData(): Promise<void> {
  memorySnapshots.clear();
  memoryWhitelist.clear();

  const db = await getDb();
  if (!db) return;

  try {
    await db.clear('snapshots');
    await db.clear('whitelist');
    notifyStorageChange('all');
  } catch {
    storageUnavailable = true;
  }
}

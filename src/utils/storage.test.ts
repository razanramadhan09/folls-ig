import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearAllLocalData,
  loadCheckedAccounts,
  loadSnapshots,
  parseBackup,
  saveCheckedAccounts,
  saveSnapshots,
  serializeBackup,
} from './storage';
import type { SnapshotRecord } from '../types/instagram';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
}

const sampleSnapshot: SnapshotRecord = {
  id: 'snap_1',
  label: 'Cek 20 Des 2026',
  createdAt: 1797760000000,
  followers: [
    { username: 'alice', href: 'https://www.instagram.com/alice/', timestamp: 1700000001 },
  ],
  following: [
    { username: 'alice', href: 'https://www.instagram.com/alice/', timestamp: 1700000001 },
    { username: 'bob', href: 'https://www.instagram.com/bob/', timestamp: null },
  ],
  pendingRequests: [],
  recentlyUnfollowedByYou: [],
  sourceFormat: 'zip-json',
};

describe('Compact Storage & Backup/Restore', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    clearAllLocalData();
  });

  it('stores snapshots in compact tuple format and restores full InstagramAccount objects', () => {
    saveSnapshots([sampleSnapshot]);

    const raw = localStorage.getItem('folls_snapshots_v1') ?? '';
    expect(raw).not.toContain('https://www.instagram.com/alice/');

    const loaded = loadSnapshots();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].followers[0]).toEqual({
      username: 'alice',
      href: 'https://www.instagram.com/alice/',
      timestamp: 1700000001,
    });
    expect(loaded[0].following[1]).toEqual({
      username: 'bob',
      href: 'https://www.instagram.com/bob/',
      timestamp: null,
    });
  });

  it('remains backwards-compatible with v1 verbose snapshot records', () => {
    localStorage.setItem('folls_snapshots_v1', JSON.stringify([sampleSnapshot]));
    const loaded = loadSnapshots();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].following[0].username).toBe('alice');
  });

  it('round-trips Backup JSON export and restore cleanly', () => {
    const json = serializeBackup({
      snapshots: [sampleSnapshot],
      whitelist: ['NajwaShihab'],
      manualDeactivated: ['viona.hiatus'],
      checkedAccounts: ['bob'],
    });

    const restored = parseBackup(json);
    expect(restored.snapshots).toHaveLength(1);
    expect(restored.snapshots[0].followers[0].username).toBe('alice');
    expect(restored.whitelist).toEqual(['najwashihab']);
    expect(restored.manualDeactivated).toEqual(['viona.hiatus']);
    expect(restored.checkedAccounts).toEqual(['bob']);
  });

  it('rejects non-Folls JSON files on backup restore', () => {
    expect(() => parseBackup('{"hello":"world"}')).toThrow(/bukan file backup/i);
  });

  it('persists checked accounts list', () => {
    saveCheckedAccounts(['UserA', 'usera', 'userB']);
    expect(loadCheckedAccounts()).toEqual(['usera', 'userb']);
  });
});

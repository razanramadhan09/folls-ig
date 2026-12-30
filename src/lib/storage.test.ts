import { beforeEach, describe, expect, it } from 'vitest';
import {
  addToWhitelist,
  clearAllLocalData,
  deleteSnapshot,
  listSnapshots,
  listWhitelist,
  removeFromWhitelist,
  renameSnapshot,
  resetStorageStateForTests,
  saveSnapshot,
} from './storage';
import type { Snapshot } from '../types/instagram';

const makeSnap = (id: string, label: string, createdAt: number): Snapshot => ({
  id,
  label,
  createdAt,
  followers: [{ username: 'alice', href: 'https://www.instagram.com/alice/', timestamp: 1700000001 }],
  following: [
    { username: 'alice', href: 'https://www.instagram.com/alice/', timestamp: 1700000001 },
    { username: 'bob', href: 'https://www.instagram.com/bob/', timestamp: 1700000002 },
  ],
  pendingRequests: [],
});

describe('storage.ts — IndexedDB wrapper & memory fallback', () => {
  beforeEach(() => {
    resetStorageStateForTests();
  });

  it('falls back safely to in-memory store when IndexedDB is unavailable (e.g. jsdom / restricted Incognito)', async () => {
    const snap1 = makeSnap('s1', 'Minggu Lalu', 1000);
    const snap2 = makeSnap('s2', 'Hari Ini', 2000);

    const r1 = await saveSnapshot(snap1);
    await saveSnapshot(snap2);
    expect(r1.persisted).toBe(false);

    const listed = await listSnapshots();
    expect(listed.persisted).toBe(false);
    expect(listed.snapshots.map((s) => s.id)).toEqual(['s2', 's1']);

    const renamed = await renameSnapshot('s2', 'Desember 2026');
    expect(renamed?.label).toBe('Desember 2026');

    await deleteSnapshot('s1');
    const afterDelete = await listSnapshots();
    expect(afterDelete.snapshots.map((s) => s.label)).toEqual(['Desember 2026']);

    await clearAllLocalData();
    const afterClear = await listSnapshots();
    expect(afterClear.snapshots).toHaveLength(0);
  });

  it('manages normalized whitelist entries cleanly', async () => {
    await addToWhitelist('@NajwaShihab ');
    await addToWhitelist('najwashihab');
    await addToWhitelist('folkative');

    const wl = await listWhitelist();
    expect(wl.usernames).toEqual(['folkative', 'najwashihab']);

    const afterRemove = await removeFromWhitelist('@Folkative');
    expect(afterRemove).toEqual(['najwashihab']);
  });
});

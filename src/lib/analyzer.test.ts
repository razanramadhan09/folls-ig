import { describe, expect, it } from 'vitest';
import {
  analyzeArchive,
  buildAccountsCsv,
  diffSnapshots,
  sortAccounts,
} from './analyzer';
import type { IgAccount, ParsedArchive, Snapshot } from '../types/instagram';

const acc = (username: string, timestamp: number | null = 1700000000): IgAccount => ({
  username,
  href: `https://www.instagram.com/${username}/`,
  timestamp,
});

describe('analyzer.ts — analyzeArchive & whitelist', () => {
  it('computes mutuals, notFollowingBack (excluding whitelist), fans, pendingRequests, and followBackRatio', () => {
    const archive: ParsedArchive = {
      followers: [acc('alice', 100), acc('bob', 200), acc('fan_one', 300)],
      following: [
        acc('alice', 100),
        acc('bob', 200),
        acc('celeb_ignored', 250),
        acc('not_follback_1', 400),
      ],
      pendingRequests: [acc('private_req', 500)],
      detectedFiles: ['followers_1.json', 'following.json', 'pending_follow_requests.json'],
      parsedAt: Date.now(),
      warnings: [],
    };

    const result = analyzeArchive(archive, ['@Celeb_Ignored ']);

    expect(result.mutuals.map((a) => a.username)).toEqual(['alice', 'bob']);
    expect(result.notFollowingBack.map((a) => a.username)).toEqual(['not_follback_1']);
    expect(result.whitelistedAccounts.map((a) => a.username)).toEqual(['celeb_ignored']);
    expect(result.fans.map((a) => a.username)).toEqual(['fan_one']);
    expect(result.pendingRequests.map((a) => a.username)).toEqual(['private_req']);

    expect(result.stats).toEqual({
      followersCount: 3,
      followingCount: 4,
      mutualsCount: 2,
      notFollowingBackCount: 1,
      fansCount: 1,
      pendingCount: 1,
      whitelistedCount: 1,
      followBackRatio: 50,
    });
  });

  it('handles 0-followers / 0-following edge cases without NaN', () => {
    const zeroAll = analyzeArchive({ followers: [], following: [], pendingRequests: [] });
    expect(zeroAll.stats.followBackRatio).toBe(0);
    expect(zeroAll.notFollowingBack).toEqual([]);
  });
});

describe('analyzer.ts — diffSnapshots', () => {
  it('detects newFollowers, recentUnfollowers, newFollowing, and unfollowedByMe accurately', () => {
    const older: Snapshot = {
      id: 'snap_old',
      label: '2 Minggu Lalu',
      createdAt: 1000,
      followers: [acc('alice', 10), acc('bob', 20), acc('unfollower_a', 30)],
      following: [acc('alice', 10), acc('old_follow', 40)],
      pendingRequests: [],
    };

    const newer: Snapshot = {
      id: 'snap_new',
      label: 'Hari Ini',
      createdAt: 2000,
      followers: [acc('alice', 10), acc('bob', 20), acc('new_fan_b', 50)],
      following: [acc('alice', 10), acc('new_follow_c', 60)],
      pendingRequests: [],
    };

    const diff = diffSnapshots(older, newer);

    expect(diff.recentUnfollowers.map((a) => a.username)).toEqual(['unfollower_a']);
    expect(diff.newFollowers.map((a) => a.username)).toEqual(['new_fan_b']);
    expect(diff.newFollowing.map((a) => a.username)).toEqual(['new_follow_c']);
    expect(diff.unfollowedByMe.map((a) => a.username)).toEqual(['old_follow']);
  });
});

describe('analyzer.ts — sorting, CSV export & 20k scale performance', () => {
  it('sorts by az, za, newest, and oldest', () => {
    const list = [acc('charlie', 100), acc('alpha', 300), acc('bravo', null)];

    expect(sortAccounts(list, 'az').map((a) => a.username)).toEqual(['alpha', 'bravo', 'charlie']);
    expect(sortAccounts(list, 'za').map((a) => a.username)).toEqual(['charlie', 'bravo', 'alpha']);
    expect(sortAccounts(list, 'newest').map((a) => a.username)).toEqual(['alpha', 'charlie', 'bravo']);
    expect(sortAccounts(list, 'oldest').map((a) => a.username)).toEqual(['charlie', 'alpha', 'bravo']);
  });

  it('builds UTF-8 BOM CSV without @ prefix on Username and neutralizes CSV formula injection', () => {
    const csv = buildAccountsCsv([acc('alice', 1700000000)]);
    expect(csv.startsWith('\uFEFFUsername,Profil Instagram,Tanggal')).toBe(true);
    expect(csv).toContain('\nalice,https://www.instagram.com/alice/,');

    const maliciousRows: IgAccount[] = [
      { username: '=CMD|\' /C calc\'!A0', href: 'https://www.instagram.com/x/', timestamp: null },
      { username: '+1+1', href: 'https://www.instagram.com/x/', timestamp: null },
      { username: '-SUM(A1)', href: 'https://www.instagram.com/x/', timestamp: null },
      { username: '@SUM(1)', href: 'https://www.instagram.com/x/', timestamp: null },
      { username: '\t=1', href: 'https://www.instagram.com/x/', timestamp: null },
      { username: '\r=1', href: 'https://www.instagram.com/x/', timestamp: null },
    ];

    const safeCsv = buildAccountsCsv(maliciousRows);
    const lines = safeCsv.split('\n').slice(1);

    expect(lines[0]).toMatch(/^'=CMD\|/);
    expect(lines[1]).toMatch(/^'\+1\+1,/);
    expect(lines[2]).toMatch(/^'-SUM\(A1\),/);
    expect(lines[3]).toMatch(/^'@SUM\(1\),/);
    expect(lines[4]).toMatch(/^'\t=1,/);
    expect(lines[5]).toBe('"\'\r=1",https://www.instagram.com/x/,Tanggal tidak tersedia');
  });

  it('analyzes and diffs 20,000+ accounts in O(n) well under 1.5s', () => {
    const count = 20_000;
    const followers: IgAccount[] = [];
    const following: IgAccount[] = [];
    const newerFollowers: IgAccount[] = [];

    for (let i = 0; i < count; i++) {
      followers.push(acc(`user_${i}`, 1700000000 + i));
      following.push(acc(`user_${i + 5000}`, 1700000000 + i));
      if (i >= 500) {
        newerFollowers.push(acc(`user_${i}`, 1700000000 + i));
      }
    }
    for (let i = 0; i < 300; i++) {
      newerFollowers.push(acc(`new_user_${i}`, 1750000000 + i));
    }

    const start = performance.now();
    const analysis = analyzeArchive({ followers, following, pendingRequests: [] }, ['user_20001']);
    const diff = diffSnapshots(
      { id: '1', label: 'Old', createdAt: 1, followers, following, pendingRequests: [] },
      { id: '2', label: 'New', createdAt: 2, followers: newerFollowers, following, pendingRequests: [] }
    );
    const elapsedMs = performance.now() - start;

    expect(analysis.stats.mutualsCount).toBe(15_000);
    expect(analysis.stats.notFollowingBackCount).toBe(4_999);
    expect(analysis.stats.whitelistedCount).toBe(1);
    expect(diff.recentUnfollowers).toHaveLength(500);
    expect(diff.newFollowers).toHaveLength(300);
    expect(elapsedMs).toBeLessThan(1500);
  });
});

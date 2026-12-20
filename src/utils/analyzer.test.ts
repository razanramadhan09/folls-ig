import { describe, expect, it } from 'vitest';
import { analyzeInstagramData, compareSnapshots, sortAccounts } from './analyzer';
import type { InstagramAccount, SnapshotRecord } from '../types/instagram';

const acc = (username: string, timestamp: number | null = 1700000000): InstagramAccount => ({
  username,
  href: `https://www.instagram.com/${username}/`,
  timestamp,
});

describe('Analyzer & Snapshot Comparison (5 Exclusive Categories)', () => {
  it('separates neverFollowed, deactivated, notFollowedBackByYou, mutuals, and excludes known unfollowers', () => {
    const followers = [acc('alice'), acc('bob'), acc('fan1')];
    const following = [
      acc('alice'),
      acc('bob'),
      acc('celeb1'),
      acc('deactivated_friend'),
      acc('instagramuser'),
      acc('ex_follower'),
    ];

    const result = analyzeInstagramData(
      followers,
      following,
      [],
      [],
      ['deactivated_friend'],
      ['ex_follower']
    );

    expect(result.mutuals.map((a) => a.username)).toEqual(['alice', 'bob']);
    expect(result.neverFollowed.map((a) => a.username)).toEqual(['celeb1']);
    expect(result.detectedDeactivatedInSnapshot.map((a) => a.username)).toEqual([
      'deactivated_friend',
      'instagramuser',
    ]);
    expect(result.notFollowedBackByYou.map((a) => a.username)).toEqual(['fan1']);
    expect(result.stats.followersCount).toBe(3);
    expect(result.stats.followingCount).toBe(6);
    expect(result.stats.mutualsCount).toBe(2);
    expect(result.stats.neverFollowedCount).toBe(1);
    expect(result.stats.notFollowedBackByYouCount).toBe(1);
  });

  it('distinguishes unfollowed, deactivated_or_blocked, and likely_renamed across snapshots', () => {
    const prev: SnapshotRecord = {
      id: 'snap_1',
      label: 'Minggu Lalu',
      createdAt: 1000,
      followers: [
        acc('mutual_stay', 1700000001),
        acc('active_unfollower', 1700000002),
        acc('deactivated_mutual', 1700000003),
        acc('old_handle', 1700000999),
        acc('vanished_fan', 1700000005),
      ],
      following: [
        acc('mutual_stay', 1700000001),
        acc('active_unfollower', 1700000002),
        acc('deactivated_mutual', 1700000003),
        acc('old_handle', 1700000999),
      ],
      pendingRequests: [],
      recentlyUnfollowedByYou: [],
      sourceFormat: 'zip-json',
    };

    const curr: SnapshotRecord = {
      id: 'snap_2',
      label: 'Hari Ini',
      createdAt: 2000,
      followers: [
        acc('mutual_stay', 1700000001),
        acc('new_handle', 1700000999), // Exact same follow timestamp -> renamed
        acc('brand_new_fan', 1700005000),
      ],
      following: [
        acc('mutual_stay', 1700000001),
        acc('active_unfollower', 1700000002),
        acc('new_handle', 1700000999),
      ],
      pendingRequests: [],
      recentlyUnfollowedByYou: [],
      sourceFormat: 'zip-json',
    };

    const diff = compareSnapshots(prev, curr);

    expect(diff.lostFollowerBreakdown.unfollowed.map((a) => a.username)).toEqual([
      'active_unfollower',
      'vanished_fan',
    ]);
    expect(diff.lostFollowerBreakdown.deactivatedOrBlocked.map((a) => a.username)).toEqual([
      'deactivated_mutual',
    ]);
    expect(diff.lostFollowerBreakdown.likelyRenamed).toHaveLength(1);
    expect(diff.lostFollowerBreakdown.likelyRenamed[0].username).toBe('old_handle');
    expect(diff.lostFollowerBreakdown.likelyRenamed[0].possibleNewUsername).toBe('new_handle');

    // Renamed handle should not pollute newFollowers
    expect(diff.newFollowers.map((a) => a.username)).toEqual(['brand_new_fan']);

    // Net follower delta excluding renames must equal true curr.followers.length - prev.followers.length
    const netDelta =
      diff.newFollowers.length -
      (diff.unfollowedYou.length - diff.lostFollowerBreakdown.likelyRenamed.length);
    expect(netDelta).toBe(curr.followers.length - prev.followers.length);
  });

  it('moves manually marked deactivated account from unfollowed to deactivatedOrBlocked', () => {
    const prev: SnapshotRecord = {
      id: 'snap_1',
      label: 'Lalu',
      createdAt: 1000,
      followers: [acc('fan_off', 1700000010)],
      following: [],
      pendingRequests: [],
      recentlyUnfollowedByYou: [],
      sourceFormat: 'zip-json',
    };
    const curr: SnapshotRecord = {
      id: 'snap_2',
      label: 'Kini',
      createdAt: 2000,
      followers: [],
      following: [],
      pendingRequests: [],
      recentlyUnfollowedByYou: [],
      sourceFormat: 'zip-json',
    };

    const withoutMark = compareSnapshots(prev, curr, []);
    expect(withoutMark.lostFollowerBreakdown.unfollowed.map((a) => a.username)).toEqual(['fan_off']);

    const withMark = compareSnapshots(prev, curr, ['fan_off']);
    expect(withMark.lostFollowerBreakdown.deactivatedOrBlocked.map((a) => a.username)).toEqual([
      'fan_off',
    ]);
    expect(withMark.lostFollowerBreakdown.unfollowed).toHaveLength(0);
  });

  it('sorts accounts cleanly by timestamp and username', () => {
    const list = [acc('charlie', 100), acc('alpha', 300), acc('bravo', 200)];
    expect(sortAccounts(list, 'newest').map((a) => a.username)).toEqual(['alpha', 'bravo', 'charlie']);
    expect(sortAccounts(list, 'oldest').map((a) => a.username)).toEqual(['charlie', 'bravo', 'alpha']);
    expect(sortAccounts(list, 'az').map((a) => a.username)).toEqual(['alpha', 'bravo', 'charlie']);
    expect(sortAccounts(list, 'za').map((a) => a.username)).toEqual(['charlie', 'bravo', 'alpha']);
  });
});

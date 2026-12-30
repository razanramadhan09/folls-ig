import { describe, expect, it } from 'vitest';
import { analyzeArchive, diffSnapshots } from './analyzer';
import { createDemoSnapshots } from './demo-data';

describe('demo-data.ts — Mode Demo generator', () => {
  it('generates two realistic snapshots with full analysis and diffing coverage', () => {
    const { older, newer } = createDemoSnapshots();

    expect(older.label).toBe('2 Minggu Lalu');
    expect(newer.label).toBe('Hari Ini');
    expect(older.createdAt).toBeLessThan(newer.createdAt);

    const analysis = analyzeArchive(newer);
    expect(analysis.mutuals.length).toBeGreaterThan(15);
    expect(analysis.notFollowingBack.length).toBeGreaterThan(10);
    expect(analysis.fans.length).toBeGreaterThan(5);
    expect(analysis.pendingRequests.length).toBe(3);
    expect(analysis.stats.followBackRatio).toBeGreaterThan(0);

    const diff = diffSnapshots(older, newer);
    expect(diff.recentUnfollowers.length).toBe(5);
    expect(diff.newFollowers.length).toBe(4);
    expect(diff.newFollowing.length).toBe(3);
    expect(diff.unfollowedByMe.length).toBe(4);
  });
});

import type {
  AnalysisResult,
  InstagramAccount,
  LostFollowerAccount,
  SnapshotDiffResult,
  SnapshotRecord,
  SortOption,
} from '../types/instagram';

export const DELETED_USERNAME_PATTERN = /^(__deleted__|instagramuser$)/i;

export function analyzeInstagramData(
  followers: InstagramAccount[],
  following: InstagramAccount[],
  pendingRequests: InstagramAccount[] = [],
  recentlyUnfollowedByYou: InstagramAccount[] = [],
  manualDeactivatedUsernames: string[] = [],
  knownUnfollowerUsernames: string[] = []
): AnalysisResult {
  const followerSet = new Set(followers.map((f) => f.username));
  const followingSet = new Set(following.map((f) => f.username));
  const manualDeactivatedSet = new Set(
    manualDeactivatedUsernames.map((u) => u.toLowerCase())
  );
  const knownUnfollowerSet = new Set(
    knownUnfollowerUsernames.map((u) => u.toLowerCase())
  );

  const neverFollowed: InstagramAccount[] = [];
  const detectedDeactivatedInSnapshot: LostFollowerAccount[] = [];
  const mutuals: InstagramAccount[] = [];

  for (const acc of following) {
    if (DELETED_USERNAME_PATTERN.test(acc.username)) {
      detectedDeactivatedInSnapshot.push({
        ...acc,
        status: 'deactivated_or_blocked',
        reason: 'Akun terhapus oleh Instagram',
      });
      continue;
    }

    if (manualDeactivatedSet.has(acc.username) && !followerSet.has(acc.username)) {
      detectedDeactivatedInSnapshot.push({
        ...acc,
        status: 'deactivated_or_blocked',
        reason: 'Ditandai nonaktif oleh Anda',
      });
      continue;
    }

    if (followerSet.has(acc.username)) {
      mutuals.push(acc);
    } else if (!knownUnfollowerSet.has(acc.username)) {
      // Exclude accounts already shown in "Unfollow Kamu" so no account appears twice
      neverFollowed.push(acc);
    }
  }

  const notFollowedBackByYou = followers.filter((acc) => !followingSet.has(acc.username));

  const followersCount = followers.length;
  const followingCount = following.length;
  const ratio = followingCount > 0 ? Number((followersCount / followingCount).toFixed(2)) : followersCount;
  const followBackRate =
    followingCount > 0 ? Math.round((mutuals.length / followingCount) * 100) : 0;

  return {
    neverFollowed,
    detectedDeactivatedInSnapshot,
    notFollowedBackByYou,
    mutuals,
    pendingRequests,
    recentlyUnfollowedByYou,
    stats: {
      followersCount,
      followingCount,
      mutualsCount: mutuals.length,
      neverFollowedCount: neverFollowed.length,
      notFollowedBackByYouCount: notFollowedBackByYou.length,
      pendingCount: pendingRequests.length,
      ratio,
      followBackRate,
    },
  };
}

export function compareSnapshots(
  previous: SnapshotRecord,
  current: SnapshotRecord,
  manualDeactivatedUsernames: string[] = []
): SnapshotDiffResult {
  const prevFollowersMap = new Map(previous.followers.map((a) => [a.username, a]));
  const currFollowersMap = new Map(current.followers.map((a) => [a.username, a]));
  const prevFollowingMap = new Map(previous.following.map((a) => [a.username, a]));
  const currFollowingMap = new Map(current.following.map((a) => [a.username, a]));
  const recentlyUnfollowedSet = new Set(
    current.recentlyUnfollowedByYou.map((a) => a.username)
  );
  const manualDeactivatedSet = new Set(
    manualDeactivatedUsernames.map((u) => u.toLowerCase())
  );

  const rawLostFollowers: InstagramAccount[] = [];
  for (const [username, acc] of prevFollowersMap) {
    if (!currFollowersMap.has(username)) {
      rawLostFollowers.push(acc);
    }
  }

  const rawNewFollowers: InstagramAccount[] = [];
  for (const [username, acc] of currFollowersMap) {
    if (!prevFollowersMap.has(username)) {
      rawNewFollowers.push(acc);
    }
  }

  // Detect probable username renames by matching unique identical follow timestamps
  const lostTsCounts = new Map<number, number>();
  for (const acc of rawLostFollowers) {
    if (acc.timestamp) {
      lostTsCounts.set(acc.timestamp, (lostTsCounts.get(acc.timestamp) ?? 0) + 1);
    }
  }

  const newByUniqueTs = new Map<number, InstagramAccount>();
  const newTsCounts = new Map<number, number>();
  for (const acc of rawNewFollowers) {
    if (acc.timestamp) {
      newTsCounts.set(acc.timestamp, (newTsCounts.get(acc.timestamp) ?? 0) + 1);
    }
  }
  for (const acc of rawNewFollowers) {
    if (acc.timestamp && newTsCounts.get(acc.timestamp) === 1 && lostTsCounts.get(acc.timestamp) === 1) {
      newByUniqueTs.set(acc.timestamp, acc);
    }
  }

  const renamedNewUsernames = new Set<string>();
  const unfollowedYou: LostFollowerAccount[] = [];

  for (const acc of rawLostFollowers) {
    const username = acc.username;

    if (manualDeactivatedSet.has(username)) {
      unfollowedYou.push({
        ...acc,
        status: 'deactivated_or_blocked',
        reason: 'Ditandai nonaktif oleh Anda',
      });
      continue;
    }

    if (DELETED_USERNAME_PATTERN.test(username)) {
      unfollowedYou.push({
        ...acc,
        status: 'deactivated_or_blocked',
        reason: 'Akun terhapus oleh Instagram',
      });
      continue;
    }

    const renamedMatch = acc.timestamp ? newByUniqueTs.get(acc.timestamp) : undefined;
    if (renamedMatch) {
      renamedNewUsernames.add(renamedMatch.username);
      unfollowedYou.push({
        ...acc,
        status: 'likely_renamed',
        possibleNewUsername: renamedMatch.username,
        reason: `Ganti username ke @${renamedMatch.username}`,
      });
      continue;
    }

    const wasFollowing = prevFollowingMap.has(username);
    const stillFollowing = currFollowingMap.has(username);
    const youUnfollowedThem = recentlyUnfollowedSet.has(username);

    if (wasFollowing && !stillFollowing && !youUnfollowedThem) {
      // Mutual disappeared from BOTH followers and following at once -> deactivated / deleted / blocked
      unfollowedYou.push({
        ...acc,
        status: 'deactivated_or_blocked',
        wasMutual: true,
        reason: 'Hilang dari followers & following sekaligus (nonaktif, dihapus, atau memblokir)',
      });
    } else if (stillFollowing) {
      unfollowedYou.push({
        ...acc,
        status: 'unfollowed',
        wasMutual: true,
        reason: 'Berhenti follow kamu (masih ada di following kamu)',
      });
    } else if (wasFollowing && youUnfollowedThem) {
      unfollowedYou.push({
        ...acc,
        status: 'unfollowed',
        wasMutual: true,
        reason: 'Berhenti follow kamu',
      });
    } else {
      // Was a follower you didn't follow back, now gone from followers
      unfollowedYou.push({
        ...acc,
        status: 'unfollowed',
        wasMutual: false,
        reason: 'Berhenti follow kamu (tidak kamu ikuti sebelumnya — klik Nonaktif jika profil mati)',
      });
    }
  }

  const newFollowers = rawNewFollowers.filter((a) => !renamedNewUsernames.has(a.username));

  const youUnfollowed: InstagramAccount[] = [];
  for (const [username, acc] of prevFollowingMap) {
    if (!currFollowingMap.has(username)) {
      youUnfollowed.push(acc);
    }
  }

  const youFollowed: InstagramAccount[] = [];
  for (const [username, acc] of currFollowingMap) {
    if (!prevFollowingMap.has(username)) {
      youFollowed.push(acc);
    }
  }

  const lostFollowerBreakdown = {
    unfollowed: unfollowedYou.filter((a) => a.status === 'unfollowed'),
    deactivatedOrBlocked: unfollowedYou.filter((a) => a.status === 'deactivated_or_blocked'),
    likelyRenamed: unfollowedYou.filter((a) => a.status === 'likely_renamed'),
  };

  return {
    previousSnapshotId: previous.id,
    previousLabel: previous.label,
    previousDate: previous.createdAt,
    currentSnapshotId: current.id,
    currentLabel: current.label,
    currentDate: current.createdAt,
    unfollowedYou,
    lostFollowerBreakdown,
    newFollowers,
    youUnfollowed,
    youFollowed,
  };
}

export function sortAccounts<T extends InstagramAccount>(accounts: T[], sort: SortOption): T[] {
  const copy = [...accounts];
  switch (sort) {
    case 'newest':
      return copy.sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0) || a.username.localeCompare(b.username));
    case 'oldest':
      return copy.sort((a, b) => {
        const ta = a.timestamp ?? Number.MAX_SAFE_INTEGER;
        const tb = b.timestamp ?? Number.MAX_SAFE_INTEGER;
        return ta - tb || a.username.localeCompare(b.username);
      });
    case 'az':
      return copy.sort((a, b) => a.username.localeCompare(b.username));
    case 'za':
      return copy.sort((a, b) => b.username.localeCompare(a.username));
    default:
      return copy;
  }
}

export function formatUnixTimestamp(tsSeconds: number | null): string {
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

export function formatDateTime(tsMs: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(tsMs));
  } catch {
    return '-';
  }
}

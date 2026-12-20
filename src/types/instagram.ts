export interface InstagramAccount {
  username: string;
  href: string;
  timestamp: number | null; // Unix timestamp in seconds
}

export type LostFollowerStatus =
  | 'unfollowed'
  | 'deactivated_or_blocked'
  | 'likely_renamed';

export interface LostFollowerAccount extends InstagramAccount {
  status: LostFollowerStatus;
  reason: string;
  wasMutual?: boolean;
  possibleNewUsername?: string;
}

export interface ParsedInstagramData {
  followers: InstagramAccount[];
  following: InstagramAccount[];
  pendingRequests: InstagramAccount[];
  recentlyUnfollowedByYou: InstagramAccount[];
  sourceFormat: 'zip-json' | 'zip-html' | 'files-json' | 'files-html' | 'demo';
  detectedFiles: string[];
  parsedAt: number; // Unix timestamp in milliseconds
}

export interface SnapshotRecord {
  id: string;
  label: string;
  createdAt: number; // Unix timestamp in milliseconds
  followers: InstagramAccount[];
  following: InstagramAccount[];
  pendingRequests: InstagramAccount[];
  recentlyUnfollowedByYou: InstagramAccount[];
  sourceFormat: ParsedInstagramData['sourceFormat'];
}

export interface AnalysisResult {
  neverFollowed: InstagramAccount[]; // You follow them, they don't follow you (excluding deactivated & known unfollowers)
  detectedDeactivatedInSnapshot: LostFollowerAccount[]; // Deleted placeholder or manually marked deactivated
  notFollowedBackByYou: InstagramAccount[]; // They follow you, you don't follow them back
  mutuals: InstagramAccount[]; // Mutual followers
  pendingRequests: InstagramAccount[];
  recentlyUnfollowedByYou: InstagramAccount[];
  stats: {
    followersCount: number;
    followingCount: number;
    mutualsCount: number;
    neverFollowedCount: number;
    notFollowedBackByYouCount: number;
    pendingCount: number;
    ratio: number; // followers / following
    followBackRate: number; // % of following who follow back
  };
}

export interface SnapshotDiffResult {
  previousSnapshotId: string;
  previousLabel: string;
  previousDate: number;
  currentSnapshotId: string;
  currentLabel: string;
  currentDate: number;
  unfollowedYou: LostFollowerAccount[]; // All accounts in previous followers absent in current
  lostFollowerBreakdown: {
    unfollowed: LostFollowerAccount[];
    deactivatedOrBlocked: LostFollowerAccount[];
    likelyRenamed: LostFollowerAccount[];
  };
  newFollowers: InstagramAccount[]; // Not in previous followers, present in current
  youUnfollowed: InstagramAccount[]; // Were in previous following, gone in current
  youFollowed: InstagramAccount[]; // Not in previous following, present in current
}

export type AccountTab =
  | 'unfollow'
  | 'deactivated'
  | 'neverFollowed'
  | 'notFollowedBackByYou'
  | 'mutuals';

export type SortOption = 'newest' | 'oldest' | 'az' | 'za';

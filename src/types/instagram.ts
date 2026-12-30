export interface RawMetaStringListItem {
  href?: string;
  value?: string;
  timestamp?: number;
}

export interface RawMetaEntry {
  title?: string;
  media_list_data?: unknown[];
  string_list_data?: RawMetaStringListItem[];
}

export interface IgAccount {
  username: string;
  href: string;
  timestamp: number | null;
}

export type ArchiveErrorCode =
  | 'HTML_EXPORT_DETECTED'
  | 'MISSING_REQUIRED_FILES'
  | 'INVALID_JSON'
  | 'INVALID_ARCHIVE'
  | 'STORAGE_UNAVAILABLE';

export interface ParsedArchive {
  followers: IgAccount[];
  following: IgAccount[];
  pendingRequests: IgAccount[];
  detectedFiles: string[];
  parsedAt: number;
  warnings: string[];
}

export interface AnalysisStats {
  followersCount: number;
  followingCount: number;
  mutualsCount: number;
  notFollowingBackCount: number;
  fansCount: number;
  pendingCount: number;
  whitelistedCount: number;
  followBackRatio: number;
}

export interface AnalysisResult {
  mutuals: IgAccount[];
  notFollowingBack: IgAccount[];
  fans: IgAccount[];
  pendingRequests: IgAccount[];
  whitelistedAccounts: IgAccount[];
  stats: AnalysisStats;
}

export interface Snapshot {
  id: string;
  label: string;
  createdAt: number;
  followers: IgAccount[];
  following: IgAccount[];
  pendingRequests: IgAccount[];
  detectedFiles?: string[];
  warnings?: string[];
}

export interface SnapshotDiff {
  olderId: string;
  olderLabel: string;
  olderDate: number;
  newerId: string;
  newerLabel: string;
  newerDate: number;
  newFollowers: IgAccount[];
  recentUnfollowers: IgAccount[];
  newFollowing: IgAccount[];
  unfollowedByMe: IgAccount[];
}

export type AccountTab =
  | 'notFollowingBack'
  | 'mutuals'
  | 'fans'
  | 'pendingRequests'
  | 'recentUnfollowers'
  | 'newFollowers'
  | 'newFollowing'
  | 'unfollowedByMe';

export type SortOption = 'az' | 'za' | 'newest' | 'oldest';

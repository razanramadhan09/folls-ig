export type FileRole = 'followers' | 'following' | 'pending' | 'recentlyUnfollowed' | null;

export function classifyInstagramFile(filePath: string): FileRole {
  const normalized = filePath.replace(/\\/g, '/').toLowerCase();
  const fileName = normalized.split('/').pop() ?? '';

  // Ignore macOS metadata files
  if (normalized.includes('__macosx/') || fileName.startsWith('._')) {
    return null;
  }

  if (/^followers(_\d+)?\.(json|html?)$/.test(fileName)) {
    return 'followers';
  }

  if (/^following(_\d+)?\.(json|html?)$/.test(fileName)) {
    return 'following';
  }

  if (/^pending_follow_requests(_\d+)?\.(json|html?)$/.test(fileName)) {
    return 'pending';
  }

  if (/^recently_unfollowed_(accounts|profiles)(_\d+)?\.(json|html?)$/.test(fileName)) {
    return 'recentlyUnfollowed';
  }

  return null;
}

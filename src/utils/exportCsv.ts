import type { InstagramAccount, LostFollowerAccount } from '../types/instagram';
import { formatUnixTimestamp } from './analyzer';

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function isLostFollower(acc: InstagramAccount): acc is LostFollowerAccount {
  return 'status' in acc && 'reason' in acc;
}

const STATUS_LABELS: Record<LostFollowerAccount['status'], string> = {
  unfollowed: 'Unfollow Kamu',
  deactivated_or_blocked: 'Akun Nonaktif',
  likely_renamed: 'Ganti Username',
};

export function exportAccountsToCsv(
  accounts: Array<InstagramAccount | LostFollowerAccount>,
  filePrefix: string
): void {
  const hasStatus = accounts.some(isLostFollower);
  const headers = hasStatus
    ? ['Username', 'Status', 'Keterangan', 'Profil Instagram', 'Tanggal']
    : ['Username', 'Profil Instagram', 'Tanggal'];

  const rows = accounts.map((acc) => {
    if (hasStatus && isLostFollower(acc)) {
      return [
        `@${acc.username}`,
        STATUS_LABELS[acc.status],
        acc.reason,
        acc.href,
        formatUnixTimestamp(acc.timestamp),
      ];
    }
    return [
      `@${acc.username}`,
      acc.href,
      formatUnixTimestamp(acc.timestamp),
    ];
  });

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);

  link.href = url;
  link.download = `folls-${filePrefix}-${dateTag}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function copyUsernamesToClipboard(accounts: InstagramAccount[]): Promise<boolean> {
  const text = accounts.map((a) => `@${a.username}`).join('\n');
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

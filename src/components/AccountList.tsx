import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, ExternalLink, Search } from 'lucide-react';
import { motion } from 'motion/react';
import type {
  AccountTab,
  AnalysisResult,
  InstagramAccount,
  LostFollowerAccount,
  SnapshotDiffResult,
  SortOption,
} from '../types/instagram';
import { formatUnixTimestamp, sortAccounts } from '../utils/analyzer';
import { copyUsernamesToClipboard, exportAccountsToCsv } from '../utils/exportCsv';

interface AccountListProps {
  analysis: AnalysisResult;
  diff: SnapshotDiffResult | null;
  deactivatedAccounts: LostFollowerAccount[];
  manualDeactivated: string[];
  checkedAccounts: string[];
  activeTab: AccountTab;
  onChangeTab: (tab: AccountTab) => void;
  onToggleDeactivated: (username: string) => void;
  onToggleChecked: (username: string, forceChecked?: boolean) => void;
  onClearChecked: () => void;
}

const PAGE_SIZE = 50;

function isLostFollower(acc: InstagramAccount): acc is LostFollowerAccount {
  return 'status' in acc && 'reason' in acc;
}

export function AccountList({
  analysis,
  diff,
  deactivatedAccounts,
  manualDeactivated,
  checkedAccounts,
  activeTab,
  onChangeTab,
  onToggleDeactivated,
  onToggleChecked,
  onClearChecked,
}: AccountListProps) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('newest');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [copied, setCopied] = useState(false);

  const deactivatedSet = useMemo(
    () => new Set(manualDeactivated.map((u) => u.toLowerCase())),
    [manualDeactivated]
  );
  const checkedSet = useMemo(
    () => new Set(checkedAccounts.map((u) => u.toLowerCase())),
    [checkedAccounts]
  );

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeTab, search, sort]);

  const unfollowList = diff?.lostFollowerBreakdown.unfollowed ?? [];
  const renamedList = diff?.lostFollowerBreakdown.likelyRenamed ?? [];

  const tabDataMap: Record<AccountTab, Array<InstagramAccount | LostFollowerAccount>> = useMemo(
    () => ({
      unfollow: unfollowList,
      deactivated: deactivatedAccounts,
      neverFollowed: analysis.neverFollowed,
      notFollowedBackByYou: analysis.notFollowedBackByYou,
      mutuals: analysis.mutuals,
    }),
    [unfollowList, deactivatedAccounts, analysis]
  );

  // Exactly 5 clear, mutually exclusive categories — zero overlap, zero jargon
  const tabs: Array<{
    id: AccountTab;
    label: string;
    count: number;
    accent?: 'mandarin' | 'crest' | 'default';
  }> = [
    {
      id: 'unfollow',
      label: 'Unfollow Kamu',
      count: unfollowList.length,
      accent: unfollowList.length > 0 ? 'mandarin' : 'default',
    },
    {
      id: 'deactivated',
      label: 'Akun Nonaktif',
      count: deactivatedAccounts.length,
    },
    {
      id: 'neverFollowed',
      label: 'Gapernah Follow',
      count: analysis.neverFollowed.length,
      accent: 'mandarin',
    },
    {
      id: 'notFollowedBackByYou',
      label: 'Ga Kamu Follback',
      count: analysis.notFollowedBackByYou.length,
    },
    {
      id: 'mutuals',
      label: 'Mutualan',
      count: analysis.mutuals.length,
      accent: 'crest',
    },
  ];

  const isCheckableTab = activeTab === 'neverFollowed' || activeTab === 'unfollow';

  const filteredAccounts = useMemo(() => {
    const q = search.trim().replace(/^@/, '').toLowerCase();
    const list = tabDataMap[activeTab] ?? [];
    const filtered = q ? list.filter((acc) => acc.username.includes(q)) : list;
    return sortAccounts(filtered, sort);
  }, [tabDataMap, activeTab, search, sort]);

  const checkedCountInCurrentTab = useMemo(() => {
    if (!isCheckableTab) return 0;
    return (tabDataMap[activeTab] ?? []).filter((a) => checkedSet.has(a.username)).length;
  }, [isCheckableTab, tabDataMap, activeTab, checkedSet]);

  const displayedAccounts = filteredAccounts.slice(0, visibleCount);
  const remaining = filteredAccounts.length - displayedAccounts.length;

  const handleCopy = async () => {
    if (filteredAccounts.length === 0) return;
    const ok = await copyUsernamesToClipboard(filteredAccounts);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExport = () => {
    if (filteredAccounts.length === 0) return;
    exportAccountsToCsv(filteredAccounts, activeTab);
  };

  const getTabContextNote = (): string => {
    switch (activeTab) {
      case 'unfollow':
        return 'Akun yang sebelumnya ada di followers kamu lalu berhenti follow. Tidak lagi dicampur dengan Gapernah Follow atau Akun Nonaktif.';
      case 'deactivated':
        return 'Akun yang nonaktif, terhapus, atau memblokir (otomatis terdeteksi dari 2 snapshot, atau akun nonaktif sementara yang kamu pindahkan lewat tombol "Nonaktif").';
      case 'neverFollowed':
        return 'Akun yang kamu follow tapi tidak pernah follow kamu (misalnya akun selebgram, brand, atau media). Jika saat klik Buka IG profilnya tidak ditemukan, klik "Nonaktif" untuk memindahkannya ke tab Akun Nonaktif.';
      case 'notFollowedBackByYou':
        return 'Akun yang follow kamu, tetapi belum kamu follow balik.';
      case 'mutuals':
        return 'Akun yang saling follow (kamu follow mereka, mereka juga follow kamu).';
    }
  };

  const getEmptyMessage = () => {
    if (search.trim()) {
      return `Tidak ada username yang cocok dengan "${search}".`;
    }
    switch (activeTab) {
      case 'unfollow':
        return diff
          ? 'Tidak ada akun yang terdeteksi unfollow kamu sejak snapshot pembanding.'
          : 'Memerlukan minimal 2 file ZIP dari waktu berbeda (misal minggu lalu dan hari ini) untuk mengetahui siapa yang baru unfollow kamu.';
      case 'deactivated':
        return diff
          ? 'Tidak ada akun nonaktif yang terdeteksi pada perbandingan ini.'
          : 'Belum ada akun nonaktif. Unggah ZIP ke-2 nanti untuk deteksi otomatis, atau klik tombol "Nonaktif" pada akun di tab Gapernah Follow yang profilnya sudah tidak tersedia di IG.';
      case 'neverFollowed':
        return 'Semua akun yang kamu follow sudah mutualan atau dipindahkan ke kategori lain.';
      case 'notFollowedBackByYou':
        return 'Semua pengikutmu sudah kamu follow balik.';
      case 'mutuals':
        return 'Belum ada akun mutualan yang terdeteksi.';
    }
  };

  const getDatePrefix = () => {
    switch (activeTab) {
      case 'neverFollowed':
      case 'mutuals':
        return 'Kamu follow sejak';
      case 'notFollowedBackByYou':
        return 'Follow kamu sejak';
      case 'unfollow':
      case 'deactivated':
        return 'Tercatat sejak';
    }
  };

  return (
    <section aria-label="Daftar akun hasil analisis" className="pt-1">
      {/* Exactly 5 Clean Top-Level Tabs */}
      <div role="tablist" aria-label="Kategori akun" className="flex gap-1.5 overflow-x-auto pb-3">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const inactiveBadgeClass =
            tab.accent === 'mandarin'
              ? 'bg-[#FD550A]/15 text-[#D44100] dark:text-[#FF854D]'
              : tab.accent === 'crest'
                ? 'bg-[#E0F354] text-[#0B2820]'
                : 'bg-[#0D5C47]/10 text-[#3E5C52] dark:bg-white/10 dark:text-[#9CB5AC]';

          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`relative inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors sm:min-h-[38px] ${
                isActive
                  ? tab.id === 'unfollow'
                    ? 'text-white'
                    : 'text-[#FAF6EE] dark:text-[#081712]'
                  : 'text-[#3E5C52] hover:text-[#0B2820] dark:text-[#9CB5AC] dark:hover:text-[#F5F2E9]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="activeAccountTabPill"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className={`absolute inset-0 -z-0 rounded-full ${
                    tab.id === 'unfollow'
                      ? 'bg-[#FD550A]'
                      : 'bg-[#0D5C47] dark:bg-[#E0F354]'
                  }`}
                />
              )}
              <span className="relative z-10">{tab.label}</span>
              <span
                className={`font-mono-num relative z-10 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  isActive
                    ? 'bg-white/20 text-current dark:bg-[#081712]/15'
                    : inactiveBadgeClass
                }`}
              >
                {tab.count.toLocaleString('id-ID')}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main List Surface */}
      <div className="overflow-hidden rounded-[26px] bg-white/90 dark:bg-[#0F241D]">
        <div className="border-b border-[#0D5C47]/10 bg-[#0D5C47]/[0.04] px-5 py-3 text-xs leading-relaxed text-[#3E5C52] dark:border-white/10 dark:bg-[#081712]/40 dark:text-[#9CB5AC]">
          <p>{getTabContextNote()}</p>
          {activeTab === 'unfollow' && renamedList.length > 0 && (
            <p className="font-mono-num mt-1.5 text-[11px] text-[#0D5C47] dark:text-[#E0F354]">
              Dikecualikan karena hanya ganti username:{' '}
              {renamedList
                .map((r) => `@${r.username} → @${r.possibleNewUsername}`)
                .join(', ')}
            </p>
          )}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-[#0D5C47]/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-white/10">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3E5C52] dark:text-[#9CB5AC]" />
              <input
                type="text"
                aria-label="Cari username"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari @username..."
                className="min-h-[44px] w-full rounded-full border border-[#0D5C47]/20 bg-[#FAF6EE]/70 py-2 pl-10 pr-4 text-sm text-[#0B2820] placeholder-[#3E5C52]/70 focus:border-[#0D5C47] focus:bg-white sm:min-h-[38px] dark:border-[#E0F354]/20 dark:bg-[#081712] dark:text-[#F5F2E9] dark:placeholder-[#9CB5AC]/60 dark:focus:border-[#E0F354]"
              />
            </div>

            {isCheckableTab && checkedCountInCurrentTab > 0 && (
              <div className="flex items-center gap-2 text-xs text-[#0D5C47] dark:text-[#E0F354]">
                <span className="font-mono-num font-semibold">
                  {checkedCountInCurrentTab} dicek
                </span>
                <button
                  type="button"
                  onClick={onClearChecked}
                  className="underline decoration-current/40 underline-offset-4 hover:decoration-current"
                >
                  Reset
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Urutkan daftar"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="min-h-[44px] rounded-full border border-[#0D5C47]/20 bg-[#FAF6EE]/70 px-3.5 py-2 text-xs font-semibold text-[#0B2820] focus:border-[#0D5C47] sm:min-h-[38px] dark:border-[#E0F354]/20 dark:bg-[#081712] dark:text-[#F5F2E9]"
            >
              <option value="newest">Terbaru</option>
              <option value="oldest">Terlama</option>
              <option value="az">Abjad A - Z</option>
              <option value="za">Abjad Z - A</option>
            </select>

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => void handleCopy()}
              disabled={filteredAccounts.length === 0}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#0D5C47]/20 px-3.5 py-2 text-xs font-semibold text-[#0B2820] transition-colors hover:bg-[#0D5C47]/8 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[38px] dark:border-[#E0F354]/20 dark:text-[#F5F2E9] dark:hover:bg-white/5"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#0D5C47] dark:text-[#E0F354]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Tersalin' : 'Salin'}</span>
            </motion.button>

            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleExport}
              disabled={filteredAccounts.length === 0}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#0D5C47]/20 px-3.5 py-2 text-xs font-semibold text-[#0B2820] transition-colors hover:bg-[#0D5C47]/8 disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-[38px] dark:border-[#E0F354]/20 dark:text-[#F5F2E9] dark:hover:bg-white/5"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </motion.button>
          </div>
        </div>

        {/* Account rows */}
        {displayedAccounts.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#3E5C52] dark:text-[#9CB5AC]">
              {getEmptyMessage()}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#0D5C47]/10 dark:divide-white/10">
            {displayedAccounts.map((acc) => {
              const isManuallyDeactivated = deactivatedSet.has(acc.username);
              const isChecked = isCheckableTab && checkedSet.has(acc.username);
              const lost = isLostFollower(acc) ? acc : null;

              const showDeactivatedToggle =
                activeTab === 'neverFollowed' ||
                activeTab === 'unfollow' ||
                (activeTab === 'deactivated' && isManuallyDeactivated);

              return (
                <li
                  key={`${activeTab}-${acc.username}`}
                  className={`flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-[#FAF6EE]/80 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:hover:bg-white/[0.03] ${
                    isChecked ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div
                      className={`font-mono-num mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold uppercase ${
                        isChecked
                          ? 'bg-[#E0F354] text-[#0B2820]'
                          : activeTab === 'deactivated'
                            ? 'bg-[#0B2820]/10 text-[#3E5C52] dark:bg-white/10 dark:text-[#9CB5AC]'
                            : 'bg-[#0D5C47]/12 text-[#0D5C47] dark:bg-[#E0F354]/15 dark:text-[#E0F354]'
                      }`}
                    >
                      {isChecked ? <Check className="h-4 w-4" /> : acc.username.slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={acc.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => isCheckableTab && onToggleChecked(acc.username, true)}
                          className={`font-mono-num truncate text-sm font-semibold hover:text-[#FD550A] dark:hover:text-[#E0F354] ${
                            isChecked
                              ? 'text-[#3E5C52] line-through dark:text-[#9CB5AC]'
                              : 'text-[#0B2820] dark:text-[#F5F2E9]'
                          }`}
                        >
                          @{acc.username}
                        </a>

                        {activeTab === 'unfollow' && (
                          <span className="rounded-full bg-[#FD550A]/15 px-2 py-0.5 text-[10px] font-bold text-[#D44100] dark:text-[#FF854D]">
                            Unfollow
                          </span>
                        )}

                        {activeTab === 'deactivated' && (
                          <span className="rounded-full bg-[#0B2820]/10 px-2 py-0.5 text-[10px] font-bold text-[#3E5C52] dark:bg-white/10 dark:text-[#B9CEC6]">
                            Nonaktif
                          </span>
                        )}
                      </div>

                      {lost && (
                        <p className="mt-0.5 text-xs text-[#3E5C52] dark:text-[#9CB5AC]">
                          {lost.reason}
                        </p>
                      )}

                      <p className="font-mono-num mt-0.5 text-[11px] text-[#3E5C52]/80 dark:text-[#9CB5AC]/75">
                        {getDatePrefix()}: {formatUnixTimestamp(acc.timestamp)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 self-end sm:self-center">
                    {isCheckableTab && (
                      <button
                        type="button"
                        onClick={() => onToggleChecked(acc.username)}
                        className={`min-h-[44px] rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors sm:min-h-[34px] ${
                          isChecked
                            ? 'border-[#0D5C47] bg-[#E0F354] text-[#0B2820]'
                            : 'border-[#0D5C47]/20 text-[#3E5C52] hover:border-[#0D5C47] hover:text-[#0B2820] dark:border-white/15 dark:text-[#9CB5AC] dark:hover:text-[#F5F2E9]'
                        }`}
                      >
                        {isChecked ? 'Sudah Dicek' : 'Tandai Dicek'}
                      </button>
                    )}

                    {showDeactivatedToggle && (
                      <button
                        type="button"
                        onClick={() => onToggleDeactivated(acc.username)}
                        className={`min-h-[44px] rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors sm:min-h-[34px] ${
                          isManuallyDeactivated
                            ? 'border-[#0D5C47] bg-[#0D5C47]/10 text-[#0D5C47] hover:bg-[#0D5C47]/20 dark:border-[#E0F354]/40 dark:bg-[#E0F354]/15 dark:text-[#E0F354]'
                            : 'border-[#0D5C47]/20 text-[#3E5C52] hover:border-[#0D5C47] hover:text-[#0B2820] dark:border-white/15 dark:text-[#9CB5AC] dark:hover:text-[#F5F2E9]'
                        }`}
                      >
                        {isManuallyDeactivated ? 'Kembalikan' : 'Pindah ke Nonaktif'}
                      </button>
                    )}

                    <motion.a
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.96 }}
                      href={acc.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => isCheckableTab && onToggleChecked(acc.username, true)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#0B2820] px-3.5 py-1.5 text-xs font-semibold text-[#FAF6EE] transition-colors hover:bg-[#FD550A] sm:min-h-[34px] dark:bg-white/10 dark:text-[#F5F2E9] dark:hover:bg-[#FD550A] dark:hover:text-white"
                    >
                      <span>Buka IG</span>
                      <ExternalLink className="h-3 w-3" />
                    </motion.a>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Load more */}
        {remaining > 0 && (
          <div className="border-t border-[#0D5C47]/10 p-5 text-center dark:border-white/10">
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              className="min-h-[44px] rounded-full border border-[#0D5C47]/25 px-5 py-2 text-xs font-bold text-[#0B2820] transition-colors hover:bg-[#0D5C47]/8 dark:border-[#E0F354]/20 dark:text-[#F5F2E9] dark:hover:bg-white/5"
            >
              Tampilkan {Math.min(PAGE_SIZE, remaining)} lagi (sisa {remaining.toLocaleString('id-ID')})
            </motion.button>
          </div>
        )}
      </div>
    </section>
  );
}

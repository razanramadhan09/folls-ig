import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type {
  AccountTab,
  AnalysisResult,
  IgAccount,
  SnapshotDiff,
  SortOption,
} from '../types/instagram';
import { buildAccountsCsv, formatUnixDate, sortAccounts } from '../lib/analyzer';
import { getSafeProfileHref } from '../lib/url';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CloseIcon,
  SectionLabel,
} from './WayfarerIcons';
import { WayfarerSelect } from './WayfarerSelect';
import { WordReveal } from './WordReveal';

interface AccountTableProps {
  analysis: AnalysisResult;
  diff: SnapshotDiff | null;
  activeTab: AccountTab;
  onChangeTab: (tab: AccountTab) => void;
  onAddWhitelist: (username: string) => Promise<void>;
  onRemoveWhitelist?: (username: string) => Promise<void>;
}

interface TabDef {
  id: AccountTab;
  label: string;
  count: number;
  description: string;
}

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Terbaru (tanggal)',
  oldest: 'Terlama (tanggal)',
  az: 'Alfabet A ke Z',
  za: 'Alfabet Z ke A',
};

function getAccountInitials(username: string): string {
  const alnum = username.replace(/[^a-z0-9]/gi, '');
  return (alnum.slice(0, 2) || 'IG').toUpperCase();
}

export function AccountTable({
  analysis,
  diff,
  activeTab,
  onChangeTab,
  onAddWhitelist,
  onRemoveWhitelist,
}: AccountTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [sortOption, setSortOption] = useState<SortOption>('newest');

  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [undoUsername, setUndoUsername] = useState<string | null>(null);
  const [copiedUsername, setCopiedUsername] = useState<string | null>(null);

  const scrollParentRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const exportTimerRef = useRef<number | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current);
      if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const tabs: TabDef[] = useMemo(() => {
    const base: TabDef[] = [
      {
        id: 'notFollowingBack',
        label: 'Not Following Back',
        count: analysis.notFollowingBack.length,
        description: 'Akun yang Anda ikuti tetapi tidak mengikuti balik (di luar Whitelist).',
      },
      {
        id: 'mutuals',
        label: 'Mutuals',
        count: analysis.mutuals.length,
        description: 'Akun yang saling mengikuti.',
      },
      {
        id: 'fans',
        label: 'Fans',
        count: analysis.fans.length,
        description: 'Akun yang mengikuti Anda, tetapi tidak Anda ikuti balik.',
      },
      {
        id: 'pendingRequests',
        label: 'Pending Requests',
        count: analysis.pendingRequests.length,
        description: 'Permintaan follow yang belum diterima (dari pending_follow_requests.json).',
      },
    ];

    if (diff) {
      base.push(
        {
          id: 'recentUnfollowers',
          label: 'Recent Unfollowers',
          count: diff.recentUnfollowers.length,
          description: `Pengikut di "${diff.olderLabel}" yang hilang pada "${diff.newerLabel}".`,
        },
        {
          id: 'newFollowers',
          label: 'New Followers',
          count: diff.newFollowers.length,
          description: `Pengikut baru yang muncul pada "${diff.newerLabel}".`,
        },
        {
          id: 'newFollowing',
          label: 'New Following',
          count: diff.newFollowing.length,
          description: `Akun yang baru Anda ikuti pada "${diff.newerLabel}".`,
        },
        {
          id: 'unfollowedByMe',
          label: 'Unfollowed by Me',
          count: diff.unfollowedByMe.length,
          description: `Akun yang berhenti Anda ikuti sejak "${diff.olderLabel}".`,
        }
      );
    }

    return base;
  }, [analysis, diff]);

  // Fallback safely if diff is turned off while viewing a diff tab
  useEffect(() => {
    if (!tabs.some((t) => t.id === activeTab)) {
      onChangeTab('notFollowingBack');
    }
  }, [tabs, activeTab, onChangeTab]);

  const rawList: readonly IgAccount[] = useMemo(() => {
    switch (activeTab) {
      case 'notFollowingBack':
        return analysis.notFollowingBack;
      case 'mutuals':
        return analysis.mutuals;
      case 'fans':
        return analysis.fans;
      case 'pendingRequests':
        return analysis.pendingRequests;
      case 'recentUnfollowers':
        return diff?.recentUnfollowers ?? [];
      case 'newFollowers':
        return diff?.newFollowers ?? [];
      case 'newFollowing':
        return diff?.newFollowing ?? [];
      case 'unfollowedByMe':
        return diff?.unfollowedByMe ?? [];
      default:
        return [];
    }
  }, [activeTab, analysis, diff]);

  const filteredAccounts = useMemo(() => {
    const q = deferredSearch.trim().replace(/^@+/, '').toLowerCase();
    const matched = q ? rawList.filter((acc) => acc.username.includes(q)) : rawList;
    return sortAccounts(matched, sortOption);
  }, [rawList, deferredSearch, sortOption]);

  const rowVirtualizer = useVirtualizer({
    count: filteredAccounts.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => 76,
    overscan: 12,
  });

  useEffect(() => {
    scrollParentRef.current?.scrollTo({ top: 0 });
  }, [activeTab, deferredSearch, sortOption]);

  const activeTabDef = tabs.find((t) => t.id === activeTab) ?? tabs[0];
  const canWhitelist = activeTab === 'notFollowingBack';
  const hasActiveFilters = searchQuery.trim() !== '' || sortOption !== 'newest';

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const total = tabs.length;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % total;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + total) % total;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = total - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      onChangeTab(tabs[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const handleExportCsv = () => {
    if (filteredAccounts.length === 0) return;
    const csv = buildAccountsCsv(filteredAccounts);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateTag = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `folls-${activeTab}-${dateTag}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportNotice(`${filteredAccounts.length.toLocaleString('id-ID')} akun diekspor ke CSV.`);
    if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current);
    exportTimerRef.current = window.setTimeout(() => {
      setExportNotice(null);
      exportTimerRef.current = null;
    }, 4000);
  };

  const handleWhitelistAccount = async (username: string) => {
    await onAddWhitelist(username);
    setUndoUsername(username);
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
    undoTimerRef.current = window.setTimeout(() => {
      setUndoUsername(null);
      undoTimerRef.current = null;
    }, 6000);
  };

  const handleUndoWhitelist = async () => {
    if (!undoUsername || !onRemoveWhitelist) return;
    const target = undoUsername;
    setUndoUsername(null);
    if (undoTimerRef.current !== null) {
      window.clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    await onRemoveWhitelist(target);
  };

  const handleCopyUsername = async (username: string) => {
    try {
      await navigator.clipboard.writeText(username);
      setCopiedUsername(username);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedUsername(null);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      // Clipboard API may be unavailable on non-secure origins; fail silently
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSortOption('newest');
  };

  return (
    <section
      aria-labelledby="accounts-section-heading"
      className="wf-paper-section"
      style={{ paddingTop: 'clamp(1.5rem, 3vw, 3rem)', paddingBottom: 'var(--wf-section-y)' }}
    >
      <div className="wf-hairline-backdrop" aria-hidden="true">
        <div className="wf-hairline-col" />
        <div className="wf-hairline-col" />
        <div className="wf-hairline-col" />
        <div className="wf-hairline-col" />
      </div>

      <div className="wf-container">
        {/* Section Head (Mobile 2-col -> Tablet 1+3+4 -> Desktop 1+2+1) */}
        <div className="wf-grid-4">
          <div className="wf-cell col-span-2 min-[720px]:col-span-1">
            <SectionLabel number="03" label="Daftar Akun" />
          </div>
          <div className="wf-cell col-span-2 min-[720px]:col-span-3 min-[1100px]:col-span-2">
            <WordReveal
              as="h2"
              id="accounts-section-heading"
              text={`${activeTabDef.label}.`}
              animateOnChange={false}
              className="wf-headline-md text-[#1B1814]"
            />
            <p className="mt-2 break-words text-[0.9375rem] text-[#656058]">
              {activeTabDef.description}
            </p>
          </div>
          <div className="wf-cell col-span-2 flex flex-col items-start justify-end min-[720px]:col-span-4 min-[1100px]:col-span-1 min-[1100px]:items-end">
            <button
              type="button"
              disabled={filteredAccounts.length === 0}
              onClick={handleExportCsv}
              className="wf-link-arrow wf-tabular"
            >
              <span className="wf-link-arrow-text">
                Export CSV ({filteredAccounts.length.toLocaleString('id-ID')})
              </span>
              <ArrowRightIcon />
            </button>
            {exportNotice && (
              <div
                role="status"
                className="mt-1 inline-flex items-center gap-2 text-[0.8125rem] font-medium text-[#A4461F]"
              >
                <span>{exportNotice}</span>
                <button
                  type="button"
                  aria-label="Tutup notifikasi ekspor CSV"
                  onClick={() => setExportNotice(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#1B1814] hover:bg-[rgba(27,24,20,0.08)]"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Wayfarer Square-Cornered ARIA Tab Board (swipeable on phone with fade cue, 2x4 on tablet, 4x2 on desktop) */}
        <div className="relative z-10 mt-6">
          <div className="relative">
            <div
              role="tablist"
              aria-label="Kategori daftar akun"
              data-lenis-prevent
              className="wf-scroll flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain border-y border-[rgba(27,24,20,0.12)] min-[720px]:grid min-[720px]:grid-cols-2 min-[720px]:overflow-visible min-[1100px]:grid-cols-4"
            >
              {tabs.map((tab, idx) => {
                const isSelected = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={isSelected}
                    aria-controls="account-list-panel"
                    tabIndex={isSelected ? 0 : -1}
                    type="button"
                    onClick={() => onChangeTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`flex min-h-[54px] shrink-0 snap-start items-center justify-between gap-3 px-4 py-3 text-left transition-colors min-[720px]:px-[var(--wf-cell)] ${
                      idx > 0 ? 'border-l border-[rgba(27,24,20,0.12)]' : ''
                    } ${
                      idx >= 2 ? 'min-[720px]:border-t min-[720px]:border-[rgba(27,24,20,0.12)]' : ''
                    } ${
                      idx >= 4
                        ? 'min-[1100px]:border-t min-[1100px]:border-[rgba(27,24,20,0.12)]'
                        : 'min-[1100px]:border-t-0'
                    } ${
                      idx % 2 === 0 ? 'min-[720px]:border-l-0' : ''
                    } ${
                      idx % 4 === 0
                        ? 'min-[1100px]:border-l-0'
                        : 'min-[1100px]:border-l min-[1100px]:border-[rgba(27,24,20,0.12)]'
                    } ${
                      isSelected
                        ? 'bg-[#1B1814] text-[#FFF4E6]'
                        : 'bg-transparent text-[#1B1814] hover:bg-[rgba(27,24,20,0.04)]'
                    }`}
                  >
                    <span className="wf-label-md">{tab.label}</span>
                    <span
                      className={`wf-label-sm wf-tabular ${
                        isSelected ? 'text-[#E9A779]' : 'text-[#656058]'
                      }`}
                    >
                      {tab.count.toLocaleString('id-ID')}
                    </span>
                  </button>
                );
              })}
            </div>
            {/* Subtle right-edge scroll cue on mobile (< 720px) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[1px] right-0 bottom-[1px] w-8 bg-gradient-to-l from-[#F4EBDD] to-transparent min-[720px]:hidden"
            />
          </div>

          {/* Search & Sort Controls Row (Mobile stacked -> Tablet 2+2 -> Desktop 3+1) */}
          <div className="wf-grid-4 border-b border-[rgba(27,24,20,0.12)]">
            <div className="wf-cell col-span-2 min-[720px]:col-span-2 min-[1100px]:col-span-3">
              <label htmlFor="account-search-input" className="wf-label-sm mb-2 block text-[#656058]">
                Cari Username
              </label>
              <div className="wf-input-row">
                <input
                  id="account-search-input"
                  type="search"
                  inputMode="search"
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ketik username tanpa @"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Bersihkan pencarian"
                    onClick={() => setSearchQuery('')}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-1 px-3.5 text-sm font-semibold text-[#656058] hover:text-[#1B1814]"
                  >
                    <span>Bersihkan</span>
                    <CloseIcon className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="wf-cell col-span-2 min-[720px]:col-span-2 min-[1100px]:col-span-1">
              <label
                id="account-sort-label"
                htmlFor="account-sort-select"
                className="wf-label-sm mb-2 block text-[#656058]"
              >
                Urutkan
              </label>
              <WayfarerSelect
                id="account-sort-select"
                labelId="account-sort-label"
                value={sortOption}
                onChange={(val) => setSortOption(val as SortOption)}
                options={[
                  { value: 'newest', label: SORT_LABELS.newest },
                  { value: 'oldest', label: SORT_LABELS.oldest },
                  { value: 'az', label: SORT_LABELS.az },
                  { value: 'za', label: SORT_LABELS.za },
                ]}
              />
            </div>
          </div>

          {/* Active Filter Chips Bar */}
          {hasActiveFilters && (
            <div
              aria-label="Filter aktif"
              className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(27,24,20,0.12)] bg-[#F4EBDD] px-[var(--wf-cell)] py-2.5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="wf-label-sm text-[#656058]">Filter aktif:</span>
                {searchQuery.trim() !== '' && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="wf-chip-paper bg-[#FFF4E6] text-[0.8125rem]"
                  >
                    <span className="max-w-[180px] truncate">
                      Cari: {searchQuery.trim()}
                    </span>
                    <CloseIcon className="h-3.5 w-3.5" />
                  </button>
                )}
                {sortOption !== 'newest' && (
                  <button
                    type="button"
                    onClick={() => setSortOption('newest')}
                    className="wf-chip-paper bg-[#FFF4E6] text-[0.8125rem]"
                  >
                    <span>Urutan: {SORT_LABELS[sortOption]}</span>
                    <CloseIcon className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[44px] px-2 text-sm font-semibold text-[#A4461F] underline-offset-4 hover:underline"
              >
                Reset Filter
              </button>
            </div>
          )}

          {/* Whitelist Undo Status Bar */}
          {undoUsername && (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(27,24,20,0.12)] bg-[#1B1814] px-4 py-2.5 text-[#FFF4E6] min-[720px]:px-6"
            >
              <p className="min-w-0 break-words text-sm">
                <span className="font-semibold text-[#E9A779]">@{undoUsername}</span> disembunyikan
                ke Whitelist.
              </p>
              <div className="flex items-center gap-2">
                {onRemoveWhitelist && (
                  <button
                    type="button"
                    onClick={() => void handleUndoWhitelist()}
                    className="wf-btn-on-dark px-4 text-[0.8125rem]"
                  >
                    Urungkan
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Tutup notifikasi Whitelist"
                  onClick={() => setUndoUsername(null)}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[rgba(255,244,230,0.28)] text-[#FFF4E6] hover:bg-[rgba(255,244,230,0.1)]"
                >
                  <CloseIcon />
                </button>
              </div>
            </div>
          )}

          {/* Virtualized Table Panel */}
          <div
            id="account-list-panel"
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
            className="border-b border-[rgba(27,24,20,0.12)] bg-[#FFF4E6]"
          >
            <p className="sr-only" role="status" aria-live="polite">
              Menampilkan {filteredAccounts.length.toLocaleString('id-ID')} dari{' '}
              {rawList.length.toLocaleString('id-ID')} akun pada kategori {activeTabDef.label}.
            </p>
            {filteredAccounts.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <p className="wf-headline-sm break-words text-[#1B1814]">
                  {searchQuery.trim()
                    ? `Tidak ada hasil untuk "${searchQuery.trim()}".`
                    : 'Tidak ada akun pada kategori ini.'}
                </p>
                <p className="mx-auto mt-2 max-w-[46ch] text-[0.9375rem] text-[#656058]">
                  {searchQuery.trim()
                    ? 'Periksa ejaan username atau bersihkan kolom pencarian untuk melihat semua akun.'
                    : activeTab === 'pendingRequests'
                      ? 'File pending_follow_requests.json tidak ada atau tidak memiliki permintaan tertunda.'
                      : 'Semua data pada kategori ini sudah bersih.'}
                </p>
                {searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="wf-btn-primary mt-5"
                  >
                    Bersihkan Pencarian
                  </button>
                )}
              </div>
            ) : (
              <div
                ref={scrollParentRef}
                data-lenis-prevent
                className="wf-scroll h-[min(460px,62dvh)] w-full overflow-y-auto overscroll-contain min-[720px]:h-[min(540px,68dvh)] min-[1100px]:h-[min(580px,70dvh)]"
                aria-label={`Daftar ${activeTabDef.label}, ${filteredAccounts.length} akun`}
              >
                <div
                  style={{
                    height: `${rowVirtualizer.getTotalSize()}px`,
                    width: '100%',
                    position: 'relative',
                  }}
                >
                  {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                    const account = filteredAccounts[virtualRow.index];
                    if (!account) return null;
                    const isCopied = copiedUsername === account.username;
                    const profileHref = getSafeProfileHref(account.href, account.username);

                    return (
                      <div
                        key={account.username}
                        data-index={virtualRow.index}
                        ref={rowVirtualizer.measureElement}
                        style={{
                          position: 'absolute',
                          top: 0,
                          left: 0,
                          width: '100%',
                          transform: `translateY(${virtualRow.start}px)`,
                        }}
                        className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(27,24,20,0.12)] px-4 py-3.5 transition-colors hover:bg-[#F4EBDD]/60 min-[720px]:px-6"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3.5">
                          <span
                            aria-hidden="true"
                            className="wf-label-sm wf-tabular flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[rgba(27,24,20,0.2)] bg-[#F4EBDD] text-[#1B1814]"
                          >
                            {getAccountInitials(account.username)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <a
                              href={profileHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block truncate text-base font-semibold text-[#1B1814] underline-offset-4 hover:underline"
                            >
                              @{account.username}
                            </a>
                            <p className="wf-tabular text-[0.8125rem] text-[#656058]">
                              {formatUnixDate(account.timestamp)}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleCopyUsername(account.username)}
                            className="wf-chip-paper px-3.5 text-[0.8125rem]"
                          >
                            {isCopied ? 'Tersalin' : 'Salin'}
                          </button>
                          {canWhitelist && (
                            <button
                              type="button"
                              onClick={() => void handleWhitelistAccount(account.username)}
                              className="wf-chip-paper px-3.5 text-[0.8125rem]"
                            >
                              Abaikan
                            </button>
                          )}
                          <a
                            href={profileHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="wf-chip-paper px-3.5 text-[0.8125rem]"
                          >
                            <span>Buka IG</span>
                            <ArrowUpRightIcon />
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

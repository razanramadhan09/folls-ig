import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { AccountTab, Snapshot, SnapshotDiff } from '../types/instagram';
import {
  ArrowRightIcon,
  FourPointStar,
  SectionLabel,
} from './WayfarerIcons';
import { WayfarerSelect } from './WayfarerSelect';

const WF_EASE = [0.22, 1, 0.36, 1] as const;

interface SnapshotSelectorProps {
  snapshots: Snapshot[];
  activeSnapshotId: string;
  compareSnapshotId: string | null;
  diff: SnapshotDiff | null;
  activeTab: AccountTab;
  whitelistCount: number;
  isDemoMode: boolean;
  onSelectActive: (id: string) => void;
  onSelectCompare: (id: string | null) => void;
  onRenameSnapshot: (id: string, newLabel: string) => Promise<void>;
  onDeleteSnapshot: (id: string) => Promise<void>;
  onClearAll: () => Promise<void>;
  onSelectDiffTab: (tab: AccountTab) => void;
  onOpenWhitelist: () => void;
}

export function SnapshotSelector({
  snapshots,
  activeSnapshotId,
  compareSnapshotId,
  diff,
  activeTab,
  whitelistCount,
  isDemoMode,
  onSelectActive,
  onSelectCompare,
  onRenameSnapshot,
  onDeleteSnapshot,
  onClearAll,
  onSelectDiffTab,
  onOpenWhitelist,
}: SnapshotSelectorProps) {
  const activeSnapshot = snapshots.find((s) => s.id === activeSnapshotId) ?? snapshots[0];
  const otherSnapshots = snapshots.filter((s) => s.id !== activeSnapshot?.id);

  const [isRenaming, setIsRenaming] = useState(false);
  const [labelDraft, setLabelDraft] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [isRenamingSubmit, setIsRenamingSubmit] = useState(false);
  const renameInputRef = useRef<HTMLInputElement>(null);

  const [confirmDeleteOne, setConfirmDeleteOne] = useState(false);
  const [isDeletingOne, setIsDeletingOne] = useState(false);

  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);

  // Reset inline confirmation prompts when active snapshot changes
  useEffect(() => {
    setConfirmDeleteOne(false);
    setConfirmClearAll(false);
    setIsRenaming(false);
    setRenameError(null);
  }, [activeSnapshot?.id]);

  const startRename = () => {
    if (!activeSnapshot) return;
    setLabelDraft(activeSnapshot.label);
    setRenameError(null);
    setConfirmDeleteOne(false);
    setConfirmClearAll(false);
    setIsRenaming(true);
  };

  const submitRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSnapshot || isRenamingSubmit) return;
    const trimmed = labelDraft.trim();
    if (!trimmed) {
      setRenameError('Nama snapshot tidak boleh kosong.');
      renameInputRef.current?.focus();
      return;
    }
    if (trimmed.length > 80) {
      setRenameError('Nama snapshot maksimal 80 karakter.');
      renameInputRef.current?.focus();
      return;
    }
    setRenameError(null);
    setIsRenamingSubmit(true);
    try {
      await onRenameSnapshot(activeSnapshot.id, trimmed);
      setIsRenaming(false);
    } finally {
      setIsRenamingSubmit(false);
    }
  };

  const handleConfirmDeleteOne = async () => {
    if (!activeSnapshot || isDeletingOne) return;
    setIsDeletingOne(true);
    try {
      await onDeleteSnapshot(activeSnapshot.id);
      setConfirmDeleteOne(false);
    } finally {
      setIsDeletingOne(false);
    }
  };

  const handleConfirmClearAll = async () => {
    if (isClearingAll) return;
    setIsClearingAll(true);
    try {
      await onClearAll();
      setConfirmClearAll(false);
    } finally {
      setIsClearingAll(false);
    }
  };

  const diffBoardColumns: Array<{
    tab: AccountTab;
    label: string;
    count: number;
    caption: string;
    highlight?: boolean;
  }> = diff
    ? [
        {
          tab: 'recentUnfollowers',
          label: 'Recent Unfollowers',
          count: diff.recentUnfollowers.length,
          caption: 'Hilang dari followers',
          highlight: diff.recentUnfollowers.length > 0,
        },
        {
          tab: 'newFollowers',
          label: 'New Followers',
          count: diff.newFollowers.length,
          caption: 'Pengikut baru masuk',
        },
        {
          tab: 'newFollowing',
          label: 'New Following',
          count: diff.newFollowing.length,
          caption: 'Baru Anda ikuti',
        },
        {
          tab: 'unfollowedByMe',
          label: 'Unfollowed by Me',
          count: diff.unfollowedByMe.length,
          caption: 'Berhenti Anda ikuti',
        },
      ]
    : [];

  const maxDiffCount = Math.max(1, ...diffBoardColumns.map((c) => c.count));

  return (
    <section
      aria-labelledby="snapshot-section-heading"
      className="wf-paper-section"
      style={{ paddingTop: 'clamp(1.75rem, 3vw, 3rem)', paddingBottom: 'clamp(1.75rem, 3vw, 3rem)' }}
    >
      <div className="wf-hairline-backdrop" aria-hidden="true">
        <div className="wf-hairline-col" />
        <div className="wf-hairline-col" />
        <div className="wf-hairline-col" />
        <div className="wf-hairline-col" />
      </div>

      <div className="wf-container">
        <h2 id="snapshot-section-heading" className="sr-only">
          Perbandingan dan Pengelolaan Snapshot
        </h2>
        {/* Controls Row on 4-column grid (Mobile stacked -> Tablet 4 / 2+2 / 4 -> Desktop 1+1+1+1) */}
        <div className="wf-grid-4">
          <div className="wf-cell col-span-2 min-[720px]:col-span-4 min-[1100px]:col-span-1">
            <SectionLabel number="02" label="Snapshot" />
            <p className="mt-2.5 max-w-[48ch] text-[0.9375rem] leading-[1.45] text-[#656058] min-[1100px]:mt-3">
              Bandingkan dua tanggal arsip untuk melihat unfollower dan pengikut baru.
            </p>
          </div>

          {/* Active Snapshot Select */}
          <div className="wf-cell col-span-2 min-[720px]:col-span-2 min-[1100px]:col-span-1">
            <label
              id="active-snapshot-label"
              htmlFor="active-snapshot-select"
              className="wf-label-sm mb-2 block text-[#656058]"
            >
              Snapshot Aktif
            </label>
            <WayfarerSelect
              id="active-snapshot-select"
              labelId="active-snapshot-label"
              value={activeSnapshot?.id ?? ''}
              onChange={onSelectActive}
              options={snapshots.map((snap) => ({
                value: snap.id,
                label: `${snap.label} (${snap.followers.length.toLocaleString('id-ID')})`,
              }))}
            />
          </div>

          {/* Compare Snapshot Select */}
          <div className="wf-cell col-span-2 min-[720px]:col-span-2 min-[1100px]:col-span-1">
            <label
              id="compare-snapshot-label"
              htmlFor="compare-snapshot-select"
              className="wf-label-sm mb-2 block text-[#656058]"
            >
              Bandingkan Dengan
            </label>
            <WayfarerSelect
              id="compare-snapshot-select"
              labelId="compare-snapshot-label"
              value={compareSnapshotId ?? ''}
              disabled={otherSnapshots.length === 0}
              onChange={(val) => onSelectCompare(val || null)}
              options={[
                {
                  value: '',
                  label:
                    otherSnapshots.length === 0
                      ? 'Unggah arsip ke-2 untuk bandingkan'
                      : 'Tanpa perbandingan',
                },
                ...otherSnapshots.map((snap) => ({
                  value: snap.id,
                  label: snap.label,
                })),
              ]}
            />
          </div>

          {/* Snapshot Management & Whitelist */}
          <div className="wf-cell col-span-2 flex flex-col justify-end gap-2 min-[720px]:col-span-4 min-[1100px]:col-span-1">
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" onClick={onOpenWhitelist} className="wf-link-arrow wf-tabular">
                <span className="wf-link-arrow-text">
                  Kelola Whitelist ({whitelistCount.toLocaleString('id-ID')})
                </span>
                <ArrowRightIcon />
              </button>
            </div>

            {!isDemoMode && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={startRename}
                  className="wf-chip-paper text-[0.8125rem]"
                >
                  Ubah Nama
                </button>

                {snapshots.length > 1 && activeSnapshot && (
                  confirmDeleteOne ? (
                    <div
                      role="group"
                      aria-label="Konfirmasi hapus snapshot aktif"
                      className="flex flex-wrap items-center gap-2 rounded-full border border-[#A4461F] bg-[#FFF4E6] px-3 py-1"
                    >
                      <span className="text-[0.8125rem] font-semibold text-[#A4461F]">
                        Hapus snapshot ini?
                      </span>
                      <button
                        type="button"
                        disabled={isDeletingOne}
                        onClick={() => setConfirmDeleteOne(false)}
                        className="min-h-[44px] min-w-[44px] px-3 text-[0.8125rem] font-semibold text-[#1B1814]"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={isDeletingOne}
                        onClick={() => void handleConfirmDeleteOne()}
                        className="min-h-[44px] rounded-full bg-[#1B1814] px-3.5 text-[0.8125rem] font-semibold text-[#FFF4E6] disabled:opacity-45"
                      >
                        {isDeletingOne ? 'Menghapus...' : 'Hapus Snapshot'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClearAll(false);
                        setConfirmDeleteOne(true);
                      }}
                      className="wf-chip-paper text-[0.8125rem]"
                    >
                      Hapus Ini
                    </button>
                  )
                )}

                {confirmClearAll ? (
                  <div
                    role="group"
                    aria-label="Konfirmasi hapus semua data"
                    className="flex flex-wrap items-center gap-2 rounded-full border border-[#A4461F] bg-[#FFF4E6] px-3 py-1"
                  >
                    <span className="text-[0.8125rem] font-semibold text-[#A4461F]">
                      Hapus semua data?
                    </span>
                    <button
                      type="button"
                      disabled={isClearingAll}
                      onClick={() => setConfirmClearAll(false)}
                      className="min-h-[44px] min-w-[44px] px-3 text-[0.8125rem] font-semibold text-[#1B1814]"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={isClearingAll}
                      onClick={() => void handleConfirmClearAll()}
                      className="min-h-[44px] rounded-full bg-[#1B1814] px-3.5 text-[0.8125rem] font-semibold text-[#FFF4E6] disabled:opacity-45"
                    >
                      {isClearingAll ? 'Menghapus...' : 'Hapus Semua'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteOne(false);
                      setConfirmClearAll(true);
                    }}
                    className="wf-chip-paper text-[0.8125rem] text-[#A4461F]"
                  >
                    Hapus Semua Data
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Inline Rename Row */}
        {isRenaming && !isDemoMode && (
          <div className="wf-grid-4 mt-2">
            <form
              onSubmit={(e) => void submitRename(e)}
              noValidate
              className="wf-cell col-span-2 min-[720px]:col-span-4 min-[1100px]:col-start-2 min-[1100px]:col-span-2"
            >
              <label htmlFor="rename-snapshot-input" className="wf-label-sm mb-2 block text-[#656058]">
                Nama Baru Snapshot
              </label>
              <div className="flex flex-col gap-2.5 min-[480px]:flex-row min-[480px]:items-center">
                <div
                  className="wf-input-row flex-1"
                  data-invalid={renameError ? 'true' : undefined}
                >
                  <input
                    ref={renameInputRef}
                    id="rename-snapshot-input"
                    type="text"
                    value={labelDraft}
                    maxLength={80}
                    autoComplete="off"
                    aria-invalid={Boolean(renameError)}
                    aria-describedby={renameError ? 'rename-snapshot-error' : undefined}
                    onChange={(e) => {
                      setLabelDraft(e.target.value);
                      if (renameError) setRenameError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && e.nativeEvent.isComposing) {
                        e.preventDefault();
                      }
                    }}
                    placeholder="Contoh: Arsip Desember 2026"
                    autoFocus
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    disabled={isRenamingSubmit}
                    onClick={() => {
                      setIsRenaming(false);
                      setRenameError(null);
                    }}
                    className="wf-chip-paper min-w-[44px]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isRenamingSubmit}
                    className="wf-btn-primary shrink-0"
                  >
                    {isRenamingSubmit ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
              </div>
              {renameError && (
                <p id="rename-snapshot-error" role="alert" className="mt-2 text-sm text-[#A4461F]">
                  {renameError}
                </p>
              )}
            </form>
          </div>
        )}

        {/* Wayfarer Data Board for Snapshot Diffing (1-col phone -> 2x2 tablet -> 4-up desktop) */}
        {diff && (
          <div className="relative mt-6">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 px-[var(--wf-cell)]">
              <span className="wf-label-md break-words text-[#656058]">
                Perbandingan: {diff.olderLabel} ke {diff.newerLabel}
              </span>
              <span className="text-sm text-[#656058]">
                Pilih kolom untuk membuka daftar akun pada tabel di bawah.
              </span>
            </div>

            <div className="grid grid-cols-1 border-y border-[rgba(27,24,20,0.12)] min-[520px]:grid-cols-2 min-[1100px]:grid-cols-4">
              {diffBoardColumns.map((col, idx) => {
                const selected = activeTab === col.tab;
                const barPct = Math.max(8, Math.round((col.count / maxDiffCount) * 100));
                return (
                  <motion.button
                    key={col.tab}
                    type="button"
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.05 }}
                    transition={{ duration: 0.42, delay: idx * 0.055, ease: WF_EASE }}
                    whileHover={{ y: -2, transition: { duration: 0.2, ease: WF_EASE } }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => onSelectDiffTab(col.tab)}
                    className={`flex flex-col items-start justify-between gap-3.5 p-[var(--wf-cell)] text-left transition-colors min-[720px]:gap-4 ${
                      idx > 0 ? 'border-t border-[rgba(27,24,20,0.12)]' : ''
                    } ${
                      idx === 1 ? 'min-[520px]:border-t-0' : ''
                    } ${
                      idx % 2 === 1 ? 'min-[520px]:border-l min-[520px]:border-[rgba(27,24,20,0.12)]' : ''
                    } ${
                      idx > 0
                        ? 'min-[1100px]:border-t-0 min-[1100px]:border-l min-[1100px]:border-[rgba(27,24,20,0.12)]'
                        : ''
                    } ${
                      selected
                        ? 'bg-[#1B1814] text-[#FFF4E6]'
                        : 'bg-transparent text-[#1B1814] hover:bg-[rgba(255,244,230,0.52)]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`wf-label-sm wf-tabular ${
                          selected ? 'text-[#E9A779]' : 'text-[#656058]'
                        }`}
                      >
                        {col.count.toLocaleString('id-ID')} AKUN
                      </span>
                      {col.highlight && (
                        <FourPointStar
                          size={8}
                          className={selected ? 'bg-[#E9A779]' : 'bg-[#A4461F]'}
                        />
                      )}
                    </div>

                    {/* Wayfarer slim bar with AA >= 3:1 contrast */}
                    <div
                      className={`h-[6px] w-full max-w-[140px] overflow-hidden rounded-[3px] ${
                        selected ? 'bg-[rgba(255,244,230,0.18)]' : 'bg-[rgba(27,24,20,0.12)]'
                      }`}
                    >
                      <div
                        className={`h-full rounded-[3px] ${
                          selected ? 'bg-[#E9A779]' : 'bg-[rgba(27,24,20,0.52)]'
                        }`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>

                    <div>
                      <p className="wf-serif text-[1.375rem] leading-[1.08]">{col.label}</p>
                      <p
                        className={`mt-1 text-sm ${
                          selected ? 'text-[#C0B6AB]' : 'text-[#656058]'
                        }`}
                      >
                        {col.caption}
                      </p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

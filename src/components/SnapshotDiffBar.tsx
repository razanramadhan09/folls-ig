import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { SnapshotDiffResult, SnapshotRecord } from '../types/instagram';
import { formatDateTime } from '../utils/analyzer';

interface SnapshotDiffBarProps {
  snapshots: SnapshotRecord[];
  currentId: string;
  compareId: string | null;
  diff: SnapshotDiffResult | null;
  isDemoMode: boolean;
  onSelectCurrent: (id: string) => void;
  onSelectCompare: (id: string | null) => void;
  onUploadNew: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => Promise<void>;
  onDeleteSnapshot: (id: string) => void;
  onClearAll: () => void;
}

export function SnapshotDiffBar({
  snapshots,
  currentId,
  compareId,
  diff,
  isDemoMode,
  onSelectCurrent,
  onSelectCompare,
  onUploadNew,
  onExportBackup,
  onImportBackup,
  onDeleteSnapshot,
  onClearAll,
}: SnapshotDiffBarProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const otherSnapshots = snapshots.filter((s) => s.id !== currentId);
  const activeSnapshot = snapshots.find((s) => s.id === currentId);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
      className="border-y border-[#0D5C47]/15 py-4 dark:border-white/12"
    >
      <input
        ref={backupInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            void onImportBackup(file);
            e.target.value = '';
          }
        }}
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono-num text-[11px] font-semibold uppercase tracking-widest text-[#0D5C47] dark:text-[#E0F354]">
            Snapshot
          </span>

          <select
            aria-label="Pilih snapshot aktif"
            value={currentId}
            onChange={(e) => onSelectCurrent(e.target.value)}
            className="min-h-[44px] rounded-full border border-[#0D5C47]/20 bg-white px-4 py-1.5 text-xs font-semibold text-[#0B2820] focus:border-[#0D5C47] sm:min-h-[36px] dark:border-[#E0F354]/20 dark:bg-[#0F241D] dark:text-[#F5F2E9]"
          >
            {snapshots.map((snap) => (
              <option key={snap.id} value={snap.id}>
                {snap.label} ({snap.followers.length} followers)
              </option>
            ))}
          </select>

          {otherSnapshots.length > 0 && (
            <>
              <span className="text-xs text-[#3E5C52] dark:text-[#9CB5AC]">vs</span>
              <select
                aria-label="Pilih snapshot pembanding"
                value={compareId ?? ''}
                onChange={(e) => onSelectCompare(e.target.value || null)}
                className="min-h-[44px] rounded-full border border-[#0D5C47]/20 bg-white px-4 py-1.5 text-xs font-semibold text-[#0B2820] focus:border-[#0D5C47] sm:min-h-[36px] dark:border-[#E0F354]/20 dark:bg-[#0F241D] dark:text-[#F5F2E9]"
              >
                <option value="">Tanpa pembanding</option>
                {otherSnapshots.map((snap) => (
                  <option key={snap.id} value={snap.id}>
                    {snap.label}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={onUploadNew}
            className="min-h-[44px] rounded-full bg-[#0D5C47] px-4 py-1.5 text-xs font-bold text-[#FAF6EE] transition-colors hover:bg-[#094736] sm:min-h-[36px] dark:bg-[#E0F354] dark:text-[#081712] dark:hover:bg-[#d2e641]"
          >
            Unggah Export Baru
          </motion.button>

          {!isDemoMode && (
            <>
              <button
                type="button"
                onClick={onExportBackup}
                className="min-h-[44px] rounded-full border border-[#0D5C47]/20 px-3.5 py-1.5 text-xs font-semibold text-[#0B2820] transition-colors hover:border-[#0D5C47] sm:min-h-[36px] dark:border-white/15 dark:text-[#F5F2E9] dark:hover:border-[#E0F354]/50"
              >
                Backup JSON
              </button>

              <button
                type="button"
                onClick={() => backupInputRef.current?.click()}
                className="min-h-[44px] rounded-full border border-[#0D5C47]/20 px-3.5 py-1.5 text-xs font-semibold text-[#0B2820] transition-colors hover:border-[#0D5C47] sm:min-h-[36px] dark:border-white/15 dark:text-[#F5F2E9] dark:hover:border-[#E0F354]/50"
              >
                Pulihkan
              </button>
            </>
          )}

          {!isDemoMode && snapshots.length > 1 && (
            <button
              type="button"
              onClick={() => onDeleteSnapshot(currentId)}
              className="min-h-[44px] rounded-full border border-[#0D5C47]/20 px-3.5 py-1.5 text-xs font-semibold text-[#3E5C52] transition hover:border-[#FD550A] hover:text-[#D44100] sm:min-h-[36px] dark:border-white/15 dark:text-[#9CB5AC] dark:hover:text-[#FF7A3D]"
            >
              Hapus Snapshot Ini
            </button>
          )}

          {!isDemoMode &&
            (confirmClear ? (
              <div className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#FD550A]/40 bg-[#FD550A]/10 px-3 py-1 text-xs sm:min-h-[36px]">
                <span className="font-semibold text-[#9A2F00] dark:text-[#FFB392]">
                  Hapus semua data lokal?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmClear(false);
                    onClearAll();
                  }}
                  className="rounded-full bg-[#FD550A] px-3 py-1 font-bold text-white hover:bg-[#D44100]"
                >
                  Ya
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-full px-2.5 py-1 text-[#0B2820] hover:bg-black/5 dark:text-[#F5F2E9]"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[44px] rounded-full px-3 py-1.5 text-xs font-semibold text-[#3E5C52] transition hover:text-[#D44100] sm:min-h-[36px] dark:text-[#9CB5AC] dark:hover:text-[#FF7A3D]"
              >
                Hapus Data Lokal
              </button>
            ))}
        </div>
      </div>

      {diff ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#3E5C52] dark:text-[#9CB5AC]">
          <p className="font-mono-num text-[11px]">
            Perbandingan: <strong className="text-[#0B2820] dark:text-[#F5F2E9]">{diff.previousLabel}</strong> →{' '}
            <strong className="text-[#0B2820] dark:text-[#F5F2E9]">{diff.currentLabel}</strong>
          </p>
          <p className="font-mono-num text-[11px]">
            +{diff.newFollowers.length} followers baru · +{diff.youFollowed.length} kamu follow · -{diff.youUnfollowed.length} kamu unfollow
          </p>
        </div>
      ) : (
        <p className="mt-3 text-xs text-[#3E5C52] dark:text-[#9CB5AC]">
          Tersimpan lokal ({activeSnapshot ? formatDateTime(activeSnapshot.createdAt) : '-'}). Unggah arsip ZIP ke-2 di lain waktu untuk mengaktifkan deteksi otomatis <strong>Unfollow Kamu</strong> dan <strong>Akun Nonaktif</strong>.
        </p>
      )}
    </motion.div>
  );
}

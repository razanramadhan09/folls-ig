import { motion } from 'motion/react';
import type { AnalysisResult, Snapshot, SnapshotDiff } from '../types/instagram';
import { ArrowRightIcon, SectionLabel } from './WayfarerIcons';
import { WordReveal } from './WordReveal';

const WF_EASE = [0.22, 1, 0.36, 1] as const;

interface DashboardStatsProps {
  snapshot: Snapshot;
  analysis: AnalysisResult;
  diff: SnapshotDiff | null;
  isDemoMode: boolean;
  storageUnavailable: boolean;
  onExitDemo: () => void;
  onUploadReal: () => void;
}

export function DashboardStats({
  snapshot,
  analysis,
  diff,
  isDemoMode,
  storageUnavailable,
  onExitDemo,
  onUploadReal,
}: DashboardStatsProps) {
  const { stats } = analysis;

  const followerDelta = diff
    ? diff.newFollowers.length - diff.recentUnfollowers.length
    : null;
  const followingDelta = diff
    ? diff.newFollowing.length - diff.unfollowedByMe.length
    : null;

  const formatDelta = (value: number | null) => {
    if (value === null) return null;
    if (value > 0) return `+${value.toLocaleString('id-ID')}`;
    if (value < 0) return `\u2212${Math.abs(value).toLocaleString('id-ID')}`;
    return '0';
  };

  const primaryStats = [
    {
      label: 'Followers',
      value: stats.followersCount.toLocaleString('id-ID'),
      delta: followerDelta !== null ? formatDelta(followerDelta) : null,
      deltaAccent: true,
      accent: false,
      caption: 'Total akun pengikut dalam arsip ini.',
    },
    {
      label: 'Following',
      value: stats.followingCount.toLocaleString('id-ID'),
      delta: followingDelta !== null ? formatDelta(followingDelta) : null,
      deltaAccent: false,
      accent: false,
      caption: 'Total akun yang Anda ikuti.',
    },
    {
      label: 'Mutuals',
      value: stats.mutualsCount.toLocaleString('id-ID'),
      delta: null,
      deltaAccent: false,
      accent: false,
      caption: 'Akun yang saling mengikuti.',
    },
    {
      label: 'Not Following Back',
      value: stats.notFollowingBackCount.toLocaleString('id-ID'),
      delta: null,
      deltaAccent: false,
      accent: true,
      caption:
        stats.whitelistedCount > 0
          ? `${stats.whitelistedCount.toLocaleString('id-ID')} akun diabaikan (Whitelist).`
          : 'Diikuti tanpa follow balik.',
    },
  ];

  const secondaryStats = [
    { label: 'Fans', value: stats.fansCount.toLocaleString('id-ID'), isRatio: false },
    { label: 'Pending Requests', value: stats.pendingCount.toLocaleString('id-ID'), isRatio: false },
    { label: 'Whitelist Aktif', value: stats.whitelistedCount.toLocaleString('id-ID'), isRatio: false },
    { label: 'Follow-Back Ratio', value: `${stats.followBackRatio}%`, isRatio: true },
  ];

  return (
    <section
      aria-labelledby="summary-section-heading"
      className="wf-paper-section"
      style={{ paddingTop: 'clamp(1.75rem, 4vw, 4rem)', paddingBottom: 'clamp(1.75rem, 4vw, 3.75rem)' }}
    >
      <div className="wf-hairline-backdrop" aria-hidden="true">
        <div className="wf-hairline-col" />
        <div className="wf-hairline-col" />
        <div className="wf-hairline-col" />
        <div className="wf-hairline-col" />
      </div>

      <div className="wf-container">
        {/* Notices: Demo Mode / Storage Unavailable / Archive Warnings */}
        {(isDemoMode || storageUnavailable || (snapshot.warnings && snapshot.warnings.length > 0)) && (
          <div className="wf-grid-4 mb-6">
            <div className="wf-cell col-span-2 space-y-3 py-0 min-[720px]:col-span-4">
              {isDemoMode && (
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.42, ease: WF_EASE }}
                  whileHover={{ y: -2, transition: { duration: 0.2, ease: WF_EASE } }}
                  className="wf-card-info flex flex-col items-start justify-between gap-4 border border-[rgba(27,24,20,0.12)] py-4 min-[720px]:flex-row min-[720px]:items-center"
                >
                  <div>
                    <span className="wf-label-sm text-[#A4461F]">Mode Demo Aktif</span>
                    <p className="mt-1 text-[0.9375rem] text-[#1B1814]">
                      Menampilkan 2 snapshot contoh (2 Minggu Lalu dan Hari Ini) untuk menguji seluruh
                      fitur analisis dan perbandingan.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={onUploadReal}
                      className="wf-chip-paper bg-[#F4EBDD]"
                    >
                      <span>Unggah Arsip</span>
                      <ArrowRightIcon />
                    </button>
                    <button type="button" onClick={onExitDemo} className="wf-link-arrow">
                      <span className="wf-link-arrow-text">Keluar Mode Demo</span>
                      <ArrowRightIcon />
                    </button>
                  </div>
                </motion.div>
              )}

              {storageUnavailable && !isDemoMode && (
                <div
                  role="status"
                  className="rounded-[12px] border border-[#A4461F] bg-[#FFF4E6] px-5 py-3.5 text-sm text-[#1B1814]"
                >
                  <span className="wf-label-sm text-[#A4461F]">STORAGE_UNAVAILABLE: </span>
                  IndexedDB tidak tersedia pada sesi browser ini (misalnya mode Incognito terbatas).
                  Analisis tetap berjalan di memori, tetapi riwayat snapshot tidak akan tersimpan
                  setelah tab ditutup.
                </div>
              )}

              {snapshot.warnings &&
                snapshot.warnings.map((warning) => (
                  <div
                    key={warning}
                    role="status"
                    className="rounded-[12px] border border-[var(--wf-control-border)] bg-[#FFF4E6] px-5 py-3.5 text-sm text-[#1B1814]"
                  >
                    {warning}
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Wayfarer Section Head (Mobile 2-col -> Tablet 1+3+4 -> Desktop 1+2+1) */}
        <div className="wf-grid-4">
          <div className="wf-cell col-span-2 min-[720px]:col-span-1">
            <SectionLabel number="01" label="Ringkasan" />
          </div>
          <div className="wf-cell col-span-2 min-[720px]:col-span-3 min-[1100px]:col-span-2">
            <WordReveal
              as="h1"
              id="summary-section-heading"
              text={`${snapshot.label}.`}
              className="wf-headline-lg text-[#1B1814]"
            />
          </div>
          <div className="wf-cell col-span-2 flex flex-col justify-end min-[720px]:col-span-4 min-[1100px]:col-span-1">
            <p className="break-words text-[0.9375rem] leading-[1.45] text-[#656058]">
              Diproses lokal di browser tanpa server.
              {snapshot.detectedFiles && snapshot.detectedFiles.length > 0
                ? ` Sumber: ${snapshot.detectedFiles.join(', ')}.`
                : ''}
            </p>
          </div>
        </div>

        {/* Primary Stats Row (Mobile 2x2 -> Tablet 2x2 -> Desktop 4-up) */}
        <div className="wf-grid-4 mt-6 border-t border-[rgba(27,24,20,0.12)] min-[720px]:mt-8">
          {primaryStats.map((item, idx) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{ duration: 0.45, delay: idx * 0.05, ease: WF_EASE }}
              whileHover={{ y: -2, transition: { duration: 0.2, ease: WF_EASE } }}
              className={`wf-cell col-span-1 transition-colors hover:bg-[rgba(255,244,230,0.48)] min-[720px]:col-span-2 min-[1100px]:col-span-1 ${
                idx >= 2 ? 'border-t border-[rgba(27,24,20,0.12)] min-[1100px]:border-t-0' : ''
              }`}
            >
              <span className={`wf-label-sm ${item.accent ? 'text-[#A4461F]' : 'text-[#656058]'}`}>
                {item.label}
              </span>
              <div className="mt-2.5 flex flex-wrap items-baseline gap-2.5 min-[720px]:mt-3">
                <span
                  className={`wf-figure-lg ${item.accent ? 'text-[#A4461F]' : 'text-[#1B1814]'}`}
                >
                  {item.value}
                </span>
                {item.delta && (
                  <span
                    className={`wf-label-md wf-tabular ${
                      item.deltaAccent ? 'text-[#A4461F]' : 'text-[#656058]'
                    }`}
                  >
                    {item.delta}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm leading-[1.4] text-[#656058] min-[720px]:text-[0.9375rem]">
                {item.caption}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Secondary Fact Row (Mobile 2x2 -> Tablet 2x2 -> Desktop 4-up) */}
        <div className="wf-grid-4 border-y border-[rgba(27,24,20,0.12)]">
          {secondaryStats.map((item, idx) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{ duration: 0.4, delay: 0.12 + idx * 0.04, ease: WF_EASE }}
              whileHover={{ y: -2, transition: { duration: 0.2, ease: WF_EASE } }}
              className={`wf-cell col-span-1 transition-colors hover:bg-[rgba(255,244,230,0.48)] min-[720px]:col-span-2 min-[1100px]:col-span-1 ${
                idx >= 2 ? 'border-t border-[rgba(27,24,20,0.12)] min-[1100px]:border-t-0' : ''
              }`}
            >
              <span className="wf-label-sm text-[#656058]">{item.label}</span>
              <p className="wf-figure-md mt-2 text-[#1B1814]">{item.value}</p>
              {item.isRatio && (
                <div className="mt-2.5 h-[4px] w-full overflow-hidden rounded-[3px] bg-[rgba(27,24,20,0.12)]">
                  <div
                    className="h-full rounded-[3px] bg-[#1B1814] transition-[width] duration-500"
                    style={{ width: `${Math.min(100, Math.max(0, stats.followBackRatio))}%` }}
                  />
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

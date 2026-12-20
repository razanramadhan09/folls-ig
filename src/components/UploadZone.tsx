import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { motion } from 'motion/react';
import { SplitHeading } from './SplitHeading';

interface UploadZoneProps {
  onFilesSelected: (files: File[]) => Promise<void>;
  onImportBackup: (file: File) => Promise<void>;
  onLoadDemo: () => void;
  isLoading: boolean;
  progressText: string | null;
  error: string | null;
  hasExistingSnapshots: boolean;
  onReturnToDashboard?: () => void;
}

const CAPABILITIES = [
  {
    num: '01',
    title: 'Unfollow Kamu',
    desc: 'Akun yang sebelumnya ada di followers kamu lalu berhenti follow (terpisah dari daftar lain).',
  },
  {
    num: '02',
    title: 'Akun Nonaktif',
    desc: 'Akun yang dinonaktifkan, terhapus, atau memblokir (deteksi otomatis di 2 ZIP atau 1 klik pindah).',
  },
  {
    num: '03',
    title: 'Gapernah Follow (Selebgram)',
    desc: 'Akun yang kamu follow tapi dari awal tidak follow kamu — tidak campur dengan yang baru unfollow.',
  },
  {
    num: '04',
    title: 'Ga Kamu Follback',
    desc: 'Akun yang sudah follow kamu, tapi belum kamu follow balik.',
  },
  {
    num: '05',
    title: 'Mutualan',
    desc: 'Akun yang saling follow denganmu — seluruh analisis berjalan lokal di browser tanpa login.',
  },
];

type PreviewTab = 'unfollow' | 'deactivated' | 'neverFollowed' | 'notFollowedBackByYou' | 'mutuals';

const PREVIEW_TABS: Array<{
  id: PreviewTab;
  label: string;
  count: number;
  summary: string;
  rows: Array<{
    handle: string;
    badge?: string;
    badgeClass?: string;
    reason: string;
    date: string;
  }>;
}> = [
  {
    id: 'unfollow',
    label: 'Unfollow Kamu',
    count: 4,
    summary: 'Akun yang dulu follow kamu lalu berhenti follow. Tidak muncul dobel di Gapernah Follow.',
    rows: [
      {
        handle: 'dika.ghosting',
        badge: 'Unfollow',
        badgeClass: 'bg-[#FD550A]/15 text-[#D44100] dark:text-[#FF854D]',
        reason: 'Berhenti follow kamu (masih ada di following kamu)',
        date: 'Tercatat sejak: 12 Sep 2026',
      },
      {
        handle: 'rachel_vibes',
        badge: 'Unfollow',
        badgeClass: 'bg-[#FD550A]/15 text-[#D44100] dark:text-[#FF854D]',
        reason: 'Berhenti follow kamu (masih ada di following kamu)',
        date: 'Tercatat sejak: 22 Sep 2026',
      },
    ],
  },
  {
    id: 'deactivated',
    label: 'Akun Nonaktif',
    count: 2,
    summary: 'Mutual yang hilang dari followers & following sekaligus, akun terhapus, atau dipindah manual.',
    rows: [
      {
        handle: 'viona.hiatus',
        badge: 'Nonaktif',
        badgeClass: 'bg-[#0B2820]/10 text-[#3E5C52] dark:bg-white/10 dark:text-[#B9CEC6]',
        reason: 'Hilang dari followers & following sekaligus (nonaktif, dihapus, atau memblokir)',
        date: 'Tercatat sejak: 02 Okt 2026',
      },
      {
        handle: 'bima_nonaktif',
        badge: 'Nonaktif',
        badgeClass: 'bg-[#0B2820]/10 text-[#3E5C52] dark:bg-white/10 dark:text-[#B9CEC6]',
        reason: 'Hilang dari followers & following sekaligus (nonaktif, dihapus, atau memblokir)',
        date: 'Tercatat sejak: 13 Okt 2026',
      },
    ],
  },
  {
    id: 'neverFollowed',
    label: 'Gapernah Follow',
    count: 10,
    summary: 'Akun selebgram, brand, atau kenalan yang kamu follow tapi tidak pernah follow kamu.',
    rows: [
      {
        handle: 'najwashihab',
        reason: 'Kamu follow sejak: 05 Sep 2026',
        date: 'Tidak pernah tercatat di followers',
      },
      {
        handle: 'raditya_dika',
        reason: 'Kamu follow sejak: 12 Sep 2026',
        date: 'Tidak pernah tercatat di followers',
      },
    ],
  },
  {
    id: 'notFollowedBackByYou',
    label: 'Ga Kamu Follback',
    count: 8,
    summary: 'Akun yang sudah follow kamu, tapi belum kamu follow balik.',
    rows: [
      {
        handle: 'alifia.reads',
        reason: 'Follow kamu sejak: 08 Des 2026',
        date: 'Belum ada di following kamu',
      },
      {
        handle: 'yoga_kopi',
        reason: 'Follow kamu sejak: 10 Des 2026',
        date: 'Belum ada di following kamu',
      },
    ],
  },
  {
    id: 'mutuals',
    label: 'Mutualan',
    count: 19,
    summary: 'Akun yang saling follow denganmu.',
    rows: [
      {
        handle: 'nadia.prameswari',
        reason: 'Saling follow',
        date: 'Kamu follow sejak: 18 Jun 2026',
      },
      {
        handle: 'bagas_pratama',
        reason: 'Saling follow',
        date: 'Kamu follow sejak: 24 Jun 2026',
      },
    ],
  },
];

export function UploadZone({
  onFilesSelected,
  onImportBackup,
  onLoadDemo,
  isLoading,
  progressText,
  error,
  hasExistingSnapshots,
  onReturnToDashboard,
}: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [previewTab, setPreviewTab] = useState<PreviewTab>('unfollow');
  const inputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    await onFilesSelected(Array.from(fileList));
    if (inputRef.current) inputRef.current.value = '';
    if (folderInputRef.current) folderInputRef.current.value = '';
  };

  const handleBackupSelect = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    await onImportBackup(fileList[0]);
    if (backupInputRef.current) backupInputRef.current.value = '';
  };

  const collectDroppedFiles = async (dataTransfer: DataTransfer): Promise<File[]> => {
    const items = Array.from(dataTransfer.items ?? []);
    const entries = items
      .map((item) => item.webkitGetAsEntry?.())
      .filter((entry): entry is FileSystemEntry => Boolean(entry));

    if (entries.length === 0 || !entries.some((e) => e.isDirectory)) {
      return Array.from(dataTransfer.files);
    }

    const collected: File[] = [];

    const readEntry = async (entry: FileSystemEntry): Promise<void> => {
      if (entry.isFile) {
        const file = await new Promise<File>((resolve, reject) => {
          (entry as FileSystemFileEntry).file(resolve, reject);
        });
        collected.push(file);
        return;
      }

      if (entry.isDirectory) {
        const dirReader = (entry as FileSystemDirectoryEntry).createReader();
        const readBatch = (): Promise<FileSystemEntry[]> =>
          new Promise((resolve, reject) => dirReader.readEntries(resolve, reject));

        let batch = await readBatch();
        while (batch.length > 0) {
          for (const child of batch) {
            await readEntry(child);
          }
          batch = await readBatch();
        }
      }
    };

    for (const entry of entries) {
      await readEntry(entry);
    }

    return collected;
  };

  const activePreview = PREVIEW_TABS.find((t) => t.id === previewTab) ?? PREVIEW_TABS[0];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      {/* Screen 1: Hero — Display Title + Primary Upload Surface + Open Spec List */}
      <section className="flex min-h-[calc(100vh-72px)] flex-col justify-center py-10 sm:py-14">
        <div className="max-w-4xl">
          <SplitHeading
            as="h1"
            immediate
            text="Bandingkan followers dan following Instagram langsung dari file ZIP."
            highlightWords={['ZIP']}
            highlightClassName="text-[#FD550A]"
            className="font-display text-4xl font-extrabold leading-[1.06] text-[#0B2820] sm:text-6xl dark:text-[#F5F2E9]"
          />
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mt-4 max-w-2xl text-base leading-relaxed text-[#3E5C52] dark:text-[#9CB5AC]"
          >
            Unggah arsip <span className="font-mono-num text-sm font-semibold text-[#0D5C47] dark:text-[#E0F354]">.zip</span>,{' '}
            <span className="font-mono-num text-sm font-semibold text-[#0D5C47] dark:text-[#E0F354]">.json</span>, atau{' '}
            <span className="font-mono-num text-sm font-semibold text-[#0D5C47] dark:text-[#E0F354]">.html</span> dari Pusat Akun Instagram.
            Seluruh ekstraksi berjalan lokal di browser tanpa login dan tanpa server eksternal.
          </motion.p>
        </div>

        <div className="mt-9 grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Primary Feature — Large Upload Surface */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7"
          >
            <motion.div
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.995 }}
              animate={{ scale: isDragging ? 1.01 : 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void collectDroppedFiles(e.dataTransfer).then((dropped) => handleFiles(dropped));
              }}
              onClick={() => !isLoading && inputRef.current?.click()}
              role="button"
              tabIndex={0}
              aria-label="Pilih atau jatuhkan file ekspor Instagram"
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !isLoading) {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              className={`group relative cursor-pointer overflow-hidden rounded-[28px] p-7 transition-colors sm:p-11 ${
                isDragging
                  ? 'bg-[#FD550A] text-white'
                  : 'bg-[#0D5C47] text-[#FAF6EE] dark:bg-[#102A21]'
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                multiple
                accept=".zip,.json,.html,.htm"
                className="hidden"
                onChange={(e) => void handleFiles(e.target.files)}
              />
              <input
                ref={folderInputRef}
                type="file"
                multiple
                webkitdirectory=""
                className="hidden"
                onChange={(e) => void handleFiles(e.target.files)}
              />
              <input
                ref={backupInputRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => void handleBackupSelect(e.target.files)}
              />

              <div className="flex items-start justify-between gap-4">
                <span className="font-mono-num text-xs font-semibold uppercase tracking-widest text-[#E0F354]">
                  {isDragging ? 'Lepaskan file sekarang' : 'Arsip ZIP / Folder / JSON / HTML'}
                </span>
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E0F354] text-[#0B2820] transition-transform duration-300 group-hover:scale-105">
                  {isLoading ? (
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#0B2820] border-t-transparent" />
                  ) : (
                    <Upload className="h-5 w-5" />
                  )}
                </div>
              </div>

              <h2 className="font-display mt-7 text-2xl font-bold leading-snug sm:text-3xl">
                {isLoading
                  ? progressText || 'Membaca arsip Instagram...'
                  : 'Jatuhkan file ekspor Instagram di sini atau klik untuk memilih.'}
              </h2>

              <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#FAF6EE]/80">
                Menerima 1 atau beberapa file <span className="font-mono-num text-xs text-[#E0F354]">.zip</span> utuh,
                folder hasil ekstrak, maupun <span className="font-mono-num text-xs text-[#E0F354]">followers_1.json</span> +{' '}
                <span className="font-mono-num text-xs text-[#E0F354]">following.json</span>.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <span className="inline-flex min-h-[44px] items-center rounded-full bg-[#FD550A] px-5 py-2.5 text-sm font-bold text-white transition-colors group-hover:bg-[#ff6824]">
                  Pilih File dari Perangkat
                </span>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={(e) => {
                    e.stopPropagation();
                    folderInputRef.current?.click();
                  }}
                  className="min-h-[44px] text-left text-xs font-semibold text-[#E0F354] underline decoration-[#E0F354]/50 underline-offset-4 transition-colors hover:decoration-[#E0F354]"
                >
                  atau pilih folder hasil ekstrak
                </button>
              </div>
            </motion.div>

            {error && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="mt-4 rounded-2xl border-l-4 border-[#FD550A] bg-[#FD550A]/10 px-4 py-3 text-sm text-[#9A2F00] dark:text-[#FFB392]"
              >
                <p className="font-bold">File tidak dapat diproses</p>
                <p className="mt-0.5 text-xs leading-relaxed">{error}</p>
              </motion.div>
            )}

            {/* Strictly at most 2 concise secondary actions below dropzone */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={onLoadDemo}
                className="min-h-[44px] rounded-full bg-[#E0F354] px-5 py-2.5 text-xs font-extrabold text-[#0B2820] transition-colors hover:bg-[#d5ea40]"
              >
                Buka Contoh Data
              </motion.button>

              {hasExistingSnapshots && onReturnToDashboard ? (
                <motion.button
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onReturnToDashboard}
                  className="min-h-[44px] rounded-full bg-[#0B2820] px-5 py-2.5 text-xs font-bold text-[#FAF6EE] transition-colors hover:bg-[#0D5C47] dark:bg-white/15 dark:text-white"
                >
                  Buka Riwayat Tersimpan
                </motion.button>
              ) : (
                <button
                  type="button"
                  onClick={() => !isLoading && backupInputRef.current?.click()}
                  className="min-h-[44px] px-2 text-xs font-semibold text-[#3E5C52] underline decoration-[#0D5C47]/30 underline-offset-4 transition-colors hover:text-[#0B2820] dark:text-[#9CB5AC] dark:hover:text-[#F5F2E9]"
                >
                  Pulihkan backup (.json)
                </button>
              )}
            </div>
          </motion.div>

          {/* Secondary Info — Open Borderless Editorial List */}
          <div className="lg:col-span-5 lg:pl-4">
            <p className="font-mono-num text-xs font-semibold uppercase tracking-widest text-[#0D5C47] dark:text-[#E0F354]">
              Yang Dihitung
            </p>
            <ol className="mt-4 divide-y divide-[#0D5C47]/15 border-y border-[#0D5C47]/15 dark:divide-white/12 dark:border-white/12">
              {CAPABILITIES.map((item) => (
                <li
                  key={item.num}
                  className="flex gap-4 py-3.5"
                >
                  <span className="font-mono-num pt-0.5 text-xs font-semibold text-[#FD550A]">
                    {item.num}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#0B2820] dark:text-[#F5F2E9]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#3E5C52] dark:text-[#9CB5AC]">
                      {item.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Screen 2: Live Interactive Product UI Preview (App Frame) + Classification Logic */}
      <section className="flex min-h-[85vh] flex-col justify-center border-t border-[#0D5C47]/15 py-16 sm:py-24 dark:border-white/12">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <p className="font-mono-num text-xs font-semibold uppercase tracking-widest text-[#0D5C47] dark:text-[#E0F354]">
              Pratinjau Antarmuka
            </p>
            <SplitHeading
              as="h2"
              text="Memisahkan unfollow asli dari akun yang dinonaktifkan."
              highlightWords={['unfollow', 'dinonaktifkan']}
              highlightClassName="text-[#FD550A]"
              className="font-display mt-3 text-3xl font-extrabold leading-[1.08] text-[#0B2820] sm:text-4xl dark:text-[#F5F2E9]"
            />
            <p className="mt-4 text-sm leading-relaxed text-[#3E5C52] dark:text-[#9CB5AC]">
              Saat Anda mengunggah arsip ZIP kedua di lain waktu, Folls membandingkan daftar{' '}
              <span className="font-mono-num text-xs text-[#0B2820] dark:text-[#F5F2E9]">followers</span>,{' '}
              <span className="font-mono-num text-xs text-[#0B2820] dark:text-[#F5F2E9]">following</span>, dan{' '}
              <span className="font-mono-num text-xs text-[#0B2820] dark:text-[#F5F2E9]">timestamp</span> agar akun yang sedang
              hiatus atau berganti username tidak keliru disebut unfollow.
            </p>
            <div className="mt-6">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={onLoadDemo}
                className="min-h-[44px] rounded-full bg-[#0D5C47] px-5 py-2.5 text-xs font-bold text-[#FAF6EE] transition-colors hover:bg-[#094736] dark:bg-[#E0F354] dark:text-[#081712] dark:hover:bg-[#d2e641]"
              >
                Jelajahi Dashboard Contoh Lengkap
              </motion.button>
            </div>
          </div>

          {/* Live Interactive App Frame — Real Folls UI Pattern */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-[26px] border border-[#0D5C47]/15 bg-white shadow-xl shadow-[#0D5C47]/6 dark:border-[#E0F354]/15 dark:bg-[#0F241D] dark:shadow-black/30">
              {/* App Frame Top Bar */}
              <div className="flex items-center justify-between border-b border-[#0D5C47]/10 bg-[#FAF6EE]/80 px-5 py-3 dark:border-white/10 dark:bg-[#081712]/70">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FD550A]" />
                  <span className="font-mono-num text-[11px] font-semibold text-[#3E5C52] dark:text-[#9CB5AC]">
                    Perbandingan 2 Snapshot · Klik tab untuk melihat contoh
                  </span>
                </div>
                <span className="font-mono-num hidden text-[11px] text-[#0D5C47] sm:inline dark:text-[#E0F354]">
                  14 Hari Lalu → Hari Ini
                </span>
              </div>

              {/* Interactive Preview Tabs */}
              <div className="flex gap-1.5 overflow-x-auto border-b border-[#0D5C47]/10 p-3 dark:border-white/10">
                {PREVIEW_TABS.map((tab) => {
                  const isActive = previewTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewTab(tab.id)}
                      className={`relative inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                        isActive
                          ? tab.id === 'unfollow'
                            ? 'bg-[#FD550A] text-white'
                            : 'bg-[#0D5C47] text-[#FAF6EE] dark:bg-[#E0F354] dark:text-[#081712]'
                          : 'text-[#3E5C52] hover:bg-[#0D5C47]/8 hover:text-[#0B2820] dark:text-[#9CB5AC] dark:hover:bg-white/5 dark:hover:text-[#F5F2E9]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`font-mono-num rounded-full px-1.5 py-0.5 text-[10px] ${
                          isActive
                            ? 'bg-white/20 text-current dark:bg-[#081712]/15'
                            : 'bg-[#0D5C47]/10 text-[#3E5C52] dark:bg-white/10 dark:text-[#9CB5AC]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Rule Summary Banner */}
              <div className="border-b border-[#0D5C47]/10 bg-[#0D5C47]/[0.04] px-5 py-2.5 text-xs text-[#3E5C52] dark:border-white/10 dark:bg-[#081712]/40 dark:text-[#9CB5AC]">
                {activePreview.summary}
              </div>

              {/* Live Example Rows */}
              <ul className="divide-y divide-[#0D5C47]/10 dark:divide-white/10">
                {activePreview.rows.map((row) => (
                  <li
                    key={row.handle}
                    className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-start gap-3">
                      <span className="font-mono-num mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0D5C47]/12 text-xs font-bold uppercase text-[#0D5C47] dark:bg-[#E0F354]/15 dark:text-[#E0F354]">
                        {row.handle.slice(0, 2)}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-num text-sm font-semibold text-[#0B2820] dark:text-[#F5F2E9]">
                            @{row.handle}
                          </span>
                          {row.badge && row.badgeClass && (
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${row.badgeClass}`}>
                              {row.badge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[#3E5C52] dark:text-[#9CB5AC]">
                          {row.reason}
                        </p>
                        <p className="font-mono-num mt-0.5 text-[11px] text-[#3E5C52]/80 dark:text-[#9CB5AC]/75">
                          {row.date}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

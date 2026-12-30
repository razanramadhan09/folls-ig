import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { ArchiveErrorCode } from '../types/instagram';
import type { ProcessProgress } from '../lib/zip-client';
import { refreshScrollTriggers, smoothScrollTo } from '../lib/lenis';
import { WordReveal } from './WordReveal';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckIcon,
  CloseIcon,
  MinusIcon,
  PlusIcon,
  SectionLabel,
} from './WayfarerIcons';

const WF_EASE = [0.22, 1, 0.36, 1] as const;

export interface UploadErrorState {
  code: ArchiveErrorCode;
  message: string;
  fileName?: string;
}

interface UploadDropzoneProps {
  onFilesSelected: (files: File[]) => Promise<void>;
  onLoadDemo: () => void;
  onReturnToDashboard?: () => void;
  onDismissError?: () => void;
  onCancelProcessing?: () => void;
  hasSavedSnapshots: boolean;
  isProcessing: boolean;
  progress: ProcessProgress | null;
  error: UploadErrorState | null;
}

const PRIVACY_FACTS = [
  '100% diproses di browser, tanpa server, 0 request keluar untuk data akun',
  'Mendukung multi-part followers_1.json, followers_2.json, dan variasi skema Meta',
  'Riwayat snapshot dan whitelist tersimpan lokal di IndexedDB browser',
  'Ekstraksi Web Worker (fflate) dan daftar tervirtualisasi untuk 20.000+ akun',
];

const EXPORT_STEPS = [
  {
    id: 'step-1',
    title: '01. Buka Pusat Akun Meta dari Pengaturan Instagram',
    body: 'Masuk ke profil Instagram Anda di aplikasi HP atau browser, buka menu Pengaturan, lalu pilih Pusat Akun (Accounts Center).',
  },
  {
    id: 'step-2',
    title: '02. Pilih menu Informasi dan izin Anda',
    body: 'Buka bagian Informasi dan izin Anda (Your information and permissions), kemudian pilih Ekspor informasi Anda atau Unduh informasi Anda.',
  },
  {
    id: 'step-3',
    title: '03. Centang hanya Pengikut dan mengikuti',
    body: 'Pilih akun Instagram Anda, klik Sesuaikan informasi, lalu pilih hanya Pengikut dan mengikuti (Followers and following) agar ukuran arsip tetap kecil dan cepat selesai.',
  },
  {
    id: 'step-4',
    title: '04. Wajib pilih Format JSON dan Rentang Sepanjang waktu',
    body: 'Ubah Rentang tanggal dari bawaan tahun terakhir menjadi Sepanjang waktu (All time) agar pengikut lama ikut masuk. Pada pilihan Format, ganti dari HTML menjadi JSON.',
  },
  {
    id: 'step-5',
    title: '05. Unduh file ZIP lalu seret langsung ke halaman ini',
    body: 'Tunggu notifikasi dari Meta bahwa arsip siap diunduh. Simpan file .zip ke perangkat Anda, lalu unggah langsung ke area di atas tanpa perlu mengekstraknya terlebih dahulu.',
  },
];

export function UploadDropzone({
  onFilesSelected,
  onLoadDemo,
  onReturnToDashboard,
  onDismissError,
  onCancelProcessing,
  hasSavedSnapshots,
  isProcessing,
  progress,
  error,
}: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [openStepIndex, setOpenStepIndex] = useState<number>(3);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const accordionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleFiles = async (fileList: FileList | null) => {
    if (isProcessing || !fileList || fileList.length === 0) return;
    await onFilesSelected(Array.from(fileList));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleAccordionKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const total = EXPORT_STEPS.length;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowDown') nextIdx = (idx + 1) % total;
    else if (e.key === 'ArrowUp') nextIdx = (idx - 1 + total) % total;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = total - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      accordionRefs.current[nextIdx]?.focus();
    }
  };

  const jumpToJsonStep = () => {
    setOpenStepIndex(3);
    smoothScrollTo('#panduan-ekspor', { offset: -20 });
  };

  return (
    <>
      {/* Section 01: Archive Upload & Onboarding */}
      <section
        aria-labelledby="upload-section-heading"
        className="wf-paper-section"
        style={{ paddingTop: 'clamp(2.75rem, 5vw, 5.25rem)', paddingBottom: 'var(--wf-section-y)' }}
      >
        <div className="wf-hairline-backdrop" aria-hidden="true">
          <div className="wf-hairline-col" />
          <div className="wf-hairline-col" />
          <div className="wf-hairline-col" />
          <div className="wf-hairline-col" />
        </div>

        <div className="wf-container">
          {/* Wayfarer Section Head Pattern (Mobile 2-col -> Tablet 4-col clean stack -> Desktop 1+2+1) */}
          <div className="wf-grid-4">
            <div className="wf-cell col-span-2 min-[720px]:col-span-4 min-[1100px]:col-span-1">
              <SectionLabel number="01" label="Arsip" />
              <p className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--wf-control-border)] px-3.5 py-1.5 text-xs font-semibold text-[#1B1814]">
                <span className="shrink-0 text-[#A4461F]">
                  <CheckIcon className="h-3.5 w-3.5" />
                </span>
                <span>100% Diproses di Browser, Tanpa Server</span>
              </p>
            </div>

            <div className="wf-cell col-span-2 min-[720px]:col-span-4 min-[1100px]:col-span-2">
              <WordReveal
                as="h1"
                id="upload-section-heading"
                text="Analisis pengikut Instagram dari arsip resmi."
                className="wf-headline-xl text-[#1B1814]"
              />
            </div>

            <div className="wf-cell col-span-2 flex flex-col justify-end gap-4 min-[720px]:col-span-4 min-[1100px]:col-span-1">
              <p className="max-w-[46ch] text-base leading-[1.55] text-[#656058] min-[1100px]:max-w-[34ch]">
                Unggah file ZIP atau beberapa file JSON dari Pusat Akun Meta. Lihat siapa yang tidak
                follow balik, mutuals, fans, dan perbandingan antar tanggal tanpa login.
              </p>
              {hasSavedSnapshots && onReturnToDashboard && (
                <div className="flex flex-wrap items-center gap-5">
                  <button type="button" onClick={onReturnToDashboard} className="wf-link-arrow">
                    <span className="wf-link-arrow-text">Buka Riwayat Tersimpan</span>
                    <ArrowRightIcon />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Main Content Row: Upload Panel (Cols 1-3 desktop, full-width tablet/mobile) + Privacy Info Card */}
          <div
            className="wf-grid-4"
            style={{ marginTop: 'clamp(1.5rem, 3.5vw, 3.5rem)' }}
          >
            <div className="wf-cell col-span-2 min-[720px]:col-span-4 min-[1100px]:col-span-3">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.52, ease: WF_EASE }}
                whileHover={{ y: -3, transition: { duration: 0.22, ease: WF_EASE } }}
                className="wf-card-panel border border-[rgba(27,24,20,0.12)]"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[rgba(27,24,20,0.12)] pb-4">
                  <span className="wf-label-md text-[#656058]">Unggah Berkas Meta</span>
                  <span className="wf-label-sm text-[#A4461F]">Format: .zip atau .json</span>
                </div>

                {/* Drag and Drop Area */}
                <div
                  aria-busy={isProcessing}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!isProcessing) setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    if (isProcessing) return;
                    void handleFiles(e.dataTransfer.files);
                  }}
                  className={`mt-5 rounded-[12px] border border-dashed p-5 transition-colors min-[720px]:mt-6 min-[720px]:p-9 ${
                    isDragging
                      ? 'border-[#A4461F] bg-[#F4EBDD]'
                      : 'border-[var(--wf-control-border)] bg-[#F4EBDD]/60'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    id="archive-file-input"
                    type="file"
                    multiple
                    accept=".zip,.json,application/zip,application/x-zip-compressed,application/json"
                    className="sr-only"
                    onChange={(e) => void handleFiles(e.target.files)}
                  />

                  <h2 className="wf-headline-sm text-[#1B1814]">
                    {isProcessing
                      ? 'Sedang memproses arsip di Web Worker.'
                      : 'Seret file ZIP Instagram ke sini, atau pilih dari perangkat.'}
                  </h2>
                  <p className="mt-2.5 max-w-[56ch] text-[0.9375rem] leading-[1.45] text-[#656058]">
                    Menerima arsip .zip utuh dari Meta atau pilihan file followers_1.json,
                    followers_2.json, following.json, dan pending_follow_requests.json secara
                    bersamaan.
                  </p>

                  {/* Live Web Worker Progress Bar */}
                  {isProcessing && progress && (
                    <div className="mt-6" role="status" aria-live="polite">
                      <div className="flex items-center justify-between text-[0.8125rem] font-semibold text-[#1B1814]">
                        <span>{progress.stage}</span>
                        <span className="wf-tabular text-[#A4461F]">{progress.percent}%</span>
                      </div>
                      <div className="mt-2 h-[6px] w-full overflow-hidden rounded-[3px] bg-[rgba(27,24,20,0.12)]">
                        <div
                          className="h-full rounded-[3px] bg-[#A4461F] transition-[width] duration-200"
                          style={{ width: `${Math.max(4, Math.min(100, progress.percent))}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <div className="mt-6 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      disabled={isProcessing}
                      onClick={() => fileInputRef.current?.click()}
                      className="wf-btn-primary w-full min-[480px]:w-auto"
                    >
                      <span>{isProcessing ? 'Memproses...' : 'Pilih file ZIP atau JSON'}</span>
                      <ArrowRightIcon />
                    </button>

                    {isProcessing && onCancelProcessing ? (
                      <button
                        type="button"
                        onClick={onCancelProcessing}
                        className="wf-chip-paper bg-[#FFF4E6] text-[#A4461F]"
                      >
                        Batalkan
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={onLoadDemo}
                        className="wf-link-arrow"
                      >
                        <span className="wf-link-arrow-text">Coba Mode Demo</span>
                        <ArrowRightIcon />
                      </button>
                    )}
                  </div>
                </div>

                {/* Structured Error State (R-27 + PRD Section 5) */}
                {error && (
                  <motion.div
                    role="alert"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.28, ease: WF_EASE }}
                    className="mt-5 rounded-[12px] border border-[#A4461F] bg-[#F4EBDD] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="wf-label-sm text-[#A4461F]">
                          Kode Error: {error.code}
                        </span>
                        {error.fileName && (
                          <span className="break-all text-[0.8125rem] font-semibold text-[#656058]">
                            Berkas: {error.fileName}
                          </span>
                        )}
                      </div>
                      {onDismissError && (
                        <button
                          type="button"
                          aria-label="Tutup pesan error"
                          onClick={onDismissError}
                          className="flex h-11 w-11 -mt-1.5 -mr-1.5 shrink-0 items-center justify-center rounded-full border border-[var(--wf-control-border)] text-[#1B1814] hover:bg-[rgba(27,24,20,0.06)]"
                        >
                          <CloseIcon />
                        </button>
                      )}
                    </div>
                    <p className="mt-2 break-words text-[0.9375rem] leading-[1.45] text-[#1B1814]">
                      {error.message}
                    </p>

                    {error.code === 'HTML_EXPORT_DETECTED' && (
                      <div className="mt-3 border-t border-[rgba(27,24,20,0.12)] pt-3">
                        <p className="text-sm text-[#656058]">
                          Buka Pusat Akun Meta, pilih Ekspor informasi Anda, lalu ganti pilihan
                          Format dari HTML ke JSON sebelum mengunduh ulang.
                        </p>
                        <button
                          type="button"
                          onClick={jumpToJsonStep}
                          className="wf-link-arrow mt-1 text-sm"
                        >
                          <span className="wf-link-arrow-text">Lihat langkah memilih format JSON</span>
                          <ArrowRightIcon />
                        </button>
                      </div>
                    )}

                    {error.code === 'MISSING_REQUIRED_FILES' && (
                      <p className="mt-2 text-sm text-[#656058]">
                        Checklist wajib di Pusat Akun Meta: centang bagian Pengikut dan mengikuti,
                        atur rentang ke Sepanjang waktu, dan pilih format JSON.
                      </p>
                    )}
                  </motion.div>
                )}
              </motion.div>
            </div>

            {/* Info Card: Privacy & Technical Guarantees (2-column internal list on tablet, 1-col on phone/desktop) */}
            <div className="wf-cell col-span-2 min-[720px]:col-span-4 min-[1100px]:col-span-1">
              <motion.aside
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.52, delay: 0.08, ease: WF_EASE }}
                whileHover={{ y: -3, transition: { duration: 0.22, ease: WF_EASE } }}
                className="wf-card-info flex h-full flex-col border border-[rgba(27,24,20,0.12)]"
              >
                <span className="wf-label-md text-[#656058]">Jaminan Lokal</span>
                <h2 className="wf-headline-sm mt-3 text-[#1B1814]">
                  Data tetap di perangkat Anda.
                </h2>

                <ul className="mt-5 grid grid-cols-1 border-t border-[rgba(27,24,20,0.12)] min-[720px]:grid-cols-2 min-[720px]:gap-x-6 min-[1100px]:grid-cols-1">
                  {PRIVACY_FACTS.map((fact) => (
                    <li
                      key={fact}
                      className="flex items-start gap-3 border-b border-[rgba(27,24,20,0.12)] py-3.5 text-[0.9375rem] leading-[1.4] text-[#1B1814]"
                    >
                      <span className="mt-0.5 shrink-0 text-[#A4461F]">
                        <CheckIcon className="h-4 w-4" />
                      </span>
                      <span>{fact}</span>
                    </li>
                  ))}
                </ul>
              </motion.aside>
            </div>
          </div>
        </div>
      </section>

      {/* Section 02: Interactive Step-by-Step Meta Export Guide (Wayfarer Accordion) */}
      <section
        id="panduan-ekspor"
        aria-labelledby="guide-section-heading"
        className="wf-paper-section border-t border-[rgba(27,24,20,0.12)]"
        style={{ paddingTop: 'var(--wf-section-y)', paddingBottom: 'var(--wf-section-y)' }}
      >
        <div className="wf-hairline-backdrop" aria-hidden="true">
          <div className="wf-hairline-col" />
          <div className="wf-hairline-col" />
          <div className="wf-hairline-col" />
          <div className="wf-hairline-col" />
        </div>

        <div className="wf-container">
          <div className="wf-grid-4">
            <div className="wf-cell col-span-2 min-[720px]:col-span-4 min-[1100px]:col-span-1">
              <SectionLabel number="02" label="Panduan Ekspor" />
            </div>
            <div className="wf-cell col-span-2 min-[720px]:col-span-4 min-[1100px]:col-span-2">
              <WordReveal
                as="h2"
                id="guide-section-heading"
                text="Cara mengunduh data JSON dari Meta."
                className="wf-headline-xl text-[#1B1814]"
              />
            </div>
            <div className="wf-cell col-span-2 flex flex-col justify-end gap-3 min-[720px]:col-span-4 min-[1100px]:col-span-1">
              <p className="max-w-[46ch] text-base leading-[1.55] text-[#656058] min-[1100px]:max-w-[34ch]">
                Dua pengaturan yang menentukan akurasi data: pilih Format JSON dan ubah rentang
                tanggal menjadi Sepanjang waktu.
              </p>
              <a
                href="https://accountscenter.instagram.com/info_and_permissions/"
                target="_blank"
                rel="noopener noreferrer"
                className="wf-link-arrow"
              >
                <span className="wf-link-arrow-text">Buka Pusat Akun Meta</span>
                <ArrowUpRightIcon />
              </a>
            </div>
          </div>

          <div
            className="wf-grid-4"
            style={{ marginTop: 'clamp(1.5rem, 3.5vw, 3.5rem)' }}
          >
            <div className="wf-cell col-span-2 min-[720px]:col-span-4 min-[1100px]:col-start-2 min-[1100px]:col-span-3">
              <div className="divide-y divide-[rgba(27,24,20,0.12)] border-y border-[rgba(27,24,20,0.12)]">
                {EXPORT_STEPS.map((step, idx) => {
                  const isOpen = openStepIndex === idx;
                  return (
                    <div key={step.id}>
                      <h3 className="m-0">
                        <button
                          ref={(el) => {
                            accordionRefs.current[idx] = el;
                          }}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={`panel-${step.id}`}
                          onClick={() => setOpenStepIndex(isOpen ? -1 : idx)}
                          onKeyDown={(e) => handleAccordionKeyDown(e, idx)}
                          className="flex w-full items-center justify-between gap-4 py-[1.375rem] text-left text-lg font-medium leading-[1.3] text-[#1B1814] min-[720px]:text-xl"
                        >
                          <span>{step.title}</span>
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--wf-control-border)] text-[#1B1814]">
                            {isOpen ? <MinusIcon /> : <PlusIcon />}
                          </span>
                        </button>
                      </h3>
                      <div
                        id={`panel-${step.id}`}
                        className="wf-accordion-body"
                        data-open={isOpen ? 'true' : 'false'}
                        onTransitionEnd={() => refreshScrollTriggers()}
                      >
                        <div className="wf-accordion-inner">
                          <p className="max-w-[60ch] pb-6 text-base leading-[1.55] text-[#656058]">
                            {step.body}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

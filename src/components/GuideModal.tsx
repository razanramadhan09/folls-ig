import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const STEPS = [
  {
    step: '01',
    title: 'Buka Pusat Akun Instagram',
    desc: 'Masuk ke Profil Instagram, buka menu Pengaturan, lalu pilih Pusat Akun (Accounts Center).',
  },
  {
    step: '02',
    title: 'Pilih Ekspor / Unduh Informasi Anda',
    desc: 'Buka menu "Informasi dan izin Anda" (Your information and permissions), lalu pilih "Ekspor informasi Anda" atau "Unduh informasi Anda".',
  },
  {
    step: '03',
    title: 'Centang hanya "Pengikut dan mengikuti"',
    desc: 'Pilih akun Instagram Anda, klik "Sesuaikan informasi", lalu pilih hanya bagian "Pengikut dan mengikuti" (Followers and following) agar ukuran file tetap kecil.',
  },
  {
    step: '04',
    title: 'Atur Rentang Tanggal ke "Sepanjang waktu"',
    desc: 'Ubah rentang tanggal dari bawaan tahun terakhir menjadi "Sepanjang waktu" (All time). Pilih format JSON (format HTML juga tetap dapat dibaca).',
  },
  {
    step: '05',
    title: 'Unduh file ZIP lalu unggah di sini',
    desc: 'Setelah Instagram mengirim tautan unduhan, simpan file .zip ke perangkat Anda dan unggah langsung di halaman utama tanpa perlu mengekstraknya.',
  },
];

export function GuideModal({ isOpen, onClose }: GuideModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#081712]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-modal-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            data-lenis-prevent
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[28px] border border-[#0D5C47]/20 bg-[#FAF6EE] p-6 shadow-2xl sm:p-8 dark:border-[#E0F354]/20 dark:bg-[#0F241D]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="font-mono-num text-xs font-semibold uppercase tracking-widest text-[#0D5C47] dark:text-[#E0F354]">
                  Panduan Ekspor
                </p>
                <h2
                  id="guide-modal-title"
                  className="font-display mt-1 text-2xl font-extrabold text-[#0B2820] dark:text-[#F5F2E9]"
                >
                  Cara Mengunduh Data dari Instagram
                </h2>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.92 }}
                onClick={onClose}
                aria-label="Tutup panduan"
                className="flex h-11 w-11 items-center justify-center rounded-full text-[#3E5C52] transition-colors hover:bg-[#0D5C47]/10 hover:text-[#0B2820] dark:text-[#9CB5AC] dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </motion.button>
            </div>

            <div className="mb-6 rounded-2xl border-l-4 border-[#FD550A] bg-white px-4 py-3.5 text-xs leading-relaxed text-[#0B2820] dark:bg-[#081712] dark:text-[#F5F2E9]">
              <span className="font-bold text-[#D44100] dark:text-[#FF7A3D]">Catatan rentang tanggal: </span>
              Pastikan memilih <strong>Sepanjang waktu (All time)</strong>. Jika dibiarkan pada pengaturan
              bawaan ("1 tahun terakhir"), pengikut lama tidak masuk ke file dan akan terbaca sebagai tidak follow balik.
            </div>

            <ol className="divide-y divide-[#0D5C47]/15 dark:divide-white/10">
              {STEPS.map((item) => (
                <li key={item.step} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                  <span className="font-mono-num pt-0.5 text-xs font-bold text-[#FD550A]">
                    {item.step}
                  </span>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0B2820] dark:text-[#F5F2E9]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#3E5C52] dark:text-[#9CB5AC]">
                      {item.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-[#0D5C47]/15 pt-5 sm:flex-row dark:border-white/10">
              <a
                href="https://accountscenter.instagram.com/info_and_permissions/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D5C47] hover:underline dark:text-[#E0F354]"
              >
                <span>Buka Pusat Akun Instagram</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={onClose}
                className="min-h-[44px] w-full rounded-full bg-[#0D5C47] px-6 py-2.5 text-xs font-bold text-[#FAF6EE] transition-colors hover:bg-[#094736] sm:w-auto dark:bg-[#E0F354] dark:text-[#081712] dark:hover:bg-[#d2e641]"
              >
                Tutup
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

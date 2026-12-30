import { ArrowUpIcon } from './WayfarerIcons';
import { smoothScrollTo } from '../lib/lenis';

interface FooterProps {
  onNavigateUpload: () => void;
  onLoadDemo: () => void;
}

export function Footer({ onNavigateUpload, onLoadDemo }: FooterProps) {
  const scrollToTop = () => {
    smoothScrollTo(0);
  };

  return (
    <footer
      className="bg-[#1D1814] text-[#FFF4E6]"
      style={{
        paddingTop: '3.5rem',
        paddingBottom: 'max(2.5rem, calc(1.5rem + env(safe-area-inset-bottom)))',
        paddingLeft: 'max(var(--wf-gutter), env(safe-area-inset-left))',
        paddingRight: 'max(var(--wf-gutter), env(safe-area-inset-right))',
      }}
    >
      <div className="wf-container">
        <div className="grid gap-8 min-[720px]:grid-cols-2 min-[1100px]:grid-cols-[1.5fr_0.8fr_0.8fr_1fr]">
          <div>
            <p className="wf-headline-sm text-[#FFF4E6]">Folls</p>
            <p className="mt-3 max-w-[36ch] text-[0.9375rem] leading-[1.45] text-[#C0B6AB]">
              Analisis pengikut dan diikuti Instagram dari arsip resmi Meta. Seluruh pemrosesan
              berjalan lokal di browser tanpa server eksternal.
            </p>
          </div>

          <div>
            <p className="wf-label-md text-[#E9A779]">Navigasi</p>
            <ul className="mt-3 flex flex-col gap-1 text-[0.9375rem] text-[#C0B6AB]">
              <li>
                <button
                  type="button"
                  onClick={onNavigateUpload}
                  className="inline-flex min-h-[44px] items-center text-left transition-colors hover:text-[#FFF4E6]"
                >
                  Unggah Arsip
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onLoadDemo}
                  className="inline-flex min-h-[44px] items-center text-left transition-colors hover:text-[#FFF4E6]"
                >
                  Coba Mode Demo
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="wf-label-md text-[#E9A779]">Arsitektur</p>
            <ul className="mt-4 flex flex-col gap-2 text-[0.9375rem] text-[#C0B6AB]">
              <li>Ekstraksi Web Worker (fflate)</li>
              <li>Riwayat lokal di IndexedDB</li>
              <li>Daftar tervirtualisasi</li>
            </ul>
          </div>

          <div>
            <p className="wf-label-md text-[#E9A779]">Privasi</p>
            <p className="mt-4 text-[0.9375rem] leading-[1.45] text-[#C0B6AB]">
              Zero-server: nol permintaan jaringan untuk data akun Anda. Tidak memerlukan kata sandi
              atau sesi login Instagram.
            </p>
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-[rgba(255,244,230,0.16)] pt-6 text-sm text-[#C0B6AB]">
          <p>Folls tidak berafiliasi dengan Instagram atau Meta Platforms, Inc.</p>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-[#FFF4E6] transition-opacity hover:opacity-80"
          >
            <span>Kembali ke atas</span>
            <ArrowUpIcon />
          </button>
        </div>
      </div>
    </footer>
  );
}

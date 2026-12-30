import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CloseIcon, MenuIcon } from './WayfarerIcons';
import { smoothScrollTo } from '../lib/lenis';

const WF_EASE = [0.22, 1, 0.36, 1] as const;

interface HeaderProps {
  activeView: 'upload' | 'dashboard';
  hasSnapshots: boolean;
  whitelistCount: number;
  onNavigateUpload: () => void;
  onNavigateDashboard: () => void;
  onLoadDemo: () => void;
  onOpenWhitelist: () => void;
}

export function Header({
  activeView,
  hasSnapshots,
  whitelistCount,
  onNavigateUpload,
  onNavigateDashboard,
  onLoadDemo,
  onOpenWhitelist,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        menuTriggerRef.current?.focus();
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuPanelRef.current &&
        !menuPanelRef.current.contains(target) &&
        menuTriggerRef.current &&
        !menuTriggerRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onPointerDown);
    };
  }, [menuOpen]);

  const handleNavClick = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  const handleGuideJump = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setMenuOpen(false);
    smoothScrollTo('#panduan-ekspor', { offset: -20 });
  };

  return (
    <header
      className="relative z-40 border-b border-[rgba(27,24,20,0.12)] bg-[#F4EBDD]"
      style={{
        paddingTop: 'max(1.25rem, env(safe-area-inset-top))',
        paddingBottom: '1.25rem',
        paddingLeft: 'max(var(--wf-gutter), env(safe-area-inset-left))',
        paddingRight: 'max(var(--wf-gutter), env(safe-area-inset-right))',
      }}
    >
      <div className="wf-container">
        <div className="grid grid-cols-[1fr_auto] items-center gap-3 min-[1100px]:grid-cols-[1fr_auto_1fr]">
          {/* Left: Wordmark (Gloock 1.5rem) */}
          <div className="flex items-center">
            <button
              type="button"
              onClick={onNavigateUpload}
              className="wf-serif min-h-[44px] text-[1.375rem] leading-none text-[#1B1814] min-[360px]:text-[1.5rem]"
            >
              Folls
            </button>
          </div>

          {/* Centre: Desktop Navigation (>= 1100px) */}
          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-8 min-[1100px]:flex"
          >
            <button
              type="button"
              aria-current={activeView === 'upload' ? 'page' : undefined}
              onClick={onNavigateUpload}
              className={`min-h-[44px] text-[1.0625rem] font-medium text-[#1B1814] underline-offset-[6px] hover:underline ${
                activeView === 'upload' ? 'underline' : ''
              }`}
            >
              Unggah Arsip
            </button>

            {activeView === 'upload' && (
              <a
                href="#panduan-ekspor"
                onClick={handleGuideJump}
                className="inline-flex min-h-[44px] items-center text-[1.0625rem] font-medium text-[#1B1814] underline-offset-[6px] hover:underline"
              >
                Panduan Meta
              </a>
            )}

            {hasSnapshots && (
              <button
                type="button"
                aria-current={activeView === 'dashboard' ? 'page' : undefined}
                onClick={onNavigateDashboard}
                className={`min-h-[44px] text-[1.0625rem] font-medium text-[#1B1814] underline-offset-[6px] hover:underline ${
                  activeView === 'dashboard' ? 'underline' : ''
                }`}
              >
                Dashboard
              </button>
            )}

            {activeView === 'dashboard' && (
              <button
                type="button"
                onClick={onOpenWhitelist}
                className="wf-tabular min-h-[44px] text-[1.0625rem] font-medium text-[#1B1814] underline-offset-[6px] hover:underline"
              >
                Kelola Whitelist ({whitelistCount.toLocaleString('id-ID')})
              </button>
            )}
          </nav>

          {/* Right: Tools & Single Contextual CTA */}
          <div className="flex items-center justify-end gap-2 min-[480px]:gap-2.5">
            {/* Mobile/Tablet Menu Trigger (< 1100px) */}
            <button
              ref={menuTriggerRef}
              type="button"
              aria-label={menuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={menuOpen}
              aria-controls="wf-mobile-menu"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full border border-[var(--wf-control-border)] bg-[#FFF4E6] px-2.5 text-sm font-semibold text-[#1B1814] transition-colors hover:border-[#1B1814] min-[520px]:px-4 min-[1100px]:hidden"
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
              <span className="hidden min-[520px]:inline">{menuOpen ? 'Tutup' : 'Menu'}</span>
            </button>

            {activeView === 'upload' ? (
              <button
                type="button"
                onClick={onLoadDemo}
                className="wf-chip-paper bg-[#FFF4E6] px-4 text-[0.8125rem] min-[420px]:px-[1.25rem] min-[420px]:text-[0.9375rem]"
              >
                Coba Mode Demo
              </button>
            ) : (
              <button
                type="button"
                onClick={onNavigateUpload}
                className="wf-btn-primary px-4 text-[0.8125rem] min-[420px]:px-[1.375rem] min-[420px]:text-[0.9375rem]"
              >
                Unggah Arsip
              </button>
            )}
          </div>
        </div>

        {/* Wayfarer Mobile/Tablet Menu Panel */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              ref={menuPanelRef}
              id="wf-mobile-menu"
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.22, ease: WF_EASE }}
              className="wf-surface-lifted absolute right-0 left-0 top-[calc(100%+12px)] z-50 rounded-[22px] border border-[var(--wf-control-border)] bg-[#FFF4E6] p-[10px] min-[720px]:left-auto min-[720px]:w-[280px] min-[1100px]:hidden"
            >
              <nav aria-label="Menu mobile" className="flex flex-col gap-1">
                <button
                  type="button"
                  aria-current={activeView === 'upload' ? 'page' : undefined}
                  onClick={() => handleNavClick(onNavigateUpload)}
                  className={`flex min-h-[44px] w-full items-center rounded-[12px] px-4 text-left text-[1.0625rem] font-medium text-[#1B1814] hover:bg-[rgba(27,24,20,0.06)] ${
                    activeView === 'upload' ? 'bg-[rgba(27,24,20,0.06)]' : ''
                  }`}
                >
                  Unggah Arsip
                </button>

                {activeView === 'upload' && (
                  <a
                    href="#panduan-ekspor"
                    onClick={handleGuideJump}
                    className="flex min-h-[44px] w-full items-center rounded-[12px] px-4 text-left text-[1.0625rem] font-medium text-[#1B1814] hover:bg-[rgba(27,24,20,0.06)]"
                  >
                    Panduan Ekspor Meta
                  </a>
                )}

                {hasSnapshots && (
                  <button
                    type="button"
                    aria-current={activeView === 'dashboard' ? 'page' : undefined}
                    onClick={() => handleNavClick(onNavigateDashboard)}
                    className={`flex min-h-[44px] w-full items-center rounded-[12px] px-4 text-left text-[1.0625rem] font-medium text-[#1B1814] hover:bg-[rgba(27,24,20,0.06)] ${
                      activeView === 'dashboard' ? 'bg-[rgba(27,24,20,0.06)]' : ''
                    }`}
                  >
                    Dashboard
                  </button>
                )}

                {activeView === 'dashboard' && (
                  <button
                    type="button"
                    onClick={() => handleNavClick(onOpenWhitelist)}
                    className="wf-tabular flex min-h-[44px] w-full items-center rounded-[12px] px-4 text-left text-[1.0625rem] font-medium text-[#1B1814] hover:bg-[rgba(27,24,20,0.06)]"
                  >
                    Kelola Whitelist ({whitelistCount.toLocaleString('id-ID')})
                  </button>
                )}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

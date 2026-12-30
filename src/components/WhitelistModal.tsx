import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRightIcon, CloseIcon } from './WayfarerIcons';
import { pauseLenis, resumeLenis } from '../lib/lenis';
import { getSafeProfileHref } from '../lib/url';

const WF_EASE = [0.22, 1, 0.36, 1] as const;
const IG_USERNAME_RE = /^[a-z0-9._]{1,30}$/;

const FOCUSABLE_SELECTOR =
  'a[href], button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])';

interface WhitelistModalProps {
  isOpen: boolean;
  usernames: string[];
  onClose: () => void;
  onAdd: (username: string) => Promise<void>;
  onRemove: (username: string) => Promise<void>;
}

export function WhitelistModal({
  isOpen,
  usernames,
  onClose,
  onAdd,
  onRemove,
}: WhitelistModalProps) {
  const [newUsername, setNewUsername] = useState('');
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    pauseLenis();

    const focusTimer = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      resumeLenis();
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [isOpen, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleaned = newUsername.trim().replace(/^@+/, '').toLowerCase();
    if (!cleaned) {
      setValidationMsg('Masukkan username Instagram terlebih dahulu.');
      inputRef.current?.focus();
      return;
    }
    if (!IG_USERNAME_RE.test(cleaned)) {
      setValidationMsg(
        'Username Instagram hanya boleh berisi huruf, angka, titik (.), atau garis bawah (_) tanpa spasi/emoji (maks. 30 karakter).'
      );
      inputRef.current?.focus();
      return;
    }
    if (usernames.includes(cleaned)) {
      setValidationMsg(`Akun @${cleaned} sudah ada di dalam Whitelist.`);
      inputRef.current?.focus();
      return;
    }

    setValidationMsg(null);
    setIsSubmitting(true);
    try {
      await onAdd(cleaned);
      setNewUsername('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="whitelist-modal-title"
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: WF_EASE }}
          onClick={onClose}
          style={{
            paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
            paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(29,24,20,0.62)]"
        >
          <motion.div
            ref={dialogRef}
            data-lenis-prevent
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.26, ease: WF_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="wf-card-panel wf-surface-lifted wf-scroll max-h-[86dvh] w-full max-w-[560px] overflow-y-auto overscroll-contain"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[rgba(27,24,20,0.12)] pb-4">
              <div className="min-w-0">
                <span className="wf-label-sm text-[#A4461F]">Ignore List</span>
                <h2
                  id="whitelist-modal-title"
                  className="wf-headline-sm wf-tabular mt-1 text-[#1B1814]"
                >
                  Kelola Whitelist ({usernames.length.toLocaleString('id-ID')}).
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup modal Whitelist"
                onClick={onClose}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--wf-control-border)] text-[#1B1814] hover:bg-[rgba(27,24,20,0.06)]"
              >
                <CloseIcon />
              </button>
            </div>

            <p className="mt-4 text-[0.9375rem] leading-[1.45] text-[#656058]">
              Akun dalam daftar ini (misalnya artis, media, atau brand) otomatis disembunyikan dari
              tab Not Following Back pada sesi ini maupun unggahan berikutnya.
            </p>

            {/* Add username form (stacks cleanly on tiny phones < 460px) */}
            <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-5">
              <label htmlFor="whitelist-add-input" className="wf-label-sm mb-2 block text-[#656058]">
                Tambah Username Manual
              </label>
              <div className="flex flex-col gap-2.5 min-[460px]:block">
                <div
                  className="wf-input-row wf-input-row-in-card"
                  data-invalid={validationMsg ? 'true' : undefined}
                >
                  <input
                    ref={inputRef}
                    id="whitelist-add-input"
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-invalid={Boolean(validationMsg)}
                    aria-describedby={validationMsg ? 'whitelist-add-error' : undefined}
                    value={newUsername}
                    onChange={(e) => {
                      setNewUsername(e.target.value);
                      if (validationMsg) setValidationMsg(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && e.nativeEvent.isComposing) {
                        e.preventDefault();
                      }
                    }}
                    placeholder="Contoh: najwashihab"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="wf-btn-primary hidden shrink-0 min-[460px]:inline-flex"
                  >
                    {isSubmitting ? 'Menambah...' : 'Tambahkan'}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="wf-btn-primary w-full min-[460px]:hidden"
                >
                  {isSubmitting ? 'Menambah...' : 'Tambahkan'}
                </button>
              </div>
              {validationMsg && (
                <p id="whitelist-add-error" role="alert" className="mt-2 text-sm text-[#A4461F]">
                  {validationMsg}
                </p>
              )}
            </form>

            {/* List */}
            <div className="mt-6 border-t border-[rgba(27,24,20,0.12)]">
              {usernames.length === 0 ? (
                <p className="py-8 text-center text-[0.9375rem] text-[#656058]">
                  Belum ada akun di Whitelist. Klik tombol Abaikan pada tab Not Following Back untuk
                  menambahkan akun ke sini.
                </p>
              ) : (
                <ul className="divide-y divide-[rgba(27,24,20,0.12)]">
                  {usernames.map((username) => (
                    <li
                      key={username}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <a
                        href={getSafeProfileHref(undefined, username)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] min-w-0 flex-1 items-center gap-1.5 text-[0.9375rem] font-semibold text-[#1B1814] underline-offset-4 hover:underline"
                      >
                        <span className="truncate">@{username}</span>
                        <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0" />
                      </a>
                      <button
                        type="button"
                        onClick={() => void onRemove(username)}
                        className="wf-chip-paper shrink-0 text-[0.8125rem]"
                      >
                        Kembalikan
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

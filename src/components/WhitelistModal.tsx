import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRightIcon, CloseIcon } from './WayfarerIcons';

const WF_EASE = [0.22, 1, 0.36, 1] as const;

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newUsername.trim().replace(/^@/, '').toLowerCase();
    if (!cleaned || /\s/.test(cleaned)) {
      setValidationMsg('Masukkan username yang valid tanpa spasi.');
      return;
    }
    setValidationMsg(null);
    await onAdd(cleaned);
    setNewUsername('');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="whitelist-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: WF_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(29,24,20,0.62)] p-3 min-[480px]:p-4"
        >
          <motion.div
            data-lenis-prevent
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.26, ease: WF_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="wf-card-panel wf-surface-lifted max-h-[86vh] w-full max-w-[560px] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[rgba(27,24,20,0.12)] pb-4">
              <div>
                <span className="wf-label-sm text-[#A4461F]">Ignore List</span>
                <h2 id="whitelist-modal-title" className="wf-headline-sm mt-1 text-[#1B1814]">
                  Kelola Whitelist ({usernames.length}).
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup modal Whitelist"
                onClick={onClose}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[rgba(27,24,20,0.14)] text-[#1B1814] hover:bg-[rgba(27,24,20,0.06)]"
              >
                <CloseIcon />
              </button>
            </div>

            <p className="mt-4 text-[15px] leading-[1.45] text-[#656058]">
              Akun dalam daftar ini (misalnya artis, media, atau brand) otomatis disembunyikan dari
              tab Not Following Back pada sesi ini maupun unggahan berikutnya.
            </p>

            {/* Add username form (stacks cleanly on tiny phones < 460px) */}
            <form onSubmit={(e) => void handleSubmit(e)} className="mt-5">
              <label htmlFor="whitelist-add-input" className="wf-label-sm mb-2 block text-[#656058]">
                Tambah Username Manual
              </label>
              <div className="flex flex-col gap-2.5 min-[460px]:block">
                <div
                  className="wf-input-row wf-input-row-in-card"
                  data-invalid={validationMsg ? 'true' : undefined}
                >
                  <input
                    id="whitelist-add-input"
                    type="text"
                    value={newUsername}
                    onChange={(e) => {
                      setNewUsername(e.target.value);
                      if (validationMsg) setValidationMsg(null);
                    }}
                    placeholder="Contoh: najwashihab"
                  />
                  <button
                    type="submit"
                    className="wf-btn-primary hidden shrink-0 min-[460px]:inline-flex"
                  >
                    Tambahkan
                  </button>
                </div>
                <button type="submit" className="wf-btn-primary w-full min-[460px]:hidden">
                  Tambahkan
                </button>
              </div>
              {validationMsg && (
                <p role="status" className="mt-2 text-[14px] text-[#A4461F]">
                  {validationMsg}
                </p>
              )}
            </form>

            {/* List */}
            <div className="mt-6 border-t border-[rgba(27,24,20,0.12)]">
              {usernames.length === 0 ? (
                <p className="py-8 text-center text-[15px] text-[#656058]">
                  Belum ada akun di Whitelist. Klik tombol Abaikan pada tab Not Following Back untuk
                  menambahkan akun ke sini.
                </p>
              ) : (
                <ul className="divide-y divide-[rgba(27,24,20,0.12)]">
                  {usernames.map((username) => (
                    <li
                      key={username}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <a
                        href={`https://www.instagram.com/${username}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-[#1B1814] underline-offset-4 hover:underline"
                      >
                        <span>@{username}</span>
                        <ArrowUpRightIcon className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => void onRemove(username)}
                        className="wf-chip-paper text-[13px]"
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

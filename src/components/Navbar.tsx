import { Moon, Sun } from 'lucide-react';
import { motion } from 'motion/react';

interface NavbarProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenGuide: () => void;
  hasData: boolean;
  onResetToHome: () => void;
}

export function Navbar({
  theme,
  onToggleTheme,
  onOpenGuide,
  hasData,
  onResetToHome,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#0D5C47]/15 bg-[#FAF6EE]/90 backdrop-blur-md dark:border-[#E0F354]/12 dark:bg-[#081712]/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <motion.button
          type="button"
          onClick={onResetToHome}
          whileTap={{ scale: 0.97 }}
          className="group flex min-h-[44px] items-center gap-2.5 text-left"
        >
          <span
            className="inline-block h-3 w-3 rounded-full bg-[#FD550A] transition-transform duration-300 group-hover:scale-125"
            aria-hidden="true"
          />
          <span className="font-display text-xl font-extrabold tracking-tight text-[#0B2820] dark:text-[#F5F2E9]">
            Folls
          </span>
        </motion.button>

        <nav aria-label="Navigasi utama" className="flex items-center gap-2">
          {hasData && (
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={onResetToHome}
              className="min-h-[44px] rounded-full border border-[#0D5C47]/20 px-4 py-2 text-xs font-semibold text-[#0B2820] transition-colors hover:border-[#0D5C47] hover:bg-[#0D5C47]/6 sm:min-h-[38px] dark:border-[#E0F354]/20 dark:text-[#F5F2E9] dark:hover:border-[#E0F354]/50 dark:hover:bg-white/5"
            >
              Unggah File Baru
            </motion.button>
          )}
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={onOpenGuide}
            className="min-h-[44px] rounded-full border border-[#0D5C47]/20 px-4 py-2 text-xs font-semibold text-[#0B2820] transition-colors hover:border-[#0D5C47] hover:bg-[#0D5C47]/6 sm:min-h-[38px] dark:border-[#E0F354]/20 dark:text-[#F5F2E9] dark:hover:border-[#E0F354]/50 dark:hover:bg-white/5"
          >
            Cara Unduh Data IG
          </motion.button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'}
            aria-pressed={theme === 'dark'}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#0D5C47]/20 text-[#0B2820] transition-colors hover:border-[#0D5C47] sm:h-10 sm:w-10 dark:border-[#E0F354]/20 dark:text-[#E0F354]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </motion.button>
        </nav>
      </div>
    </header>
  );
}

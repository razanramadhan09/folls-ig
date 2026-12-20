import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { AccountTab, LostFollowerAccount, SnapshotRecord } from './types/instagram';
import { parseUploadedFiles } from './parsers';
import { analyzeInstagramData, compareSnapshots } from './utils/analyzer';
import {
  clearAllLocalData,
  createSnapshotFromParsed,
  downloadBackupFile,
  loadCheckedAccounts,
  loadDeactivatedMarks,
  loadSnapshots,
  loadTheme,
  parseBackup,
  saveCheckedAccounts,
  saveDeactivatedMarks,
  saveSnapshots,
  saveTheme,
} from './utils/storage';
import { generateDemoSnapshots } from './utils/demoData';
import { Navbar } from './components/Navbar';
import { UploadZone } from './components/UploadZone';
import { GuideModal } from './components/GuideModal';
import { StatsCards } from './components/StatsCards';
import { SnapshotDiffBar } from './components/SnapshotDiffBar';
import { AccountList } from './components/AccountList';
import { SplitHeading } from './components/SplitHeading';

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => loadTheme());
  const [savedSnapshots, setSavedSnapshots] = useState<SnapshotRecord[]>(() => loadSnapshots());
  const [demoSnapshots, setDemoSnapshots] = useState<SnapshotRecord[] | null>(null);

  const [savedDeactivated, setSavedDeactivated] = useState<string[]>(() =>
    loadDeactivatedMarks()
  );
  const [savedChecked, setSavedChecked] = useState<string[]>(() => loadCheckedAccounts());

  const [demoDeactivated, setDemoDeactivated] = useState<string[]>([]);
  const [demoChecked, setDemoChecked] = useState<string[]>([]);

  const [currentSnapshotId, setCurrentSnapshotId] = useState<string | null>(
    () => loadSnapshots()[0]?.id ?? null
  );
  const [compareSnapshotId, setCompareSnapshotId] = useState<string | null>(
    () => loadSnapshots()[1]?.id ?? null
  );

  const [showUploadView, setShowUploadView] = useState<boolean>(
    () => loadSnapshots().length === 0
  );
  const [activeTab, setActiveTab] = useState<AccountTab>('unfollow');
  const [isLoading, setIsLoading] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const isDemoMode = demoSnapshots !== null;
  const activeSnapshots = demoSnapshots ?? savedSnapshots;
  const manualDeactivated = isDemoMode ? demoDeactivated : savedDeactivated;
  const checkedAccounts = isDemoMode ? demoChecked : savedChecked;

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const raf = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(raf);
  }, [showUploadView]);

  const currentSnapshot = useMemo(() => {
    if (activeSnapshots.length === 0) return null;
    return activeSnapshots.find((s) => s.id === currentSnapshotId) ?? activeSnapshots[0];
  }, [activeSnapshots, currentSnapshotId]);

  const compareSnapshot = useMemo(() => {
    if (!compareSnapshotId || !currentSnapshot) return null;
    if (compareSnapshotId === currentSnapshot.id) return null;
    return activeSnapshots.find((s) => s.id === compareSnapshotId) ?? null;
  }, [activeSnapshots, compareSnapshotId, currentSnapshot]);

  // Compute diff FIRST so accounts detected as "Unfollow Kamu" are excluded from "Gapernah Follow" (zero overlap!)
  const diff = useMemo(() => {
    if (!currentSnapshot || !compareSnapshot) return null;
    if (compareSnapshot.createdAt <= currentSnapshot.createdAt) {
      return compareSnapshots(compareSnapshot, currentSnapshot, manualDeactivated);
    }
    return compareSnapshots(currentSnapshot, compareSnapshot, manualDeactivated);
  }, [currentSnapshot, compareSnapshot, manualDeactivated]);

  const knownUnfollowerUsernames = useMemo(
    () => (diff?.lostFollowerBreakdown.unfollowed ?? []).map((a) => a.username),
    [diff]
  );

  const analysis = useMemo(() => {
    if (!currentSnapshot) return null;
    return analyzeInstagramData(
      currentSnapshot.followers,
      currentSnapshot.following,
      currentSnapshot.pendingRequests,
      currentSnapshot.recentlyUnfollowedByYou,
      manualDeactivated,
      knownUnfollowerUsernames
    );
  }, [currentSnapshot, manualDeactivated, knownUnfollowerUsernames]);

  const deactivatedAccounts = useMemo(() => {
    const map = new Map<string, LostFollowerAccount>();
    for (const acc of diff?.lostFollowerBreakdown.deactivatedOrBlocked ?? []) {
      map.set(acc.username, acc);
    }
    for (const acc of analysis?.detectedDeactivatedInSnapshot ?? []) {
      if (!map.has(acc.username)) {
        map.set(acc.username, acc);
      }
    }
    return Array.from(map.values());
  }, [diff, analysis]);

  const showTransientNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const handleFilesSelected = async (files: File[]) => {
    setError(null);
    setIsLoading(true);
    setProgressText('Menyiapkan file...');
    try {
      const parsed = await parseUploadedFiles(files, (stage) => setProgressText(stage));
      const newSnap = createSnapshotFromParsed(parsed);
      const previousLatest = savedSnapshots[0] ?? null;

      const updated = [newSnap, ...savedSnapshots];
      setDemoSnapshots(null);
      setSavedSnapshots(updated);
      saveSnapshots(updated);

      setCurrentSnapshotId(newSnap.id);
      setCompareSnapshotId(previousLatest ? previousLatest.id : null);
      setActiveTab(previousLatest ? 'unfollow' : 'neverFollowed');
      setShowUploadView(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat membaca file.');
    } finally {
      setIsLoading(false);
      setProgressText(null);
    }
  };

  const handleExportBackup = () => {
    if (isDemoMode || savedSnapshots.length === 0) return;
    downloadBackupFile({
      snapshots: savedSnapshots,
      whitelist: [],
      manualDeactivated: savedDeactivated,
      checkedAccounts: savedChecked,
    });
    showTransientNotice('File backup JSON berhasil diunduh.');
  };

  const handleImportBackup = async (file: File) => {
    setError(null);
    setIsLoading(true);
    setProgressText('Memulihkan file backup...');
    try {
      const text = await file.text();
      const restored = parseBackup(text);

      setDemoSnapshots(null);
      setSavedSnapshots(restored.snapshots);
      setSavedDeactivated(restored.manualDeactivated);
      setSavedChecked(restored.checkedAccounts);

      saveSnapshots(restored.snapshots);
      saveDeactivatedMarks(restored.manualDeactivated);
      saveCheckedAccounts(restored.checkedAccounts);

      setCurrentSnapshotId(restored.snapshots[0]?.id ?? null);
      setCompareSnapshotId(restored.snapshots[1]?.id ?? null);
      setActiveTab(restored.snapshots.length > 1 ? 'unfollow' : 'neverFollowed');
      setShowUploadView(false);
      showTransientNotice(`Backup dipulihkan (${restored.snapshots.length} snapshot).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'File backup gagal dipulihkan.');
    } finally {
      setIsLoading(false);
      setProgressText(null);
    }
  };

  const handleLoadDemo = () => {
    setError(null);
    const { previous, current } = generateDemoSnapshots();
    setDemoSnapshots([current, previous]);
    setDemoDeactivated([]);
    setDemoChecked([]);
    setCurrentSnapshotId(current.id);
    setCompareSnapshotId(previous.id);
    setActiveTab('unfollow');
    setShowUploadView(false);
  };

  const handleExitDemo = () => {
    setDemoSnapshots(null);
    if (savedSnapshots.length > 0) {
      setCurrentSnapshotId(savedSnapshots[0].id);
      setCompareSnapshotId(savedSnapshots[1]?.id ?? null);
      setShowUploadView(false);
    } else {
      setCurrentSnapshotId(null);
      setCompareSnapshotId(null);
      setShowUploadView(true);
    }
  };

  const handleToggleDeactivated = (username: string) => {
    const lower = username.toLowerCase();
    if (isDemoMode) {
      setDemoDeactivated((prev) =>
        prev.includes(lower) ? prev.filter((u) => u !== lower) : [...prev, lower]
      );
      return;
    }
    const updated = savedDeactivated.includes(lower)
      ? savedDeactivated.filter((u) => u !== lower)
      : [...savedDeactivated, lower];
    setSavedDeactivated(updated);
    saveDeactivatedMarks(updated);
  };

  const handleToggleChecked = (username: string, forceChecked?: boolean) => {
    const lower = username.toLowerCase();
    const updateList = (prev: string[]) => {
      const exists = prev.includes(lower);
      if (forceChecked === true) return exists ? prev : [...prev, lower];
      if (forceChecked === false) return prev.filter((u) => u !== lower);
      return exists ? prev.filter((u) => u !== lower) : [...prev, lower];
    };

    if (isDemoMode) {
      setDemoChecked(updateList);
      return;
    }
    const updated = updateList(savedChecked);
    setSavedChecked(updated);
    saveCheckedAccounts(updated);
  };

  const handleClearChecked = () => {
    if (isDemoMode) {
      setDemoChecked([]);
      return;
    }
    setSavedChecked([]);
    saveCheckedAccounts([]);
  };

  const handleDeleteSnapshot = (id: string) => {
    if (isDemoMode) return;
    const remaining = savedSnapshots.filter((s) => s.id !== id);
    setSavedSnapshots(remaining);
    saveSnapshots(remaining);

    if (remaining.length === 0) {
      setCurrentSnapshotId(null);
      setCompareSnapshotId(null);
      setShowUploadView(true);
    } else {
      setCurrentSnapshotId(remaining[0].id);
      setCompareSnapshotId(remaining[1]?.id ?? null);
    }
  };

  const handleClearAll = () => {
    clearAllLocalData();
    setSavedSnapshots([]);
    setDemoSnapshots(null);
    setSavedDeactivated([]);
    setSavedChecked([]);
    setDemoDeactivated([]);
    setDemoChecked([]);
    setCurrentSnapshotId(null);
    setCompareSnapshotId(null);
    setShowUploadView(true);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col">
        <a href="#main-content" className="skip-link">
          Loncat ke konten utama
        </a>

        <Navbar
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onOpenGuide={() => setIsGuideOpen(true)}
          hasData={activeSnapshots.length > 0 && !showUploadView}
          onResetToHome={() => {
            setError(null);
            setShowUploadView(true);
          }}
        />

        <main id="main-content" className="flex-1">
          {showUploadView || !currentSnapshot || !analysis ? (
            <UploadZone
              onFilesSelected={handleFilesSelected}
              onImportBackup={handleImportBackup}
              onLoadDemo={handleLoadDemo}
              isLoading={isLoading}
              progressText={progressText}
              error={error}
              hasExistingSnapshots={savedSnapshots.length > 0}
              onReturnToDashboard={() => {
                setDemoSnapshots(null);
                setCurrentSnapshotId(savedSnapshots[0]?.id ?? null);
                setCompareSnapshotId(savedSnapshots[1]?.id ?? null);
                setShowUploadView(false);
              }}
            />
          ) : (
            <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
              {notice && (
                <div
                  role="status"
                  className="rounded-2xl bg-[#0D5C47] px-4 py-3 text-xs font-semibold text-[#FAF6EE] dark:bg-[#E0F354] dark:text-[#081712]"
                >
                  {notice}
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-2xl border-l-4 border-[#FD550A] bg-[#FD550A]/10 px-4 py-3 text-xs font-semibold text-[#9A2F00] dark:text-[#FFB392]"
                >
                  {error}
                </div>
              )}

              {isDemoMode && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#E0F354] px-4 py-3 text-xs text-[#0B2820]"
                >
                  <span>
                    <strong>Contoh Data:</strong> Simulasi 2 snapshot (14 hari lalu vs hari ini) untuk melihat ke-5 kategori secara terpisah.
                  </span>
                  <div className="flex items-center gap-2">
                    <motion.button
                      type="button"
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setShowUploadView(true)}
                      className="min-h-[38px] rounded-full bg-[#0B2820] px-3.5 py-1.5 font-bold text-[#FAF6EE] transition-colors hover:bg-[#0D5C47]"
                    >
                      Unggah File Asli
                    </motion.button>
                    <button
                      type="button"
                      onClick={handleExitDemo}
                      aria-label="Keluar dari contoh data"
                      className="flex h-9 w-9 items-center justify-center rounded-full text-[#0B2820] hover:bg-[#0B2820]/10"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              )}

              <div>
                <SplitHeading
                  as="h1"
                  immediate
                  text={currentSnapshot.label}
                  className="font-display text-2xl font-extrabold text-[#0B2820] sm:text-3xl dark:text-[#F5F2E9]"
                />
              </div>

              <StatsCards
                analysis={analysis}
                deactivatedCount={deactivatedAccounts.length}
                diff={diff}
              />

              <SnapshotDiffBar
                snapshots={activeSnapshots}
                currentId={currentSnapshot.id}
                compareId={compareSnapshot?.id ?? null}
                diff={diff}
                isDemoMode={isDemoMode}
                onSelectCurrent={(id) => {
                  setCurrentSnapshotId(id);
                  if (id === compareSnapshotId) {
                    const fallback = activeSnapshots.find((s) => s.id !== id)?.id ?? null;
                    setCompareSnapshotId(fallback);
                  }
                }}
                onSelectCompare={setCompareSnapshotId}
                onUploadNew={() => setShowUploadView(true)}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
                onDeleteSnapshot={handleDeleteSnapshot}
                onClearAll={handleClearAll}
              />

              <AccountList
                analysis={analysis}
                diff={diff}
                deactivatedAccounts={deactivatedAccounts}
                manualDeactivated={manualDeactivated}
                checkedAccounts={checkedAccounts}
                activeTab={activeTab}
                onChangeTab={setActiveTab}
                onToggleDeactivated={handleToggleDeactivated}
                onToggleChecked={handleToggleChecked}
                onClearChecked={handleClearChecked}
              />
            </div>
          )}
        </main>

        <footer className="border-t border-[#0D5C47]/15 py-6 text-center text-xs text-[#3E5C52] dark:border-white/10 dark:text-[#9CB5AC]">
          <div className="mx-auto max-w-6xl px-4">
            Folls memproses file di browser Anda dan tidak berafiliasi dengan Instagram atau Meta.
          </div>
        </footer>

        <GuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
      </div>
    </MotionConfig>
  );
}

export default App;

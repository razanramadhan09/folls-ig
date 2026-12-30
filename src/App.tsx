import { useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import type { AccountTab, Snapshot } from './types/instagram';
import { analyzeArchive, diffSnapshots } from './lib/analyzer';
import { ArchiveValidationError } from './lib/parser';
import { processUploadedFiles, type ProcessProgress } from './lib/zip-client';
import {
  initLenisSmoothScroll,
  refreshScrollTriggers,
  smoothScrollTo,
} from './lib/lenis';
import {
  addToWhitelist,
  clearAllLocalData,
  createSnapshotFromArchive,
  deleteSnapshot,
  listSnapshots,
  listWhitelist,
  removeFromWhitelist,
  renameSnapshot,
  saveSnapshot,
} from './lib/storage';
import { createDemoSnapshots } from './lib/demo-data';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { UploadDropzone, type UploadErrorState } from './components/UploadDropzone';
import { DashboardStats } from './components/DashboardStats';
import { SnapshotSelector } from './components/SnapshotSelector';
import { AccountTable } from './components/AccountTable';
import { WhitelistModal } from './components/WhitelistModal';

export function App() {
  const [savedSnapshots, setSavedSnapshots] = useState<Snapshot[]>([]);
  const [savedWhitelist, setSavedWhitelist] = useState<string[]>([]);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [isHydrating, setIsHydrating] = useState(true);

  const [demoSnapshots, setDemoSnapshots] = useState<Snapshot[] | null>(null);
  const [demoWhitelist, setDemoWhitelist] = useState<string[]>([]);

  const [activeView, setActiveView] = useState<'upload' | 'dashboard'>('upload');
  const [activeSnapshotId, setActiveSnapshotId] = useState<string | null>(null);
  const [compareSnapshotId, setCompareSnapshotId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AccountTab>('notFollowingBack');

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<ProcessProgress | null>(null);
  const [uploadError, setUploadError] = useState<UploadErrorState | null>(null);
  const [isWhitelistOpen, setIsWhitelistOpen] = useState(false);

  const isDemoMode = demoSnapshots !== null;
  const activeSnapshots = demoSnapshots ?? savedSnapshots;
  const activeWhitelist = isDemoMode ? demoWhitelist : savedWhitelist;

  // Hydrate persisted snapshots & whitelist from IndexedDB on mount
  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      const [snapsRes, wlRes] = await Promise.all([listSnapshots(), listWhitelist()]);
      if (cancelled) return;

      setSavedSnapshots(snapsRes.snapshots);
      setSavedWhitelist(wlRes.usernames);
      setStorageUnavailable(!snapsRes.persisted || !wlRes.persisted);

      if (snapsRes.snapshots.length > 0) {
        setActiveSnapshotId(snapsRes.snapshots[0].id);
        setCompareSnapshotId(snapsRes.snapshots[1]?.id ?? null);
        setActiveView('dashboard');
      }
      setIsHydrating(false);
    }

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  // Initialize Lenis smooth scroll synchronized with GSAP ScrollTrigger
  useEffect(() => {
    return initLenisSmoothScroll();
  }, []);

  useEffect(() => {
    smoothScrollTo(0, { immediate: true });
    refreshScrollTriggers();
  }, [activeView, activeSnapshotId]);

  const currentSnapshot = useMemo(() => {
    if (activeSnapshots.length === 0) return null;
    return activeSnapshots.find((s) => s.id === activeSnapshotId) ?? activeSnapshots[0];
  }, [activeSnapshots, activeSnapshotId]);

  const compareSnapshot = useMemo(() => {
    if (!compareSnapshotId || !currentSnapshot) return null;
    if (compareSnapshotId === currentSnapshot.id) return null;
    return activeSnapshots.find((s) => s.id === compareSnapshotId) ?? null;
  }, [activeSnapshots, compareSnapshotId, currentSnapshot]);

  const analysis = useMemo(() => {
    if (!currentSnapshot) return null;
    return analyzeArchive(currentSnapshot, activeWhitelist);
  }, [currentSnapshot, activeWhitelist]);

  const diff = useMemo(() => {
    if (!currentSnapshot || !compareSnapshot) return null;
    if (compareSnapshot.createdAt <= currentSnapshot.createdAt) {
      return diffSnapshots(compareSnapshot, currentSnapshot);
    }
    return diffSnapshots(currentSnapshot, compareSnapshot);
  }, [currentSnapshot, compareSnapshot]);

  const handleFilesSelected = async (files: File[]) => {
    setUploadError(null);
    setIsProcessing(true);
    setProgress({ percent: 5, stage: 'Menyiapkan file...' });

    try {
      const archive = await processUploadedFiles(files, (p) => setProgress(p));
      const newSnap = createSnapshotFromArchive(archive);
      const previousLatest = savedSnapshots[0] ?? null;

      const saveRes = await saveSnapshot(newSnap);
      if (!saveRes.persisted) {
        setStorageUnavailable(true);
      }

      const nextSaved = [newSnap, ...savedSnapshots];
      setDemoSnapshots(null);
      setSavedSnapshots(nextSaved);
      setActiveSnapshotId(newSnap.id);
      setCompareSnapshotId(previousLatest ? previousLatest.id : null);
      setActiveTab(previousLatest ? 'recentUnfollowers' : 'notFollowingBack');
      setActiveView('dashboard');
    } catch (err) {
      if (err instanceof ArchiveValidationError) {
        setUploadError({
          code: err.code,
          message: err.message,
          fileName: err.fileName,
        });
      } else {
        setUploadError({
          code: 'INVALID_ARCHIVE',
          message:
            err instanceof Error
              ? err.message
              : 'Terjadi kesalahan saat memproses arsip.',
        });
      }
    } finally {
      setIsProcessing(false);
      setProgress(null);
    }
  };

  const handleLoadDemo = () => {
    setUploadError(null);
    const { older, newer } = createDemoSnapshots();
    setDemoSnapshots([newer, older]);
    setDemoWhitelist([]);
    setActiveSnapshotId(newer.id);
    setCompareSnapshotId(older.id);
    setActiveTab('notFollowingBack');
    setActiveView('dashboard');
  };

  const handleExitDemo = () => {
    setDemoSnapshots(null);
    setDemoWhitelist([]);
    if (savedSnapshots.length > 0) {
      setActiveSnapshotId(savedSnapshots[0].id);
      setCompareSnapshotId(savedSnapshots[1]?.id ?? null);
      setActiveTab('notFollowingBack');
      setActiveView('dashboard');
    } else {
      setActiveSnapshotId(null);
      setCompareSnapshotId(null);
      setActiveView('upload');
    }
  };

  const handleRenameSnapshot = async (id: string, newLabel: string) => {
    if (isDemoMode) return;
    const updated = await renameSnapshot(id, newLabel);
    if (!updated) return;
    setSavedSnapshots((prev) => prev.map((s) => (s.id === id ? updated : s)));
  };

  const handleDeleteSnapshot = async (id: string) => {
    if (isDemoMode) return;
    await deleteSnapshot(id);
    const remaining = savedSnapshots.filter((s) => s.id !== id);
    setSavedSnapshots(remaining);

    if (remaining.length === 0) {
      setActiveSnapshotId(null);
      setCompareSnapshotId(null);
      setActiveView('upload');
    } else {
      setActiveSnapshotId(remaining[0].id);
      setCompareSnapshotId(remaining[1]?.id ?? null);
    }
  };

  const handleClearAll = async () => {
    await clearAllLocalData();
    setSavedSnapshots([]);
    setSavedWhitelist([]);
    setDemoSnapshots(null);
    setDemoWhitelist([]);
    setActiveSnapshotId(null);
    setCompareSnapshotId(null);
    setActiveView('upload');
  };

  const handleAddWhitelist = async (username: string) => {
    const cleaned = username.trim().replace(/^@/, '').toLowerCase();
    if (!cleaned) return;
    if (isDemoMode) {
      setDemoWhitelist((prev) =>
        prev.includes(cleaned) ? prev : [...prev, cleaned].sort()
      );
      return;
    }
    const next = await addToWhitelist(cleaned);
    setSavedWhitelist(next);
  };

  const handleRemoveWhitelist = async (username: string) => {
    const cleaned = username.trim().replace(/^@/, '').toLowerCase();
    if (!cleaned) return;
    if (isDemoMode) {
      setDemoWhitelist((prev) => prev.filter((u) => u !== cleaned));
      return;
    }
    const next = await removeFromWhitelist(cleaned);
    setSavedWhitelist(next);
  };

  const handleSelectActiveSnapshot = (id: string) => {
    setActiveSnapshotId(id);
    if (id === compareSnapshotId) {
      const fallback = activeSnapshots.find((s) => s.id !== id)?.id ?? null;
      setCompareSnapshotId(fallback);
    }
  };

  const showingDashboard =
    !isHydrating && activeView === 'dashboard' && currentSnapshot !== null && analysis !== null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-[#F4EBDD] text-[#1B1814]">
        <a href="#main-content" className="wf-skip-link">
          Loncat ke konten utama
        </a>

      <Header
        activeView={showingDashboard ? 'dashboard' : 'upload'}
        hasSnapshots={activeSnapshots.length > 0}
        whitelistCount={activeWhitelist.length}
        onNavigateUpload={() => {
          setUploadError(null);
          setActiveView('upload');
        }}
        onNavigateDashboard={() => {
          if (activeSnapshots.length > 0) {
            setActiveView('dashboard');
          }
        }}
        onLoadDemo={handleLoadDemo}
        onOpenWhitelist={() => setIsWhitelistOpen(true)}
      />

      <main id="main-content" className="flex-1">
        {isHydrating ? (
          <div className="wf-paper-section py-24 text-center">
            <p role="status" className="text-[16px] text-[#656058]">
              Memuat riwayat lokal dari browser...
            </p>
          </div>
        ) : showingDashboard ? (
          <>
            <DashboardStats
              snapshot={currentSnapshot}
              analysis={analysis}
              diff={diff}
              isDemoMode={isDemoMode}
              storageUnavailable={storageUnavailable}
              onExitDemo={handleExitDemo}
              onUploadReal={() => {
                setUploadError(null);
                setActiveView('upload');
              }}
            />

            <SnapshotSelector
              snapshots={activeSnapshots}
              activeSnapshotId={currentSnapshot.id}
              compareSnapshotId={compareSnapshot?.id ?? null}
              diff={diff}
              activeTab={activeTab}
              whitelistCount={activeWhitelist.length}
              isDemoMode={isDemoMode}
              onSelectActive={handleSelectActiveSnapshot}
              onSelectCompare={setCompareSnapshotId}
              onRenameSnapshot={handleRenameSnapshot}
              onDeleteSnapshot={handleDeleteSnapshot}
              onClearAll={handleClearAll}
              onSelectDiffTab={setActiveTab}
              onOpenWhitelist={() => setIsWhitelistOpen(true)}
            />

            <AccountTable
              analysis={analysis}
              diff={diff}
              activeTab={activeTab}
              onChangeTab={setActiveTab}
              onAddWhitelist={handleAddWhitelist}
            />
          </>
        ) : (
          <UploadDropzone
            onFilesSelected={handleFilesSelected}
            onLoadDemo={handleLoadDemo}
            hasSavedSnapshots={savedSnapshots.length > 0}
            onReturnToDashboard={() => {
              setDemoSnapshots(null);
              setActiveSnapshotId(savedSnapshots[0]?.id ?? null);
              setCompareSnapshotId(savedSnapshots[1]?.id ?? null);
              setActiveView('dashboard');
            }}
            isProcessing={isProcessing}
            progress={progress}
            error={uploadError}
          />
        )}
      </main>

      <Footer
        onNavigateUpload={() => {
          setUploadError(null);
          setActiveView('upload');
        }}
        onLoadDemo={handleLoadDemo}
      />

      <WhitelistModal
        isOpen={isWhitelistOpen}
        usernames={activeWhitelist}
        onClose={() => setIsWhitelistOpen(false)}
        onAdd={handleAddWhitelist}
        onRemove={handleRemoveWhitelist}
      />
      </div>
    </MotionConfig>
  );
}

export default App;

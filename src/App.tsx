import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import type { AccountTab, Snapshot } from './types/instagram';
import { analyzeArchive, diffSnapshots } from './lib/analyzer';
import { ArchiveValidationError } from './lib/parser';
import {
  isAbortError,
  processUploadedFiles,
  type ProcessProgress,
} from './lib/zip-client';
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
  isStorageAvailable,
  listSnapshots,
  listWhitelist,
  removeFromWhitelist,
  renameSnapshot,
  saveSnapshot,
  subscribeToStorageChanges,
} from './lib/storage';
import { createDemoSnapshots } from './lib/demo-data';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { UploadDropzone, type UploadErrorState } from './components/UploadDropzone';

const DashboardStats = lazy(() =>
  import('./components/DashboardStats').then((m) => ({ default: m.DashboardStats }))
);
const SnapshotSelector = lazy(() =>
  import('./components/SnapshotSelector').then((m) => ({ default: m.SnapshotSelector }))
);
const AccountTable = lazy(() =>
  import('./components/AccountTable').then((m) => ({ default: m.AccountTable }))
);
const WhitelistModal = lazy(() =>
  import('./components/WhitelistModal').then((m) => ({ default: m.WhitelistModal }))
);

function DashboardLoadingSkeleton({ label = 'Memuat dashboard...' }: { label?: string }) {
  return (
    <section
      aria-label={label}
      aria-busy="true"
      className="wf-paper-section"
      style={{ paddingTop: 'clamp(1.75rem, 4vw, 4rem)', paddingBottom: 'var(--wf-section-y)' }}
    >
      <div className="wf-hairline-backdrop" aria-hidden="true">
        <div className="wf-hairline-col" />
        <div className="wf-hairline-col" />
        <div className="wf-hairline-col" />
        <div className="wf-hairline-col" />
      </div>
      <div className="wf-container min-h-[60dvh]">
        <p role="status" className="sr-only">
          {label}
        </p>
        <div className="wf-grid-4">
          <div className="wf-cell col-span-2 min-[720px]:col-span-1">
            <div className="h-4 w-28 animate-pulse rounded bg-[rgba(27,24,20,0.1)]" />
          </div>
          <div className="wf-cell col-span-2 min-[720px]:col-span-3 min-[1100px]:col-span-2">
            <div className="h-12 w-3/4 animate-pulse rounded bg-[rgba(27,24,20,0.1)]" />
          </div>
        </div>
        <div className="wf-grid-4 mt-8 border-t border-[rgba(27,24,20,0.12)]">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`wf-cell col-span-1 min-[720px]:col-span-2 min-[1100px]:col-span-1 ${
                idx >= 2 ? 'border-t border-[rgba(27,24,20,0.12)] min-[1100px]:border-t-0' : ''
              }`}
            >
              <div className="h-3 w-20 animate-pulse rounded bg-[rgba(27,24,20,0.1)]" />
              <div className="mt-4 h-12 w-24 animate-pulse rounded bg-[rgba(27,24,20,0.12)]" />
              <div className="mt-3 h-4 w-4/5 animate-pulse rounded bg-[rgba(27,24,20,0.08)]" />
            </div>
          ))}
        </div>
        <div className="wf-grid-4 border-y border-[rgba(27,24,20,0.12)]">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`wf-cell col-span-1 min-[720px]:col-span-2 min-[1100px]:col-span-1 ${
                idx >= 2 ? 'border-t border-[rgba(27,24,20,0.12)] min-[1100px]:border-t-0' : ''
              }`}
            >
              <div className="h-3 w-20 animate-pulse rounded bg-[rgba(27,24,20,0.1)]" />
              <div className="mt-3 h-7 w-16 animate-pulse rounded bg-[rgba(27,24,20,0.12)]" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const VALID_TABS: readonly AccountTab[] = [
  'notFollowingBack',
  'mutuals',
  'fans',
  'pendingRequests',
  'recentUnfollowers',
  'newFollowers',
  'newFollowing',
  'unfollowedByMe',
];

function readUrlNavState(): { view: 'upload' | 'dashboard' | null; tab: AccountTab | null } {
  if (typeof window === 'undefined') return { view: null, tab: null };
  const params = new URLSearchParams(window.location.search);
  const rawView = params.get('view');
  const rawTab = params.get('tab');
  const view = rawView === 'upload' || rawView === 'dashboard' ? rawView : null;
  const tab = VALID_TABS.includes(rawTab as AccountTab) ? (rawTab as AccountTab) : null;
  return { view, tab };
}

function writeUrlNavState(view: 'upload' | 'dashboard', tab: AccountTab, mode: 'push' | 'replace'): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.set('view', view);
  if (view === 'dashboard') {
    url.searchParams.set('tab', tab);
  } else {
    url.searchParams.delete('tab');
  }
  const nextHref = `${url.pathname}${url.search}${url.hash}`;
  const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextHref === currentHref) return;
  if (mode === 'push') {
    window.history.pushState({ view, tab }, '', nextHref);
  } else {
    window.history.replaceState({ view, tab }, '', nextHref);
  }
}

function isKnownAppPath(): boolean {
  if (typeof window === 'undefined') return true;
  const path = window.location.pathname;
  return path === '/' || path === '/index.html';
}

export function App() {
  const initialUrl = readUrlNavState();
  const [isNotFoundPath, setIsNotFoundPath] = useState<boolean>(() => !isKnownAppPath());
  const [savedSnapshots, setSavedSnapshots] = useState<Snapshot[]>([]);
  const [savedWhitelist, setSavedWhitelist] = useState<string[]>([]);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [isHydrating, setIsHydrating] = useState(true);

  const [demoSnapshots, setDemoSnapshots] = useState<Snapshot[] | null>(null);
  const [demoWhitelist, setDemoWhitelist] = useState<string[]>([]);

  const [activeView, setActiveView] = useState<'upload' | 'dashboard'>(
    initialUrl.view ?? 'upload'
  );
  const [activeSnapshotId, setActiveSnapshotId] = useState<string | null>(null);
  const [compareSnapshotId, setCompareSnapshotId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<AccountTab>(initialUrl.tab ?? 'notFollowingBack');

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState<ProcessProgress | null>(null);
  const [uploadError, setUploadError] = useState<UploadErrorState | null>(null);
  const [isWhitelistOpen, setIsWhitelistOpen] = useState(false);
  const [hasLoadedWhitelistModal, setHasLoadedWhitelistModal] = useState(false);
  const uploadAbortRef = useRef<AbortController | null>(null);

  const openWhitelistModal = () => {
    setHasLoadedWhitelistModal(true);
    setIsWhitelistOpen(true);
  };

  // Abort any in-flight Web Worker extraction if App unmounts
  useEffect(() => {
    return () => {
      uploadAbortRef.current?.abort();
      uploadAbortRef.current = null;
    };
  }, []);

  const isDemoMode = demoSnapshots !== null;
  const activeSnapshots = demoSnapshots ?? savedSnapshots;
  const activeWhitelist = isDemoMode ? demoWhitelist : savedWhitelist;

  // Hydrate persisted snapshots & whitelist from IndexedDB on mount + sync across browser tabs
  useEffect(() => {
    let cancelled = false;
    async function hydrate(initial: boolean) {
      const [snapsRes, wlRes] = await Promise.all([listSnapshots(), listWhitelist()]);
      if (cancelled) return;

      setSavedSnapshots(snapsRes.snapshots);
      setSavedWhitelist(wlRes.usernames);
      setStorageUnavailable(!snapsRes.persisted || !wlRes.persisted);

      if (initial) {
        if (snapsRes.snapshots.length > 0) {
          setActiveSnapshotId(snapsRes.snapshots[0].id);
          setCompareSnapshotId(snapsRes.snapshots[1]?.id ?? null);
          if (initialUrl.view !== 'upload' && isKnownAppPath()) {
            setActiveView('dashboard');
            writeUrlNavState('dashboard', initialUrl.tab ?? 'notFollowingBack', 'replace');
          }
        } else {
          setActiveView('upload');
          if (isKnownAppPath()) {
            writeUrlNavState('upload', 'notFollowingBack', 'replace');
          }
        }
        setIsHydrating(false);
      } else if (snapsRes.snapshots.length === 0) {
        setActiveSnapshotId(null);
        setCompareSnapshotId(null);
      }
    }

    void hydrate(true);

    const unsubscribe = subscribeToStorageChanges(() => {
      void hydrate(false);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  // Sync browser Back/Forward navigation with activeView, activeTab, and 404 path
  useEffect(() => {
    const onPopState = () => {
      const unknown = !isKnownAppPath();
      setIsNotFoundPath(unknown);
      if (unknown) return;

      const next = readUrlNavState();
      if (next.tab) {
        setActiveTab(next.tab);
      }
      if (next.view === 'dashboard' && activeSnapshots.length > 0) {
        setActiveView('dashboard');
      } else if (next.view === 'upload') {
        setActiveView('upload');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [activeSnapshots.length]);

  const navigateToHomeFrom404 = () => {
    setIsNotFoundPath(false);
    const targetView = activeSnapshots.length > 0 ? 'dashboard' : 'upload';
    const targetTab: AccountTab = 'notFollowingBack';
    setActiveView(targetView);
    setActiveTab(targetTab);
    const url = new URL(window.location.href);
    url.pathname = '/';
    url.searchParams.set('view', targetView);
    if (targetView === 'dashboard') {
      url.searchParams.set('tab', targetTab);
    } else {
      url.searchParams.delete('tab');
    }
    window.history.pushState({ view: targetView, tab: targetTab }, '', `${url.pathname}${url.search}`);
  };

  const navigateToView = (view: 'upload' | 'dashboard', tab: AccountTab = activeTab) => {
    setIsNotFoundPath(false);
    setActiveView(view);
    if (tab !== activeTab) setActiveTab(tab);
    writeUrlNavState(view, tab, 'push');
  };

  const handleChangeTab = (tab: AccountTab) => {
    setActiveTab(tab);
    writeUrlNavState('dashboard', tab, 'push');
  };

  // Initialize Lenis smooth scroll synchronized with GSAP ScrollTrigger & webfont loading
  useEffect(() => {
    const teardownLenis = initLenisSmoothScroll();
    let cancelled = false;
    void document.fonts?.ready.then(() => {
      if (!cancelled) refreshScrollTriggers();
    });
    return () => {
      cancelled = true;
      teardownLenis();
    };
  }, []);

  // Idle-prefetch lazy Dashboard & Whitelist chunks so airplane/offline mode works after initial load
  useEffect(() => {
    const prefetchLazyChunks = () => {
      void import('./components/DashboardStats').catch(() => {});
      void import('./components/SnapshotSelector').catch(() => {});
      void import('./components/AccountTable').catch(() => {});
      void import('./components/WhitelistModal').catch(() => {});
    };

    if (typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(prefetchLazyChunks);
      return () => {
        window.cancelIdleCallback?.(idleId);
      };
    }

    const timerId = window.setTimeout(prefetchLazyChunks, 300);
    return () => {
      window.clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    smoothScrollTo(0, { immediate: true });
    refreshScrollTriggers();
  }, [activeView, activeSnapshotId]);

  useEffect(() => {
    refreshScrollTriggers();
  }, [compareSnapshotId, uploadError]);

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

  const handleCancelUpload = () => {
    uploadAbortRef.current?.abort();
    uploadAbortRef.current = null;
    setIsProcessing(false);
    setProgress(null);
    setUploadError(null);
  };

  const handleFilesSelected = async (files: File[]) => {
    uploadAbortRef.current?.abort();
    const controller = new AbortController();
    uploadAbortRef.current = controller;

    setUploadError(null);
    setIsProcessing(true);
    setProgress({ percent: 5, stage: 'Menyiapkan file...' });

    try {
      const archive = await processUploadedFiles(
        files,
        (p) => {
          if (!controller.signal.aborted) {
            setProgress(p);
          }
        },
        controller.signal
      );

      if (controller.signal.aborted) return;

      const newSnap = createSnapshotFromArchive(archive);
      const previousLatest = savedSnapshots[0] ?? null;

      const saveRes = await saveSnapshot(newSnap);
      if (controller.signal.aborted) return;

      if (!saveRes.persisted) {
        setStorageUnavailable(true);
      }

      const nextSaved = [newSnap, ...savedSnapshots];
      setDemoSnapshots(null);
      setSavedSnapshots(nextSaved);
      setActiveSnapshotId(newSnap.id);
      setCompareSnapshotId(previousLatest ? previousLatest.id : null);
      const nextTab: AccountTab = previousLatest ? 'recentUnfollowers' : 'notFollowingBack';
      setActiveTab(nextTab);
      navigateToView('dashboard', nextTab);
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted) {
        return;
      }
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
      if (uploadAbortRef.current === controller) {
        uploadAbortRef.current = null;
        setIsProcessing(false);
        setProgress(null);
      }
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
    navigateToView('dashboard', 'notFollowingBack');
  };

  const handleExitDemo = () => {
    setDemoSnapshots(null);
    setDemoWhitelist([]);
    if (savedSnapshots.length > 0) {
      setActiveSnapshotId(savedSnapshots[0].id);
      setCompareSnapshotId(savedSnapshots[1]?.id ?? null);
      setActiveTab('notFollowingBack');
      navigateToView('dashboard', 'notFollowingBack');
    } else {
      setActiveSnapshotId(null);
      setCompareSnapshotId(null);
      navigateToView('upload', 'notFollowingBack');
    }
  };

  const syncStorageHealth = async () => {
    const available = await isStorageAvailable();
    if (!available) {
      setStorageUnavailable(true);
    }
  };

  const handleRenameSnapshot = async (id: string, newLabel: string) => {
    if (isDemoMode) return;
    const updated = await renameSnapshot(id, newLabel);
    await syncStorageHealth();
    if (!updated) return;
    setSavedSnapshots((prev) => prev.map((s) => (s.id === id ? updated : s)));
  };

  const handleDeleteSnapshot = async (id: string) => {
    if (isDemoMode) return;
    await deleteSnapshot(id);
    await syncStorageHealth();
    const remaining = savedSnapshots.filter((s) => s.id !== id);
    setSavedSnapshots(remaining);

    if (remaining.length === 0) {
      setActiveSnapshotId(null);
      setCompareSnapshotId(null);
      navigateToView('upload', 'notFollowingBack');
    } else {
      setActiveSnapshotId(remaining[0].id);
      setCompareSnapshotId(remaining[1]?.id ?? null);
    }
  };

  const handleClearAll = async () => {
    await clearAllLocalData();
    await syncStorageHealth();
    setSavedSnapshots([]);
    setSavedWhitelist([]);
    setDemoSnapshots(null);
    setDemoWhitelist([]);
    setActiveSnapshotId(null);
    setCompareSnapshotId(null);
    navigateToView('upload', 'notFollowingBack');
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
    await syncStorageHealth();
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
    await syncStorageHealth();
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
      <div className="flex min-h-dvh flex-col bg-[#F4EBDD] text-[#1B1814]">
        <a href="#main-content" className="wf-skip-link">
          Loncat ke konten utama
        </a>

      <Header
        activeView={showingDashboard ? 'dashboard' : 'upload'}
        hasSnapshots={activeSnapshots.length > 0}
        whitelistCount={activeWhitelist.length}
        onNavigateUpload={() => {
          setUploadError(null);
          navigateToView('upload');
        }}
        onNavigateDashboard={() => {
          if (activeSnapshots.length > 0) {
            navigateToView('dashboard');
          }
        }}
        onLoadDemo={handleLoadDemo}
        onOpenWhitelist={openWhitelistModal}
      />

      <main id="main-content" className="flex-1">
        {isNotFoundPath ? (
          <section
            aria-labelledby="not-found-heading"
            className="wf-paper-section"
            style={{ paddingTop: 'clamp(3.5rem, 6vw, 6rem)', paddingBottom: 'var(--wf-section-y)' }}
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
                  <span className="wf-label-md text-[#A4461F]">404</span>
                </div>
                <div className="wf-cell col-span-2 min-[720px]:col-span-4 min-[1100px]:col-span-3">
                  <h1 id="not-found-heading" className="wf-headline-lg text-[#1B1814]">
                    Halaman tidak ditemukan.
                  </h1>
                  <p className="mt-4 max-w-[48ch] break-all text-base leading-[1.55] text-[#656058]">
                    Alamat <span className="font-semibold text-[#1B1814]">{window.location.pathname}</span>{' '}
                    tidak tersedia di Folls. Kembali ke beranda untuk mengunggah arsip atau membuka
                    dashboard lokal Anda.
                  </p>
                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={navigateToHomeFrom404}
                      className="wf-btn-primary"
                    >
                      Kembali ke Beranda
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : isHydrating ? (
          <DashboardLoadingSkeleton label="Memuat riwayat lokal dari browser..." />
        ) : showingDashboard ? (
          <Suspense fallback={<DashboardLoadingSkeleton label="Memuat tampilan dashboard..." />}>
            <DashboardStats
              snapshot={currentSnapshot}
              analysis={analysis}
              diff={diff}
              isDemoMode={isDemoMode}
              storageUnavailable={storageUnavailable}
              onExitDemo={handleExitDemo}
              onUploadReal={() => {
                setUploadError(null);
                navigateToView('upload');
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
              onSelectDiffTab={handleChangeTab}
              onOpenWhitelist={openWhitelistModal}
            />

            <AccountTable
              analysis={analysis}
              diff={diff}
              activeTab={activeTab}
              onChangeTab={handleChangeTab}
              onAddWhitelist={handleAddWhitelist}
              onRemoveWhitelist={handleRemoveWhitelist}
            />
          </Suspense>
        ) : (
          <UploadDropzone
            onFilesSelected={handleFilesSelected}
            onLoadDemo={handleLoadDemo}
            onDismissError={() => setUploadError(null)}
            onCancelProcessing={handleCancelUpload}
            hasSavedSnapshots={savedSnapshots.length > 0}
            onReturnToDashboard={() => {
              setDemoSnapshots(null);
              setActiveSnapshotId(savedSnapshots[0]?.id ?? null);
              setCompareSnapshotId(savedSnapshots[1]?.id ?? null);
              navigateToView('dashboard');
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
          navigateToView('upload');
        }}
        onLoadDemo={handleLoadDemo}
      />

      {hasLoadedWhitelistModal && (
        <Suspense fallback={null}>
          <WhitelistModal
            isOpen={isWhitelistOpen}
            usernames={activeWhitelist}
            onClose={() => setIsWhitelistOpen(false)}
            onAdd={handleAddWhitelist}
            onRemove={handleRemoveWhitelist}
          />
        </Suspense>
      )}
      </div>
    </MotionConfig>
  );
}

export default App;

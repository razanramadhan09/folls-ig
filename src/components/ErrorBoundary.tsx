import { Component, type ErrorInfo, type ReactNode } from 'react';
import { clearAllLocalData } from '../lib/storage';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
  isResetting: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
    isResetting: false,
  };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kesalahan saat menampilkan halaman.',
    };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Error captured cleanly in state for recovery UI (100% client-side, no remote telemetry)
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetLocal = async () => {
    if (this.state.isResetting) return;
    this.setState({ isResetting: true });
    try {
      await clearAllLocalData();
    } finally {
      window.location.href = '/';
    }
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-dvh flex-col justify-center bg-[#F4EBDD] px-5 py-16 text-[#1B1814]">
        <div className="wf-container max-w-[600px]">
          <div className="wf-card-panel border border-[var(--wf-control-border)]">
            <span className="wf-label-sm text-[#A4461F]">Pemulihan Aplikasi</span>
            <h1 className="wf-headline-md mt-3 text-[#1B1814]">
              Tampilan mengalami gangguan.
            </h1>
            <p className="mt-3 text-[0.9375rem] leading-[1.55] text-[#656058]">
              Terjadi kesalahan tak terduga saat memuat antarmuka. Data arsip Anda tetap berada di
              perangkat ini. Coba muat ulang halaman, atau reset penyimpanan lokal jika data arsip
              lama tidak kompatibel.
            </p>
            {this.state.errorMessage && (
              <p
                role="alert"
                className="mt-4 break-words rounded-[12px] border border-[rgba(27,24,20,0.16)] bg-[#F4EBDD] px-4 py-3 text-sm text-[#1B1814]"
              >
                {this.state.errorMessage}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="wf-btn-primary"
              >
                Muat Ulang Halaman
              </button>
              <button
                type="button"
                disabled={this.state.isResetting}
                onClick={() => void this.handleResetLocal()}
                className="wf-chip-paper text-[#A4461F]"
              >
                {this.state.isResetting ? 'Mereset...' : 'Reset Data Lokal'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

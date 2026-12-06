import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan pada aplikasi.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0F1419] text-[#F3F4F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#1B222C] border border-white/10 rounded-xl p-6 space-y-4">
            <h1 className="text-xl font-bold text-amber-300">Terjadi Kendala Sistem</h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Koneksi data atau sesi permainan mengalami gangguan sementara. Silakan muat ulang halaman untuk melanjutkan.
            </p>
            <pre className="text-xs font-mono-tabular bg-black/40 p-3 rounded-lg text-slate-400 overflow-x-auto">
              {this.state.message}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import type { FirestoreErrorInfo } from '../firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  details?: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const raw = error instanceof Error ? error.message : String(error);
    try {
      const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
      if (parsed && parsed.error && parsed.operationType) {
        if (parsed.error.toLowerCase().includes('quota exceeded')) {
          return {
            hasError: true,
            message: 'Daily cloud database quota reached. Access resets automatically at midnight Pacific.',
            details: `${parsed.operationType.toUpperCase()} ${parsed.path || ''}`,
          };
        }
        return {
          hasError: true,
          message: 'Cloud database access could not be completed. Please sign in or refresh.',
          details: `${parsed.operationType.toUpperCase()} ${parsed.path || ''} — ${parsed.error}`,
        };
      }
    } catch {
      // non-JSON runtime error
    }
    return {
      hasError: true,
      message: 'Something went wrong while rendering the page.',
      details: raw,
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-6 shadow-xl text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-700 mx-auto flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Sync Interrupted</h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{this.state.message}</p>
              {this.state.details && (
                <p className="text-[11px] font-mono text-slate-400 mt-2 break-all bg-slate-50 p-2 rounded-xl border border-slate-100">
                  {this.state.details}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full h-11 rounded-full bg-rose-700 hover:bg-rose-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

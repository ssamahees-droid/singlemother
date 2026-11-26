import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Unhandled UI Error:', error.message, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8F3EF] dark:bg-[#19161A] p-6">
          <div className="max-w-lg w-full bg-white dark:bg-[#231E24] border border-[#EAD8DC] dark:border-[#3A323B] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-[#B91C1C]">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-lg font-semibold">تعذّر إتمام العملية / Something Went Wrong</h2>
            </div>
            <p className="text-sm text-[#6E6670] dark:text-[#C8BAC4] leading-relaxed">
              حدث خلل غير متوقع في عرض هذه الصفحة. لم تتأثر بياناتكِ المحفوظة، يمكنكِ إعادة التحميل للمتابعة بأمان.
              <br />
              <span className="text-xs opacity-90">
                An unexpected display error occurred. Your saved data is safe — please reload to continue.
              </span>
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false });
                window.location.reload();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#633B52] text-[#F8F3EF] text-sm font-medium hover:bg-[#533044] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              إعادة التحميل / Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

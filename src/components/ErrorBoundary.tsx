import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ocorreu um erro inesperado ao carregar a Muralia.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erro capturado pelo ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F4] text-[#1C2026] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E5DFD3] rounded-lg p-6 space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#1C2026]">
              Algo saiu do previsto
            </h1>
            <p className="text-sm text-[#525B66]">
              Não foi possível exibir esta tela agora. Recarregue a página para tentar novamente.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-[#1B437A] text-white hover:bg-[#14325C] rounded-md cursor-pointer min-h-[44px]"
            >
              Recarregar Muralia
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

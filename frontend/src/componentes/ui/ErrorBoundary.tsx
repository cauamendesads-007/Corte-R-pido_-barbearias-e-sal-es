/**
 * ErrorBoundary - Componente para capturar erros de renderização em subárvore React.
 * Implementa componentDidCatch (class component) para compatibilidade ampla.
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { ErrorState } from './ErrorState';

export interface ErrorBoundaryProps {
  children: ReactNode;
  /** Renderização customizada de fallback */
  fallbackRender?: (error: Error, resetErrorBoundary: () => void, errorId: string) => ReactNode;
  /** Callback quando erro é capturado */
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  /** Chaves para resetar o boundary (ex: [router.pathname]) */
  resetKeys?: unknown[];
  /** ID único para o erro (útil para logging) */
  errorId?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorId: string;
}

/**
 * ErrorBoundary class component - único que pode capturar erros de renderização
 * via componentDidCatch (hooks não têm acesso a este lifecycle).
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    errorId: '',
  };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error,
      errorId: `error-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    const errorId = this.state.errorId;

    // Log para serviço de monitoramento
    console.error('[ErrorBoundary] Erro capturado:', {
      errorId,
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString(),
      url: typeof window !== 'undefined' ? window.location.href : 'N/A',
    });

    // Callback customizado
    if (this.props.onError) {
      try {
        this.props.onError(error, errorInfo);
      } catch (callbackError) {
        console.error('[ErrorBoundary] Erro no callback onError:', callbackError);
      }
    }
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    // Reset quando resetKeys mudam
    if (this.state.hasError && this.props.resetKeys) {
      const hasResetKeyChanged = this.props.resetKeys.some(
        (key, index) => key !== prevProps.resetKeys?.[index]
      );
      if (hasResetKeyChanged) {
        this.resetErrorBoundary();
      }
    }
  }

  resetErrorBoundary = (): void => {
    this.setState({
      hasError: false,
      error: null,
      errorId: '',
    });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      // Fallback customizado
      if (this.props.fallbackRender && this.state.error) {
        return this.props.fallbackRender(
          this.state.error,
          this.resetErrorBoundary,
          this.state.errorId
        );
      }

      // Fallback padrão
      return (
        <ErrorState
          icone="alerta"
          titulo="Algo deu errado"
          mensagem={this.state.error?.message || 'Erro inesperado'}
          aoTentarNovamente={this.resetErrorBoundary}
          rotuloRetry="Tentar novamente"
          detalhes={this.state.error?.stack}
          data-testid="error-boundary-fallback"
        />
      );
    }

    return this.props.children;
  }
}

/**
 * HOC para envolver componente com ErrorBoundary
 */
export function comErrorBoundary<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
): React.FC<P> {
  return function WithErrorBoundary(props: P) {
    return (
      <ErrorBoundary {...errorBoundaryProps}>
        <WrappedComponent {...props} />
      </ErrorBoundary>
    );
  };
}

/**
 * Hook para capturar erros em event handlers (não de renderização)
 * Use em callbacks, useEffect, etc.
 */
export function useErrorHandler() {
  const [error, setError] = React.useState<Error | null>(null);

  const handleError = React.useCallback((err: Error) => {
    setError(err);
    console.error('[useErrorHandler] Erro capturado:', err);
  }, []);

  const clearError = React.useCallback(() => {
    setError(null);
  }, []);

  React.useEffect(() => {
    if (error) {
      // Em um app real, enviaria para Sentry/LogRocket
      console.error('[useErrorHandler] Erro não tratado:', error);
    }
  }, [error]);

  return { error, handleError, clearError };
}

export default ErrorBoundary;
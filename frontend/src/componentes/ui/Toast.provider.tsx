/**
 * ToastProvider - Provider global para notificações Toast.
 * Envolve a aplicação e disponibiliza ToastContainer via portal.
 */

import { createContext, ReactNode, useMemo } from 'react';
import { useToast } from './Toast.hooks';
import { ToastContainer } from './Toast';
import type { ToastProps } from './Toast';

export interface ToastProviderProps {
  children: ReactNode;
  posicao?: 'topo-direita' | 'topo-esquerda' | 'base-direita' | 'base-esquerda' | 'topo-centro' | 'base-centro';
  maximoVisiveis?: number;
}

interface ToastContextValue {
  toasts: ToastProps[];
  adicionar: (toast: Omit<ToastProps, 'id'> & { id?: string }) => string;
  remover: (id: string) => void;
  limpar: () => void;
  info: (mensagem: string, opcoes?: Partial<ToastProps>) => string;
  sucesso: (mensagem: string, opcoes?: Partial<ToastProps>) => string;
  aviso: (mensagem: string, opcoes?: Partial<ToastProps>) => string;
  erro: (mensagem: string, opcoes?: Partial<ToastProps>) => string;
  carregando: (mensagem: string, opcoes?: Partial<ToastProps>) => string;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * Provider que deve envolver a aplicação (geralmente no App.tsx)
 * para disponibilizar toasts globais via useGlobalToast().
 */
export const ToastProvider = ({ children, posicao = 'base-direita', maximoVisiveis = 5 }: ToastProviderProps) => {
  const { toasts, adicionar, remover, limpar, info, sucesso, aviso, erro, carregando } = useToast();

  const contextValue = useMemo<ToastContextValue>(() => ({
    toasts,
    adicionar,
    remover,
    limpar,
    info,
    sucesso,
    aviso,
    erro,
    carregando,
  }), [toasts, adicionar, remover, limpar, info, sucesso, aviso, erro, carregando]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <ToastContainer
        toasts={toasts}
        aoFechar={remover}
        posicao={posicao}
        maximoVisiveis={maximoVisiveis}
        data-testid="toast-container-global"
      />
    </ToastContext.Provider>
  );
}

export default ToastProvider;
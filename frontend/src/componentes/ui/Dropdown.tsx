/**
 * Componente Dropdown - Menu dropdown acessível.
 * WCAG 2.2 AA, preserva visual escuro, micro-interações.
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { ICONES } from '@/constantes';
import './Dropdown.css';

export interface DropdownItem {
  rotulo?: string;
  icone?: keyof typeof ICONES;
  aoClicar?: () => void;
  variante?: 'padrao' | 'perigo';
  desabilitado?: boolean;
  divisor?: boolean;
  ativo?: boolean;
}

export interface DropdownProps {
  /** Conteúdo do gatilho */
  gatilho: React.ReactNode;
  /** Itens do menu */
  itens: DropdownItem[];
  /** Posição do menu */
  posicao?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end';
  /** Classe customizada */
  className?: string;
  /** Callback ao fechar */
  aoFechar?: () => void;
  /** data-testid */
  'data-testid'?: string;
}

export const Dropdown = ({
  gatilho,
  itens,
  posicao = 'bottom-end',
  className = '',
  aoFechar,
  'data-testid': testId,
}: DropdownProps) => {
  const [aberto, setAberto] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const fechar = useCallback(() => {
    setAberto(false);
    aoFechar?.();
  }, [aoFechar]);

  const handleItemClick = useCallback((item: DropdownItem) => {
    if (!item.desabilitado && item.aoClicar) {
      item.aoClicar();
      fechar();
    }
  }, [fechar]);

  // Fechar ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        fechar();
      }
    };

    if (aberto) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [aberto, fechar]);

  // Fechar com ESC
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        fechar();
      }
    };

    if (aberto) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [aberto, fechar]);

  const posicoes = {
    'bottom-start': 'dropdown--bottom-start',
    'bottom-end': 'dropdown--bottom-end',
    'top-start': 'dropdown--top-start',
    'top-end': 'dropdown--top-end',
  };

  return (
    <div
      ref={containerRef}
      className={`dropdown ${posicoes[posicao]} ${className}`}
      data-testid={testId}
    >
      <div className="dropdown__gatilho" onClick={() => setAberto(!aberto)}>
        {gatilho}
      </div>
      {aberto && (
        <div className="dropdown__menu" role="menu" aria-orientation="vertical">
          {itens.map((item, index) => {
            // Divisor
            if (item.divisor) {
              return <div key={index} className="dropdown__divisor" role="separator" />;
            }
            // Item desabilitado sem ação (apenas label)
            if (item.desabilitado && !item.aoClicar) {
              return (
                <div
                  key={index}
                  className="dropdown__item dropdown__item--desabilitado"
                  role="menuitem"
                  tabIndex={-1}
                  data-testid={`${testId}-item-${index}`}
                >
                  {item.icone && (
                    <span
                      className="dropdown__item-icone"
                      dangerouslySetInnerHTML={{ __html: ICONES[item.icone] }}
                      style={{ width: 16, height: 16 }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="dropdown__item-rotulo">{item.rotulo}</span>
                </div>
              );
            }
            // Item clicável
            return (
              <button
                key={index}
                className={`dropdown__item ${item.variante === 'perigo' ? 'dropdown__item--perigo' : ''} ${item.desabilitado ? 'dropdown__item--desabilitado' : ''} ${item.ativo ? 'dropdown__item--ativo' : ''}`}
                onClick={() => handleItemClick(item as DropdownItem)}
                disabled={item.desabilitado}
                role="menuitem"
                tabIndex={-1}
                data-testid={`${testId}-item-${index}`}
                aria-current={item.ativo ? 'true' : undefined}
              >
                {item.icone && (
                  <span
                    className="dropdown__item-icone"
                    dangerouslySetInnerHTML={{ __html: ICONES[item.icone] }}
                    style={{ width: 16, height: 16 }}
                    aria-hidden="true"
                  />
                )}
                <span className="dropdown__item-rotulo">{item.rotulo}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Dropdown;
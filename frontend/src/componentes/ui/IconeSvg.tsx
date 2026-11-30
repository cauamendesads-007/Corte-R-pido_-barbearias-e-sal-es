/**
 * IconeSvg - Renderiza SVG bruto do objeto ICONES via dangerouslySetInnerHTML.
 * Comportamento idêntico à branch main: <span dangerouslySetInnerHTML={{__html: ICONES.nome}} className="icone" />
 * Não adiciona wrapper SVG extra, mantém tamanho original do SVG (20x20 por padrão).
 */

import React from 'react';
import { ICONES, type NomeIcone } from '@/constantes/icons';

export interface IconeSvgProps {
  /** Nome do ícone (chave do objeto ICONES) */
  nome: NomeIcone;
  /** Tamanho em pixels (padrão: 20) */
  tamanho?: number;
  /** Classes CSS adicionais */
  className?: string;
  /** Estilos inline adicionais */
  style?: React.CSSProperties;
}

/**
 * Componente que renderiza o SVG bruto do ICONES diretamente.
 * Mantém comportamento visual idêntico à branch main.
 */
export const IconeSvg: React.FC<IconeSvgProps> = ({
  nome,
  tamanho = 20,
  className = '',
  style,
}) => {
  const svgBruto = ICONES[nome];

  if (!svgBruto) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn(`[IconeSvg] Ícone "${nome}" não encontrado em ICONES.`);
    }
    return null;
  }

  const classes = ['icone', className, nome === 'carregando' ? 'animar-giro' : ''].filter(Boolean).join(' ');

  // Adjust the SVG width/height based on tamanho prop
  const svgComTamanho = svgBruto.replace(
    /width="\d+" height="\d+"/,
    `width="${tamanho}" height="${tamanho}"`
  );

  return (
    <span
      className={classes}
      style={{ ...style, flexShrink: 0, display: 'inline-flex' }}
      dangerouslySetInnerHTML={{ __html: svgComTamanho }}
    />
  );
};

export default IconeSvg;
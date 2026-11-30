/**
 * Mapa - Componente de mapa para exibição de estabelecimentos
 * Placeholder para integração futura com Google Maps / Mapbox / Leaflet
 */

import { useEffect, useRef } from 'react';
import type { Estabelecimento } from '@/tipos';

interface MapaProps {
  estabelecimentos: Estabelecimento[];
  aoSelecionar: (estabelecimento: Estabelecimento) => void;
  className?: string;
  'data-testid'?: string;
}

export function Mapa({ estabelecimentos, aoSelecionar, className = '', 'data-testid': testId }: MapaProps) {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Placeholder para inicialização do mapa (Google Maps, Mapbox, Leaflet, etc.)
    // Por enquanto, apenas log
    console.log('[Mapa] Estabelecimentos para exibir:', estabelecimentos.length);
  }, [estabelecimentos]);

  if (estabelecimentos.length === 0) {
    return (
      <div
        ref={mapRef}
        className={`mapa mapa--vazio ${className}`}
        data-testid={testId}
        role="region"
        aria-label="Mapa de estabelecimentos"
      >
        <div className="mapa__vazio">
          <p>Nenhum estabelecimento para exibir no mapa</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mapRef}
      className={`mapa ${className}`}
      data-testid={testId}
      role="region"
      aria-label="Mapa de estabelecimentos"
    >
      <div className="mapa__placeholder">
        <p>🗺️ Visualização de mapa</p>
        <p className="mapa__contagem">
          {estabelecimentos.length} estabelecimento{estabelecimentos.length !== 1 ? 's' : ''} encontrado{estabelecimentos.length !== 1 ? 's' : ''}
        </p>
        <ul className="mapa__lista">
          {estabelecimentos.slice(0, 10).map((est) => (
            <li key={est.id} onClick={() => aoSelecionar(est)} className="mapa__item">
              {est.nome} - {est.cidade}
            </li>
          ))}
          {estabelecimentos.length > 10 && (
            <li className="mapa__item mapa__mais">
              +{estabelecimentos.length - 10} mais
            </li>
          )}
        </ul>
        <p className="mapa__aviso">Integração com mapa real pendente</p>
      </div>
    </div>
  );
}

export default Mapa;
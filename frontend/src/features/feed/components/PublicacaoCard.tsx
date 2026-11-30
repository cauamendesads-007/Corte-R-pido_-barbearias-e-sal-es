/**
 * Componente PublicacaoCard - Card de publicação no feed.
 * Puro, coeso, < 150 linhas, preserva 100% visual escuro atual.
 * 6 estados: default, hover, focus-visible, active, disabled, loading.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import {
  Avatar,
  BotaoIcone,
  Chip,
} from '@/componentes';
import { ICONES } from '@/constantes';
import type { Publicacao } from '@/tipos';
import { calcularTempoRelativo } from '../rules';
import './PublicacaoCard.css';

interface PublicacaoCardProps {
  /** Dados da publicação */
  publicacao: Publicacao;
  /** Nome do estabelecimento (para exibição) */
  estabelecimentoNome?: string;
  /** Cidade do estabelecimento */
  estabelecimentoCidade?: string;
  /** Cor do tema do estabelecimento */
  estabelecimentoCor?: string;
  /** Callback ao curtir/descurtir */
  aoCurtir?: (id: string) => void;
  /** Callback ao salvar/desalvar */
  aoSalvar?: (id: string) => void;
  /** Callback ao comentar */
  aoComentar?: (id: string) => void;
  /** Callback ao compartilhar */
  aoCompartilhar?: (id: string) => void;
  /** Callback ao denunciar */
  aoDenunciar?: (id: string) => void;
  /** Callback ao clicar no autor (estabelecimento) */
  aoClicarAutor?: (estabelecimentoId: string) => void;
  /** Mostra ações de moderação (para admin/dono) */
  mostrarModeracao?: boolean;
  /** Callback para editar */
  aoEditar?: (publicacao: Publicacao) => void;
  /** Callback para excluir */
  aoExcluir?: (id: string) => void;
  /** Variante visual */
  variante?: 'feed' | 'perfil' | 'compacto';
  /** Carregando ações */
  carregandoAcoes?: boolean;
  /** Classe customizada */
  className?: string;
  /** data-testid */
  'data-testid'?: string;
}

const ICONES_TIPO: Record<Publicacao['tipo'], string> = {
  imagem: 'foto',
  video: 'video',
  texto: 'titulo',
};

const ROTULOS_TIPO: Record<Publicacao['tipo'], string> = {
  imagem: 'Imagem',
  video: 'Vídeo',
  texto: 'Texto',
};

export const PublicacaoCard = ({
  publicacao,
  estabelecimentoNome = '',
  estabelecimentoCidade = '',
  estabelecimentoCor = '#6366f1',
  aoCurtir,
  aoSalvar,
  aoComentar,
  aoCompartilhar,
  aoDenunciar,
  aoClicarAutor,
  mostrarModeracao = false,
  aoEditar,
  aoExcluir,
  variante = 'feed',
  carregandoAcoes = false,
  className = '',
  'data-testid': testId,
}: PublicacaoCardProps) => {
  const [mostrarMenu, setMostrarMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Click outside para fechar menu
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (mostrarMenu && menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMostrarMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [mostrarMenu]);

  const handleCurtir = useCallback(() => {
    aoCurtir?.(publicacao.id);
  }, [aoCurtir, publicacao.id]);

  const handleSalvar = useCallback(() => {
    aoSalvar?.(publicacao.id);
  }, [aoSalvar, publicacao.id]);

  const handleComentar = useCallback(() => {
    aoComentar?.(publicacao.id);
  }, [aoComentar, publicacao.id]);

  const handleCompartilhar = useCallback(async () => {
    const link = await aoCompartilhar?.(publicacao.id);
    if (link && navigator.share) {
      try {
        await navigator.share({ title: publicacao.legenda.slice(0, 50), url: link });
      } catch {
        navigator.clipboard.writeText(link);
      }
    } else if (link) {
      navigator.clipboard.writeText(link);
    }
  }, [aoCompartilhar, publicacao]);

  const handleDenunciar = useCallback(() => {
    const motivo = window.confirm('Tem certeza que deseja denunciar esta publicação?')
      ? 'Conteúdo inadequado'
      : '';
    if (motivo) aoDenunciar?.(publicacao.id);
    setMostrarMenu(false);
  }, [aoDenunciar, publicacao.id]);

  const handleEditar = useCallback(() => {
    aoEditar?.(publicacao);
    setMostrarMenu(false);
  }, [aoEditar, publicacao]);

  const handleExcluir = useCallback(() => {
    if (window.confirm('Tem certeza que deseja excluir esta publicação?')) {
      aoExcluir?.(publicacao.id);
    }
    setMostrarMenu(false);
  }, [aoExcluir, publicacao.id]);

  const tempoRelativo = calcularTempoRelativo(publicacao.dataCriacao);
  const estaCurtido = publicacao.usuarioCurtiu ?? false;
  const estaSalvo = publicacao.usuarioSalvou ?? false;

  // Mídia principal
  const temMidia = publicacao.tipo !== 'texto' && publicacao.src;

  if (variante === 'compacto') {
    return (
      <article className={`publicacao-card publicacao-card--compacto ${className}`} data-testid={testId}>
        <div className="publicacao-card__midia-compacto">
          {temMidia && publicacao.src && <img src={publicacao.src} alt="" loading="lazy" />}
        </div>
        <div className="publicacao-card__conteudo-compacto">
          <p className="publicacao-card__texto-compacto">{publicacao.legenda}</p>
          <div className="publicacao-card__meta-compacto">
            <span className="publicacao-card__tempo">{tempoRelativo}</span>
            <span className="publicacao-card__stats">
              <span dangerouslySetInnerHTML={{ __html: estaCurtido ? ICONES.coracao : ICONES.coracaoVazio }} className="icone" style={{ width: 14, height: 14 }} /> {publicacao.curtidas.length}
              <span dangerouslySetInnerHTML={{ __html: ICONES.mensagem }} className="icone" style={{ width: 14, height: 14 }} /> {publicacao.comentarios.length}
            </span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={`publicacao-card publicacao-card--${variante} ${className}`} data-testid={testId}>
      {/* Header */}
      <header className="publicacao-card__header">
        <button
          className="publicacao-card__autor"
          onClick={() => aoClicarAutor?.(publicacao.estabelecimentoId)}
          data-testid="publicacao-autor"
        >
          <Avatar
            src=""
            alt={estabelecimentoNome}
            tamanho="medio"
            nome={estabelecimentoNome}
            data-testid="publicacao-avatar"
            style={{ background: estabelecimentoCor } as React.CSSProperties}
          />
          <div className="publicacao-card__autor-info">
            <strong className="publicacao-card__autor-nome">{estabelecimentoNome}</strong>
            <span className="publicacao-card__tempo">{tempoRelativo}</span>
          </div>
        </button>

        {mostrarModeracao && (
          <div className="publicacao-card__menu" ref={menuRef}>
            <BotaoIcone
              icone={<span dangerouslySetInnerHTML={{ __html: ICONES.mais }} className="icone" style={{ width: 20, height: 20 }} />}
              aoClicar={() => setMostrarMenu(!mostrarMenu)}
              aria-label="Mais opções"
              data-testid="publicacao-menu"
            />
            {mostrarMenu && (
              <div className="publicacao-card__dropdown" role="menu">
                <button
                  role="menuitem"
                  className="publicacao-card__dropdown-item"
                  onClick={handleEditar}
                  disabled={carregandoAcoes}
                  data-testid="publicacao-editar"
                >
                  <span dangerouslySetInnerHTML={{ __html: ICONES.editar }} className="icone" style={{ width: 14, height: 14 }} />
                  Editar
                </button>
                <button
                  role="menuitem"
                  className="publicacao-card__dropdown-item publicacao-card__dropdown-item--perigo"
                  onClick={handleExcluir}
                  disabled={carregandoAcoes}
                  data-testid="publicacao-excluir"
                >
                  <span dangerouslySetInnerHTML={{ __html: ICONES.lixeira }} className="icone" style={{ width: 14, height: 14 }} />
                  Excluir
                </button>
                <hr className="publicacao-card__dropdown-divisor" />
                <button
                  role="menuitem"
                  className="publicacao-card__dropdown-item publicacao-card__dropdown-item--perigo"
                  onClick={handleDenunciar}
                  disabled={carregandoAcoes}
                  data-testid="publicacao-denunciar"
                >
                  <span dangerouslySetInnerHTML={{ __html: ICONES.alerta }} className="icone" style={{ width: 14, height: 14 }} />
                  Denunciar
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Tipo badge */}
      <div className="publicacao-card__tipo">
        <Chip icone={<span dangerouslySetInnerHTML={{ __html: ICONES_TIPO[publicacao.tipo] }} className="icone" style={{ width: 10, height: 10 }} />}>
          {ROTULOS_TIPO[publicacao.tipo]}
        </Chip>
      </div>

      {/* Conteúdo */}
      <div className="publicacao-card__conteudo">
        <p className="publicacao-card__texto">{publicacao.legenda}</p>

        {/* Mídia */}
        {temMidia && publicacao.src && (
          <div className="publicacao-card__midias" role="list" aria-label="Mídia da publicação">
            <figure className="publicacao-card__midia-item" role="listitem">
              {publicacao.tipo === 'video' ? (
                <video
                  src={publicacao.src}
                  controls
                  preload="metadata"
                  className="publicacao-card__video"
                  data-testid="publicacao-video"
                />
              ) : (
                <img
                  src={publicacao.src}
                  alt={`${estabelecimentoNome} - ${publicacao.tagServico || 'publicação'}`}
                  loading="lazy"
                  className="publicacao-card__imagem"
                  data-testid="publicacao-imagem"
                />
              )}
              {publicacao.tagServico && (
                <figcaption className="publicacao-card__tag-servico">{publicacao.tagServico}</figcaption>
              )}
            </figure>
          </div>
        )}
      </div>

      {/* Ações */}
      <footer className="publicacao-card__acoes">
        <div className="publicacao-card__acoes-esquerda">
          <div className="publicacao-card__acao-item">
            <BotaoIcone
              icone={<span dangerouslySetInnerHTML={{ __html: estaCurtido ? ICONES.coracao : ICONES.coracaoVazio }} className="icone" style={{ width: 20, height: 20 }} />}
              aoClicar={handleCurtir}
              variante={estaCurtido ? 'primario' : 'fantasma'}
              aria-label={estaCurtido ? 'Descurtir' : 'Curtir'}
              aria-pressed={estaCurtido}
              desabilitado={carregandoAcoes}
              data-testid="publicacao-curtir"
            />
            <span className="publicacao-card__contador">{publicacao.curtidas.length}</span>
          </div>

          <div className="publicacao-card__acao-item">
            <BotaoIcone
              icone={<span dangerouslySetInnerHTML={{ __html: ICONES.mensagem }} className="icone" style={{ width: 20, height: 20 }} />}
              aoClicar={handleComentar}
              aria-label="Comentar"
              desabilitado={carregandoAcoes}
              data-testid="publicacao-comentar"
            />
            <span className="publicacao-card__contador">{publicacao.comentarios.length}</span>
          </div>

          <div className="publicacao-card__acao-item">
            <BotaoIcone
              icone={<span dangerouslySetInnerHTML={{ __html: ICONES.compartilhar }} className="icone" style={{ width: 20, height: 20 }} />}
              aoClicar={handleCompartilhar}
              aria-label="Compartilhar"
              desabilitado={carregandoAcoes}
              data-testid="publicacao-compartilhar"
            />
            <span className="publicacao-card__contador">{publicacao.compartilhamentos}</span>
          </div>
        </div>

        <div className="publicacao-card__acoes-direita">
          <div className="publicacao-card__acao-item">
            <BotaoIcone
              icone={<span dangerouslySetInnerHTML={{ __html: estaSalvo ? ICONES.salvar : ICONES.salvarVazio }} className="icone" style={{ width: 20, height: 20 }} />}
              aoClicar={handleSalvar}
              variante={estaSalvo ? 'primario' : 'fantasma'}
              aria-label={estaSalvo ? 'Remover dos salvos' : 'Salvar'}
              aria-pressed={estaSalvo}
              desabilitado={carregandoAcoes}
              data-testid="publicacao-salvar"
            />
          </div>
        </div>
      </footer>

      {/* Separador */}
      {variante === 'feed' && <hr className="publicacao-card__divisor" />}
    </article>
  );
};

export default PublicacaoCard;
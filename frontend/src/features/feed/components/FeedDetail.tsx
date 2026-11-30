/**
 * Componente FeedDetail - Página de detalhes da publicação.
 * Puro, coeso, < 150 linhas, preserva 100% visual escuro atual.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import {
  BotaoPrimario,
  BotaoSecundario,
  BotaoPerigo,
  BotaoIcone,
  Avatar,
  Skeleton,
  EmptyState,
  Modal,
  Textarea,
  ToastProvider,
  useGlobalToast,
} from '@/componentes';
import { ICONES } from '@/constantes';
import type { Publicacao, Comentario } from '@/tipos';
import { calcularTempoRelativo } from '../rules';
import './FeedDetail.css';

// Mapa de ícones por tipo de publicação
const ICONES_TIPO_PUBLICACAO: Record<Publicacao['tipo'], string> = {
  imagem: 'foto',
  video: 'video',
  texto: 'titulo',
};

interface FeedDetailProps {
  /** Publicação principal */
  publicacao: Publicacao | null;
  /** Comentários */
  comentarios: Comentario[];
  /** Nome do estabelecimento (para exibição) */
  estabelecimentoNome?: string;
  /** Cor do tema do estabelecimento */
  estabelecimentoCor?: string;
  /** Próxima página de comentários */
  proximaPaginaComentarios: number | null;
  /** Carregando publicação */
  carregando?: boolean;
  /** Carregando comentários */
  carregandoComentarios?: boolean;
  /** Enviando comentário */
  enviandoComentario?: boolean;
  /** Erro */
  erro?: string | null;
  /** Callbacks */
  aoCurtir?: () => void;
  aoSalvar?: () => void;
  aoComentar?: (texto: string) => void;
  aoCarregarMaisComentarios?: () => void;
  aoDenunciar?: (motivo: string) => void;
  aoCompartilhar?: () => Promise<string | null>;
  aoClicarAutor?: (estabelecimentoId: string) => void;
  /** Classe customizada */
  className?: string;
  /** data-testid */
  'data-testid'?: string;
}

export const FeedDetail = ({
  publicacao,
  comentarios,
  estabelecimentoNome = '',
  estabelecimentoCor = '#6366f1',
  proximaPaginaComentarios,
  carregando = false,
  carregandoComentarios = false,
  enviandoComentario = false,
  aoCurtir,
  aoSalvar,
  aoComentar,
  aoCarregarMaisComentarios,
  aoDenunciar,
  aoCompartilhar,
  aoClicarAutor,
  className = '',
  'data-testid': testId,
}: FeedDetailProps) => {
  const { sucesso } = useGlobalToast();
  const [comentarioTexto, setComentarioTexto] = useState('');
  const [mostrarModalCompartilhar, setMostrarModalCompartilhar] = useState(false);
  const [linkCompartilhado, setLinkCompartilhado] = useState('');
  const [mostrarModalDenuncia, setMostrarModalDenuncia] = useState(false);
  const [motivoDenuncia, setMotivoDenuncia] = useState('');
  const observerRef = useRef<HTMLDivElement>(null);

  // Scroll infinito para comentários
  useEffect(() => {
    if (carregandoComentarios || !proximaPaginaComentarios || !aoCarregarMaisComentarios) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          aoCarregarMaisComentarios();
        }
      },
      { rootMargin: '100px', threshold: 0 }
    );

    if (observerRef.current) {
      observer.observe(observerRef.current);
    }

    return () => observer.disconnect();
  }, [carregandoComentarios, proximaPaginaComentarios, aoCarregarMaisComentarios]);

  // Hooks must be called unconditionally before any early returns
  const tempoRelativo = calcularTempoRelativo(publicacao?.dataCriacao ?? Date.now());
  const estaCurtido = publicacao?.usuarioCurtiu ?? false;
  const estaSalvo = publicacao?.usuarioSalvou ?? false;

  const handleEnviarComentario = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comentarioTexto.trim() || enviandoComentario) return;
    await aoComentar?.(comentarioTexto.trim());
    setComentarioTexto('');
  }, [comentarioTexto, enviandoComentario, aoComentar]);

  const handleCompartilhar = useCallback(async () => {
    const link = await aoCompartilhar?.();
    if (link) {
      setLinkCompartilhado(link);
      setMostrarModalCompartilhar(true);
    }
  }, [aoCompartilhar]);

  const handleCopiarLink = useCallback(() => {
    navigator.clipboard.writeText(linkCompartilhado);
    sucesso('Link copiado!');
    setMostrarModalCompartilhar(false);
  }, [linkCompartilhado, sucesso]);

  const handleDenunciar = useCallback(() => {
    if (!motivoDenuncia.trim()) return;
    aoDenunciar?.(motivoDenuncia.trim());
    setMostrarModalDenuncia(false);
    setMotivoDenuncia('');
    sucesso('Denúncia enviada');
  }, [motivoDenuncia, aoDenunciar, sucesso]);

  if (!publicacao || carregando) {
    return (
      <div className={`feed-detail ${className}`} data-testid={testId}>
        <div className="feed-detail__skeleton" role="status" aria-label="Carregando publicação">
          <div className="feed-detail__header-skeleton">
            <Skeleton variante="circular" largura={48} altura={48} />
            <div>
              <Skeleton variante="retangular" largura="150px" altura={20} />
              <Skeleton variante="retangular" largura="100px" altura={14} />
            </div>
          </div>
          <Skeleton variante="retangular" largura="100%" altura={200} />
          <Skeleton variante="retangular" largura="100%" altura={60} />
          <div className="feed-detail__acoes-skeleton">
            <Skeleton variante="retangular" largura={100} altura={48} />
            <Skeleton variante="retangular" largura={100} altura={48} />
            <Skeleton variante="retangular" largura={100} altura={48} />
            <Skeleton variante="retangular" largura={48} altura={48} />
          </div>
          <div className="feed-detail__comentarios-skeleton">
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="feed-detail__comentario-skeleton">
                <Skeleton variante="circular" largura={40} altura={40} />
                <div>
                  <Skeleton variante="retangular" largura="80%" altura={16} />
                  <Skeleton variante="retangular" largura="100%" altura={40} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <ToastProvider>
      <div className={`feed-detail ${className}`} data-testid={testId}>
        {/* Publicação principal */}
        <article className="feed-detail__publicacao">
          {/* Header */}
          <header className="feed-detail__header">
            <button
              className="feed-detail__autor"
              onClick={() => aoClicarAutor?.(publicacao.estabelecimentoId)}
              data-testid="feed-detail-autor"
            >
              <Avatar
                src=""
                alt={estabelecimentoNome}
                tamanho="grande"
                nome={estabelecimentoNome}
                data-testid="feed-detail-avatar"
                style={{ background: estabelecimentoCor } as React.CSSProperties}
              />
              <div className="feed-detail__autor-info">
                <strong className="feed-detail__autor-nome">{estabelecimentoNome}</strong>
                <span className="feed-detail__tempo">{tempoRelativo}</span>
              </div>
            </button>
          </header>

          {/* Tipo badge */}
          <div className="feed-detail__tipo">
            <span className="feed-detail__chip">
              <span dangerouslySetInnerHTML={{ __html: ICONES[ICONES_TIPO_PUBLICACAO[publicacao.tipo] as keyof typeof ICONES] }} className="icone" style={{ width: 12, height: 12 }} />
              {publicacao.tipo.charAt(0).toUpperCase() + publicacao.tipo.slice(1)}
            </span>
          </div>

          {/* Conteúdo */}
          <div className="feed-detail__conteudo">
            <p className="feed-detail__texto">{publicacao.legenda}</p>

            {/* Mídia */}
            {publicacao.tipo !== 'texto' && publicacao.src && (
              <div className="feed-detail__midias" role="list">
                <figure className="feed-detail__midia-item" role="listitem">
                  {publicacao.tipo === 'video' ? (
                    <video
                      src={publicacao.src}
                      controls
                      preload="metadata"
                      className="feed-detail__video"
                    />
                  ) : (
                    <img
                      src={publicacao.src}
                      alt={`${estabelecimentoNome} - ${publicacao.tagServico || 'publicação'}`}
                      loading="lazy"
                      className="feed-detail__imagem"
                    />
                  )}
                  {publicacao.tagServico && (
                    <figcaption className="feed-detail__tag-servico">{publicacao.tagServico}</figcaption>
                  )}
                </figure>
              </div>
            )}
          </div>

          {/* Ações */}
          <footer className="feed-detail__acoes">
            <div className="feed-detail__acoes-esquerda">
              <div className="feed-detail__acao-item">
                <BotaoIcone
                  icone={<span dangerouslySetInnerHTML={{ __html: estaCurtido ? ICONES.coracao : ICONES.coracaoVazio }} className="icone" style={{ width: 24, height: 24 }} />}
                  aoClicar={aoCurtir}
                  variante={estaCurtido ? 'primario' : 'fantasma'}
                  aria-label={estaCurtido ? 'Descurtir' : 'Curtir'}
                  aria-pressed={estaCurtido}
                  data-testid="feed-detail-curtir"
                />
                <span className="feed-detail__contador">{publicacao.curtidas.length}</span>
              </div>

              <div className="feed-detail__acao-item">
                <BotaoIcone
                  icone={<span dangerouslySetInnerHTML={{ __html: ICONES.mensagem }} className="icone" style={{ width: 24, height: 24 }} />}
                  aria-label="Comentários"
                  data-testid="feed-detail-comentarios"
                />
                <span className="feed-detail__contador">{publicacao.comentarios.length}</span>
              </div>

              <div className="feed-detail__acao-item">
                <BotaoIcone
                  icone={<span dangerouslySetInnerHTML={{ __html: ICONES.compartilhar }} className="icone" style={{ width: 24, height: 24 }} />}
                  aoClicar={handleCompartilhar}
                  aria-label="Compartilhar"
                  data-testid="feed-detail-compartilhar"
                />
                <span className="feed-detail__contador">{publicacao.compartilhamentos}</span>
              </div>
            </div>

            <div className="feed-detail__acoes-direita">
              <div className="feed-detail__acao-item">
                <BotaoIcone
                  icone={<span dangerouslySetInnerHTML={{ __html: estaSalvo ? ICONES.salvar : ICONES.salvarVazio }} className="icone" style={{ width: 24, height: 24 }} />}
                  aoClicar={aoSalvar}
                  variante={estaSalvo ? 'primario' : 'fantasma'}
                  aria-label={estaSalvo ? 'Remover dos salvos' : 'Salvar'}
                  aria-pressed={estaSalvo}
                  data-testid="feed-detail-salvar"
                />
              </div>
            </div>
          </footer>
        </article>

        {/* Formulário de comentário */}
        <form className="feed-detail__form-comentario" onSubmit={handleEnviarComentario} data-testid="feed-detail-form-comentario">
          <Avatar src="" alt="Você" tamanho="grande" nome="Você" className="feed-detail__avatar-comentario" />
          <div className="feed-detail__campo-wrapper">
            <Textarea
              label=""
              valor={comentarioTexto}
              aoAlterar={setComentarioTexto}
              placeholder="Escreva um comentário..."
              linhas={2}
              maxLength={1000}
              mostrarContador
              data-testid="feed-detail-comentario-texto"
            />
            <div className="feed-detail__form-acoes">
              <BotaoPrimario
                tipo="submit"
                tamanho="pequeno"
                iconeEsquerda={<span dangerouslySetInnerHTML={{ __html: ICONES.setaDireita }} className="icone" style={{ width: 14, height: 14 }} />}
                desabilitado={!comentarioTexto.trim() || enviandoComentario}
                carregando={enviandoComentario}
                data-testid="feed-detail-enviar-comentario"
              >
                Comentar
              </BotaoPrimario>
            </div>
          </div>
        </form>

        {/* Lista de comentários */}
        <section className="feed-detail__comentarios" aria-label="Comentários">
          <h2 className="feed-detail__comentarios-titulo">
            {publicacao.comentarios.length} comentário{publicacao.comentarios.length !== 1 ? 's' : ''}
          </h2>

          {comentarios.length === 0 ? (
            <EmptyState
              titulo="Nenhum comentário"
              mensagem="Seja o primeiro a comentar!"
              icone="mensagem"
              className="feed-detail__empty"
              data-testid="feed-detail-comentarios-vazio"
            />
          ) : (
            <div className="feed-detail__comentarios-lista" role="list">
              {comentarios.map((comentario) => (
                <article
                  key={comentario.id}
                  className="feed-detail__comentario"
                  role="listitem"
                  data-testid={`comentario-${comentario.id}`}
                >
                  <Avatar
                    src={comentario.avatar || ''}
                    alt={comentario.nomeAutor}
                    tamanho="grande"
                    nome={comentario.nomeAutor}
                    className="feed-detail__comentario-avatar"
                  />
                  <div className="feed-detail__comentario-conteudo">
                    <header className="feed-detail__comentario-header">
                      <strong className="feed-detail__comentario-autor">{comentario.nomeAutor}</strong>
                      <time className="feed-detail__comentario-tempo" dateTime={new Date(comentario.dataCriacao).toISOString()}>
                        {calcularTempoRelativo(comentario.dataCriacao)}
                      </time>
                    </header>
                    <p className="feed-detail__comentario-texto">{comentario.texto}</p>
                  </div>
                </article>
              ))}

              {/* Sentinela para mais comentários */}
              <div ref={observerRef} className="feed-detail__sentinela" aria-hidden="true">
                {carregandoComentarios && (
                  <div className="feed-detail__carregando-mais" role="status">
                    <span>Carregando mais comentários...</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Modal Compartilhar */}
        <Modal
          aberto={mostrarModalCompartilhar}
          aoFechar={() => setMostrarModalCompartilhar(false)}
          titulo="Compartilhar publicação"
          tamanho="pequeno"
          data-testid="modal-compartilhar"
        >
          <div className="feed-detail__modal-compartilhar">
            <p>Link copiado para a área de transferência:</p>
            <div className="feed-detail__link-container">
              <input
                type="text"
                value={linkCompartilhado}
                readOnly
                className="feed-detail__link-input"
                data-testid="modal-link-input"
              />
              <BotaoSecundario
                tamanho="pequeno"
                iconeEsquerda={<span dangerouslySetInnerHTML={{ __html: ICONES.check }} className="icone" style={{ width: 14, height: 14 }} />}
                aoClicar={handleCopiarLink}
                data-testid="modal-copiar-link"
              >
                Copiar
              </BotaoSecundario>
            </div>
            <BotaoPrimario
              aoClicar={() => setMostrarModalCompartilhar(false)}
              className="feed-detail__modal-fechar"
              data-testid="modal-fechar"
            >
              Fechar
            </BotaoPrimario>
          </div>
        </Modal>

        {/* Modal Denúncia */}
        <Modal
          aberto={mostrarModalDenuncia}
          aoFechar={() => { setMostrarModalDenuncia(false); setMotivoDenuncia(''); }}
          titulo="Denunciar publicação"
          tamanho="pequeno"
          data-testid="modal-denunciar"
        >
          <div className="feed-detail__modal-denuncia">
            <Textarea
              label="Motivo da denúncia"
              valor={motivoDenuncia}
              aoAlterar={setMotivoDenuncia}
              placeholder="Descreva o motivo..."
              linhas={4}
              maxLength={500}
              data-testid="modal-denuncia-motivo"
            />
            <div className="feed-detail__modal-acoes">
              <BotaoSecundario
                aoClicar={() => { setMostrarModalDenuncia(false); setMotivoDenuncia(''); }}
                data-testid="modal-denuncia-cancelar"
              >
                Cancelar
              </BotaoSecundario>
              <BotaoPerigo
                aoClicar={handleDenunciar}
                desabilitado={!motivoDenuncia.trim()}
                data-testid="modal-denuncia-enviar"
              >
                Enviar denúncia
              </BotaoPerigo>
            </div>
          </div>
        </Modal>
      </div>
    </ToastProvider>
  );
}

export default FeedDetail;
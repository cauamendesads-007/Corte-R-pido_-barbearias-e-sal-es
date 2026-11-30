/**
 * Tela Explorar - Marketplace de barbearias e salões.
 * Filtros laterais (desktop) / drawer (mobile), grid de cards, busca, mapa.
 */

import { useState, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useEstabelecimentos, useNichos, useCidades } from '@/hooks/useEstabelecimentos';
import type { NichoEstabelecimento } from '@/tipos';
import {
  Container,
  CartaoEstabelecimento,
  Skeleton,
  BotaoIcone,
  ChipGrupo,
  CampoBusca,
  Select,
  Modal,
  BotaoSecundario,
  Mapa,
} from '@/componentes';
import { NICHOS, ICONES } from '@/constantes';
import './Explorar.css';

const Explorar = () => {
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const [busca, setBusca] = useState('');
  const [ordenacao, setOrdenacao] = useState<'relevancia' | 'distancia' | 'avaliacao' | 'preco'>('relevancia');
  const [nichoSelecionado, setNichoSelecionado] = useState<NichoEstabelecimento | 'todos'>('todos');
  const [cidadeSelecionada, setCidadeSelecionada] = useState<string>('todas');
  const [apenasAbertos, setApenasAbertos] = useState(false);
  const [avaliacaoMinima, setAvaliacaoMinima] = useState(0);
  const [precoMaximo, setPrecoMaximo] = useState(500);
  const [visualizacao, setVisualizacao] = useState<'grid' | 'lista' | 'mapa'>('grid');

  const { nichos } = useNichos();
  const { cidades: cidadesHook } = useCidades();

  const {
    estabelecimentos,
    carregando,
    erro,
    temMais,
    buscar,
    carregarMais,
    recarregar,
    limparFiltros: limparFiltrosHook,
  } = useEstabelecimentos({
    busca,
    nicho: nichoSelecionado,
    cidade: cidadeSelecionada,
    ordenacao,
    apenasAbertos,
    avaliacaoMinima,
    precoMaximo,
  });

  const nichosDisponiveis = nichos.map((n) => ({ valor: n, rotulo: NICHOS[n] || n }));
  const cidadesDisponiveis = cidadesHook.map((c) => ({ valor: c, rotulo: c }));

  const handleBusca = (termo: string) => {
    setBusca(termo);
  };

  const handleOrdenacao = (valor: string | string[]) => {
    setOrdenacao(valor as 'relevancia' | 'distancia' | 'avaliacao' | 'preco');
  };

  const handleNicho = (valor: string | string[]) => {
    setNichoSelecionado((valor as string[])[0] as NichoEstabelecimento | 'todos' || 'todos');
  };

  const handleCidade = (valor: string | string[]) => {
    setCidadeSelecionada((valor as string[])[0] || 'todas');
  };

  const handleFiltrar = useCallback(() => {
    buscar({
      busca,
      nicho: nichoSelecionado,
      cidade: cidadeSelecionada,
      ordenacao,
      apenasAbertos,
      avaliacaoMinima,
      precoMaximo,
    });
  }, [buscar, busca, nichoSelecionado, cidadeSelecionada, ordenacao, apenasAbertos, avaliacaoMinima, precoMaximo]);

  const limparFiltros = useCallback(() => {
    setBusca('');
    setNichoSelecionado('todos');
    setCidadeSelecionada('todas');
    setOrdenacao('relevancia');
    setApenasAbertos(false);
    setAvaliacaoMinima(0);
    setPrecoMaximo(500);
    limparFiltrosHook();
  }, [limparFiltrosHook]);

  const temFiltrosAtivos = busca || nichoSelecionado !== 'todos' || cidadeSelecionada !== 'todas' ||
    ordenacao !== 'relevancia' || apenasAbertos || avaliacaoMinima > 0 || precoMaximo < 500;

  // Efeito para buscar quando filtros mudam
  useEffect(() => {
    handleFiltrar();
  }, [handleFiltrar]);

  if (carregando && estabelecimentos.length === 0) {
    return (
      <Container variante="com-cabecalho">
        <div className="explorar__grid" role="list" aria-label="Carregando estabelecimentos">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} variante="estabelecimento" data-testid={`explorar-skeleton-${i}`} />
          ))}
        </div>
      </Container>
    );
  }

  return (
    <Container variante="com-cabecalho" data-testid="explorar-container">
      {/* Header com busca e ações */}
      <header className="explorar__cabecalho">
        <div className="explorar__busca-wrapper">
          <CampoBusca
            label="Buscar"
            valor={busca}
            aoAlterar={handleBusca}
            placeholder="Buscar barbearias, salões, serviços..."
            className="explorar__busca"
            data-testid="explorar-busca"
          />
        </div>

        <div className="explorar__acoes">
          <BotaoIcone
            icone={
              visualizacao === 'grid'
                ? <span dangerouslySetInnerHTML={{ __html: ICONES.lista }} className="icone" style={{ width: 20, height: 20 }} />
                : visualizacao === 'lista'
                ? <span dangerouslySetInnerHTML={{ __html: ICONES.mapa }} className="icone" style={{ width: 20, height: 20 }} />
                : <span dangerouslySetInnerHTML={{ __html: ICONES.grade }} className="icone" style={{ width: 20, height: 20 }} />
            }
            variante="fantasma"
            aoClicar={() => setVisualizacao((v) =>
              v === 'grid' ? 'lista' : v === 'lista' ? 'mapa' : 'grid'
            )}
            ariaLabel={
              visualizacao === 'grid' ? 'Visualizar como lista' :
              visualizacao === 'lista' ? 'Visualizar no mapa' :
              'Visualizar como grade'
            }
            data-testid="explorar-toggle-visualizacao"
          />
          <BotaoIcone
            icone={temFiltrosAtivos
              ? <span dangerouslySetInnerHTML={{ __html: ICONES.filtroAtivo }} className="icone" style={{ width: 20, height: 20 }} />
              : <span dangerouslySetInnerHTML={{ __html: ICONES.filtro }} className="icone" style={{ width: 20, height: 20 }} />}
            variante="fantasma"
            aoClicar={() => setFiltrosAbertos(true)}
            ariaLabel="Filtros"
            className={temFiltrosAtivos ? 'explorar__filtro-ativo' : ''}
            data-testid="explorar-filtros"
          />
        </div>
      </header>

      {/* Filtros Mobile Drawer */}
      <Modal
        aberto={filtrosAbertos}
        aoFechar={() => setFiltrosAbertos(false)}
        titulo="Filtros"
        tamanho="tela-cheia"
        data-testid="modal-filtros"
      >
        <div className="filtros-modal">
          <div className="filtros-modal__secao">
            <h3>Ordenar por</h3>
            <Select
              label="Ordenar por"
              valor={ordenacao}
              aoAlterar={handleOrdenacao}
              opcoes={[
                { valor: 'relevancia', rotulo: 'Relevância' },
                { valor: 'distancia', rotulo: 'Mais perto' },
                { valor: 'avaliacao', rotulo: 'Melhor avaliado' },
                { valor: 'preco', rotulo: 'Menor preço' },
              ]}
              data-testid="filtros-ordenacao"
            />
          </div>

          <div className="filtros-modal__secao">
            <h3>Nicho</h3>
            <ChipGrupo
              opcoes={[{ valor: 'todos', rotulo: 'Todos' }, ...nichosDisponiveis]}
              selecionados={[nichoSelecionado]}
              aoAlterar={handleNicho}
              multiplo={false}
              variante="selecao"
              data-testid="filtros-nicho"
            />
          </div>

          <div className="filtros-modal__secao">
            <h3>Cidade</h3>
            <Select
              label="Cidade"
              valor={cidadeSelecionada}
              aoAlterar={handleCidade}
              opcoes={[{ valor: 'todas', rotulo: 'Todas' }, ...cidadesDisponiveis]}
              buscavel
              data-testid="filtros-cidade"
            />
          </div>

          <div className="filtros-modal__secao">
            <label className="filtros-modal__toggle">
              <input
                type="checkbox"
                checked={apenasAbertos}
                onChange={(e) => setApenasAbertos(e.target.checked)}
              />
              <span>Apenas abertos agora</span>
            </label>
          </div>

          <div className="filtros-modal__secao">
            <h3>Avaliação mínima</h3>
            <div className="filtros-modal__avaliacao">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`filtros-modal__estrela ${avaliacaoMinima >= n ? 'filtros-modal__estrela--ativa' : ''}`}
                  onClick={() => setAvaliacaoMinima(n)}
                  aria-label={`${n} estrela${n > 1 ? 's' : ''} ou mais`}
                >
                  <span dangerouslySetInnerHTML={{ __html: ICONES.estrela }} className="icone" style={{ width: 16, height: 16 }} />
                </button>
              ))}
            </div>
          </div>

          <div className="filtros-modal__secao">
            <h3>Preço máximo: R$ {precoMaximo}</h3>
            <input
              type="range"
              min="0"
              max="500"
              step="50"
              value={precoMaximo}
              onChange={(e) => setPrecoMaximo(Number(e.target.value))}
              className="filtros-modal__range"
            />
          </div>

          {temFiltrosAtivos && (
            <BotaoSecundario aoClicar={limparFiltros} className="filtros-modal__limpar">
              Limpar filtros
            </BotaoSecundario>
          )}
        </div>
      </Modal>

      {/* Resultados */}
      <div className="explorar__resultados">
        <div className="explorar__contador">
          {estabelecimentos.length} estabelecimento{estabelecimentos.length !== 1 ? 's' : ''} encontrado{estabelecimentos.length !== 1 ? 's' : ''}
        </div>

        {estabelecimentos.length > 0 ? (
          <>
            {visualizacao === 'grid' ? (
              <div className="explorar__grid" role="list" aria-label="Estabelecimentos">
                {estabelecimentos.map((estabelecimento) => (
                  <Link
                    key={estabelecimento.id}
                    to={`/estabelecimento/${estabelecimento.slug}`}
                    className="explorar__card-link"
                    data-testid={`explorar-card-${estabelecimento.id}`}
                  >
                    <CartaoEstabelecimento
                      estabelecimento={estabelecimento}
                      data-testid={`explorar-card-${estabelecimento.id}`}
                    />
                  </Link>
                ))}
              </div>
            ) : visualizacao === 'lista' ? (
              <div className="explorar__lista" role="list" aria-label="Estabelecimentos">
                {estabelecimentos.map((estabelecimento) => (
                  <Link
                    key={estabelecimento.id}
                    to={`/estabelecimento/${estabelecimento.slug}`}
                    className="explorar__card-link"
                    data-testid={`explorar-card-${estabelecimento.id}`}
                  >
                    <CartaoEstabelecimento
                      estabelecimento={estabelecimento}
                      data-testid={`explorar-card-${estabelecimento.id}`}
                    />
                  </Link>
                ))}
              </div>
            ) : (
              <Mapa
                estabelecimentos={estabelecimentos}
                aoSelecionar={() => {}}
                data-testid="explorar-mapa"
              />
            )}

            {visualizacao !== 'mapa' && temMais && (
              <div className="explorar__carregar-mais">
                <BotaoSecundario aoClicar={carregarMais} desabilitado={carregando}>
                  {carregando ? 'Carregando...' : 'Carregar mais'}
                </BotaoSecundario>
              </div>
            )}
          </>
        ) : (
          <div className="explorar__vazio" data-testid="explorar-vazio">
            <div className="explorar__vazio-icone"><span dangerouslySetInnerHTML={{ __html: ICONES.busca }} className="icone" style={{ width: 48, height: 48 }} /></div>
            <h2 className="explorar__vazio-titulo">Nenhum estabelecimento encontrado</h2>
            <p className="explorar__vazio-texto">
              {temFiltrosAtivos
                ? 'Tente ajustar seus filtros ou busque por outro termo.'
                : 'Cadastre-se como barbeiro para aparecer aqui!'}
            </p>
            {temFiltrosAtivos && (
              <BotaoSecundario aoClicar={limparFiltros}>Limpar filtros</BotaoSecundario>
            )}
          </div>
        )}

        {erro && (
          <div className="explorar__erro" role="alert">
            <span><span dangerouslySetInnerHTML={{ __html: ICONES.alerta }} className="icone" style={{ width: 20, height: 20 }} /></span>
            <p>{erro}</p>
            <BotaoSecundario aoClicar={recarregar}>Tentar novamente</BotaoSecundario>
          </div>
        )}
      </div>
    </Container>
  );
};

export default Explorar;
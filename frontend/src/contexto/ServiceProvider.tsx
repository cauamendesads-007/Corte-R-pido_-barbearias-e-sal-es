/**
 * ServiceProvider - React Context para injeção de dependência dos serviços.
 * Fornece acesso unificado aos serviços (MySQL Backend ou Mock) via DIP.
 */

import { createContext, useContext, useMemo, ReactNode } from 'react';
import { api, type IAuthService, type IEstabelecimentosService, type IAgendamentosService, type IFeedService, type INotificacoesService, type IBarbeiroService, type IAdminService } from '@/servicos';

// Tipos dos serviços (baseados nas interfaces do ServiceProvider)
interface ServicosContextValue {
  autenticacao: IAuthService;
  estabelecimentos: IEstabelecimentosService;
  agendamentos: IAgendamentosService;
  feed: IFeedService;
  notificacoes: INotificacoesService;
  barbeiro: IBarbeiroService;
  admin: IAdminService;
}

// Contexto com valor padrão undefined para forçar uso dentro do Provider
const ServicosContext = createContext<ServicosContextValue | undefined>(undefined);

/**
 * Provider principal que deve envolver toda a aplicação.
 * Inicializa os serviços uma única vez e disponibiliza via Context.
 */
export function ServiceProvider({ children }: { children: ReactNode }) {
  // Pré-carrega todos os serviços para evitar delays na primeira chamada
  // Nota: Como os serviços são lazy-loaded via Proxy, o useEffect abaixo
  // apenas dispara a inicialização assíncrona. O Proxy real resolve os métodos sob demanda.
  const servicos = useMemo(async () => {
    await Promise.all([
      api.autenticacao,
      api.estabelecimentos,
      api.agendamentos,
      api.feed,
      api.notificacoes,
      api.barbeiro,
      api.admin,
    ]);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  }, []);
  void servicos; // Suprime warning de variável não usada

  const value = useMemo<ServicosContextValue>(() => ({
    autenticacao: api.autenticacao as IAuthService,
    estabelecimentos: api.estabelecimentos as IEstabelecimentosService,
    agendamentos: api.agendamentos as IAgendamentosService,
    feed: api.feed as IFeedService,
    notificacoes: api.notificacoes as INotificacoesService,
    barbeiro: api.barbeiro as IBarbeiroService,
    admin: api.admin as IAdminService,
  }), []);

  return (
    <ServicosContext.Provider value={value}>
      {children}
    </ServicosContext.Provider>
  );
}

/**
 * Hook para acessar os serviços do contexto.
 * Lança erro se usado fora do ServiceProvider.
 */
export function useServicos(): ServicosContextValue {
  const context = useContext(ServicosContext);
  if (!context) {
    throw new Error('useServicos deve ser usado dentro de um ServiceProvider');
  }
  return context;
}

export default ServiceProvider;
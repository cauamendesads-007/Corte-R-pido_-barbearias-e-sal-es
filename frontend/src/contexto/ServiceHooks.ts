/**
 * ServiceHooks - Hooks customizados para acessar serviços individuais do ServiceProvider.
 * Implementa o padrão DIP (Dependency Inversion Principle) para injeção de dependência.
 */

import { useServicos } from './ServiceProvider';
import type { IAuthService, IEstabelecimentosService, IAgendamentosService, IFeedService, INotificacoesService, IBarbeiroService, IAdminService } from '@/servicos';

/** Hook para acessar o serviço de autenticação */
export function useAuthService(): IAuthService {
  const { autenticacao } = useServicos();
  return autenticacao;
}

/** Hook para acessar o serviço de estabelecimentos */
export function useEstabelecimentosService(): IEstabelecimentosService {
  const { estabelecimentos } = useServicos();
  return estabelecimentos;
}

/** Hook para acessar o serviço de agendamentos */
export function useAgendamentosService(): IAgendamentosService {
  const { agendamentos } = useServicos();
  return agendamentos;
}

/** Hook para acessar o serviço de feed */
export function useFeedService(): IFeedService {
  const { feed } = useServicos();
  return feed;
}

/** Hook para acessar o serviço de notificações */
export function useNotificacoesService(): INotificacoesService {
  const { notificacoes } = useServicos();
  return notificacoes;
}

/** Hook para acessar o serviço do barbeiro */
export function useBarbeiroService(): IBarbeiroService {
  const { barbeiro } = useServicos();
  return barbeiro;
}

/** Hook para acessar o serviço de admin */
export function useAdminService(): IAdminService {
  const { admin } = useServicos();
  return admin;
}

/** Hook para acessar o serviço de mensagens (usa notificações internamente) */
export function useMensagensService(): INotificacoesService {
  const { notificacoes } = useServicos();
  return notificacoes;
}

/** Hook para acessar o serviço de perfil (usa autenticação internamente) */
export function usePerfilService(): IAuthService {
  const { autenticacao } = useServicos();
  return autenticacao;
}

// Exporta todos os hooks para importação em barril
export const serviceHooks = {
  useAuthService,
  useEstabelecimentosService,
  useAgendamentosService,
  useFeedService,
  useNotificacoesService,
  useBarbeiroService,
  useAdminService,
  useMensagensService,
  usePerfilService,
};
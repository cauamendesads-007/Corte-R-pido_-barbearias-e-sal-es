/**
 * Barrel export do contexto de serviços.
 * Exporta o Provider e os hooks de acesso aos serviços.
 */

export { ServiceProvider, useServicos } from './ServiceProvider';
export {
  useAuthService,
  useEstabelecimentosService,
  useAgendamentosService,
  useFeedService,
  useNotificacoesService,
  useBarbeiroService,
  useAdminService,
  useMensagensService,
  usePerfilService,
} from './ServiceHooks';
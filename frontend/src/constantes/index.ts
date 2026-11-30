/**
 * Constantes centrais da aplicação Corte Rápido.
 * Valores fixos, configurações e mensagens padronizadas.
 */

import type { NichoEstabelecimento, TipoLayout, PapelUsuario, FiltrosBusca } from '@/tipos';
export { ICONES, type NomeIcone } from './icons';

/** Roteamento da aplicação */
export const ROTAS = {
  raiz: '/',
  feed: '/feed',
  explorar: '/explorar',
  entrar: '/entrar',
  cadastrar: '/cadastrar',
  notificacoes: '/notificacoes',
  painel: '/painel',
  barbeiro: '/barbeiro',
  admin: '/admin',
  estabelecimento: (slug: string) => `/estabelecimento/${slug}`,
  publicacao: (id: string) => `/publicacao/${id}`,
  perfil: '/perfil',
} as const;

/** Nichos com rótulos amigáveis */
export const NICHOS: Record<NichoEstabelecimento, string> = {
  barbearia: 'Barbearia',
  feminino: 'Salão Feminino',
  visagismo: 'Visagismo',
  infantil: 'Infantil',
};

/** Opções de nicho para selects (inclui "Todos") */
export const OPCOES_NICHO = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'barbearia', rotulo: 'Barbearia' },
  { valor: 'feminino', rotulo: 'Salão Feminino' },
  { valor: 'visagismo', rotulo: 'Visagismo' },
  { valor: 'infantil', rotulo: 'Infantil' },
] as const;

/** Layouts de página disponíveis */
export const LAYOUTS: Record<TipoLayout, { valor: TipoLayout; rotulo: string }> = {
  classico: { valor: 'classico', rotulo: 'Clássico: texto à esquerda' },
  moderno: { valor: 'moderno', rotulo: 'Moderno: centralizado com faixa de cor' },
};

/** Opções de ordenação no marketplace */
export const OPCOES_ORDENACAO = [
  { valor: 'avaliacao', rotulo: 'Melhor avaliação' },
  { valor: 'distancia', rotulo: 'Mais perto' },
  { valor: 'fila', rotulo: 'Menor espera' },
  { valor: 'preco', rotulo: 'Menor preço' },
] as const;

/** Filtros padrão do marketplace */
export const FILTROS_PADRAO: FiltrosBusca = {
  nicho: 'todos',
  precoMaximo: 200,
  avaliacaoMinima: 0,
  tipoServico: '',
  ordenacao: 'avaliacao',
  apenasBemAvaliados: false,
  apenasVagasHoje: false,
  localizacaoUsuario: null,
};

/** Limites de validação */
export const LIMITES = {
  nomeMinimo: 2,
  nomeMaximo: 60,
  bioMaxima: 160,
  legendaMaxima: 300,
  comentarioMaximo: 200,
  senhaMinima: 8,
  whatsappMaximo: 15,
  enderecoMaximo: 100,
  cidadeMaxima: 60,
  arquivoImagemMaximoMB: 1.5,
  arquivoVideoMaximoMB: 3,
  precoMinimo: 0,
  precoMaximo: 10000,
  duracaoMinima: 5,
  duracaoMaxima: 480,
  percentualSinalMinimo: 10,
  percentualSinalMaximo: 100,
  descontoPercentualMaximo: 100,
} as const;

/** Mensagens de erro padronizadas */
export const MENSAGENS_ERRO = {
  campoObrigatorio: (campo: string) => `O campo ${campo} é obrigatório.`,
  emailInvalido: 'Informe um e-mail válido.',
  senhaCurta: `A senha deve ter pelo menos ${LIMITES.senhaMinima} caracteres com letra e número.`,
  whatsappInvalido: 'Informe um WhatsApp válido: (DD) 9xxxx-xxxx.',
  whatsappObrigatorio: 'O WhatsApp é obrigatório.',
  nomeCurto: `O nome deve ter pelo menos ${LIMITES.nomeMinimo} caracteres.`,
  nomeLongo: `O nome deve ter no máximo ${LIMITES.nomeMaximo} caracteres.`,
  precoInvalido: 'Informe um preço válido.',
  duracaoInvalida: 'Informe uma duração válida em minutos.',
  arquivoGrandeImagem: `Imagem acima de ${LIMITES.arquivoImagemMaximoMB} MB. Reduza o tamanho.`,
  arquivoGrandeVideo: `Vídeo acima de ${LIMITES.arquivoVideoMaximoMB} MB. Reduza o tamanho.`,
  arquivoInvalido: 'Arquivo de imagem inválido.',
  semResultados: 'Nenhum resultado encontrado com esses filtros.',
  erroGenerico: 'Algo deu errado. Tente novamente.',
  erroRede: 'Erro de conexão. Verifique sua internet.',
  naoAutorizado: 'Você não tem permissão para esta ação.',
  sessaoExpirada: 'Sua sessão expirou. Entre novamente.',
  estabelecimentoNaoEncontrado: 'Estabelecimento não encontrado ou não aprovado.',
  horarioOcupado: 'Esse horário acabou de ser ocupado. Escolha outro.',
  servicosObrigatorios: 'Escolha pelo menos um serviço.',
  nomeClienteObrigatorio: 'Digite seu nome para entrar na fila.',
  confirmacaoExclusao: 'Clique novamente para confirmar a exclusão.',
} as const;

/** Mensagens de sucesso padronizadas */
export const MENSAGENS_SUCESSO = {
  agendado: 'Horário confirmado!',
  filaEntrada: 'Você entrou na fila.',
  filaRemovido: 'Removido da fila.',
  avaliacaoEnviada: 'Avaliação publicada. Obrigado!',
  perfilSalvo: 'Perfil salvo com sucesso.',
  senhaAlterada: 'Senha atualizada.',
  contaExcluida: 'Conta excluída.',
  publicacaoCriada: 'Publicado no seu feed.',
  publicacaoExcluida: 'Publicação excluída.',
  inspiracaoSalva: 'Salvo em Minhas Inspirações.',
  inspiracaoRemovida: 'Removido das inspirações.',
  linkCopiado: 'Link copiado.',
  codigoPixCopiado: 'Código Pix copiado.',
  pagamentoConfirmado: 'Pagamento confirmado.',
  planoAlterado: 'Plano alterado. Vale a partir do próximo pagamento.',
  contratoAtualizado: 'Contrato atualizado.',
  mensagemEnviada: 'Mensagem enviada.',
  notificacoesLidas: 'Notificações marcadas como lidas.',
  dadosRestaurados: 'Dados de demonstração restaurados. Recarregando...',
} as const;

/** Mensagens informativas */
export const MENSAGENS_INFO = {
  carregando: 'Carregando...',
  semAgendamentos: 'Você não tem horários marcados.',
  semHistorico: 'Nenhum serviço realizado ainda.',
  semInspiracoes: 'Você ainda não salvou nenhuma inspiração.',
  semSeguindo: 'Você ainda não segue ninguém.',
  semNotificacoes: 'Você está em dia.',
  semPublicacoes: 'Nenhuma publicação aqui.',
  semServicos: 'Este estabelecimento ainda não publicou serviços.',
  semFila: 'Sem fila agora.',
  cadeiraLivre: 'Cadeira livre. Chegue e seja atendido.',
  filaAtualiza: 'Atualiza a cada 7 segundos.',
  demoCliente: 'Entrar como Cliente Demo',
  demoBarbeiro: 'Entrar como Barbeiro Demo',
  demoAdmin: 'Entrar como Admin Demo',
  restaurarDemo: 'Restaurar dados de demonstração',
  whatsappLembrete: 'Receber lembrete de horário por WhatsApp',
} as const;

/** Breakpoints responsivos */
export const BREAKPOINTS = {
  celular: 480,
  tablet: 768,
  notebook: 1024,
  desktop: 1280,
  grande: 1440,
} as const;

/** Z-index layers */
export const Z_INDEX = {
  base: 0,
  header: 20,
  modalBackdrop: 40,
  modal: 50,
  toast: 30,
  tooltip: 60,
  bottomNav: 25,
} as const;

/** Duração de animações (ms) */
export const DURACAO_ANIMACAO = {
  rapida: 150,
  media: 250,
  lenta: 350,
} as const;

/** Easing padrão */
export const EASING_PADRAO = 'cubic-bezier(0.4, 0, 0.2, 1)';

/** Chaves de localStorage */
export const CHAVES_STORAGE = {
  tema: 'cr_tema',
  sessao: 'cr_sessao',
  dados: 'cr_dados_v1',
  fonteGrande: 'cr_fonte_grande',
} as const;

/** Papéis de usuário */
export const PAPEIS: Record<PapelUsuario, string> = {
  cliente: 'Cliente',
  barbeiro: 'Barbeiro',
  admin: 'Administrador',
};

/** Status de agendamento */
export const STATUS_AGENDAMENTO = {
  agendado: 'Agendado',
  aguardando_pix: 'Aguardando Pix',
  pago: 'Pago',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
} as const;

/** Tipos de notificação */
export const TIPOS_NOTIFICACAO = {
  agendamento: 'Agendamento',
  reagendamento: 'Reagendamento',
  cancelamento: 'Cancelamento',
  mensagem: 'Mensagem',
  administracao: 'Administração',
  pagamento: 'Pagamento',
} as const;

/** Abas do painel do barbeiro */
export const ABAS_BARBEIRO = [
  { id: 'servicos', rotulo: 'Serviços e preços' },
  { id: 'galeria', rotulo: 'Portfólio' },
  { id: 'feed', rotulo: 'Feed' },
  { id: 'pagina', rotulo: 'Minha página' },
  { id: 'pagamentos', rotulo: 'Pagamentos' },
  { id: 'plano', rotulo: 'Meu plano' },
  { id: 'mensagens', rotulo: 'Mensagens' },
  { id: 'fila', rotulo: 'Fila e agenda' },
  { id: 'concorrencia', rotulo: 'Concorrência' },
] as const;

/** Abas do painel do admin */
export const ABAS_ADMIN = [
  { id: 'cadastros', rotulo: 'Cadastros' },
  { id: 'pagamentos', rotulo: 'Pagamentos' },
  { id: 'paginas', rotulo: 'Páginas e templates' },
  { id: 'indicadores', rotulo: 'Indicadores' },
] as const;

/** Abas do painel do cliente */
export const ABAS_CLIENTE = [
  { id: 'agendamentos', rotulo: 'Meus agendamentos' },
  { id: 'perfil', rotulo: 'Perfil' },
  { id: 'inspiracoes', rotulo: 'Inspirações' },
  { id: 'seguindo', rotulo: 'Seguindo' },
  { id: 'configuracoes', rotulo: 'Configurações' },
] as const;

/** Filtros do feed */
export const FILTROS_FEED = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'corte', rotulo: 'Corte' },
  { id: 'barba', rotulo: 'Barba' },
  { id: 'pigmentacao', rotulo: 'Pigmentação' },
  { id: 'sobrancelha', rotulo: 'Sobrancelha' },
  { id: 'coloracao', rotulo: 'Coloração' },
  { id: 'salvos', rotulo: 'Salvos' },
] as const;

/** Dias da semana curtos */
export const DIAS_SEMANA_CURTOS = [
  'Dom',
  'Seg',
  'Ter',
  'Qua',
  'Qui',
  'Sex',
  'Sáb',
];

/** Meses curtos */
export const MESES_CURTOS = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];
/**
 * Tipos do domínio Configuracoes - Configurações do usuário.
 */

export type AbaConfiguracoes = 'perfil' | 'notificacoes' | 'privacidade' | 'aparencia' | 'conta' | 'seguranca';

export interface ConfiguracaoPerfil {
  nome: string;
  bio: string;
  whatsapp: string;
  cidade: string;
  avatar?: string | null;
  email?: string;
  telefone?: string;
}

export interface ConfiguracaoNotificacoes {
  // Push
  pushAtivo: boolean;
  pushAgendamentos: boolean;
  pushLembretes: boolean;
  pushPromocoes: boolean;
  pushAvaliacoes: boolean;
  pushMensagens: boolean;
  pushSistema: boolean;
  // Email
  emailAtivo: boolean;
  emailAgendamentos: boolean;
  emailLembretes: boolean;
  emailPromocoes: boolean;
  emailAvaliacoes: boolean;
  emailMensagens: boolean;
  emailRelatorios: boolean;
  emailSeguranca: boolean;
  // SMS
  smsAtivo: boolean;
  smsAgendamentos: boolean;
  smsLembretes: boolean;
  smsCodigos: boolean;
  // Horários
  naoPerturbarInicio: string;
  naoPerturbarFim: string;
  fusoHorarioNotificacoes: string;
}

export interface ConfiguracaoPrivacidade {
  visibilidadePerfil: 'publico' | 'apenas_conexoes' | 'privado';
  mostrarOnline: boolean;
  mostrarUltimoAcesso: boolean;
  indexarBusca: boolean;
  mostrarHistorico: boolean;
  permitirMensagens: 'todos' | 'conexoes' | 'ninguem';
  permitirConvites: 'todos' | 'conexoes' | 'ninguem';
  mostrarAvaliacoes: boolean;
  compartilharDadosAnalytics: boolean;
  compartilharDadosMarketing: boolean;
}

export interface ConfiguracaoAparencia {
  tema: 'sistema' | 'claro' | 'escuro';
  fonteTamanho: 'pequeno' | 'medio' | 'grande';
  animacoes: boolean;
  altoContraste: boolean;
  reduzirMovimento: boolean;
  idioma: string;
  fusoHorario: string;
  formatoHora: '24h' | '12h';
  primeiraDiaSemana: 0 | 1 | 6;
}

export interface ConfiguracaoConta {
  nome: string;
  email: string;
  telefone: string;
  bio: string;
  username?: string;
  whatsapp?: string;
  cidade?: string;
  avatar?: string | null;
}

export interface ConfiguracaoSeguranca {
  sessoesAtivas: Array<{
    id: string;
    dispositivo: string;
    navegador: string;
    sistemaOperacional: string;
    ip: string;
    localizacao?: string;
    ultimaAtividade: string;
    atual: boolean;
  }>;
  dispositivosConfiaveis: Array<{
    id: string;
    nome: string;
    tipo: 'mobile' | 'tablet' | 'desktop';
    criadoEm: string;
    ultimoAcesso: string;
  }>;
  alertasLogin: boolean;
  alertasNovosDispositivos: boolean;
  bloquearAposTentativas: number;
  tempoBloqueio: number;
  doisFatoresAtivo: boolean;
  doisFatoresMetodo: 'app' | 'sms' | 'email';
  senhaAtualizadaEm: string;
}

// Aliases para compatibilidade com componentes existentes (plural)
export type ConfiguracoesAparencia = ConfiguracaoAparencia;
export type ConfiguracoesNotificacoes = ConfiguracaoNotificacoes;
export type ConfiguracoesPrivacidade = ConfiguracaoPrivacidade;
export type ConfiguracoesConta = ConfiguracaoConta;
export type ConfiguracoesSeguranca = ConfiguracaoSeguranca;

// Tipos compostos para hooks e services
export interface ConfiguracoesState {
  conta: ConfiguracaoConta | null;
  aparencia: ConfiguracaoAparencia | null;
  notificacoes: ConfiguracaoNotificacoes | null;
  privacidade: ConfiguracaoPrivacidade | null;
  seguranca: ConfiguracaoSeguranca | null;
  carregando: boolean;
  erro: string | null;
  salvando: Record<string, boolean>;
}

export interface ConfiguracoesActions {
  carregarTodas: () => Promise<void>;
  carregarConta: () => Promise<void>;
  carregarAparencia: () => Promise<void>;
  carregarNotificacoes: () => Promise<void>;
  carregarPrivacidade: () => Promise<void>;
  carregarSeguranca: () => Promise<void>;
  atualizarConta: (dados: Partial<ConfiguracaoConta>) => Promise<void>;
  atualizarAparencia: (dados: Partial<ConfiguracaoAparencia>) => Promise<void>;
  atualizarNotificacoes: (dados: Partial<ConfiguracaoNotificacoes>) => Promise<void>;
  atualizarPrivacidade: (dados: Partial<ConfiguracaoPrivacidade>) => Promise<void>;
  atualizarSeguranca: (dados: Partial<ConfiguracaoSeguranca>) => Promise<void>;
  alterarSenha: (senhaAtual: string, novaSenha: string) => Promise<void>;
  ativarDoisFatores: (metodo: 'app' | 'sms' | 'email', codigo: string) => Promise<{ secret?: string; qrCode?: string } | void>;
  desativarDoisFatores: (senha: string) => Promise<void>;
  revogarSessao: (sessaoId: string) => Promise<void>;
  revogarTodasSessoes: () => Promise<void>;
  removerDispositivoConfiavel: (dispositivoId: string) => Promise<void>;
  exportarDados: () => Promise<Blob>;
  excluirConta: (senha: string, confirmacao: string) => Promise<void>;
  limparErro: () => void;
}

export type ConfiguracoesHook = ConfiguracoesState & ConfiguracoesActions;

export interface ConfiguracoesResult<T> {
  sucesso: boolean;
  dados?: T;
  erro?: string;
  codigo?: string;
}

export const ABA_CONFIGURACOES_LABELS: Record<AbaConfiguracoes, string> = {
  perfil: 'Perfil',
  notificacoes: 'Notificações',
  privacidade: 'Privacidade',
  aparencia: 'Aparência',
  conta: 'Conta',
  seguranca: 'Segurança',
};

export const ABA_CONFIGURACOES_ICONES: Record<AbaConfiguracoes, string> = {
  perfil: '👤',
  notificacoes: '🔔',
  privacidade: '🔒',
  aparencia: '🎨',
  conta: '⚙️',
  seguranca: '🛡️',
};

export const TEMA_OPCOES = [
  { valor: 'claro', rotulo: 'Claro', icone: '☀️' },
  { valor: 'escuro', rotulo: 'Escuro', icone: '🌙' },
  { valor: 'sistema', rotulo: 'Sistema', icone: '💻' },
] as const;
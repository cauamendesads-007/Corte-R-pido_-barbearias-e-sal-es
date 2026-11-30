/**
 * Configuracoes - Tela principal de configurações do usuário.
 * Compose todos os sub-componentes do feature configuracoes.
 */

import { useState, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  Container,
  ToastProvider,
  useGlobalToast,
} from '@/componentes';
import type {
  AbaConfiguracoes,
  ConfiguracaoPerfil,
  ConfiguracaoNotificacoes,
  ConfiguracaoPrivacidade,
  ConfiguracaoAparencia,
  ConfiguracaoConta,
  ConfiguracaoSeguranca,
} from '../types';
import { AbaAparencia } from './AbaAparencia';
import { AbaConta } from './AbaConta';
import { AbaNotificacoes } from './AbaNotificacoes';
import { AbaPrivacidade } from './AbaPrivacidade';
import './Configuracoes.css';

import { ABA_CONFIGURACOES_LABELS, ABA_CONFIGURACOES_ICONES } from '../types';

const PERFIL_INICIAL: ConfiguracaoPerfil = {
  nome: '',
  bio: '',
  whatsapp: '',
  cidade: '',
  avatar: null,
};

const NOTIFICACOES_INICIAL: ConfiguracaoNotificacoes = {
  agendamentos: true,
  mensagens: true,
  promocoes: false,
  whatsapp: true,
  pushAtivo: true,
  pushAgendamentos: true,
  pushLembretes: true,
  pushPromocoes: false,
  pushAvaliacoes: true,
  pushMensagens: true,
  pushSistema: true,
  emailAtivo: true,
  emailAgendamentos: true,
  emailLembretes: true,
  emailPromocoes: false,
  emailAvaliacoes: true,
  emailMensagens: true,
  emailRelatorios: false,
  emailSeguranca: true,
  smsAtivo: false,
  smsAgendamentos: true,
  smsLembretes: true,
  smsCodigos: true,
  naoPerturbarInicio: '22:00',
  naoPerturbarFim: '08:00',
  fusoHorarioNotificacoes: 'America/Sao_Paulo',
};

const PRIVACIDADE_INICIAL: ConfiguracaoPrivacidade = {
  perfilPublico: true,
  mostrarAvaliacoes: true,
  historicoVisivel: true,
  visibilidadePerfil: 'publico',
  mostrarOnline: true,
  mostrarUltimoAcesso: true,
  indexarBusca: true,
  mostrarHistorico: true,
  permitirMensagens: 'todos',
  permitirConvites: 'todos',
  compartilharDadosAnalytics: true,
  compartilharDadosMarketing: false,
};

const APARÊNCIA_INICIAL: ConfiguracaoAparencia = {
  tema: 'sistema',
  fonteTamanho: 'medio',
  animacoes: true,
  altoContraste: false,
  reduzirMovimento: false,
  idioma: 'pt-BR',
  fusoHorario: 'America/Sao_Paulo',
  formatoHora: '24h',
  primeiraDiaSemana: 0,
};

const CONTA_INICIAL: ConfiguracaoConta = {
  nome: '',
  email: '',
  telefone: '',
  bio: '',
  username: '',
  senhaAtual: '',
  novaSenha: '',
  confirmarNovaSenha: '',
};

const SEGURANCA_INICIAL: ConfiguracaoSeguranca = {
  doisFatoresAtivo: false,
  doisFatoresMetodo: 'app',
  senhaAtualizadaEm: null,
  sessoesAtivas: [],
  dispositivosConfiaveis: [],
  alertasLogin: true,
  alertasNovosDispositivos: true,
  bloquearAposTentativas: 5,
  tempoBloqueio: 30,
};

const ABAS_ORDEM: AbaConfiguracoes[] = ['perfil', 'notificacoes', 'privacidade', 'aparencia', 'conta'];

function AbasConfiguracoes({ abaAtiva, onMudarAba }: { abaAtiva: AbaConfiguracoes; onMudarAba: (aba: AbaConfiguracoes) => void }) {
  return (
    <nav className="configuracoes__abas" role="tablist" aria-label="Abas de configurações" data-testid="abas-configuracoes">
      {ABAS_ORDEM.map((aba) => (
        <button
          key={aba}
          role="tab"
          aria-selected={abaAtiva === aba}
          aria-controls={`${aba}-painel`}
          id={`tab-${aba}`}
          className={`configuracoes__aba ${abaAtiva === aba ? 'configuracoes__aba--ativa' : ''}`}
          onClick={() => onMudarAba(aba)}
          data-testid={`aba-${aba}`}
        >
          <span className="configuracoes__aba-icone" aria-hidden="true">{ABA_CONFIGURACOES_ICONES[aba]}</span>
          <span className="configuracoes__aba-texto">{ABA_CONFIGURACOES_LABELS[aba]}</span>
        </button>
      ))}
      <div className="configuracoes__aba-indicador" aria-hidden="true" />
    </nav>
  );
}

const Configuracoes = () => {
  const { usuario, atualizarPerfil, alterarSenha, excluirConta } = useAuth();
  const { sucesso, erro: toastErro } = useGlobalToast();

  const [abaAtiva, setAbaAtiva] = useState<AbaConfiguracoes>('perfil');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  // Perfil
  const [perfil, setPerfilState] = useState<ConfiguracaoPerfil>({
    ...PERFIL_INICIAL,
    nome: usuario?.nome || '',
    bio: usuario?.bio || '',
    whatsapp: usuario?.whatsapp || '',
    cidade: usuario?.cidade || '',
    avatar: usuario?.avatar || null,
  });
  const setPerfil = useCallback((valores: Partial<ConfiguracaoPerfil>) => {
    setPerfilState((prev) => ({ ...prev, ...valores }));
  }, []);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  // Notificações
  const [notificacoes, setNotificacoesState] = useState<ConfiguracaoNotificacoes>({
    ...NOTIFICACOES_INICIAL,
    agendamentos: usuario?.lembretesWhatsapp ?? true,
    whatsapp: usuario?.lembretesWhatsapp ?? true,
  });
  const setNotificacoes = useCallback(async (valores: Partial<ConfiguracaoNotificacoes>) => {
    setNotificacoesState((prev) => ({ ...prev, ...valores }));
  }, []);

  // Privacidade
  const [privacidade, setPrivacidadeState] = useState<ConfiguracaoPrivacidade>(PRIVACIDADE_INICIAL);
  const setPrivacidade = useCallback(async (valores: Partial<ConfiguracaoPrivacidade>) => {
    setPrivacidadeState((prev) => ({ ...prev, ...valores }));
  }, []);

  // Aparência
  const [aparencia, setAparenciaState] = useState<ConfiguracaoAparencia>(APARÊNCIA_INICIAL);
  const setAparencia = useCallback(async (valores: Partial<ConfiguracaoAparencia>) => {
    setAparenciaState((prev) => ({ ...prev, ...valores }));
  }, []);

  // Conta
  const [conta, setContaState] = useState<ConfiguracaoConta>({
    ...CONTA_INICIAL,
    nome: usuario?.nome || '',
    email: usuario?.email || '',
    telefone: (usuario as any)?.telefone || '',
    bio: usuario?.bio || '',
    username: (usuario as any)?.username || '',
  });
  const setConta = useCallback(async (valores: Partial<ConfiguracaoConta>) => {
    setContaState((prev) => ({ ...prev, ...valores }));
  }, []);

  // Segurança
  const [seguranca] = useState<ConfiguracaoSeguranca>(SEGURANCA_INICIAL);

  const handleSalvarPerfil = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      await atualizarPerfil({ ...perfil, avatar: avatarPreview || undefined });
      sucesso('Perfil atualizado com sucesso');
    } catch (_) { void _;
      setErro('Erro ao atualizar perfil');
    } finally {
      setCarregando(false);
    }
  }, [atualizarPerfil, perfil, avatarPreview, sucesso]);

  const handleAlterarSenha = useCallback(async () => {
    if (conta.novaSenha !== conta.confirmarNovaSenha) {
      setErro('As senhas não coincidem');
      return;
    }
    if (conta.novaSenha.length < 6) {
      setErro('A nova senha deve ter pelo menos 6 caracteres');
      return;
    }
    setCarregando(true);
    setErro('');
    try {
      await alterarSenha(conta.senhaAtual, conta.novaSenha);
      sucesso('Senha alterada com sucesso');
      setConta(CONTA_INICIAL);
    } catch (_) { void _;
      setErro('Erro ao alterar senha. Verifique a senha atual.');
    } finally {
      setCarregando(false);
    }
  }, [alterarSenha, conta, sucesso, setConta]);

  const handleExcluirConta = useCallback(async () => {
    setCarregando(true);
    try {
      await excluirConta();
      sucesso('Conta excluída');
    } catch (_) { void _;
      toastErro('Erro ao excluir conta');
    } finally {
      setCarregando(false);
    }
  }, [excluirConta, sucesso, toastErro]);

  return (
    <ToastProvider>
      <Container variante="com-cabecalho" data-testid="configuracoes-container">
        <header className="configuracoes__header">
          <h1>Configurações</h1>
        </header>

        <AbasConfiguracoes abaAtiva={abaAtiva} onMudarAba={setAbaAtiva} />

        <main className="configuracoes__conteudo" role="tabpanel" aria-label={`Configurações de ${abaAtiva}`}>
          {/* Perfil */}
          {abaAtiva === 'perfil' && (
            <div className="aba-perfil" data-testid="aba-perfil">
              <div className="aba-perfil__avatar">
                <img src={avatarPreview || perfil.avatar || '/avatar-padrao.svg'} alt="" />
                <button type="button" className="aba-perfil__avatar-btn" onClick={() => setAvatarPreview('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iI2VlZSIvPjwvc3ZnPg==')} data-testid="btn-avatar">Alterar avatar</button>
              </div>
              <div className="aba-perfil__campos">
                <label htmlFor="perfil-nome">Nome completo *</label>
                <input id="perfil-nome" type="text" value={perfil.nome} onChange={(e) => setPerfil({ nome: e.target.value })} disabled={carregando} data-testid="input-perfil-nome" />
                <label htmlFor="perfil-email">E-mail *</label>
                <input id="perfil-email" type="email" value={perfil.email || ''} onChange={(e) => setPerfil({ email: e.target.value })} disabled={carregando} data-testid="input-perfil-email" />
                <label htmlFor="perfil-telefone">Telefone</label>
                <input id="perfil-telefone" type="tel" value={perfil.telefone || ''} onChange={(e) => setPerfil({ telefone: e.target.value })} disabled={carregando} data-testid="input-perfil-telefone" />
                <label htmlFor="perfil-bio">Bio</label>
                <textarea id="perfil-bio" value={perfil.bio || ''} onChange={(e) => setPerfil({ bio: e.target.value })} disabled={carregando} rows={3} data-testid="input-perfil-bio" />
                <label htmlFor="perfil-cidade">Cidade</label>
                <input id="perfil-cidade" type="text" value={perfil.cidade || ''} onChange={(e) => setPerfil({ cidade: e.target.value })} disabled={carregando} data-testid="input-perfil-cidade" />
              </div>
              {erro && <div className="aba-perfil__erro" role="alert" data-testid="erro-perfil">{erro}</div>}
              <button type="button" className="botao botao--primario" onClick={handleSalvarPerfil} disabled={carregando} data-testid="btn-salvar-perfil">
                {carregando ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </div>
          )}

          {/* Notificações */}
          {abaAtiva === 'notificacoes' && (
            <AbaNotificacoes
              notificacoes={notificacoes}
              carregando={carregando}
              aoAtualizar={setNotificacoes}
            />
          )}

          {/* Privacidade */}
          {abaAtiva === 'privacidade' && (
            <AbaPrivacidade
              privacidade={privacidade}
              carregando={carregando}
              aoAtualizar={setPrivacidade}
            />
          )}

          {/* Aparência */}
          {abaAtiva === 'aparencia' && (
            <AbaAparencia
              aparencia={aparencia}
              carregando={carregando}
              aoAtualizar={setAparencia}
            />
          )}

          {/* Conta */}
          {abaAtiva === 'conta' && (
            <AbaConta
              conta={conta}
              seguranca={seguranca}
              carregando={carregando}
              aoAtualizar={setConta}
              aoAlterarSenha={handleAlterarSenha}
              aoAtivar2FA={async () => {}}
              aoDesativar2FA={async () => {}}
              aoExcluirConta={handleExcluirConta}
              aoExportarDados={async () => new Blob()}
            />
          )}
        </main>
      </Container>
    </ToastProvider>
  );
};

export default Configuracoes;
/**
 * Configuracoes - Tela principal de configurações do usuário.
 * Compose todos os sub-componentes do feature configuracoes.
 */

import { useState, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  Container,
  ToastProvider,
} from '@/componentes';
import type {
  AbaConfiguracoes,
  ConfiguracaoConta,
  ConfiguracaoAparencia,
  ConfiguracaoNotificacoes,
  ConfiguracaoPrivacidade,
  ConfiguracaoSeguranca,
} from '../types';
import { NotificacoesConfiguracoes } from './NotificacoesConfiguracoes';
import { PrivacidadeConfiguracoes } from './PrivacidadeConfiguracoes';
import { AparenciaConfiguracoes } from './AparenciaConfiguracoes';
import { ContaConfiguracoes } from './ContaConfiguracoes';
import { SegurancaConfiguracoes } from './SegurancaConfiguracoes';
import './Configuracoes.css';

// Default values for each configuration type
const CONTA_INICIAL: ConfiguracaoConta = {
  nome: '',
  email: '',
  telefone: '',
  bio: '',
  username: '',
  whatsapp: '',
  cidade: '',
  avatar: null,
};

const NOTIFICACOES_INICIAL: ConfiguracaoNotificacoes = {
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
  naoPerturbarInicio: '',
  naoPerturbarFim: '',
  fusoHorarioNotificacoes: 'America/Sao_Paulo',
};

const PRIVACIDADE_INICIAL: ConfiguracaoPrivacidade = {
  visibilidadePerfil: 'publico',
  mostrarOnline: true,
  mostrarUltimoAcesso: true,
  indexarBusca: true,
  mostrarHistorico: true,
  permitirMensagens: 'todos',
  permitirConvites: 'todos',
  mostrarAvaliacoes: true,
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

const SEGURANCA_INICIAL: ConfiguracaoSeguranca = {
  sessoesAtivas: [],
  dispositivosConfiaveis: [],
  alertasLogin: true,
  alertasNovosDispositivos: true,
  bloquearAposTentativas: 5,
  tempoBloqueio: 30,
  doisFatoresAtivo: false,
  doisFatoresMetodo: 'app',
  senhaAtualizadaEm: new Date().toISOString(),
};

const Configuracoes = () => {
  const { usuario, alterarSenha: authAlterarSenha, excluirConta: authExcluirConta } = useAuth();

  // Wrap auth functions to match expected Promise<void> signature
  const alterarSenha = useCallback(async (senhaAtual: string, novaSenha: string) => {
    await authAlterarSenha(senhaAtual, novaSenha);
  }, [authAlterarSenha]);

  const excluirConta = useCallback(async (_senha: string, _confirmacao: string) => {
    await authExcluirConta();
  }, [authExcluirConta]);

  const [abaAtiva, setAbaAtiva] = useState<AbaConfiguracoes>('conta');
  const [carregando] = useState(false);

  // Conta (perfil)
  const [conta, setContaState] = useState<ConfiguracaoConta>({
    ...CONTA_INICIAL,
    nome: usuario?.nome || '',
    email: usuario?.email || '',
    telefone: usuario?.whatsapp || '',
    bio: usuario?.bio || '',
  });
  const setConta = useCallback(async (valores: Partial<ConfiguracaoConta>) => {
    setContaState((prev) => ({ ...prev, ...valores }));
  }, []);

  // Aparência
  const [aparencia, setAparenciaState] = useState<ConfiguracaoAparencia>(APARÊNCIA_INICIAL);
  const setAparencia = useCallback(async (valores: Partial<ConfiguracaoAparencia>) => {
    setAparenciaState((prev) => ({ ...prev, ...valores }));
  }, []);

  // Notificações
  const [notificacoes, setNotificacoesState] = useState<ConfiguracaoNotificacoes>(NOTIFICACOES_INICIAL);
  const setNotificacoes = useCallback(async (valores: Partial<ConfiguracaoNotificacoes>) => {
    setNotificacoesState((prev) => ({ ...prev, ...valores }));
  }, []);

  // Privacidade
  const [privacidade, setPrivacidadeState] = useState<ConfiguracaoPrivacidade>(PRIVACIDADE_INICIAL);
  const setPrivacidade = useCallback(async (valores: Partial<ConfiguracaoPrivacidade>) => {
    setPrivacidadeState((prev) => ({ ...prev, ...valores }));
  }, []);

  // Segurança
  const [seguranca, setSegurancaState] = useState<ConfiguracaoSeguranca>(SEGURANCA_INICIAL);
  const setSeguranca = useCallback(async (valores: Partial<ConfiguracaoSeguranca>) => {
    setSegurancaState((prev) => ({ ...prev, ...valores }));
  }, []);

  return (
    <ToastProvider>
      <Container variante="com-cabecalho" data-testid="configuracoes-container">
        <header className="configuracoes__header">
          <h1>Configurações</h1>
        </header>

        <nav className="configuracoes__abas" role="tablist" aria-label="Abas de configurações">
          {(['conta', 'aparencia', 'notificacoes', 'privacidade', 'seguranca'] as AbaConfiguracoes[]).map((aba) => (
            <button
              key={aba}
              role="tab"
              aria-selected={abaAtiva === aba}
              aria-controls={`panel-${aba}`}
              id={`tab-${aba}`}
              className={`configuracoes__aba ${abaAtiva === aba ? 'ativa' : ''}`}
              onClick={() => setAbaAtiva(aba)}
              data-testid={`aba-${aba}`}
            >
              {aba.charAt(0).toUpperCase() + aba.slice(1)}
            </button>
          ))}
        </nav>

        <main className="configuracoes__conteudo" role="tabpanel" aria-label={`Configurações de ${abaAtiva}`}>
          {/* Conta / Perfil */}
          {abaAtiva === 'conta' && (
            <ContaConfiguracoes
              conta={conta}
              seguranca={seguranca}
              carregando={carregando}
              aoAtualizar={setConta}
              aoAlterarSenha={alterarSenha}
              aoAtivar2FA={async () => {}}
              aoDesativar2FA={async () => {}}
              aoExcluirConta={excluirConta}
              aoExportarDados={async () => new Blob([])}
            />
          )}

          {/* Aparência */}
          {abaAtiva === 'aparencia' && (
            <AparenciaConfiguracoes
              aparencia={aparencia}
              carregando={carregando}
              aoAtualizar={setAparencia}
            />
          )}

          {/* Notificações */}
          {abaAtiva === 'notificacoes' && (
            <NotificacoesConfiguracoes
              notificacoes={notificacoes}
              carregando={carregando}
              aoAtualizar={setNotificacoes}
            />
          )}

          {/* Privacidade */}
          {abaAtiva === 'privacidade' && (
            <PrivacidadeConfiguracoes
              privacidade={privacidade}
              carregando={carregando}
              aoAtualizar={setPrivacidade}
            />
          )}

          {/* Segurança */}
          {abaAtiva === 'seguranca' && (
            <SegurancaConfiguracoes
              seguranca={seguranca}
              carregando={carregando}
              aoAtualizar={setSeguranca}
              aoRevogarSessao={async () => {}}
              aoRevogarTodasSessoes={async () => {}}
              aoRemoverDispositivo={async () => {}}
              aoAlterarSenha={alterarSenha}
              aoAtivar2FA={async () => {}}
              aoDesativar2FA={async () => {}}
            />
          )}
        </main>
      </Container>
    </ToastProvider>
  );
};

export default Configuracoes;
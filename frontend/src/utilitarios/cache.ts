/**
 * Utilitários de Cache - Gerenciamento de localStorage/sessionStorage
 * para autenticação e dados globais da aplicação.
 */

const CHAVE_USUARIO = 'corte-rapido-usuario';
const CHAVE_TOKEN = 'corte-rapido-token';
const CHAVE_CONFIGURACOES = 'corte-rapido-config';
const CHAVE_CACHE_FEED = 'corte-rapido-feed-cache';
const CHAVE_CACHE_ESTABELECIMENTOS = 'corte-rapido-estab-cache';

/**
 * Remove dados de autenticação do localStorage
 */
export function limparCacheAutenticacao(): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(CHAVE_USUARIO);
    localStorage.removeItem(CHAVE_TOKEN);
  } catch {
    // Silencioso - localStorage pode não estar disponível
  }
}

/**
 * Remove todos os caches da aplicação
 */
export function limparCacheGlobal(): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.removeItem(CHAVE_USUARIO);
    localStorage.removeItem(CHAVE_TOKEN);
    localStorage.removeItem(CHAVE_CONFIGURACOES);
    localStorage.removeItem(CHAVE_CACHE_FEED);
    localStorage.removeItem(CHAVE_CACHE_ESTABELECIMENTOS);
  } catch {
    // Silencioso
  }
}

/**
 * Salva usuário e token no localStorage
 */
export function salvarAutenticacao(usuario: unknown, token: string): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
    localStorage.setItem(CHAVE_TOKEN, token);
  } catch {
    // Silencioso
  }
}

/**
 * Obtém usuário do localStorage
 */
export function obterUsuarioCache<T = unknown>(): T | null {
  if (typeof window === 'undefined') return null;

  try {
    const dados = localStorage.getItem(CHAVE_USUARIO);
    return dados ? JSON.parse(dados) : null;
  } catch {
    return null;
  }
}

/**
 * Obtém token do localStorage
 */
export function obterTokenCache(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    return localStorage.getItem(CHAVE_TOKEN);
  } catch {
    return null;
  }
}

/**
 * Verifica se há autenticação válida no cache
 */
export function temAutenticacaoCache(): boolean {
  return !!obterUsuarioCache() && !!obterTokenCache();
}

/**
 * Salva configurações da aplicação
 */
export function salvarConfiguracoes(config: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(CHAVE_CONFIGURACOES, JSON.stringify(config));
  } catch {
    // Silencioso
  }
}

/**
 * Obtém configurações salvas
 */
export function obterConfiguracoes<T = Record<string, unknown>>(): T | null {
  if (typeof window === 'undefined') return null;

  try {
    const dados = localStorage.getItem(CHAVE_CONFIGURACOES);
    return dados ? JSON.parse(dados) : null;
  } catch {
    return null;
  }
}

/**
 * Cache genérico com TTL (Time To Live)
 */
export function salvarCache<T>(chave: string, dados: T, ttlMinutos = 60): void {
  if (typeof window === 'undefined') return;

  try {
    const item = {
      dados,
      expiraEm: Date.now() + ttlMinutos * 60 * 1000,
    };
    localStorage.setItem(chave, JSON.stringify(item));
  } catch {
    // Silencioso
  }
}

export function obterCache<T>(chave: string): T | null {
  if (typeof window === 'undefined') return null;

  try {
    const item = localStorage.getItem(chave);
    if (!item) return null;

    const { dados, expiraEm } = JSON.parse(item);
    if (Date.now() > expiraEm) {
      localStorage.removeItem(chave);
      return null;
    }
    return dados as T;
  } catch {
    return null;
  }
}

/**
 * Cache específico para feed
 */
export const cacheFeed = {
  salvar: (dados: unknown, ttlMinutos = 5) => salvarCache(CHAVE_CACHE_FEED, dados, ttlMinutos),
  obter: <T = unknown>() => obterCache<T>(CHAVE_CACHE_FEED),
  limpar: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(CHAVE_CACHE_FEED);
    }
  },
};

/**
 * Cache específico para estabelecimentos
 */
export const cacheEstabelecimentos = {
  salvar: (dados: unknown, ttlMinutos = 10) => salvarCache(CHAVE_CACHE_ESTABELECIMENTOS, dados, ttlMinutos),
  obter: <T = unknown>() => obterCache<T>(CHAVE_CACHE_ESTABELECIMENTOS),
  limpar: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(CHAVE_CACHE_ESTABELECIMENTOS);
    }
  },
};
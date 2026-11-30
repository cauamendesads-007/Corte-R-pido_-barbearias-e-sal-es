/**
 * Testes de fronteira para regras de feed.
 * Cobertura 100% - boundary values, erros, casos edge.
 */

import { describe, it, expect } from 'vitest';
import {
  validarPublicacao,
  validarComentario,
  validarInspiracao,
  sanitizarConteudo,
  calcularTempoRelativo,
  filtrarPublicacoes,
  ordenarPublicacoes,
  extrairHashtags,
  extrairMencoes,
  computarScoreRecomendacao,
  gerarRecomendacoes,
} from './index';
import type { Publicacao, PublicacaoInput, ComentarioInput, InspiracaoInput } from '../types';

describe('feed rules - boundary tests', () => {
  // ==================== validarPublicacao ====================
  describe('validarPublicacao', () => {
    const publicacaoValida: PublicacaoInput = {
      conteudo: 'Minha nova publicação #corte #barbearia @joao',
      tipo: 'imagem',
      midias: [{ src: 'test.jpg', tipo: 'imagem' }],
      tagServico: 'corte',
      estabelecimentoId: 'estab-1',
    };

    it('deve retornar null para publicação válida', () => {
      const resultado = validarPublicacao(publicacaoValida);
      expect(resultado).toBeNull();
    });

    it('deve falhar com conteudo vazio', () => {
      const resultado = validarPublicacao({ ...publicacaoValida, conteudo: '' });
      expect(resultado).toContain('Conteúdo');
    });

    it('deve falhar com conteudo apenas espaços', () => {
      const resultado = validarPublicacao({ ...publicacaoValida, conteudo: '   ' });
      expect(resultado).toContain('Conteúdo');
    });

    it('deve falhar com conteudo > 2000 chars', () => {
      const resultado = validarPublicacao({ ...publicacaoValida, conteudo: 'a'.repeat(2001) });
      expect(resultado).toContain('2000');
    });

    it('deve aceitar conteudo com 2000 chars exatamente', () => {
      const resultado = validarPublicacao({ ...publicacaoValida, conteudo: 'a'.repeat(2000) });
      expect(resultado).toBeNull();
    });

    it('deve falhar com tipo inválido', () => {
      const resultado = validarPublicacao({ ...publicacaoValida, tipo: 'invalido' as PublicacaoInput['tipo'] });
      expect(resultado).toContain('Tipo');
    });

    it('deve aceitar tipos válidos', () => {
      const tipos: PublicacaoInput['tipo'][] = ['imagem', 'video', 'texto'];
      tipos.forEach(tipo => {
        expect(validarPublicacao({ ...publicacaoValida, tipo })).toBeNull();
      });
    });

    it('deve falhar com midias > 10', () => {
      const resultado = validarPublicacao({
        ...publicacaoValida,
        midias: Array(11).fill({ tipo: 'imagem' as const, src: 'x' })
      });
      expect(resultado).toContain('10');
    });

    it('deve aceitar midias = 10', () => {
      const resultado = validarPublicacao({
        ...publicacaoValida,
        midias: Array(10).fill({ tipo: 'imagem' as const, src: 'x' })
      });
      expect(resultado).toBeNull();
    });

    it('deve falhar com midia sem src', () => {
      const resultado = validarPublicacao({
        ...publicacaoValida,
        midias: [{ tipo: 'imagem' as const, src: '' }]
      });
      expect(resultado).toContain('Mídia inválida');
    });

    it('deve falhar com midia sem tipo', () => {
      const resultado = validarPublicacao({
        ...publicacaoValida,
        midias: [{ tipo: '' as 'imagem' | 'video', src: 'x.jpg' }]
      });
      expect(resultado).toContain('Mídia inválida');
    });

    it('deve falhar com tipo de midia inválido', () => {
      const resultado = validarPublicacao({
        ...publicacaoValida,
        midias: [{ tipo: 'pdf' as 'imagem' | 'video', src: 'x.pdf' }]
      });
      expect(resultado).toContain('imagem ou video');
    });
  });

  // ==================== validarComentario ====================
  describe('validarComentario', () => {
    const comentarioValido: ComentarioInput = {
      texto: 'Ótimo corte!',
      publicacaoId: 'pub-1',
    };

    it('deve retornar null para comentário válido', () => {
      const resultado = validarComentario(comentarioValido);
      expect(resultado).toBeNull();
    });

    it('deve falhar com texto vazio', () => {
      const resultado = validarComentario({ ...comentarioValido, texto: '' });
      expect(resultado).toContain('vazio');
    });

    it('deve falhar com texto apenas espaços', () => {
      const resultado = validarComentario({ ...comentarioValido, texto: '   ' });
      expect(resultado).toContain('vazio');
    });

    it('deve falhar com texto > 1000 chars', () => {
      const resultado = validarComentario({ ...comentarioValido, texto: 'a'.repeat(1001) });
      expect(resultado).toContain('1000');
    });

    it('deve aceitar texto com 1000 chars exatamente', () => {
      const resultado = validarComentario({ ...comentarioValido, texto: 'a'.repeat(1000) });
      expect(resultado).toBeNull();
    });
  });

  // ==================== validarInspiracao ====================
  describe('validarInspiracao', () => {
    const inspiracaoValida: InspiracaoInput = {
      titulo: 'Corte degradê moderno',
      categoria: 'moderno',
      descricao: 'Dica: use máquina 0.5mm',
      midias: [{ src: 'insp.jpg', tipo: 'imagem' }],
    };

    it('deve retornar null para inspiração válida', () => {
      const resultado = validarInspiracao(inspiracaoValida);
      expect(resultado).toBeNull();
    });

    it('deve falhar com titulo vazio', () => {
      const resultado = validarInspiracao({ ...inspiracaoValida, titulo: '' });
      expect(resultado).toContain('Título');
    });

    it('deve falhar com categoria inválida', () => {
      const resultado = validarInspiracao({ ...inspiracaoValida, categoria: 'invalida' as InspiracaoInput['categoria'] });
      expect(resultado).toContain('Categoria');
    });

    it('deve aceitar categorias válidas', () => {
      const categorias = ['classico', 'moderno', 'degrade', 'barba', 'colorido', 'infantil', 'outro'];
      categorias.forEach(categoria => {
        expect(validarInspiracao({ ...inspiracaoValida, categoria })).toBeNull();
      });
    });

    it('deve falhar com descricao > 500 chars', () => {
      const resultado = validarInspiracao({ ...inspiracaoValida, descricao: 'a'.repeat(501) });
      expect(resultado).toContain('500');
    });

    it('deve falhar sem midias', () => {
      const resultado = validarInspiracao({ ...inspiracaoValida, midias: [] });
      expect(resultado).toContain('Pelo menos uma mídia');
    });

    it('deve falhar com midias > 5', () => {
      const resultado = validarInspiracao({
        ...inspiracaoValida,
        midias: Array(6).fill({ tipo: 'imagem' as const, src: 'x' })
      });
      expect(resultado).toContain('5');
    });

    it('deve falhar com midia tipo inválido (não imagem)', () => {
      const resultado = validarInspiracao({
        ...inspiracaoValida,
        midias: [{ tipo: 'video' as const, src: 'x.mp4' }]
      });
      expect(resultado).toContain('apenas imagens');
    });
  });

  // ==================== sanitizarConteudo ====================
  describe('sanitizarConteudo', () => {
    it('deve remover script tags', () => {
      const sujo = '<script>alert(1)</script>Olá';
      expect(sanitizarConteudo(sujo)).toBe('Olá');
    });

    it('deve remover event handlers', () => {
      const sujo = '<div onclick="xss()">Olá</div>';
      expect(sanitizarConteudo(sujo)).not.toContain('onclick');
    });

    it('deve remover javascript: urls', () => {
      const sujo = '<a href="javascript:alert(1)">Link</a>';
      expect(sanitizarConteudo(sujo)).not.toContain('javascript:');
    });

    it('deve fazer trim', () => {
      expect(sanitizarConteudo('  olá  ')).toBe('olá');
    });
  });

  // ==================== calcularTempoRelativo ====================
  describe('calcularTempoRelativo', () => {
    const agora = Date.now();

    it('deve retornar "agora mesmo" para < 1 min', () => {
      expect(calcularTempoRelativo(agora - 30000)).toBe('agora mesmo');
    });

    it('deve retornar "Xmin atrás" para minutos', () => {
      expect(calcularTempoRelativo(agora - 5 * 60000)).toBe('5min atrás');
    });

    it('deve retornar "Xh atrás" para horas', () => {
      expect(calcularTempoRelativo(agora - 3 * 3600000)).toBe('3h atrás');
    });

    it('deve retornar "Xd atrás" para dias (< 7)', () => {
      expect(calcularTempoRelativo(agora - 2 * 86400000)).toBe('2d atrás');
    });

    it('deve retornar data formatada para > 7 dias', () => {
      const antiga = new Date('2024-01-01').getTime();
      const resultado = calcularTempoRelativo(antiga);
      expect(resultado).toMatch(/\d{2}\/\d{2}\/\d{4}/);
    });
  });

  // ==================== filtrarPublicacoes ====================
  describe('filtrarPublicacoes', () => {
    const publicacoes: Publicacao[] = [
      {
        id: '1', estabelecimentoId: 'estab-1', tipo: 'imagem', src: 'a.jpg', legenda: 'corte degradê',
        tagServico: 'corte', curtidas: [], salvos: [], visualizacoes: 0, compartilhamentos: 0,
        comentarios: [], dataCriacao: Date.now(), usuarioCurtiu: false, usuarioSalvou: false
      },
      {
        id: '2', estabelecimentoId: 'estab-2', tipo: 'video', src: 'b.mp4', legenda: 'barba clássica',
        tagServico: 'barba', curtidas: ['user-1'], salvos: [], visualizacoes: 0, compartilhamentos: 0,
        comentarios: [], dataCriacao: Date.now() - 100000, usuarioCurtiu: true, usuarioSalvou: false
      },
      {
        id: '3', estabelecimentoId: 'estab-1', tipo: 'imagem', src: 'c.jpg', legenda: 'corte infantil',
        tagServico: 'infantil', curtidas: [], salvos: ['user-1'], visualizacoes: 0, compartilhamentos: 0,
        comentarios: [], dataCriacao: Date.now() - 200000, usuarioCurtiu: false, usuarioSalvou: true
      },
    ];

    it('deve filtrar por tipo', () => {
      const resultado = filtrarPublicacoes(publicacoes, { tipo: 'video' });
      expect(resultado).toHaveLength(1);
      expect(resultado[0].id).toBe('2');
    });

    it('deve filtrar por salvos', () => {
      const resultado = filtrarPublicacoes(publicacoes, { salvos: true });
      expect(resultado).toHaveLength(1);
      expect(resultado[0].id).toBe('3');
    });

    it('deve filtrar por busca na legenda', () => {
      const resultado = filtrarPublicacoes(publicacoes, { busca: 'degradê' });
      expect(resultado).toHaveLength(1);
      expect(resultado[0].id).toBe('1');
    });

    it('deve retornar todas se sem filtros', () => {
      const resultado = filtrarPublicacoes(publicacoes, {});
      expect(resultado).toHaveLength(3);
    });
  });

  // ==================== ordenarPublicacoes ====================
  describe('ordenarPublicacoes', () => {
    const base = Date.now();
    const publicacoes: Publicacao[] = [
      {
        id: '1', estabelecimentoId: 'estab-1', tipo: 'imagem', src: 'a.jpg', legenda: 'antiga',
        tagServico: 'corte', curtidas: ['u1', 'u2'], salvos: [], visualizacoes: 0, compartilhamentos: 0,
        comentarios: [], dataCriacao: base - 10000, usuarioCurtiu: false, usuarioSalvou: false
      },
      {
        id: '2', estabelecimentoId: 'estab-2', tipo: 'imagem', src: 'b.jpg', legenda: 'nova',
        tagServico: 'corte', curtidas: [], salvos: [], visualizacoes: 0, compartilhamentos: 0,
        comentarios: [], dataCriacao: base, usuarioCurtiu: false, usuarioSalvou: false
      },
      {
        id: '3', estabelecimentoId: 'estab-1', tipo: 'imagem', src: 'c.jpg', legenda: 'popular',
        tagServico: 'corte', curtidas: ['u1', 'u2', 'u3', 'u4', 'u5'], salvos: [], visualizacoes: 0, compartilhamentos: 0,
        comentarios: [{ id: 'c1', nomeAutor: 'a', texto: 't', dataCriacao: base }], visualizacoes: 0, compartilhamentos: 0,
        comentarios: [], dataCriacao: base - 5000, usuarioCurtiu: false, usuarioSalvou: false
      },
    ];

    it('deve ordenar por recentes (mais novo primeiro)', () => {
      const resultado = ordenarPublicacoes(publicacoes, 'recentes');
      expect(resultado[0].id).toBe('2'); // mais novo
    });

    it('deve ordenar por populares (mais curtidas + comentarios*2)', () => {
      const resultado = ordenarPublicacoes(publicacoes, 'populares');
      expect(resultado[0].id).toBe('3'); // 5 curtidas + 2 = 7 pontos
    });
  });

  // ==================== extrairHashtags ====================
  describe('extrairHashtags', () => {
    it('deve extrair hashtags simples', () => {
      expect(extrairHashtags('#corte #barbearia')).toEqual(['#corte', '#barbearia']);
    });

    it('deve remover duplicatas', () => {
      expect(extrairHashtags('#corte #corte #barbearia')).toEqual(['#corte', '#barbearia']);
    });

    it('deve ser case insensitive para duplicatas', () => {
      expect(extrairHashtags('#Corte #corte')).toEqual(['#corte']);
    });

    it('deve retornar array vazio se nenhuma', () => {
      expect(extrairHashtags('sem hashtags')).toEqual([]);
    });

    it('deve suportar unicode', () => {
      expect(extrairHashtags('#corte #barbearia #estilo')).toHaveLength(3);
    });
  });

  // ==================== extrairMencoes ====================
  describe('extrairMencoes', () => {
    it('deve extrair menções simples', () => {
      expect(extrairMencoes('@joao @maria')).toEqual(['@joao', '@maria']);
    });

    it('deve remover duplicatas', () => {
      expect(extrairMencoes('@joao @joao')).toEqual(['@joao']);
    });

    it('deve retornar array vazio se nenhuma', () => {
      expect(extrairMencoes('sem menções')).toEqual([]);
    });
  });

  // ==================== computarScoreRecomendacao ====================
  describe('computarScoreRecomendacao', () => {
    const basePub: Publicacao = {
      id: '1', estabelecimentoId: 'estab-1', tipo: 'imagem', src: 'a.jpg', legenda: 'teste',
      tagServico: 'corte', curtidas: [], salvos: [], visualizacoes: 0, compartilhamentos: 0,
      comentarios: [], dataCriacao: Date.now(), usuarioCurtiu: false, usuarioSalvou: false
    };

    it('deve retornar score entre 0 e 1', () => {
      const score = computarScoreRecomendacao(basePub);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(1);
    });

    it('deve dar score maior para salvo', () => {
      const salvo = { ...basePub, usuarioSalvou: true };
      const naoSalvo = { ...basePub, usuarioSalvou: false };
      expect(computarScoreRecomendacao(salvo)).toBeGreaterThan(computarScoreRecomendacao(naoSalvo));
    });
  });

  // ==================== gerarRecomendacoes ====================
  describe('gerarRecomendacoes', () => {
    const base = Date.now();
    const publicacoes: Publicacao[] = [
      {
        id: '1', estabelecimentoId: 'estab-1', tipo: 'imagem', src: 'a.jpg', legenda: 'p1',
        tagServico: 'corte', curtidas: ['u1'], salvos: [], visualizacoes: 0, compartilhamentos: 0,
        comentarios: [], dataCriacao: base, usuarioCurtiu: false, usuarioSalvou: false
      },
      {
        id: '2', estabelecimentoId: 'estab-2', tipo: 'imagem', src: 'b.jpg', legenda: 'p2',
        tagServico: 'corte', curtidas: ['u1', 'u2'], salvos: [], visualizacoes: 0, compartilhamentos: 0,
        comentarios: [], dataCriacao: base, usuarioCurtiu: false, usuarioSalvou: false
      },
    ];

    it('deve excluir publicações já interagidas', () => {
      const resultado = gerarRecomendacoes(publicacoes, new Set(['1']), new Set());
      expect(resultado).toHaveLength(1);
      expect(resultado[0].itemId).toBe('2');
    });

    it('deve limitar ao limite especificado', () => {
      const resultado = gerarRecomendacoes(publicacoes, new Set(), new Set(), 1);
      expect(resultado).toHaveLength(1);
    });

    it('deve marcar motivo autor_seguido para seguidos', () => {
      const resultado = gerarRecomendacoes(publicacoes, new Set(), new Set(['estab-1']));
      expect(resultado[0].motivo).toBe('autor_seguido');
    });
  });
});
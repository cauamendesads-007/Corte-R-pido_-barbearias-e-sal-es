# Roteiro de Apresentação — Projeto Banco de Dados A3 "Corte Rápido"

**Duração total:** ~12 minutos  
**Equipe:** 6 pessoas × ~2 minutos cada  
**Formato:** Apresentação oral com slides (apresentacao_a3.html / PDF)  
**Público:** Banca avaliadora / Stakeholders  

---

## 📋 Distribuição dos Slides por Integrante

| Integrante | Slides | Tempo | Foco Principal |
|------------|--------|-------|----------------|
| **Pessoa 1** | 1–2 | 2 min | Capa + Problema/Contexto |
| **Pessoa 2** | 3–4 | 2 min | Arquitetura + MER |
| **Pessoa 3** | 5–6 | 2 min | Modelo Físico (DDL) + LGPD/AES-256-GCM |
| **Pessoa 4** | 7–8 | 2 min | Triggers/Regras + Procedures/Functions |
| **Pessoa 5** | 9–10 | 2 min | DML (Dados Realistas) + DQL (Queries Estratégicas) |
| **Pessoa 6** | 11–12 | 2 min | Backend TDD/Quality Gates + Entrega/Próximos Passos |

---

## 🎤 Roteiro Detalhado por Pessoa

---

### 👤 PESSOA 1 — Slides 1–2: Capa e Contexto (2 min)

#### Slide 1 — Capa (30 seg)
> **"Boa tarde. Somos a equipe Corte Rápido. Este é nosso Projeto de Banco de Dados A3: um sistema completo de agendamento para barbearias, construído do zero em MySQL 8.0, com conformidade LGPD via criptografia AES-256-GCM, arquitetura multi-tenancy e qualidade garantida por TDD."**
>
> - Aponte os números: **14 tabelas, 108 registros de teste, 5 triggers, 4 procedures/functions, 36 testes passando**
> - Destaque: "Zero Supabase, zero dados dummy — tudo sincronizado com banco real"

#### Slide 2 — Problema e Contexto (1 min 30 seg)
> **"Por que barbearias precisam disso? Quatro dores reais:"**
>
> 1. **Agendamentos manuais** → cadernos, WhatsApp bagunçado, conflitos de horário, no-shows
> 2. **Gestão financeira falha** → sem rastrear PIX/cartão/dinheiro, sem fidelidade, sem MRR
> 3. **LGPD violada** → CPF e Chaves PIX expostos em planilhas — risco de multa (Art. 52 LGPD)
> 4. **Decisões no escuro** → sem dashboards de faturamento, horários de pico, NPS
>
> **"Nossa solução: banco relacional robusto + criptografia em aplicação + backend TDD + APIs prontas para frontend."**

---

### 👤 PESSOA 2 — Slides 3–4: Arquitetura e MER (2 min)

#### Slide 3 — Arquitetura do Sistema (1 min)
> **"Clean Architecture em 4 camadas, isolamento total por `estabelecimento_id` (multi-tenancy):"**
>
> - **Presentation:** Controllers + Validators (Zod) + Middlewares (Auth JWT, RateLimit, Helmet, CORS)
> - **Application:** Services (regras de negócio) + DTOs + Events
> - **Domain:** 10 Entidades centrais (Usuario, Estabelecimento, Profissional, Servico, Agendamento, ItemAgendamento, Avaliacao, Assinatura, Pagamento, PublicacaoFeed, Notificacao)
> - **Data:** Repository Pattern com `mysql2/promise`, named placeholders, tipagem `QueryParams`
> - **Infrastructure:** MySQL 8.0 + JWT RS256 + Bcrypt(cost=12) + **AES-256-GCM (LGPD)** + Vitest TDD

#### Slide 4 — Modelo Entidade-Relacionamento (1 min)
> **"14 entidades em 3FN, UUIDs (CHAR(36)), FKs com CASCADE/RESTRICT:"**
>
> - **Centro:** `estabelecimentos` (tenant) — conecta tudo via `estabelecimento_id`
> - **Autenticação:** `usuarios` (4 tipos: cliente, profissional, estabelecimento, admin) — **CPF criptografado**
> - **Operação:** `profissionais` (vínculo opcional com `usuario_id`), `servicos` (preço/duração no catálogo)
> - **Core:** `agendamentos` (anti-overbooking via trigger) + `item_agendamento` (**preços congelados para auditoria fiscal**)
> - **Valor:** `avaliacoes` (1:1 com agendamento via UK, trigger atualiza média), `assinaturas`/`planos` (MRR SaaS), `pagamentos` (polimórfico: agendamento OU assinatura)
> - **Apoio:** `horarios_funcionamento`, `bloqueios_agenda`, `publicacoes_feed`, `notificacoes`

---

### 👤 PESSOA 3 — Slides 5–6: Modelo Físico e LGPD (2 min)

#### Slide 5 — DDL Principal (1 min)
> **"MySQL 8.0+ com recursos modernos:"**
>
> - **UUIDs** gerados nativamente: `DEFAULT (UUID())`
> - **ENUMs** para domínios fechados (status, tipos, modos PIX)
> - **CHECK constraints:** `estrelas BETWEEN 1 AND 5`, `dia_semana BETWEEN 0 AND 6`
> - **JSON** para `horario_funcionamento` e `especialidades` (flexível, indexável)
> - **Comentários LGPD** direto no DDL: `COMMENT 'LGPD: AES-256-GCM encrypted'`
> - **Índices estratégicos:** compostos para queries críticas (ex: `profissional_id, data_hora_inicio`)

#### Slide 6 — Segurança e LGPD: AES-256-GCM (1 min)
> **"Conformidade Art. 12, 46, 48 LGPD — Criptografia em camada de aplicação (não no banco):"**
>
| Campo | Tabela | Original | Armazenado | Base Legal |
|-------|--------|----------|------------|------------|
| CPF | usuarios | VARCHAR(14) | VARCHAR(255) encrypted | Art. 12, 46, 48 |
| Chave PIX | estabelecimentos | VARCHAR(77) | VARCHAR(255) encrypted | Art. 12, 46, 48 |

> **Implementação técnica:**
> - **AES-256-GCM** — Authenticated Encryption (confidencialidade + integridade)
> - **IV único (12 bytes)** por operação — semantic security
> - **AuthTag (16 bytes)** — tamper detection (qualquer alteração lança erro no decrypt)
> - **scrypt** (N=16384, r=8, p=1) — derivação de chave do `ENCRYPTION_KEY` (env)
> - **Formato:** `base64(iv):base64(authTag):base64(encrypted)`
> - **Migração gradual:** `decrypt` captura erro e retorna original (dados legados)

> **22 testes TDD validando:** IV único, tamper detection (ciphertext/authTag/IV/chave errada), round-trip CPF/PIX/especiais/emojis, string vazia — **100% cobertura**

---

### 👤 PESSOA 4 — Slides 7–8: Triggers e Procedures (2 min)

#### Slide 7 — Triggers: Regras de Negócio no Banco (1 min)
> **"5 Triggers garantindo integridade mesmo via API direta:"**
>
> 1. **Anti-Overbooking INSERT** — impede criar agendamento conflitante (`inicio1 < fim2 E fim1 > inicio2`)
> 2. **Anti-Overbooking UPDATE** — impede mover/editar para horário ocupado
> 3. **Avaliação AFTER INSERT** — recalcula `estabelecimentos.avaliacao` (média arredondada)
> 4. **Avaliação AFTER UPDATE** — mesmo recálculo
> 5. **Avaliação AFTER DELETE** — recalcula ou zera se sem avaliações
>
> **Outras constraints:** CHECK (estrelas 1-5), CHECK (dia_semana 0-6), UNIQUE (agendamento_id em avaliacoes = 1:1), ON DELETE RESTRICT em servicos, Soft Delete (`ativo BOOLEAN`) em todas entidades

#### Slide 8 — Procedures & Functions (1 min)
> **"4 rotinas armazenadas prontas para backend/dashboard:"**
>
> - **`sp_slots_livres(profissional_id, data, duracao, hora_ini, hora_fim)`** — CTE recursiva gera slots 30min, cruza com agendamentos + bloqueios + horário funcionamento → retorna status: livre/ocupado/bloqueado. **Base do Kanban/Calendário**
> - **`sp_faturamento_mensal(estabelecimento_id, meses)`** — Agrega pagamentos confirmados por mês → total transações, faturamento, ticket médio. **Dashboard financeiro**
> - **`sp_atualizar_avaliacao_estabelecimento(estabelecimento_id)`** — Recalcula média sob demanda (jobs conciliação)
> - **`fn_verificar_disponibilidade(profissional_id, inicio, fim)`** — Function determinística, retorna 1/0. **Validação instantânea frontend**

---

### 👤 PESSOA 5 — Slides 9–10: DML e DQL (2 min)

#### Slide 9 — Dados de Teste: 108 Registros Realistas (1 min)
> **"Zero 'teste/dummy' — 3 estabelecimentos reais de BH com fluxo completo:"**
>
> - **Barbearia do Carlos (Centro)** — Tradicional, PIX obrigatório, fidelidade 10%, avaliação 4.8
> - **Cortes & Barba BH (Savassi)** — Moderno, PIX opcional, fidelidade 5%, avaliação 4.5
> - **Barber Shop Barreiro** — Econômico, PIX desativado, avaliação 4.2
>
> **Cenários cobertos:** 9 usuários (1 admin, 3 donos, 2 profissionais c/ login, 3 clientes), 7 profissionais, 14 serviços, 15 agendamentos (5 passados concluídos + 10 futuros), 16 itens com **preços congelados**, 6 avaliações 1-5 c/ comentários, 3 planos SaaS, 3 assinaturas (2 ativas, 1 vencida), 8 pagamentos (PIX, cartão, dinheiro), feed, notificações

#### Slide 10 — 8 Consultas Estratégicas (DQL) (1 min)
> **"Queries de negócio com índices dedicados:"**
>
> 1. **Faturamento mensal (6m)** → Dashboard financeiro
> 2. **Agenda do dia por profissional** → Kanban/Calendário (slots + status + cliente + serviços)
> 3. **Ranking serviços mais vendidos (30d)** → Gestão de cardápio
> 4. **Top 10 clientes fiéis** → Frequência + Valor + Recência → Programa VIP
> 5. **Horários de pico (por hora)** → Otimização de equipe
> 6. **Planos ativos vs vencidos + MRR** → Saúde SaaS
> 7. **Avaliações detalhadas por estabelecimento** → Reputação + NPS
> 8. **Auditoria preços congelados** → `item_agendamento.preco_unitario` vs `servicos.preco` atual → Compliance fiscal

> **8 índices de apoio criados** (ex: `idx_pagamentos_estab_data_status`, `idx_agendamentos_profissional_data`)

---

### 👤 PESSOA 6 — Slides 11–12: Backend TDD e Entrega (2 min)

#### Slide 11 — Backend Completo: TDD, Clean Code, Quality Gates (1 min)
> **"Node.js + TypeScript + Vitest — Todos quality gates passando:"**
>
> - **Validators (Zod):** 8 schemas (cadastro, login, estabelecimento, agendamento, serviço, avaliação, assinatura, profissional)
> - **Repositories (8):** mysql2/promise + named placeholders + tipagem `QueryParams` + **crypto LGPD** (CPF em usuario, PIX em estabelecimento)
> - **Services (9):** auth, estabelecimento, agendamento, avaliação, assinatura, pagamento, profissional, serviço, upload
> - **Controllers:** Thin layer — valida → service → response padronizado
> - **Middlewares:** JWT auth, rateLimit, helmet, cors, errorHandler, validation
>
> **Quality Gates ✅:**
> - TypeScript: 0 erros | ESLint: 0 warnings | Build: Sucesso
> - Testes: 36/36 passing | Cobertura crypto.ts: 100%
> - TDD: Ciclo Red-Green-Refactor em todos os módulos

#### Slide 12 — Entrega A3 e Próximos Passos (1 min)
> **"Artefatos 100% sincronizados com banco real `corte_rapido_a3`:"**
>
> ✅ `modelo_fisico_a3.sql` — DDL+DML+DQL+Triggers+Procedures (único executável)  
> ✅ `dicionario_dados.md` — 14 tabelas documentadas com LGPD  
> ✅ `triggers_procedures.md` — 5 triggers + 4 procedures/functions  
> ✅ `slides_apresentacao.md` — Roteiro 12 slides  
> ✅ `checklist_entrega.md` — Validação completa  
> ✅ `PROJETO_BANCO_DE_DADOS_A3.md` — Documento master consolidado  
> ✅ `apresentacao_a3.html` — 12 slides widescreen 1280×720  
> ✅ `Apresentacao_A3_Corte_Rapido.pdf` — 1 slide/página, landscape  
> ✅ `ROTEIRO_APRESENTACAO.md` — Este documento (6 pessoas × 2 min)
>
> **"Zero referências Supabase, zero dados dummy, MySQL 8.0+ compatível, LGPD compliant, Production Ready."**
>
> **Próximos passos pós-A3:** Frontend React+Vite, Docker Compose, Deploy Railway/Render, PWA mobile, Integração MercadoPago/Stripe, Observabilidade Grafana+Prometheus.

---

## 🎯 Dicas de Apresentação

### Para Toda a Equipe
- **Olhem para a banca**, não para o slide
- **Ponteiro/laser** apenas no essencial (não leiam o slide)
- **Tempo:** 2 min/pessoa = cronometrem ensaio
- **Transição:** "Passo para o [Nome] que vai falar sobre..."
- **Entonação:** Variação, pausas, ênfase nos números-chave

### Palavras-Chave para Reforçar
- **"MySQL 8.0 nativo"** (não ORM obscuro)
- **"AES-256-GCM"** (não hash, não base64 — criptografia autenticada)
- **"Preços congelados"** (auditoria fiscal real)
- **"Anti-overbooking no banco"** (garantia mesmo via SQL direto)
- **"TDD real"** (36 testes, 100% crypto, Red-Green-Refactor)
- **"Multi-tenancy isolado"** (`estabelecimento_id` em tudo)

### Perguntas Antecipadas da Banca
| Pergunta | Resposta Preparada |
|----------|-------------------|
| "Por que não usaram ORM?" | Repository Pattern com mysql2/promise dá controle total de SQL, performance, e facilita auditoria. Type-safe via `QueryParams`. |
| "A criptografia no app não é mais lenta?" | Negligível (microsegundos). Ganho: chave não fica no banco, rotação de chave possível, LGPD Art. 46 (segurança por design). |
| "Como migram dados legados sem criptografia?" | `decryptFromStorage` captura erro e retorna original → migração gradual transparente. |
| "E se o ENCRYPTION_KEY vazar?" | Rotacionar: re-criptografar todos registros com nova chave (script batch). Chave derivada via scrypt + salt fixo. |
| "Por que UUID e não BIGINT?" | Multi-tenancy: IDs globais únicos, sem colisão em merge/sharding, sem vazamento de sequência de negócio. |

---

## ✅ Checklist Final (Minutos Antes)

- [ ] Slides carregados (HTML ou PDF) em dois dispositivos (backup)
- [ ] Cronômetro visível para cada apresentador
- [ ] Água disponível
- [ ] Ponteiro/laser funcionando
- [ ] Equipe alinhada nas transições
- [ ] PDF impresso para banca (opcional)
- [ ] Repositório Git com commit final: `Docs: sincroniza documentacao A3 com MySQL e gera slides em PDF`

---

**Boa apresentação! 🎉**  
*Equipe Corte Rápido — Projeto Banco de Dados A3 — 2026*
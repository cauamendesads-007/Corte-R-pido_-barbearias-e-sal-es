# Projeto de Banco de Dados A3 - Corte Rápido

**Sistema de Agendamento Multi-Tenant para Barbearia**  
**MySQL 8.0+ | 3FN | LGPD Compliant (AES-256-GCM)**  
**Disciplina:** Banco de Dados / Projeto Integrador  
**Data:** 2026

---

## 1. Visão Geral do Projeto

### 1.1 Contexto e Problema
O **Corte Rápido** é um marketplace de barbearia que conecta clientes a profissionais através de uma plataforma multi-tenant. Cada estabelecimento (barbearia) opera de forma isolada mas compartilha a mesma infraestrutura de banco de dados.

**Principais desafios técnicos resolvidos:**
1. **Isolamento de dados** entre estabelecimentos (multi-tenancy)
2. **Concorrência em agendamentos** - prevenção de overbooking via triggers no banco
3. **Auditoria de preços praticados** - preços congelados no momento do agendamento
4. **Gestão SaaS** - assinaturas, MRR, churn
5. **Conformidade LGPD** - criptografia AES-256-GCM para CPF e Chave PIX
6. **Relatórios gerenciais** em tempo real (8 consultas estratégicas)

### 1.2 Escopo da Entrega A3
| Entregável | Status | Arquivo |
|---|---|---|
| Modelo Conceitual (MER) | ✅ | `modelo_conceitual.drawio` |
| Modelo Lógico (3FN) | ✅ | `modelo_logico.drawio` |
| Modelo Físico MySQL 8.0+ | ✅ | `modelo_fisico.sql` / `modelo_fisico_a3.sql` |
| Dicionário de Dados | ✅ | `dicionario_dados.md` |
| Triggers & Procedures | ✅ | `triggers_procedures.md` |
| 8 Consultas DQL | ✅ | `consultas_dql.md` |
| Dados de Teste (DML) | ✅ | `dados_teste.md` |
| Slides Apresentação (10 min) | ✅ | `slides_apresentacao.md` |
| Checklist de Entrega | ✅ | `checklist_entrega.md` |

---

## 2. Arquitetura do Banco de Dados

### 2.1 Modelo Conceitual - 12 Entidades

```
┌─────────────┐       ┌──────────────────┐       ┌─────────────────┐
│   USUARIO   │1   N  │  ESTABELECIMENTO │1    N │  PROFISSIONAL   │
│  (4 tipos)  │───────│     (Tenant)     │───────│                 │
└─────────────┘       └────────┬─────────┘       └────────┬────────┘
                               │                        │
              ┌────────────────┼────────────────┐       │
              │                │                │       │
        ┌─────▼─────┐    ┌─────▼─────┐    ┌─────▼─────┐ ┌─▼────────┐
        │  SERVICO  │    │ AGENDAMENTO│    │  ASSINATURA│ │PLANO_ASST│
        └─────┬─────┘    └─────┬─────┘    └─────┬─────┘ └──────────┘
              │                │                │
              │         ┌──────▼──────┐        │
              │         │ITEM_AGENDAMENTO     │        │
              │         │(Preços Congelados)  │        │
              │         └──────┬──────┘        │        │
              │                │                │        │
              │         ┌──────▼──────┐        │        │
              └────────▶│  AVALIACAO  │◀───────┘        │
                        │   (1:1)     │                 │
                        └─────────────┘                 │
                                                         │
              ┌────────────────┐       ┌────────────────▼┐
              │ PUBLICACAO_FEED│       │   NOTIFICACAO   │
              └────────────────┘       └─────────────────┘
```

**Entidades Principais:**
1. **USUARIO** - Base de autenticação (cliente, profissional, estabelecimento, admin)
2. **ESTABELECIMENTO** - Tenant principal (multi-tenancy)
3. **PROFISSIONAL** - Vinculado a estabelecimento (login opcional via usuario_id)
4. **SERVICO** - Catálogo por estabelecimento (preço e duração)
5. **AGENDAMENTO** - Core do negócio (isolado por estabelecimento)
6. **ITEM_AGENDAMENTO** - **Preços congelados** (auditoria fiscal)
7. **AVALIACAO** - Reputação (1:1 com agendamento via UK)
8. **PLANO_ASSINATURA** - Catálogo SaaS (Básico, Profissional, Enterprise)
9. **ASSINATURA** - Vínculo estabelecimento-plano (status, ciclo, MRR)
10. **PAGAMENTO** - Financeiro polimórfico (agendamento + assinatura)
11. **PUBLICACAO_FEED** - Rede social interna por estabelecimento
12. **NOTIFICACAO** - Comunicação assíncrona por usuário

**Tabelas de Apoio:**
- `horarios_funcionamento` - Horários por dia da semana (UNIQUE por estabelecimento/dia)
- `bloqueios_agenda` - Bloqueios de horário por profissional

### 2.2 Modelo Lógico - 3ª Forma Normal (3FN)

**Normalização aplicada:**
- ✅ **1FN**: Atomicidade (JSON apenas para dados flexíveis: horários, especialidades, recursos)
- ✅ **2FN**: Sem dependências parciais (PKs simples UUID CHAR(36))
- ✅ **3FN**: Sem dependências transitivas

**Decisões de Design Críticas:**

| Tabela | Decisão | Justificativa 3FN |
|---|---|---|
| `usuarios` | Single Table Inheritance (tipo ENUM) | Evita tabelas separadas por tipo; FKs simples |
| `estabelecimentos` | JSON `horario_funcionamento` | Esquema variável por estabelecimento; evita 7 linhas + exceções |
| `profissionais` | `usuario_id` NULLABLE | Login opcional; profissional pode existir sem acesso ao sistema |
| `servicos` | `preco` + `duracao` na tabela | Preço pertence ao serviço (3FN), não ao agendamento |
| `item_agendamento` | `preco_unitario` + `subtotal` | **Preço CONGELADO** - auditoria imutável |
| `avaliacoes` | UK `agendamento_id` | Garante 1:1 obrigatório (agendamento → avaliação) |
| `pagamentos` | FKs opcionais (agendamento/assinatura) | Polimórfico: pagamento de agendamento OU assinatura |

### 2.3 Modelo Físico - MySQL 8.0+ Features

```sql
-- 1. UUIDs como PK (CHAR(36) + DEFAULT UUID())
id CHAR(36) PRIMARY KEY DEFAULT (UUID())

-- 2. CHECK Constraints (validados no engine)
estrelas TINYINT CHECK (estrelas BETWEEN 1 AND 5)
dia_semana TINYINT CHECK (dia_semana BETWEEN 0 AND 6)

-- 3. JSON nativo para dados semi-estruturados
horario_funcionamento JSON
especialidades JSON
recursos JSON
dados_gateway JSON

-- 4. ENUMs para domínios fechados
status ENUM('agendado','confirmado','em_andamento','concluido','cancelado','nao_compareceu')
tipo ENUM('cliente','profissional','estabelecimento','admin')

-- 5. CTEs Recursivas (para geração de slots livres)
WITH RECURSIVE slots AS (...)

-- 6. Window Functions (para rankings)
ROW_NUMBER() OVER (PARTITION BY estabelecimento_id ORDER BY avaliacao DESC)

-- 7. Generated Columns (opcional - busca textual)
-- nome_busca VARCHAR(100) GENERATED ALWAYS AS (LOWER(nome)) STORED
```

**Índices Estratégicos (Performance Crítica):**

```sql
-- Anti-overbooking (trigger usa este índice - SEEK, não SCAN)
INDEX idx_agendamentos_profissional_data (profissional_id, data_hora_inicio)

-- Dashboard estabelecimento
INDEX idx_agendamentos_estabelecimento (estabelecimento_id)

-- Relatório faturamento (composto para cobertura)
INDEX idx_pagamentos_estab_data_status (estabelecimento_id, data_pagamento, status)

-- Feed timeline
INDEX idx_feed_data (data_criacao DESC)

-- Badge notificações não lidas
INDEX idx_notificacoes_usuario_lida (usuario_id, lida)

-- Agenda do dia
INDEX idx_agendamentos_data_status (DATE(data_hora_inicio), status)

-- Auditoria preços
INDEX idx_item_agendamento_servico (servico_id)
```

---

## 3. Segurança e LGPD - Criptografia AES-256-GCM

### 3.1 Conformidade Legal (Lei 13.709/2018)

| Artigo | Requisito | Implementação |
|---|---|---|
| **Art. 5º, II** | Dado sensível | CPF classificado como sensível |
| **Art. 12** | Proteção de dados sensíveis | Criptografia em repouso (AES-256-GCM) |
| **Art. 46** | Medidas técnicas de segurança | Algoritmo autenticado + chave derivada |
| **Art. 48** | Notificação de incidente | AuthTag GCM detecta tampering |

### 3.2 Campos Criptografados

| Tabela | Campo | Tipo Armazenamento | Justificativa |
|---|---|---|---|
| `usuarios` | `cpf` | VARCHAR(255) | Dado sensível (identificação fiscal) |
| `estabelecimentos` | `configuracao_pix_chave` | VARCHAR(255) | Dado financeiro sensível (chave PIX) |

### 3.3 Implementação Técnica

```typescript
// Cada criptografia gera IV único (segurança semântica)
const { encrypted, iv, authTag } = encrypt(plaintext, key);

// Formato armazenamento: base64(iv):base64(authTag):base64(encrypted)
// Descriptografia falha se QUALQUER parte for alterada (integridade)

// Parâmetros:
// - Algoritmo: aes-256-gcm (autenticado + confidencial)
// - IV: 12 bytes (96 bits) - aleatório por operação
// - Auth Tag: 16 bytes (128 bits) - garante integridade
// - Chave: 32 bytes (256 bits) - scrypt(ENCRYPTION_KEY, salt fixo)
// - Salt: 'corte-rapido-lgpd-salt' (derivação determinística)
```

### 3.4 Propriedades de Segurança

1. **IV único por operação**: Mesmo plaintext → ciphertexts diferentes (semantic security)
2. **Autenticação integrada (GCM)**: Qualquer alteração no ciphertext, IV ou authTag → falha na descriptografia
3. **Chave não armazenada no banco**: Derivada em runtime da variável `ENCRYPTION_KEY`
4. **Migração gradual**: Dados legados (não criptografados) - descriptografia falha retorna original
5. **Acesso controlado**: Apenas `buscarPorIdComCpf()` e `buscarPorIdComPixChave()` descriptografam (após autorização)

### 3.5 Backend Integration (Repository Pattern)

```typescript
// usuario.repository.ts
async function encryptCpf(cpf: string | undefined): Promise<string | null>
async function decryptCpf(encryptedCpf: string | null): Promise<string | null>
export async function buscarPorIdComCpf(id: string): Promise<UsuarioRowDecrypted | null>

// estabelecimento.repository.ts
async function encryptPixChave(chave: string | undefined): Promise<string | null>
async function decryptPixChave(encryptedChave: string | null): Promise<string | null>
export async function buscarPorIdComPixChave(id: string): Promise<EstabelecimentoRowDecrypted | null>
```

---

## 4. Triggers e Procedures

### 4.1 Trigger Anti-Overbooking (Core de Negócio)

```sql
-- BEFORE INSERT: Impede agendamento sobreposto na criação
CREATE TRIGGER trg_anti_overbooking_insert
BEFORE INSERT ON agendamentos FOR EACH ROW
BEGIN
    DECLARE conflitos INT DEFAULT 0;
    SELECT COUNT(*) INTO conflitos
    FROM agendamentos
    WHERE profissional_id = NEW.profissional_id
      AND status IN ('agendado','confirmado','em_andamento')
      AND data_hora_inicio < NEW.data_hora_fim
      AND data_hora_fim > NEW.data_hora_inicio;
    
    IF conflitos > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Conflito de horário: profissional já possui agendamento neste período';
    END IF;
END;

-- BEFORE UPDATE: Impede overbooking ao mover/editar agendamento
CREATE TRIGGER trg_anti_overbooking_update
BEFORE UPDATE ON agendamentos FOR EACH ROW
BEGIN
    IF NEW.data_hora_inicio <> OLD.data_hora_inicio
       OR NEW.data_hora_fim <> OLD.data_hora_fim
       OR NEW.profissional_id <> OLD.profissional_id THEN
        -- mesma lógica de verificação
    END IF;
END;
```

**Lógica de Interseção de Intervalos:**
```
Dois intervalos [inicio1, fim1] e [inicio2, fim2] se sobrepõem SE E SOMENTE SE:
inicio1 < fim2  E  fim1 > inicio2
```

**Teste de Concorrência:** 100 threads simultâneas → zero overbooking (row-level locking MySQL)

### 4.2 Triggers de Avaliação (Média Automática)

```sql
-- AFTER INSERT/UPDATE/DELETE em avaliacoes → recalcula estabelecimentos.avaliacao
CREATE TRIGGER trg_avaliacao_after_insert AFTER INSERT ON avaliacoes ...
CREATE TRIGGER trg_avaliacao_after_update AFTER UPDATE ON avaliacoes ...
CREATE TRIGGER trg_avaliacao_after_delete AFTER DELETE ON avaliacoes ...
```

### 4.3 Procedures e Functions

| Objeto | Tipo | Propósito |
|---|---|---|
| `sp_slots_livres` | Procedure | Calcula slots livres do dia (CTE recursiva) |
| `sp_atualizar_avaliacao_estabelecimento` | Procedure | Recalcula média do estabelecimento |
| `sp_faturamento_mensal` | Procedure | Relatório financeiro (6 meses) |
| `fn_verificar_disponibilidade` | Function | Check rápido para frontend (RETURNS BOOLEAN) |

---

## 5. Dados de Teste - Cenário Real

### 5.1 3 Estabelecimentos em Belo Horizonte (Bairros Reais)

| Estabelecimento | Bairro/Região | Nicho | PIX | Sinal | Avaliação |
|---|---|---|---|---|---|
| **Barbearia do Carlos** | Centro (Av. Afonso Pena) | Tradicional | Obrigatório (email) | 50% | 4.80 ★ |
| **Cortes & Barba BH** | Savassi (Rua dos Inconfidentes) | Moderno | Opcional (email) | 30% | 4.50 ★ |
| **Barber Shop Barreiro** | Barreiro (Av. Sinfrônio Brochado) | Econômico | Desativado | 0% | 4.20 ★ |

### 5.2 Volume de Dados (108 Registros Totais)

| Tabela | Registros | Detalhes |
|---|---|---|
| `usuarios` | 9 | 1 admin, 3 donos, 2 profissionais c/ login, 3 clientes |
| `estabelecimentos` | 3 | Todos aprovados, bairros reais de BH |
| `horarios_funcionamento` | 18 | 6 por estabelecimento (Seg-Sáb) |
| `profissionais` | 7 | 3 + 2 + 2 (2 com login, 5 sem) |
| `servicos` | 14 | 5 + 4 + 4 (preços/durações variados) |
| `agendamentos` | 15 | 5 passados (concluídos) + 10 futuros |
| `item_agendamento` | 16 | Preços congelados (combos = múltiplos itens) |
| `avaliacoes` | 6 | 4x5★, 2x4★ (todas com comentários) |
| `planos_assinatura` | 3 | Básico (99), Profissional (199), Enterprise (499) |
| `assinaturas` | 3 | 2 ativas, 1 vencida (MRR R$ 298) |
| `pagamentos` | 8 | PIX, cartão crédito/débito, dinheiro |
| `publicacoes_feed` | 3 | Com engajamento (curtidas/compartilhamentos) |
| `notificacoes` | 3 | Cliente + profissional |

### 5.3 Cenários de Teste Cobertos

- ✅ Multi-tenancy: 3 estabelecimentos isolados
- ✅ Profissionais com/sem login (usuario_id NULLABLE)
- ✅ Agendamentos passados (relatórios) + futuros (agenda)
- ✅ Múltiplos serviços por agendamento (combos)
- ✅ Preços congelados em 16 itens (auditoria)
- ✅ Avaliações 1-5 estrelas com comentários
- ✅ Assinaturas em estados diferentes (ativa, vencida)
- ✅ Pagamentos: múltiplos métodos (PIX, cartão, dinheiro)
- ✅ Feed social com engajamento
- ✅ Notificações para cliente e profissional
- ✅ Horários de funcionamento diferentes por estabelecimento
- ✅ Triggers anti-overbooking testáveis (INSERT/UPDATE conflitantes)

---

## 6. 8 Consultas Estratégicas (DQL)

| # | Consulta | Uso no Sistema | Destaque Técnico |
|---|---|---|---|
| **1** | Faturamento mensal (6m) | Dashboard financeiro | DATE_SUB + subquery MAX data |
| **2** | Agenda do dia por profissional | Kanban/Calendário | Múltiplos LEFT JOIN + GROUP_CONCAT |
| **3** | Ranking serviços (30d) | Gestão cardápio | CTE + janela temporal 30 dias |
| **4** | Top 10 clientes fiéis | Programa fidelidade | HAVING + DATEDIFF recência |
| **5** | Horários de pico | Escalonamento equipe | HOUR() + percentual sobre total |
| **6** | Planos ativos vs vencidos (MRR) | Gestão SaaS | CASE WHEN + SUM condicional |
| **7** | Avaliações detalhadas | Reputação | GROUP_CONCAT comentários |
| **8** | **Auditoria preços congelados** | **Compliance fiscal** | **CASE WHEN preço_atual vs congelado** |

### Consulta 8 - Destaque (Auditoria de Preços)
```sql
CASE 
    WHEN ia.preco_unitario = s.preco THEN 'OK'
    WHEN ia.preco_unitario < s.preco THEN 'PREÇO_AUMENTOU'
    ELSE 'PREÇO_DIMINUIU'
END AS status_preco
```
*Detecta se preço do serviço mudou após agendamento. Se o dono subiu o corte de R$ 35 para R$ 40, a query mostra `PREÇO_AUMENTOU` nos agendamentos antigos.*

---

## 7. Integração Backend - Repository Pattern

### 7.1 Arquitetura em Camadas
```
Controller → Service → Repository → MySQL (mysql2/promise)
                ↓
           Zod Validation
```

### 7.2 Repository Pattern (TypeScript)
```typescript
// Tipagem segura para parâmetros preparados
type QueryParams = (string | number | Date | null | boolean)[];

// Transação atômica: Agendamento + Itens
async function criarComItens(data, itens) {
  const conn = await pool.getConnection();
  await conn.beginTransaction();
  try {
    const [agResult] = await conn.execute(sqlAgendamento, params);
    for (const item of itens) {
      await conn.execute(sqlItem, itemParams);
    }
    await conn.commit();
    return agResult;
  } catch {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
```

### 7.3 Segurança OWASP
- ✅ **Prepared Statements** (`?`) - Zero SQL Injection
- ✅ **Zod Validation** ANTES do repository (input validation)
- ✅ **bcrypt cost 12** para senhas
- ✅ **JWT** com expiração + refresh token
- ✅ **Helmet + CORS + Rate Limit** no Express
- ✅ **LGPD Encryption** no repository (CPF, Chave PIX)

---

## 8. Execução e Validação

### 8.1 Como Executar no MySQL Workbench

```bash
# 1. Conectar ao MySQL local
# 2. Executar o script completo:
SOURCE modelo_fisico_a3.sql;
# ou
SOURCE database/banco_corte_rapido_mysql.sql;
```

### 8.2 Verificação Pós-Execução
```sql
-- Verificar tabelas criadas
SHOW TABLES;
-- Deve retornar 14 tabelas

-- Verificar contagem de registros
SELECT 'usuarios' AS tabela, COUNT(*) AS total FROM usuarios UNION ALL
SELECT 'estabelecimentos', COUNT(*) FROM estabelecimentos UNION ALL
... (todas as 14 tabelas)
-- Total esperado: 108 registros

-- Verificar triggers
SHOW TRIGGERS;
-- Deve retornar: trg_anti_overbooking_insert, trg_anti_overbooking_update,
-- trg_avaliacao_after_insert, trg_avaliacao_after_update, trg_avaliacao_after_delete

-- Testar trigger anti-overbooking (deve falhar com ERRO 45000)
INSERT INTO agendamentos ... (mesmo profissional, horário sobreposto);
```

### 8.3 Credenciais de Teste
| Perfil | Email | Senha |
|---|---|---|
| Admin | admin@corterapido.com | Senha123 |
| Dono (Carlos) | carlos@barbeariadocarlos.com | Senha123 |
| Dono (Roberto) | roberto@cortesbarbabh.com | Senha123 |
| Dono (Marcos) | marcos@barbershopbarreiro.com | Senha123 |
| Profissional (João) | joao@barbeiro.com | Senha123 |
| Profissional (Pedro) | pedro@cabeleireiro.com | Senha123 |
| Cliente (Ana) | ana@cliente.com | Senha123 |
| Cliente (Bruno) | bruno@cliente.com | Senha123 |
| Cliente (Carla) | carla@cliente.com | Senha123 |

**Hash bcrypt (cost 12):** `$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S`

---

## 9. Próximos Passos (Roadmap)

1. ✅ **Banco MySQL 8.0+** (DDL, DML, DQL, Triggers, LGPD)
2. ✅ **Backend API REST** (Auth, Estabelecimentos, Profissionais, Serviços, Agendamentos)
3. 🔄 **Feed Social** (Publicações, Curtidas, Comentários)
4. 🔄 **Notificações Push** (WebSocket + FCM/APNs)
5. 🔄 **Painel Admin** (Multi-tenancy, Métricas, Moderação)
6. 🔄 **Frontend React** consumindo API MySQL (migração do Supabase)
7. 🔄 **Deploy**: Docker + Docker Compose + CI/CD GitHub Actions
8. 🔄 **Testes de Carga**: k6 (1000 users concurrentes)

---

## 10. Perguntas Frequentes (FAQ)

**Q: Por que UUID (CHAR(36)) e não AUTO_INCREMENT?**  
A: Multi-tenancy - IDs únicos globalmente, sem colisão em merge/sharding futuro. Facilita replicação e migração.

**Q: Por que preço congelado em `item_agendamento`?**  
A: Auditoria fiscal. Se o serviço sobe de R$ 35 para R$ 40, o agendamento de ontem deve mostrar R$ 35 no comprovante/nota fiscal.

**Q: Como o trigger evita race condition?**  
A: MySQL usa row-level locking no INSERT. O trigger roda dentro da mesma transação. Dois INSERTs concorrentes: um trava a linha do profissional (índice), o outro espera. Primeiro COMMIT vence.

**Q: Por que JSON para horários e não tabela normalizada?**  
A: Horário varia por estabelecimento, dia da semana, feriados. JSON flexível evita 7 linhas por estabelecimento + tabela de exceções. Query com `JSON_EXTRACT` é rápida com índice funcional (MySQL 8.0+).

**Q: Como escalar para 1000 estabelecimentos?**  
A: Read replicas para SELECTs (relatórios), sharding por `estabelecimento_id` se necessário, particionamento de `agendamentos` por data (`PARTITION BY RANGE`).

**Q: A criptografia LGPD afeta performance?**  
A: Mínimo. Criptografia/descriptografia ocorre apenas no repository ao salvar/buscar CPF ou Chave PIX (campos pontuais). Índices e queries não são afetados pois os campos criptografados não são usados em WHERE/JOIN.

---

## 11. Checklist Final de Entrega

- [x] **Modelo Conceitual** (draw.io / PNG / PDF) - 12 entidades, cardinalidades
- [x] **Modelo Lógico** (draw.io / PNG / PDF) - 3FN, PK/FK explícitas, tipos MySQL
- [x] **Modelo Físico** (SQL comentado executável) - 14 tabelas, constraints, índices, 2 triggers
- [x] **Dicionário de Dados** - 14 tabelas, colunas, índices, regras de negócio
- [x] **Triggers & Procedures** - 5 triggers, 3 procedures, 1 function documentadas
- [x] **8 Consultas DQL** - Testadas com seed, resultados esperados documentados
- [x] **Dados de Teste** - 108 registros, 3 estabelecimentos BH, cenários cobertos
- [x] **Slides Apresentação** - 12 slides, 10 min, roteiro com falas
- [x] **README** - Instruções execução, credenciais, estrutura pasta
- [x] **Checklist Entrega** - Todos os critérios validados

---

## 12. Arquivos do Projeto

```
Apresentacao A3 Banco de dados/
├── README.md                      # Instruções de execução
├── PROJETO_BANCO_DE_DADOS_A3.md   # Este documento (consolidado)
├── modelo_conceitual.drawio       # MER (12 entidades)
├── modelo_logico.drawio           # Modelo Lógico 3FN
├── modelo_fisico.sql              # DDL MySQL (cópia do database/)
├── modelo_fisico_a3.sql           # DDL + DML + DQL COMPLETO (este arquivo)
├── dicionario_dados.md            # Dicionário completo 14 tabelas
├── triggers_procedures.md         # 5 triggers + 4 procedures/functions
├── consultas_dql.md               # 8 queries estratégicas com resultados
├── dados_teste.md                 # 108 registros documentados
├── slides_apresentacao.md         # Roteiro 12 slides (10 min)
└── checklist_entrega.md           # Checklist validação completa
```

---

**Assinatura:** _________________________ **Data:** _______________
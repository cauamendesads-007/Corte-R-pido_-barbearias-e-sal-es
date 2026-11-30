-- ============================================================================
-- PROJETO BANCO DE DADOS A3 - CORTE RÁPIDO
-- MySQL 8.0+ | 3FN | LGPD Compliant (AES-256-GCM)
-- Schema Completo: DDL + DML + DQL + Triggers + Procedures
-- ============================================================================
-- Execução: MySQL Workbench → File → Open SQL Script → Execute (Ctrl+Shift+Enter)
-- ============================================================================

-- Limpeza e criação do banco
DROP DATABASE IF EXISTS corte_rapido_a3;
CREATE DATABASE corte_rapido_a3 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE corte_rapido_a3;

-- ============================================================================
-- SEÇÃO 1: DDL - DATA DEFINITION LANGUAGE (3FN)
-- ============================================================================

-- ----------------------------------------------------------
-- Tabela: usuarios (entidade central de autenticação)
-- LGPD: CPF criptografado com AES-256-GCM (base64: iv:authTag:encrypted)
-- ----------------------------------------------------------
CREATE TABLE usuarios (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    senha_hash VARCHAR(255) NOT NULL COMMENT 'bcrypt cost 12',
    telefone VARCHAR(20),
    cpf VARCHAR(255) COMMENT 'LGPD: AES-256-GCM encrypted (base64: iv:authTag:encrypted)',
    tipo ENUM('cliente', 'profissional', 'estabelecimento', 'admin') NOT NULL DEFAULT 'cliente',
    estabelecimento_id CHAR(36) COMMENT 'FK para estabelecimentos (apenas tipo estabelecimento/profissional)',
    ativo BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Soft delete',
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_usuarios_email (email),
    INDEX idx_usuarios_tipo (tipo),
    INDEX idx_usuarios_estabelecimento (estabelecimento_id)
) ENGINE=InnoDB COMMENT='Usuários do sistema (4 tipos: cliente, profissional, estabelecimento, admin)';

-- ----------------------------------------------------------
-- Tabela: estabelecimentos (tenant principal - multi-tenancy)
-- LGPD: configuracao_pix_chave criptografado com AES-256-GCM
-- ----------------------------------------------------------
CREATE TABLE estabelecimentos (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    slug VARCHAR(50) NOT NULL UNIQUE COMMENT 'URL amigável: barbearia-do-carlos',
    nome VARCHAR(100) NOT NULL COMMENT 'Nome fantasia',
    responsavel VARCHAR(100) NOT NULL COMMENT 'Responsável legal',
    cidade VARCHAR(50) NOT NULL COMMENT 'Cidade para busca geográfica',
    nicho VARCHAR(50) NOT NULL COMMENT 'Ex: Barbearia, Salão, Clínica',
    whatsapp VARCHAR(20) NOT NULL COMMENT 'WhatsApp comercial com DDD',
    endereco VARCHAR(200) NOT NULL COMMENT 'Endereço completo',
    sobre VARCHAR(500) COMMENT 'Descrição/About',
    latitude DECIMAL(10, 8) COMMENT 'Latitude para mapa (-90 a 90)',
    longitude DECIMAL(11, 8) COMMENT 'Longitude para mapa (-180 a 180)',
    tema_cor VARCHAR(7) COMMENT 'Hex color: #8B4513',
    tema_layout ENUM('classico', 'moderno', 'minimalista') DEFAULT 'classico',
    tema_titulo VARCHAR(50) COMMENT 'Título personalizado do tema',
    tema_subtitulo VARCHAR(100) COMMENT 'Subtítulo personalizado',
    tempo_medio_atendimento INT COMMENT 'Minutos médios por atendimento',
    horario_funcionamento JSON COMMENT 'Horários por dia: {"1": {"abre": "08:00", "fecha": "20:00"}}',
    permite_auto_edicao BOOLEAN DEFAULT FALSE COMMENT 'Cliente edita próprio agendamento',
    configuracao_pix_modo ENUM('obrigatorio', 'opcional', 'desativado') DEFAULT 'opcional',
    configuracao_pix_chave VARCHAR(255) COMMENT 'LGPD: AES-256-GCM encrypted Chave PIX (email, telefone, CPF, aleatória)',
    configuracao_pix_percentual_sinal INT DEFAULT 0 COMMENT '% de sinal no agendamento (0-100)',
    seguidores INT DEFAULT 0 COMMENT 'Contador de seguidores (desnormalizado)',
    taxa_fidelidade INT DEFAULT 0 COMMENT '% desconto fidelidade (0-100)',
    avaliacao DECIMAL(3,2) DEFAULT 0.00 COMMENT 'Média calculada (trigger/view)',
    status ENUM('pendente', 'aprovado', 'rejeitado', 'suspenso') DEFAULT 'pendente',
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_estabelecimentos_slug (slug),
    INDEX idx_estabelecimentos_status (status),
    INDEX idx_estabelecimentos_cidade_nicho (cidade, nicho),
    INDEX idx_estabelecimentos_avaliacao (avaliacao DESC)
) ENGINE=InnoDB COMMENT='Estabelecimentos (tenants) - multi-tenancy isolado';

-- ----------------------------------------------------------
-- Tabela: profissionais (3FN - separado de usuarios)
-- ----------------------------------------------------------
CREATE TABLE profissionais (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    estabelecimento_id CHAR(36) NOT NULL,
    usuario_id CHAR(36) UNIQUE COMMENT 'FK para usuarios (login opcional)',
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(150) COMMENT 'Email para contato (pode != usuario.email)',
    telefone VARCHAR(20),
    especialidades JSON COMMENT 'Array: ["Corte Clássico", "Barba", "Degradê"]',
    ativo BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Disponível para agendamentos',
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (estabelecimento_id) REFERENCES estabelecimentos(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    INDEX idx_profissionais_estabelecimento (estabelecimento_id),
    INDEX idx_profissionais_usuario (usuario_id),
    INDEX idx_profissionais_ativo (ativo)
) ENGINE=InnoDB COMMENT='Profissionais vinculados a estabelecimento';

-- ----------------------------------------------------------
-- Tabela: servicos (3FN - preço e duração no serviço, não no agendamento)
-- ----------------------------------------------------------
CREATE TABLE servicos (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    estabelecimento_id CHAR(36) NOT NULL,
    nome VARCHAR(100) NOT NULL,
    descricao VARCHAR(500),
    preco DECIMAL(10,2) NOT NULL COMMENT 'Preço atual (pode mudar)',
    duracao_minutos INT NOT NULL,
    ordem_exibicao INT DEFAULT 0,
    ativo BOOLEAN NOT NULL DEFAULT TRUE COMMENT 'Disponível para agendamento',
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (estabelecimento_id) REFERENCES estabelecimentos(id) ON DELETE CASCADE,
    INDEX idx_servicos_estabelecimento (estabelecimento_id),
    INDEX idx_servicos_ativo (ativo)
) ENGINE=InnoDB COMMENT='Catálogo de serviços por estabelecimento';

-- ----------------------------------------------------------
-- Tabela: agendamentos (core do negócio - anti-overbooking via trigger)
-- ----------------------------------------------------------
CREATE TABLE agendamentos (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    estabelecimento_id CHAR(36) NOT NULL,
    profissional_id CHAR(36) NOT NULL,
    cliente_id CHAR(36) COMMENT 'NULL = cliente sem cadastro (walk-in)',
    data_hora_inicio DATETIME NOT NULL,
    data_hora_fim DATETIME NOT NULL,
    status ENUM('agendado', 'confirmado', 'em_andamento', 'concluido', 'cancelado', 'nao_compareceu') DEFAULT 'agendado',
    observacoes VARCHAR(500),
    valor_total DECIMAL(10,2) NOT NULL COMMENT 'Soma dos itens (preços congelados)',
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (estabelecimento_id) REFERENCES estabelecimentos(id) ON DELETE CASCADE,
    FOREIGN KEY (profissional_id) REFERENCES profissionais(id) ON DELETE CASCADE,
    FOREIGN KEY (cliente_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    INDEX idx_agendamentos_estabelecimento (estabelecimento_id),
    INDEX idx_agendamentos_profissional_data (profissional_id, data_hora_inicio) COMMENT 'Crítico para trigger anti-overbooking',
    INDEX idx_agendamentos_cliente (cliente_id),
    INDEX idx_agendamentos_status (status),
    INDEX idx_agendamentos_data_hora (data_hora_inicio)
) ENGINE=InnoDB COMMENT='Agendamentos - trigger anti-overbooking impede conflitos';

-- ----------------------------------------------------------
-- Tabela: item_agendamento (PREÇOS CONGELADOS - Auditoria Fiscal)
-- ----------------------------------------------------------
CREATE TABLE item_agendamento (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    agendamento_id CHAR(36) NOT NULL,
    servico_id CHAR(36) NOT NULL,
    quantidade INT NOT NULL DEFAULT 1,
    preco_unitario DECIMAL(10,2) NOT NULL COMMENT 'Preço no momento do agendamento (CONGELADO)',
    subtotal DECIMAL(10,2) NOT NULL COMMENT 'preco_unitario * quantidade',
    FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id) ON DELETE CASCADE,
    FOREIGN KEY (servico_id) REFERENCES servicos(id) ON DELETE RESTRICT COMMENT 'Não deleta serviço se usado em agendamento',
    INDEX idx_item_agendamento_agendamento (agendamento_id)
) ENGINE=InnoDB COMMENT='Itens do agendamento com preços congelados para auditoria';

-- ----------------------------------------------------------
-- Tabela: avaliacoes (3FN - separada de agendamentos, 1:1 via UK)
-- ----------------------------------------------------------
CREATE TABLE avaliacoes (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    agendamento_id CHAR(36) NOT NULL UNIQUE COMMENT 'UK garante 1:1 agendamento:avaliacao',
    estabelecimento_id CHAR(36) NOT NULL,
    cliente_id CHAR(36) NOT NULL,
    profissional_id CHAR(36),
    estrelas TINYINT NOT NULL CHECK (estrelas BETWEEN 1 AND 5),
    comentario VARCHAR(500),
    resposta_estabelecimento VARCHAR(500),
    data_resposta TIMESTAMP NULL,
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id) ON DELETE CASCADE,
    FOREIGN KEY (estabelecimento_id) REFERENCES estabelecimentos(id) ON DELETE CASCADE,
    FOREIGN KEY (cliente_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (profissional_id) REFERENCES profissionais(id) ON DELETE SET NULL,
    INDEX idx_avaliacoes_estabelecimento (estabelecimento_id),
    INDEX idx_avaliacoes_cliente (cliente_id)
) ENGINE=InnoDB COMMENT='Avaliações 1:1 com agendamento, trigger atualiza média do estabelecimento';

-- ----------------------------------------------------------
-- Tabela: planos_assinatura (3FN - catálogo de planos SaaS)
-- ----------------------------------------------------------
CREATE TABLE planos_assinatura (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    nome VARCHAR(50) NOT NULL,
    descricao VARCHAR(200),
    preco_mensal DECIMAL(10,2) NOT NULL,
    preco_anual DECIMAL(10,2),
    limite_profissionais INT DEFAULT 5,
    limite_servicos INT DEFAULT 20,
    recursos JSON COMMENT 'Lista features: ["relatorios", "marketing", "api"]',
    ativo BOOLEAN DEFAULT TRUE,
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_planos_ativo (ativo)
) ENGINE=InnoDB COMMENT='Catálogo de planos de assinatura SaaS';

-- ----------------------------------------------------------
-- Tabela: assinaturas (3FN - vincula estabelecimento a plano)
-- ----------------------------------------------------------
CREATE TABLE assinaturas (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    estabelecimento_id CHAR(36) NOT NULL,
    plano_id CHAR(36) NOT NULL,
    status ENUM('ativa', 'cancelada', 'vencida', 'pendente') DEFAULT 'pendente',
    ciclo ENUM('mensal', 'anual') DEFAULT 'mensal',
    data_inicio DATE NOT NULL,
    data_fim DATE,
    data_proxima_cobranca DATE,
    forma_pagamento ENUM('cartao', 'pix', 'boleto'),
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (estabelecimento_id) REFERENCES estabelecimentos(id) ON DELETE CASCADE,
    FOREIGN KEY (plano_id) REFERENCES planos_assinatura(id) ON DELETE RESTRICT,
    INDEX idx_assinaturas_estabelecimento (estabelecimento_id),
    INDEX idx_assinaturas_status (status)
) ENGINE=InnoDB COMMENT='Assinaturas ativas/vencidas - base para MRR';

-- ----------------------------------------------------------
-- Tabela: pagamentos (3FN - registro financeiro polimórfico)
-- ----------------------------------------------------------
CREATE TABLE pagamentos (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    agendamento_id CHAR(36) COMMENT 'FK para agendamento (NULL se pagamento de assinatura)',
    assinatura_id CHAR(36) COMMENT 'FK para assinatura (NULL se pagamento de agendamento)',
    estabelecimento_id CHAR(36) NOT NULL,
    valor DECIMAL(10,2) NOT NULL,
    metodo ENUM('pix', 'cartao_credito', 'cartao_debito', 'dinheiro') NOT NULL,
    status ENUM('pendente', 'pago', 'estornado', 'falhou') DEFAULT 'pendente',
    transaction_id VARCHAR(100) COMMENT 'ID do gateway (MercadoPago, Stripe, etc)',
    dados_gateway JSON COMMENT 'Response completo do gateway',
    data_pagamento TIMESTAMP NULL COMMENT 'Quando foi confirmado',
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id) ON DELETE SET NULL,
    FOREIGN KEY (assinatura_id) REFERENCES assinaturas(id) ON DELETE SET NULL,
    FOREIGN KEY (estabelecimento_id) REFERENCES estabelecimentos(id) ON DELETE CASCADE,
    INDEX idx_pagamentos_estabelecimento (estabelecimento_id),
    INDEX idx_pagamentos_status (status),
    INDEX idx_pagamentos_data (data_criacao),
    INDEX idx_pagamentos_estab_data_status (estabelecimento_id, data_pagamento, status)
) ENGINE=InnoDB COMMENT='Pagamentos de agendamentos e assinaturas';

-- ----------------------------------------------------------
-- Tabela: publicacoes_feed (3FN - feed social por estabelecimento)
-- ----------------------------------------------------------
CREATE TABLE publicacoes_feed (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    estabelecimento_id CHAR(36) NOT NULL,
    autor_id CHAR(36) NOT NULL,
    legenda VARCHAR(500),
    arquivo_url VARCHAR(500) COMMENT 'URL da imagem/video (Storage)',
    tipo ENUM('imagem', 'video') NOT NULL,
    curtidas INT DEFAULT 0 COMMENT 'Contador desnormalizado',
    compartilhamentos INT DEFAULT 0 COMMENT 'Contador desnormalizado',
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (estabelecimento_id) REFERENCES estabelecimentos(id) ON DELETE CASCADE,
    FOREIGN KEY (autor_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    INDEX idx_feed_estabelecimento (estabelecimento_id),
    INDEX idx_feed_data (data_criacao DESC)
) ENGINE=InnoDB COMMENT='Feed social interno por estabelecimento';

-- ----------------------------------------------------------
-- Tabela: notificacoes (3FN - sistema de notificações assíncronas)
-- ----------------------------------------------------------
CREATE TABLE notificacoes (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    usuario_id CHAR(36) NOT NULL,
    tipo ENUM('agendamento', 'pagamento', 'avaliacao', 'mensagem', 'sistema') NOT NULL,
    titulo VARCHAR(100) NOT NULL,
    mensagem VARCHAR(500) NOT NULL,
    lida BOOLEAN DEFAULT FALSE,
    dados_extras JSON COMMENT 'Dados adicionais (ids, links)',
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    INDEX idx_notificacoes_usuario_lida (usuario_id, lida) COMMENT 'Badge não lidas',
    INDEX idx_notificacoes_data (data_criacao DESC)
) ENGINE=InnoDB COMMENT='Notificações por usuário';

-- ----------------------------------------------------------
-- Tabelas de apoio: horarios_funcionamento, bloqueios_agenda
-- ----------------------------------------------------------
CREATE TABLE horarios_funcionamento (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    estabelecimento_id CHAR(36) NOT NULL,
    dia_semana TINYINT NOT NULL CHECK (dia_semana BETWEEN 0 AND 6) COMMENT '0=Dom, 1=Seg, ..., 6=Sáb',
    hora_abertura TIME NOT NULL,
    hora_fechamento TIME NOT NULL,
    ativo BOOLEAN DEFAULT TRUE,
    FOREIGN KEY (estabelecimento_id) REFERENCES estabelecimentos(id) ON DELETE CASCADE,
    UNIQUE KEY uk_horario_estabelecimento_dia (estabelecimento_id, dia_semana)
) ENGINE=InnoDB COMMENT='Horários de funcionamento por dia da semana';

CREATE TABLE bloqueios_agenda (
    id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
    profissional_id CHAR(36) NOT NULL,
    data_hora_inicio DATETIME NOT NULL,
    data_hora_fim DATETIME NOT NULL,
    motivo VARCHAR(200) COMMENT 'Férias, Manutenção, Pessoal',
    data_criacao TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (profissional_id) REFERENCES profissionais(id) ON DELETE CASCADE,
    INDEX idx_bloqueios_profissional_data (profissional_id, data_hora_inicio)
) ENGINE=InnoDB COMMENT='Bloqueios de horário por profissional (férias, manutenção)';

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- ----------------------------------------------------------
-- Trigger Anti-Overbooking INSERT (Impede agendamentos sobrepostos na criação)
-- Lógica: inicio1 < fim2 E fim1 > inicio2
-- ----------------------------------------------------------
DELIMITER $$

CREATE TRIGGER trg_anti_overbooking_insert
BEFORE INSERT ON agendamentos
FOR EACH ROW
BEGIN
    DECLARE conflitos INT DEFAULT 0;

    SELECT COUNT(*) INTO conflitos
    FROM agendamentos
    WHERE profissional_id = NEW.profissional_id
      AND status IN ('agendado', 'confirmado', 'em_andamento')
      AND data_hora_inicio < NEW.data_hora_fim
      AND data_hora_fim > NEW.data_hora_inicio;

    IF conflitos > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Conflito de horário: profissional já possui agendamento neste período';
    END IF;
END$$

-- ----------------------------------------------------------
-- Trigger Anti-Overbooking UPDATE (Impede overbooking ao editar/mover agendamento)
-- ----------------------------------------------------------
CREATE TRIGGER trg_anti_overbooking_update
BEFORE UPDATE ON agendamentos
FOR EACH ROW
BEGIN
    DECLARE conflitos INT DEFAULT 0;

    IF NEW.data_hora_inicio <> OLD.data_hora_inicio
       OR NEW.data_hora_fim <> OLD.data_hora_fim
       OR NEW.profissional_id <> OLD.profissional_id THEN

        SELECT COUNT(*) INTO conflitos
        FROM agendamentos
        WHERE profissional_id = NEW.profissional_id
          AND id != NEW.id
          AND status IN ('agendado', 'confirmado', 'em_andamento')
          AND data_hora_inicio < NEW.data_hora_fim
          AND data_hora_fim > NEW.data_hora_inicio;

        IF conflitos > 0 THEN
            SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Conflito de horário: profissional já possui agendamento neste período';
        END IF;
    END IF;
END$$

-- ----------------------------------------------------------
-- Triggers de Avaliação (Mantêm estabelecimentos.avaliacao atualizado)
-- ----------------------------------------------------------
CREATE TRIGGER trg_avaliacao_after_insert
AFTER INSERT ON avaliacoes
FOR EACH ROW
BEGIN
    UPDATE estabelecimentos
    SET avaliacao = (
        SELECT ROUND(AVG(estrelas), 2)
        FROM avaliacoes
        WHERE estabelecimento_id = NEW.estabelecimento_id
    )
    WHERE id = NEW.estabelecimento_id;
END$$

CREATE TRIGGER trg_avaliacao_after_update
AFTER UPDATE ON avaliacoes
FOR EACH ROW
BEGIN
    UPDATE estabelecimentos
    SET avaliacao = (
        SELECT ROUND(AVG(estrelas), 2)
        FROM avaliacoes
        WHERE estabelecimento_id = NEW.estabelecimento_id
    )
    WHERE id = NEW.estabelecimento_id;
END$$

CREATE TRIGGER trg_avaliacao_after_delete
AFTER DELETE ON avaliacoes
FOR EACH ROW
BEGIN
    UPDATE estabelecimentos
    SET avaliacao = (
        SELECT COALESCE(ROUND(AVG(estrelas), 2), 0.00)
        FROM avaliacoes
        WHERE estabelecimento_id = OLD.estabelecimento_id
    )
    WHERE id = OLD.estabelecimento_id;
END$$

DELIMITER ;

-- ============================================================================
-- PROCEDURES E FUNCTIONS
-- ============================================================================

DELIMITER $$

-- ----------------------------------------------------------
-- Procedure: Calcular Slots Livres do Dia (Para Backend - Agenda/Kanban)
-- Uso: CALL sp_slots_livres('profissional_id', '2026-12-01', 30, '08:00:00', '20:00:00');
-- ----------------------------------------------------------
CREATE PROCEDURE sp_slots_livres(
    IN p_profissional_id CHAR(36),
    IN p_data DATE,
    IN p_duracao_minutos INT,
    IN p_hora_inicio TIME,
    IN p_hora_fim TIME
)
BEGIN
    -- CTE com slots gerados (a cada 30 min)
    WITH RECURSIVE slots AS (
        SELECT
            CAST(CONCAT(p_data, ' ', p_hora_inicio) AS DATETIME) AS inicio,
            CAST(CONCAT(p_data, ' ', ADDTIME(p_hora_inicio, SEC_TO_TIME(p_duracao_minutos * 60))) AS DATETIME) AS fim
        UNION ALL
        SELECT
            ADDTIME(inicio, '00:30:00'),
            ADDTIME(fim, '00:30:00')
        FROM slots
        WHERE fim < CAST(CONCAT(p_data, ' ', p_hora_fim) AS DATETIME)
    ),
    agendamentos_dia AS (
        SELECT data_hora_inicio, data_hora_fim
        FROM agendamentos
        WHERE profissional_id = p_profissional_id
          AND DATE(data_hora_inicio) = p_data
          AND status IN ('agendado', 'confirmado', 'em_andamento')
    ),
    bloqueios_dia AS (
        SELECT data_hora_inicio, data_hora_fim
        FROM bloqueios_agenda
        WHERE profissional_id = p_profissional_id
          AND DATE(data_hora_inicio) = p_data
    ),
    horarios_func AS (
        SELECT hora_abertura, hora_fechamento
        FROM horarios_funcionamento
        WHERE estabelecimento_id = (SELECT estabelecimento_id FROM profissionais WHERE id = p_profissional_id)
          AND dia_semana = WEEKDAY(p_data)
          AND ativo = TRUE
    )
    SELECT
        s.inicio AS slot_inicio,
        s.fim AS slot_fim,
        CASE
            WHEN EXISTS (
                SELECT 1 FROM agendamentos_dia a
                WHERE a.data_hora_inicio < s.fim AND a.data_hora_fim > s.inicio
            ) THEN 'ocupado'
            WHEN EXISTS (
                SELECT 1 FROM bloqueios_dia b
                WHERE b.data_hora_inicio < s.fim AND b.data_hora_fim > s.inicio
            ) THEN 'bloqueado'
            ELSE 'livre'
        END AS status
    FROM slots s
    WHERE (SELECT COUNT(*) FROM horarios_func) = 0
       OR (s.inicio >= CAST(CONCAT(p_data, ' ', (SELECT hora_abertura FROM horarios_func)) AS DATETIME)
           AND s.fim <= CAST(CONCAT(p_data, ' ', (SELECT hora_fechamento FROM horarios_func)) AS DATETIME));
END$$

-- ----------------------------------------------------------
-- Procedure: Atualizar Avaliação Média do Estabelecimento
-- ----------------------------------------------------------
CREATE PROCEDURE sp_atualizar_avaliacao_estabelecimento(
    IN p_estabelecimento_id CHAR(36)
)
BEGIN
    UPDATE estabelecimentos
    SET avaliacao = (
        SELECT COALESCE(ROUND(AVG(estrelas), 2), 0.00)
        FROM avaliacoes
        WHERE estabelecimento_id = p_estabelecimento_id
    )
    WHERE id = p_estabelecimento_id;
END$$

-- ----------------------------------------------------------
-- Procedure: Faturamento Mensal (Para Dashboard Financeiro)
-- ----------------------------------------------------------
CREATE PROCEDURE sp_faturamento_mensal(
    IN p_estabelecimento_id CHAR(36),
    IN p_meses INT DEFAULT 6
)
BEGIN
    SELECT
        DATE_FORMAT(data_pagamento, '%Y-%m') AS mes,
        COUNT(*) AS total_transacoes,
        SUM(valor) AS faturamento_total,
        AVG(valor) AS ticket_medio
    FROM pagamentos
    WHERE estabelecimento_id = p_estabelecimento_id
      AND status = 'pago'
      AND data_pagamento >= DATE_SUB(
          (SELECT MAX(data_pagamento) FROM pagamentos WHERE status = 'pago'),
          INTERVAL p_meses MONTH
      )
    GROUP BY DATE_FORMAT(data_pagamento, '%Y-%m')
    ORDER BY mes DESC;
END$$

-- ----------------------------------------------------------
-- Function: Verificar Disponibilidade Rápida (Para Frontend Tempo Real)
-- Retorna 1 (livre) ou 0 (ocupado)
-- Uso: SELECT fn_verificar_disponibilidade('prof_id', '2026-12-01 10:00:00', '2026-12-01 10:30:00');
-- ----------------------------------------------------------
CREATE FUNCTION fn_verificar_disponibilidade(
    p_profissional_id CHAR(36),
    p_inicio DATETIME,
    p_fim DATETIME
) RETURNS BOOLEAN
READS SQL DATA
DETERMINISTIC
BEGIN
    DECLARE conflitos INT DEFAULT 0;

    SELECT COUNT(*) INTO conflitos
    FROM agendamentos
    WHERE profissional_id = p_profissional_id
      AND status IN ('agendado', 'confirmado', 'em_andamento')
      AND data_hora_inicio < p_fim
      AND data_hora_fim > p_inicio;

    RETURN conflitos = 0;
END$$

DELIMITER ;

-- ============================================================================
-- SEÇÃO 2: DML - DATA MANIPULATION LANGUAGE (Dados de Teste Realistas)
-- ============================================================================

-- ----------------------------------------------------------
-- Usuários (9 registros) - Senhas: bcrypt hash de "Senha123" (cost 12)
-- Hash: $2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S
-- ----------------------------------------------------------
INSERT INTO usuarios (id, nome, email, senha_hash, telefone, tipo, estabelecimento_id) VALUES
-- Admin do sistema
('00000000-0000-0000-0000-000000000001', 'Admin Sistema', 'admin@corterapido.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', '(31) 99999-0001', 'admin', NULL),
-- Estabelecimento 1: Barbearia do Carlos (Centro)
('11111111-1111-1111-1111-111111111111', 'Carlos Silva', 'carlos@barbeariadocarlos.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', '(31) 99999-1111', 'estabelecimento', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
-- Estabelecimento 2: Cortes & Barba BH (Savassi)
('22222222-2222-2222-2222-222222222222', 'Roberto Santos', 'roberto@cortesbarbabh.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', '(31) 99999-2222', 'estabelecimento', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
-- Estabelecimento 3: Barber Shop Barreiro (Barreiro)
('33333333-3333-3333-3333-333333333333', 'Marcos Oliveira', 'marcos@barbershopbarreiro.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', '(31) 99999-3333', 'estabelecimento', 'cccccccc-cccc-cccc-cccc-cccccccccccc'),
-- Profissionais com login
('44444444-4444-4444-4444-444444444444', 'João Barbeiro', 'joao@barbeiro.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', '(31) 98888-4444', 'profissional', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
('55555555-5555-5555-5555-555555555555', 'Pedro Cabeleireiro', 'pedro@cabeleireiro.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', '(31) 98888-5555', 'profissional', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
-- Clientes
('66666666-6666-6666-6666-666666666666', 'Ana Cliente', 'ana@cliente.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', '(31) 97777-6666', 'cliente', NULL),
('77777777-7777-7777-7777-777777777777', 'Bruno Cliente', 'bruno@cliente.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', '(31) 97777-7777', 'cliente', NULL),
('88888888-8888-8888-8888-888888888888', 'Carla Cliente', 'carla@cliente.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S', '(31) 97777-8888', 'cliente', NULL);

-- ----------------------------------------------------------
-- Estabelecimentos (3 em Belo Horizonte - bairros reais)
-- ----------------------------------------------------------
INSERT INTO estabelecimentos (id, slug, nome, responsavel, cidade, nicho, whatsapp, endereco, sobre, latitude, longitude, tema_cor, tema_layout, tema_titulo, tema_subtitulo, tempo_medio_atendimento, permite_auto_edicao, configuracao_pix_modo, configuracao_pix_chave, configuracao_pix_percentual_sinal, taxa_fidelidade, avaliacao, status) VALUES
-- Barbearia do Carlos - Centro (Tradicional)
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'barbearia-do-carlos', 'Barbearia do Carlos', 'Carlos Silva', 'Belo Horizonte', 'Barbearia', '(31) 99999-1111', 'Av. Afonso Pena, 1000 - Centro, Belo Horizonte - MG', 'Tradicional barbearia no centro de BH, cortes clássicos e barba.', -19.9227, -43.9451, '#8B4513', 'classico', 'Barbearia do Carlos', 'Tradição e estilo desde 2010', 30, TRUE, 'obrigatorio', 'carlos@barbeariadocarlos.com', 50, 10, 4.8, 'aprovado'),
-- Cortes & Barba BH - Savassi (Moderno)
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'cortes-barra-bh', 'Cortes & Barba BH', 'Roberto Santos', 'Belo Horizonte', 'Barbearia', '(31) 99999-2222', 'Rua dos Inconfidentes, 500 - Savassi, Belo Horizonte - MG', 'Barbearia moderna na Savassi com ambiente descontraído.', -19.9333, -43.9378, '#1A1A2E', 'moderno', 'Cortes & Barba', 'Seu estilo, nossa arte', 40, FALSE, 'opcional', 'roberto@cortesbarbabh.com', 30, 5, 4.5, 'aprovado'),
-- Barber Shop Barreiro - Barreiro (Econômico)
('cccccccc-cccc-cccc-cccc-cccccccccccc', 'barber-shop-barreiro', 'Barber Shop Barreiro', 'Marcos Oliveira', 'Belo Horizonte', 'Barbearia', '(31) 99999-3333', 'Av. Sinfrônio Brochado, 1200 - Barreiro, Belo Horizonte - MG', 'Barbearia no Barreiro, atendimento familiar e preço justo.', -19.9789, -43.9987, '#2D5016', 'minimalista', 'Barber Shop', 'Corte rápido, estilo duradouro', 25, TRUE, 'desativado', NULL, 0, 0, 4.2, 'aprovado');

-- ----------------------------------------------------------
-- Horários de Funcionamento (18 registros - 6 por estabelecimento)
-- Dia da semana: 0=Dom, 1=Seg, 2=Ter, 3=Qua, 4=Qui, 5=Sex, 6=Sáb
-- ----------------------------------------------------------
INSERT INTO horarios_funcionamento (estabelecimento_id, dia_semana, hora_abertura, hora_fechamento) VALUES
-- Barbearia do Carlos: Seg-Sex 8h-20h, Sáb 8h-18h, Dom fechado
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, '08:00:00', '20:00:00'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 2, '08:00:00', '20:00:00'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 3, '08:00:00', '20:00:00'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 4, '08:00:00', '20:00:00'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 5, '08:00:00', '20:00:00'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 6, '08:00:00', '18:00:00'),
-- Cortes & Barba BH: Seg-Sex 9h-21h, Sáb 9h-19h, Dom fechado
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1, '09:00:00', '21:00:00'),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 2, '09:00:00', '21:00:00'),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 3, '09:00:00', '21:00:00'),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 4, '09:00:00', '21:00:00'),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 5, '09:00:00', '21:00:00'),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 6, '09:00:00', '19:00:00'),
-- Barber Shop Barreiro: Seg-Sex 8h-19h, Sáb 8h-16h, Dom fechado
('cccccccc-cccc-cccc-cccc-cccccccccccc', 1, '08:00:00', '19:00:00'),
('cccccccc-cccc-cccc-cccc-cccccccccccc', 2, '08:00:00', '19:00:00'),
('cccccccc-cccc-cccc-cccc-cccccccccccc', 3, '08:00:00', '19:00:00'),
('cccccccc-cccc-cccc-cccc-cccccccccccc', 4, '08:00:00', '19:00:00'),
('cccccccc-cccc-cccc-cccc-cccccccccccc', 5, '08:00:00', '19:00:00'),
('cccccccc-cccc-cccc-cccc-cccccccccccc', 6, '08:00:00', '16:00:00');

-- ----------------------------------------------------------
-- Profissionais (7 registros - 2 com login, 5 sem)
-- ----------------------------------------------------------
INSERT INTO profissionais (id, estabelecimento_id, usuario_id, nome, email, telefone, especialidades, ativo) VALUES
-- Barbearia do Carlos
('p1111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444', 'João Barbeiro', 'joao@barbeiro.com', '(31) 98888-4444', '["Corte Clássico", "Barba", "Degradê"]', TRUE),
('p2222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', NULL, 'José Silva', NULL, '(31) 98888-2222', '["Corte Clássico", "Bigode"]', TRUE),
('p3333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', NULL, 'Antonio Carlos', NULL, '(31) 98888-3333', '["Corte Social", "Barba", "Sobrancelha"]', TRUE),
-- Cortes & Barba BH
('p4444444-4444-4444-4444-444444444444', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '55555555-5555-5555-5555-555555555555', 'Pedro Cabeleireiro', 'pedro@cabeleireiro.com', '(31) 98888-5555', '["Corte Moderno", "Barba Desenhada", "Coloração"]', TRUE),
('p5555555-5555-5555-5555-555555555555', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', NULL, 'Lucas Andrade', NULL, '(31) 98888-6666', '["Corte Social", "Barba"]', TRUE),
-- Barber Shop Barreiro
('p6666666-6666-6666-6666-666666666666', 'cccccccc-cccc-cccc-cccc-cccccccccccc', NULL, 'Marcos Junior', NULL, '(31) 98888-7777', '["Corte Clássico", "Barba", "Corte Infantil"]', TRUE),
('p7777777-7777-7777-7777-777777777777', 'cccccccc-cccc-cccc-cccc-cccccccccccc', NULL, 'Rafael Santos', NULL, '(31) 98888-8888', '["Corte Social", "Degradê", "Barba"]', TRUE);

-- ----------------------------------------------------------
-- Serviços (14 registros - preços e durações variados)
-- ----------------------------------------------------------
INSERT INTO servicos (id, estabelecimento_id, nome, descricao, preco, duracao_minutos, ordem_exibicao, ativo) VALUES
-- Barbearia do Carlos (5 serviços)
('s1111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Corte Clássico', 'Corte tradicional com tesoura e máquina', 35.00, 30, 1, TRUE),
('s2222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Barba Completa', 'Barba com toalha quente e navalha', 25.00, 20, 2, TRUE),
('s3333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Corte + Barba', 'Combo corte clássico e barba completa', 55.00, 45, 3, TRUE),
('s4444444-4444-4444-4444-444444444444', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Degradê / Fade', 'Corte degradê profissional', 40.00, 35, 4, TRUE),
('s5555555-5555-5555-5555-555555555555', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Sobrancelha', 'Design de sobrancelha masculina', 15.00, 10, 5, TRUE),
-- Cortes & Barba BH (4 serviços)
('s6666666-6666-6666-6666-666666666666', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Corte Moderno', 'Corte com acabamento moderno', 45.00, 40, 1, TRUE),
('s7777777-7777-7777-7777-777777777777', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Barba Desenhada', 'Barba com design personalizado', 30.00, 25, 2, TRUE),
('s8888888-8888-8888-8888-888888888888', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Coloração', 'Coloração de cabelo/barba', 60.00, 50, 3, TRUE),
('s9999999-9999-9999-9999-999999999999', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Corte + Barba + Sobrancelha', 'Combo completo', 85.00, 60, 4, TRUE),
-- Barber Shop Barreiro (4 serviços)
('saaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'Corte Clássico', 'Corte tradicional barbeiro', 25.00, 25, 1, TRUE),
('sbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'Barba', 'Barba simples', 15.00, 15, 2, TRUE),
('sccccccc-cccc-cccc-cccc-cccccccccccc', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'Corte + Barba', 'Combo econômico', 35.00, 35, 3, TRUE),
('sddddddd-dddd-dddd-dddd-dddddddddddd', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'Corte Infantil', 'Corte para crianças até 12 anos', 20.00, 20, 4, TRUE);

-- ----------------------------------------------------------
-- Agendamentos (15 registros - base: 2026-12-01 terça-feira)
-- 5 passados (concluídos) + 10 futuros (agendado/confirmado)
-- ----------------------------------------------------------
INSERT INTO agendamentos (id, estabelecimento_id, profissional_id, cliente_id, data_hora_inicio, data_hora_fim, status, observacoes, valor_total) VALUES
-- Barbearia do Carlos - Passados (concluídos)
('ag111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'p1111111-1111-1111-1111-111111111111', '66666666-6666-6666-6666-666666666666', '2026-11-25 10:00:00', '2026-11-25 10:30:00', 'concluido', NULL, 35.00),
('ag222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'p1111111-1111-1111-1111-111111111111', '77777777-7777-7777-7777-777777777777', '2026-11-26 14:00:00', '2026-11-26 14:45:00', 'concluido', 'Cliente prefere degradê baixo', 55.00),
('ag333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'p2222222-2222-2222-2222-222222222222', '88888888-8888-8888-8888-888888888888', '2026-11-27 09:00:00', '2026-11-27 09:20:00', 'concluido', NULL, 25.00),
('ag444444-4444-4444-4444-444444444444', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'p3333333-3333-3333-3333-333333333333', '66666666-6666-6666-6666-666666666666', '2026-11-28 16:00:00', '2026-11-28 16:35:00', 'concluido', NULL, 40.00),
('ag555555-5555-5555-5555-555555555555', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'p1111111-1111-1111-1111-111111111111', '77777777-7777-7777-7777-777777777777', '2026-11-29 11:00:00', '2026-11-29 11:30:00', 'concluido', NULL, 35.00),
-- Barbearia do Carlos - Futuros
('ag666666-6666-6666-6666-666666666666', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'p1111111-1111-1111-1111-111111111111', '66666666-6666-6666-6666-666666666666', '2026-12-01 09:00:00', '2026-12-01 09:30:00', 'agendado', NULL, 35.00),
('ag777777-7777-7777-7777-777777777777', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'p2222222-2222-2222-2222-222222222222', '77777777-7777-7777-7777-777777777777', '2026-12-01 10:00:00', '2026-12-01 10:20:00', 'confirmado', NULL, 25.00),
('ag888888-8888-8888-8888-888888888888', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'p3333333-3333-3333-3333-333333333333', '88888888-8888-8888-8888-888888888888', '2026-12-01 14:00:00', '2026-12-01 14:45:00', 'agendado', 'Aniversário do cliente', 55.00),
('ag999999-9999-9999-9999-999999999999', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'p1111111-1111-1111-1111-111111111111', '66666666-6666-6666-6666-666666666666', '2026-12-02 15:00:00', '2026-12-02 15:30:00', 'agendado', NULL, 35.00),
('agaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'p2222222-2222-2222-2222-222222222222', '77777777-7777-7777-7777-777777777777', '2026-12-03 08:30:00', '2026-12-03 09:05:00', 'agendado', NULL, 40.00),
-- Cortes & Barba BH
('agbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'p4444444-4444-4444-4444-444444444444', '66666666-6666-6666-6666-666666666666', '2026-11-25 15:00:00', '2026-11-25 15:40:00', 'concluido', NULL, 45.00),
('agcccccc-cccc-cccc-cccc-cccccccccccc', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'p5555555-5555-5555-5555-555555555555', '77777777-7777-7777-7777-777777777777', '2026-12-01 11:00:00', '2026-12-01 11:25:00', 'agendado', NULL, 30.00),
-- Barber Shop Barreiro
('agdddddd-dddd-dddd-dddd-dddddddddddd', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'p6666666-6666-6666-6666-666666666666', '88888888-8888-8888-8888-888888888888', '2026-11-26 10:00:00', '2026-11-26 10:25:00', 'concluido', NULL, 25.00),
('ageeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'p7777777-7777-7777-7777-777777777777', '66666666-6666-6666-6666-666666666666', '2026-12-01 09:30:00', '2026-12-01 10:00:00', 'agendado', NULL, 35.00);

-- ----------------------------------------------------------
-- Itens de Agendamento (16 registros - PREÇOS CONGELADOS)
-- Auditoría: preço no momento do agendamento, não muda se servicos.preco mudar
-- ----------------------------------------------------------
INSERT INTO item_agendamento (id, agendamento_id, servico_id, quantidade, preco_unitario, subtotal) VALUES
-- Barbearia do Carlos
('ia111111-1111-1111-1111-111111111111', 'ag111111-1111-1111-1111-111111111111', 's1111111-1111-1111-1111-111111111111', 1, 35.00, 35.00),
('ia222222-2222-2222-2222-222222222222', 'ag222222-2222-2222-2222-222222222222', 's1111111-1111-1111-1111-111111111111', 1, 35.00, 35.00),
('ia222223-2222-2222-2222-222222222222', 'ag222222-2222-2222-2222-222222222222', 's2222222-2222-2222-2222-222222222222', 1, 25.00, 25.00),
('ia333333-3333-3333-3333-333333333333', 'ag333333-3333-3333-3333-333333333333', 's2222222-2222-2222-2222-222222222222', 1, 25.00, 25.00),
('ia444444-4444-4444-4444-444444444444', 'ag444444-4444-4444-4444-444444444444', 's4444444-4444-4444-4444-444444444444', 1, 40.00, 40.00),
('ia555555-5555-5555-5555-555555555555', 'ag555555-5555-5555-5555-555555555555', 's1111111-1111-1111-1111-111111111111', 1, 35.00, 35.00),
('ia666666-6666-6666-6666-666666666666', 'ag666666-6666-6666-6666-666666666666', 's1111111-1111-1111-1111-111111111111', 1, 35.00, 35.00),
('ia777777-7777-7777-7777-777777777777', 'ag777777-7777-7777-7777-777777777777', 's2222222-2222-2222-2222-222222222222', 1, 25.00, 25.00),
('ia888888-8888-8888-8888-888888888888', 'ag888888-8888-8888-8888-888888888888', 's1111111-1111-1111-1111-111111111111', 1, 35.00, 35.00),
('ia888889-8888-8888-8888-888888888888', 'ag888888-8888-8888-8888-888888888888', 's2222222-2222-2222-2222-222222222222', 1, 25.00, 25.00),
('ia999999-9999-9999-9999-999999999999', 'ag999999-9999-9999-9999-999999999999', 's1111111-1111-1111-1111-111111111111', 1, 35.00, 35.00),
('iaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'agaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 's4444444-4444-4444-4444-444444444444', 1, 40.00, 40.00),
-- Cortes & Barba BH
('ibbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'agbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 's6666666-6666-6666-6666-666666666666', 1, 45.00, 45.00),
('iccccccc-cccc-cccc-cccc-cccccccccccc', 'agcccccc-cccc-cccc-cccc-cccccccccccc', 's7777777-7777-7777-7777-777777777777', 1, 30.00, 30.00),
-- Barber Shop Barreiro
('iddddddd-dddd-dddd-dddd-dddddddddddd', 'agdddddd-dddd-dddd-dddd-dddddddddddd', 'saaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, 25.00, 25.00),
('ieeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'ageeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'sccccccc-cccc-cccc-cccc-cccccccccccc', 1, 35.00, 35.00);

-- ----------------------------------------------------------
-- Avaliações (6 registros - todas com comentários)
-- ----------------------------------------------------------
INSERT INTO avaliacoes (id, agendamento_id, estabelecimento_id, cliente_id, profissional_id, estrelas, comentario) VALUES
('av111111-1111-1111-1111-111111111111', 'ag111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '66666666-6666-6666-6666-666666666666', 'p1111111-1111-1111-1111-111111111111', 5, 'Excelente corte, João é muito atencioso!'),
('av222222-2222-2222-2222-222222222222', 'ag222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '77777777-7777-7777-7777-777777777777', 'p1111111-1111-1111-1111-111111111111', 5, 'Melhor barbearia de BH, super recomendo'),
('av333333-3333-3333-3333-333333333333', 'ag333333-3333-3333-3333-333333333333', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '88888888-8888-8888-8888-888888888888', 'p2222222-2222-2222-2222-222222222222', 4, 'Barba bem feita, ambiente agradável'),
('av444444-4444-4444-4444-444444444444', 'ag444444-4444-4444-4444-444444444444', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '66666666-6666-6666-6666-666666666666', 'p3333333-3333-3333-3333-333333333333', 5, 'Degradê perfeito!'),
('av555555-5555-5555-5555-555555555555', 'agbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '66666666-6666-6666-6666-666666666666', 'p4444444-4444-4444-4444-444444444444', 4, 'Corte moderno, gostei do resultado'),
('av666666-6666-6666-6666-666666666666', 'agdddddd-dddd-dddd-dddd-dddddddddddd', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '88888888-8888-8888-8888-888888888888', 'p6666666-6666-6666-6666-666666666666', 4, 'Bom custo-benefício');

-- ----------------------------------------------------------
-- Planos de Assinatura (3 registros)
-- ----------------------------------------------------------
INSERT INTO planos_assinatura (id, nome, descricao, preco_mensal, preco_anual, limite_profissionais, limite_servicos, recursos, ativo) VALUES
('pl111111-1111-1111-1111-111111111111', 'Básico', 'Para barbearias pequenas', 99.00, 990.00, 3, 10, '["Agendamentos", "Clientes", "Relatórios básicos"]', TRUE),
('pl222222-2222-2222-2222-222222222222', 'Profissional', 'Para barbearias em crescimento', 199.00, 1990.00, 10, 30, '["Agendamentos", "Clientes", "Relatórios avançados", "Marketing", "Fidelidade"]', TRUE),
('pl333333-3333-3333-3333-333333333333', 'Enterprise', 'Para redes de barbearia', 499.00, 4990.00, 50, 100, '["Tudo do Profissional", "Multi-unidades", "API", "Suporte prioritário"]', TRUE);

-- ----------------------------------------------------------
-- Assinaturas (3 registros - 2 ativas, 1 vencida)
-- ----------------------------------------------------------
INSERT INTO assinaturas (id, estabelecimento_id, plano_id, status, ciclo, data_inicio, data_fim, data_proxima_cobranca, forma_pagamento) VALUES
('as111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'pl222222-2222-2222-2222-222222222222', 'ativa', 'mensal', '2026-01-01', NULL, '2026-12-01', 'pix'),
('as222222-2222-2222-2222-222222222222', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'pl111111-1111-1111-1111-111111111111', 'ativa', 'anual', '2026-01-01', '2027-01-01', '2027-01-01', 'cartao'),
('as333333-3333-3333-3333-333333333333', 'cccccccc-cccc-cccc-cccc-cccccccccccc', 'pl111111-1111-1111-1111-111111111111', 'vencida', 'mensal', '2026-01-01', '2026-06-01', NULL, 'boleto');

-- ----------------------------------------------------------
-- Pagamentos (8 registros - múltiplos métodos)
-- ----------------------------------------------------------
INSERT INTO pagamentos (id, agendamento_id, assinatura_id, estabelecimento_id, valor, metodo, status, transaction_id, data_pagamento) VALUES
-- Pagamentos de agendamentos
('pg111111-1111-1111-1111-111111111111', 'ag111111-1111-1111-1111-111111111111', NULL, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 35.00, 'pix', 'pago', 'txn_001', '2026-11-25 10:30:00'),
('pg222222-2222-2222-2222-222222222222', 'ag222222-2222-2222-2222-222222222222', NULL, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 55.00, 'cartao_credito', 'pago', 'txn_002', '2026-11-26 14:45:00'),
('pg333333-3333-3333-3333-333333333333', 'ag333333-3333-3333-3333-333333333333', NULL, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 25.00, 'dinheiro', 'pago', 'txn_003', '2026-11-27 09:20:00'),
('pg444444-4444-4444-4444-444444444444', 'ag444444-4444-4444-4444-444444444444', NULL, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 40.00, 'pix', 'pago', 'txn_004', '2026-11-28 16:35:00'),
('pg555555-5555-5555-5555-555555555555', 'agbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', NULL, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 45.00, 'cartao_debito', 'pago', 'txn_005', '2026-11-25 15:40:00'),
('pg666666-6666-6666-6666-666666666666', 'agdddddd-dddd-dddd-dddd-dddddddddddd', NULL, 'cccccccc-cccc-cccc-cccc-cccccccccccc', 25.00, 'dinheiro', 'pago', 'txn_006', '2026-11-26 10:25:00'),
-- Pagamentos de assinaturas
('pg777777-7777-7777-7777-777777777777', NULL, 'as111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 199.00, 'pix', 'pago', 'txn_sub_001', '2026-11-01 10:00:00'),
('pg888888-8888-8888-8888-888888888888', NULL, 'as222222-2222-2222-2222-222222222222', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1990.00, 'cartao_credito', 'pago', 'txn_sub_002', '2026-01-01 10:00:00');

-- ----------------------------------------------------------
-- Publicações no Feed (3 registros)
-- ----------------------------------------------------------
INSERT INTO publicacoes_feed (id, estabelecimento_id, autor_id, legenda, arquivo_url, tipo, curtidas, compartilhamentos) VALUES
('pf111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'Novo degradê do João! 🔥', 'https://exemplo.com/foto1.jpg', 'imagem', 25, 3),
('pf222222-2222-2222-2222-222222222222', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'Promoção de natal: corte + barba por R$ 50!', 'https://exemplo.com/promo_natal.jpg', 'imagem', 42, 8),
('pf333333-3333-3333-3333-333333333333', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'Chegou coloração nova! Agende sua avaliação.', 'https://exemplo.com/coloracao.jpg', 'imagem', 18, 2);

-- ----------------------------------------------------------
-- Notificações (3 registros)
-- ----------------------------------------------------------
INSERT INTO notificacoes (id, usuario_id, tipo, titulo, mensagem, lida) VALUES
('nt111111-1111-1111-1111-111111111111', '66666666-6666-6666-6666-666666666666', 'agendamento', 'Agendamento confirmado', 'Seu agendamento para 01/12 às 09:00 foi confirmado', FALSE),
('nt222222-2222-2222-2222-222222222222', '77777777-7777-7777-7777-777777777777', 'agendamento', 'Lembrete: agendamento amanhã', 'Não esqueça: corte + barba amanhã às 10:00', FALSE),
('nt333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444444', 'sistema', 'Novo agendamento', 'Você tem um novo agendamento para 01/12 às 09:00', FALSE);

-- ============================================================================
-- EXEMPLOS DE UPDATE E DELETE (Para demonstração)
-- ============================================================================

-- UPDATE: Atualizar avaliação média do estabelecimento (trigger faz isso automaticamente)
UPDATE estabelecimentos e
SET avaliacao = (
    SELECT ROUND(AVG(estrelas), 2)
    FROM avaliacoes a
    WHERE a.estabelecimento_id = e.id
)
WHERE id IN ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'cccccccc-cccc-cccc-cccc-cccccccccccc');

-- UPDATE: Marcar agendamento como concluído
UPDATE agendamentos
SET status = 'concluido', data_atualizacao = NOW()
WHERE id = 'ag666666-6666-6666-6666-666666666666';

-- DELETE: Remover bloqueio de agenda antigo (manutenção)
DELETE FROM bloqueios_agenda
WHERE data_hora_fim < DATE_SUB(NOW(), INTERVAL 30 DAY);

-- DELETE: Desativar serviço (soft delete)
UPDATE servicos SET ativo = FALSE WHERE id = 's5555555-5555-5555-5555-555555555555';

-- ============================================================================
-- SEÇÃO 3: DQL - DATA QUERY LANGUAGE (8 Consultas Estratégicas)
-- ============================================================================

-- ----------------------------------------------------------
-- 1. Faturamento Mensal por Estabelecimento (Últimos 6 Meses)
-- Dashboard financeiro - evolução da receita
-- ----------------------------------------------------------
SELECT
    e.nome AS estabelecimento,
    DATE_FORMAT(p.data_pagamento, '%Y-%m') AS mes,
    COUNT(p.id) AS total_transacoes,
    SUM(p.valor) AS faturamento_total,
    AVG(p.valor) AS ticket_medio
FROM pagamentos p
JOIN estabelecimentos e ON p.estabelecimento_id = e.id
WHERE p.status = 'pago'
  AND p.data_pagamento >= DATE_SUB(
      (SELECT MAX(data_pagamento) FROM pagamentos WHERE status = 'pago'),
      INTERVAL 6 MONTH
  )
GROUP BY e.id, e.nome, DATE_FORMAT(p.data_pagamento, '%Y-%m')
ORDER BY e.nome, mes DESC;

-- ----------------------------------------------------------
-- 2. Agenda do Dia por Profissional (Com Slots Livres)
-- Visualização Kanban/Calendário - agenda do dia com status
-- ----------------------------------------------------------
SELECT
    p.nome AS profissional,
    e.nome AS estabelecimento,
    a.data_hora_inicio,
    a.data_hora_fim,
    a.status,
    c.nome AS cliente,
    GROUP_CONCAT(s.nome SEPARATOR ', ') AS servicos,
    a.valor_total
FROM agendamentos a
JOIN profissionais p ON a.profissional_id = p.id
JOIN estabelecimentos e ON a.estabelecimento_id = e.id
LEFT JOIN usuarios c ON a.cliente_id = c.id
LEFT JOIN item_agendamento ia ON a.id = ia.agendamento_id
LEFT JOIN servicos s ON ia.servico_id = s.id
WHERE DATE(a.data_hora_inicio) = '2026-12-01'
  AND a.status IN ('agendado', 'confirmado', 'em_andamento')
GROUP BY a.id, p.nome, e.nome, a.data_hora_inicio, a.data_hora_fim, a.status, c.nome, a.valor_total
ORDER BY p.nome, a.data_hora_inicio;

-- ----------------------------------------------------------
-- 3. Ranking de Serviços Mais Solicitados (Últimos 30 Dias)
-- Gestão de cardápio - quais serviços trazem mais receita
-- ----------------------------------------------------------
SELECT
    s.nome AS servico,
    e.nome AS estabelecimento,
    COUNT(ia.id) AS quantidade_vendida,
    SUM(ia.subtotal) AS receita_total,
    AVG(ia.preco_unitario) AS preco_medio
FROM item_agendamento ia
JOIN servicos s ON ia.servico_id = s.id
JOIN agendamentos a ON ia.agendamento_id = a.id
JOIN estabelecimentos e ON a.estabelecimento_id = e.id
WHERE a.status = 'concluido'
  AND a.data_hora_inicio >= DATE_SUB(
      (SELECT MAX(data_hora_inicio) FROM agendamentos WHERE status = 'concluido'),
      INTERVAL 30 DAY
  )
GROUP BY s.id, s.nome, e.nome
ORDER BY quantidade_vendida DESC, receita_total DESC
LIMIT 10;

-- ----------------------------------------------------------
-- 4. Clientes Fiéis (Top 10 por Frequência e Valor)
-- Programa de fidelidade - identificar clientes VIP
-- ----------------------------------------------------------
SELECT
    c.nome AS cliente,
    c.email,
    COUNT(DISTINCT a.id) AS total_agendamentos,
    SUM(a.valor_total) AS valor_total_gasto,
    AVG(a.valor_total) AS ticket_medio,
    MAX(a.data_hora_inicio) AS ultimo_agendamento,
    DATEDIFF(
        (SELECT MAX(data_hora_inicio) FROM agendamentos),
        MAX(a.data_hora_inicio)
    ) AS dias_desde_ultimo
FROM agendamentos a
JOIN usuarios c ON a.cliente_id = c.id
WHERE a.status = 'concluido'
GROUP BY c.id, c.nome, c.email
HAVING total_agendamentos >= 2
ORDER BY total_agendamentos DESC, valor_total_gasto DESC
LIMIT 10;

-- ----------------------------------------------------------
-- 5. Horários de Pico (Por Hora do Dia)
-- Otimização de equipe - saber quando contratar mais profissionais
-- ----------------------------------------------------------
SELECT
    HOUR(data_hora_inicio) AS hora,
    COUNT(*) AS total_agendamentos,
    ROUND(COUNT(*) * 100.0 / (
        SELECT COUNT(*) FROM agendamentos WHERE status = 'concluido'
    ), 2) AS percentual
FROM agendamentos
WHERE status = 'concluido'
GROUP BY HOUR(data_hora_inicio)
ORDER BY total_agendamentos DESC;

-- ----------------------------------------------------------
-- 6. Planos Ativos vs Vencidos (Status das Assinaturas + MRR)
-- Gestão SaaS - saúde financeira recorrente (MRR)
-- ----------------------------------------------------------
SELECT
    pa.nome AS plano,
    COUNT(CASE WHEN a.status = 'ativa' THEN 1 END) AS ativas,
    COUNT(CASE WHEN a.status = 'vencida' THEN 1 END) AS vencidas,
    COUNT(CASE WHEN a.status = 'cancelada' THEN 1 END) AS canceladas,
    COUNT(CASE WHEN a.status = 'pendente' THEN 1 END) AS pendentes,
    SUM(CASE WHEN a.status = 'ativa' THEN pa.preco_mensal ELSE 0 END) AS mrr_atual
FROM assinaturas a
JOIN planos_assinatura pa ON a.plano_id = pa.id
GROUP BY pa.id, pa.nome
ORDER BY mrr_atual DESC;

-- ----------------------------------------------------------
-- 7. Avaliações Detalhadas por Estabelecimento
-- Reputação - monitorar satisfação e responder avaliações
-- ----------------------------------------------------------
SELECT
    e.nome AS estabelecimento,
    e.avaliacao AS media_geral,
    COUNT(av.id) AS total_avaliacoes,
    ROUND(AVG(av.estrelas), 2) AS media_calculada,
    COUNT(CASE WHEN av.estrelas = 5 THEN 1 END) AS cinco_estrelas,
    COUNT(CASE WHEN av.estrelas = 4 THEN 1 END) AS quatro_estrelas,
    COUNT(CASE WHEN av.estrelas <= 3 THEN 1 END) AS tres_ou_menos,
    GROUP_CONCAT(
        DISTINCT CASE WHEN av.comentario IS NOT NULL THEN av.comentario END
        SEPARATOR ' | '
    ) AS ultimos_comentarios
FROM estabelecimentos e
LEFT JOIN avaliacoes av ON e.id = av.estabelecimento_id
GROUP BY e.id, e.nome, e.avaliacao
ORDER BY media_calculada DESC, total_avaliacoes DESC;

-- ----------------------------------------------------------
-- 8. Auditoria de Preços Congelados (item_agendamento vs servicos Atual)
-- Compliance - verificar se preços praticados divergiram do cadastro atual
-- ----------------------------------------------------------
SELECT
    a.id AS agendamento_id,
    e.nome AS estabelecimento,
    s.nome AS servico,
    ia.preco_unitario AS preco_congelado,
    s.preco AS preco_atual,
    CASE
        WHEN ia.preco_unitario = s.preco THEN 'OK'
        WHEN ia.preco_unitario < s.preco THEN 'PREÇO_AUMENTOU'
        ELSE 'PREÇO_DIMINUIU'
    END AS status_preco,
    (s.preco - ia.preco_unitario) AS diferenca,
    a.data_hora_inicio
FROM item_agendamento ia
JOIN agendamentos a ON ia.agendamento_id = a.id
JOIN servicos s ON ia.servico_id = s.id
JOIN estabelecimentos e ON a.estabelecimento_id = e.id
WHERE a.status = 'concluido'
ORDER BY a.data_hora_inicio DESC;

-- ============================================================================
-- ÍNDICES ADICIONAIS DE APOIO ÀS CONSULTAS (Otimização)
-- ============================================================================

-- Para consulta 1 (faturamento)
CREATE INDEX idx_pagamentos_estab_data_status ON pagamentos(estabelecimento_id, data_pagamento, status);

-- Para consulta 2 (agenda dia)
CREATE INDEX idx_agendamentos_data_status ON agendamentos(DATE(data_hora_inicio), status);

-- Para consulta 3 (serviços vendidos)
CREATE INDEX idx_agendamentos_concluido_data ON agendamentos(status, data_hora_inicio);

-- Para consulta 5 (horários pico)
CREATE INDEX idx_agendamentos_hora ON agendamentos(HOUR(data_hora_inicio));

-- Para consulta 8 (auditoria)
CREATE INDEX idx_item_agendamento_servico ON item_agendamento(servico_id);

-- ============================================================================
-- VERIFICAÇÃO FINAL
-- ============================================================================

SELECT '=== TABELAS CRIADAS ===' AS info;
SHOW TABLES;

SELECT '=== CONTAGEM DE REGISTROS (Total esperado: 108) ===' AS info;
SELECT 'usuarios' AS tabela, COUNT(*) AS total FROM usuarios UNION ALL
SELECT 'estabelecimentos', COUNT(*) FROM estabelecimentos UNION ALL
SELECT 'profissionais', COUNT(*) FROM profissionais UNION ALL
SELECT 'servicos', COUNT(*) FROM servicos UNION ALL
SELECT 'agendamentos', COUNT(*) FROM agendamentos UNION ALL
SELECT 'item_agendamento', COUNT(*) FROM item_agendamento UNION ALL
SELECT 'avaliacoes', COUNT(*) FROM avaliacoes UNION ALL
SELECT 'planos_assinatura', COUNT(*) FROM planos_assinatura UNION ALL
SELECT 'assinaturas', COUNT(*) FROM assinaturas UNION ALL
SELECT 'pagamentos', COUNT(*) FROM pagamentos UNION ALL
SELECT 'publicacoes_feed', COUNT(*) FROM publicacoes_feed UNION ALL
SELECT 'notificacoes', COUNT(*) FROM notificacoes UNION ALL
SELECT 'horarios_funcionamento', COUNT(*) FROM horarios_funcionamento UNION ALL
SELECT 'bloqueios_agenda', COUNT(*) FROM bloqueios_agenda;

SELECT '=== TRIGGERS CRIADOS (5 esperados) ===' AS info;
SHOW TRIGGERS;

SELECT '=== PROCEDURES E FUNCTIONS (4 esperados) ===' AS info;
SHOW PROCEDURE STATUS WHERE Db = 'corte_rapido_a3';
SHOW FUNCTION STATUS WHERE Db = 'corte_rapido_a3';

-- ============================================================================
-- TESTE DO TRIGGER ANTI-OVERBOOKING (Deve falhar com ERRO 45000)
-- ============================================================================
-- Descomente para testar:
-- INSERT INTO agendamentos (id, estabelecimento_id, profissional_id, cliente_id, data_hora_inicio, data_hora_fim, status, valor_total)
-- VALUES ('test-overbooking', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'p1111111-1111-1111-1111-111111111111', '66666666-6666-6666-6666-666666666666', '2026-12-01 09:15:00', '2026-12-01 09:45:00', 'agendado', 35.00);
-- Deve retornar: ERROR 1644 (45000): Conflito de horário: profissional já possui agendamento neste período

-- ============================================================================
-- FIM DO SCRIPT - CORTE RÁPIDO A3
-- ============================================================================
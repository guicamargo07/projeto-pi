-- Aqui a gente deixa os totais prontos para o dashboard não precisar somar tudo de novo.
-- Os dados originais continuam em dadosCurso, e usamos BIGINT para caberem totais maiores.
-- Se um campo não tiver nenhum valor informado, SUM mantém NULL em vez de virar zero.
CREATE TABLE IF NOT EXISTS dashboardResumoCurso (
    anoCenso INT NOT NULL,
    cursoChave BIGINT NOT NULL,
    fkCurso INT,
    registros BIGINT NOT NULL,
    registrosComVagas BIGINT NOT NULL,
    registrosComOferta BIGINT NOT NULL,
    vagasOfertadas BIGINT,
    inscritos BIGINT,
    ingressantes BIGINT,
    matriculas BIGINT,
    concluintes BIGINT,
    matriculas0a17 BIGINT,
    matriculas18a24 BIGINT,
    matriculas25a29 BIGINT,
    matriculas30a34 BIGINT,
    matriculas35a39 BIGINT,
    matriculas40a49 BIGINT,
    matriculas50a59 BIGINT,
    matriculas60Mais BIGINT,
    PRIMARY KEY (anoCenso, cursoChave),
    INDEX idx_resumo_curso_ano (fkCurso, anoCenso)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS dashboardResumoAnual (
    anoCenso INT PRIMARY KEY,
    registros BIGINT NOT NULL,
    vagasOfertadas BIGINT,
    inscritos BIGINT,
    ingressantes BIGINT,
    matriculas BIGINT,
    concluintes BIGINT,
    instituicoes BIGINT,
    matriculas0a17 BIGINT,
    matriculas18a24 BIGINT,
    matriculas25a29 BIGINT,
    matriculas30a34 BIGINT,
    matriculas35a39 BIGINT,
    matriculas40a49 BIGINT,
    matriculas50a59 BIGINT,
    matriculas60Mais BIGINT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS dashboardResumoControle (
    id TINYINT PRIMARY KEY,
    arquivos BIGINT NOT NULL DEFAULT 0,
    linhas BIGINT NOT NULL DEFAULT 0,
    concluidas BIGINT NOT NULL DEFAULT 0,
    ultimaImportacao TIMESTAMP NULL,
    ultimoIdDadosCurso INT NOT NULL DEFAULT 0,
    atualizadoEm DATETIME(6) NULL,
    CONSTRAINT chk_dashboard_resumo_unico CHECK (id = 1)
) ENGINE=InnoDB;

INSERT IGNORE INTO dashboardResumoControle (id) VALUES (1);

-- Essa view junta os resumos com as informações de cursos, instituições e localidades.
-- A gente busca essas informações nos cadastros para montar os filtros do dashboard.
CREATE OR REPLACE SQL SECURITY INVOKER VIEW vw_dashboard_cursos AS
SELECT d.anoCenso, d.fkCurso, c.nomeCurso, c.areaGeral, c.modalidadeEnsino,
       i.idInstituicao, i.codigoIes, l.idLocalizacao, l.municipio, l.uf, l.regiao,
       d.registros, d.registrosComVagas, d.registrosComOferta,
       d.vagasOfertadas, d.inscritos, d.ingressantes, d.matriculas, d.concluintes,
       d.matriculas0a17, d.matriculas18a24, d.matriculas25a29, d.matriculas30a34,
       d.matriculas35a39, d.matriculas40a49, d.matriculas50a59, d.matriculas60Mais
FROM dashboardResumoCurso d
LEFT JOIN curso c ON c.idCurso = d.fkCurso
LEFT JOIN instituicao i ON i.idInstituicao = c.fkInstituicao
LEFT JOIN localizacao l ON l.idLocalizacao = i.fkLocalizacao;

-- Esses índices ajudam nas buscas tanto nos dados originais quanto nas tabelas de cada painel.
SET @indice_existe = (SELECT COUNT(*) FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'dadosCurso' AND index_name = 'idx_dadoscurso_curso_ano');
SET @sql_indice = IF(@indice_existe = 0,
    'CREATE INDEX idx_dadoscurso_curso_ano ON dadosCurso (fkCurso, anoCenso)', 'SELECT 1');
PREPARE stmt_indice FROM @sql_indice;
EXECUTE stmt_indice;
DEALLOCATE PREPARE stmt_indice;

SET @indice_existe = (SELECT COUNT(*) FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'curso' AND index_name = 'idx_curso_area_modalidade');
SET @sql_indice = IF(@indice_existe = 0,
    'CREATE INDEX idx_curso_area_modalidade ON curso (areaGeral, modalidadeEnsino)', 'SELECT 1');
PREPARE stmt_indice FROM @sql_indice;
EXECUTE stmt_indice;
DEALLOCATE PREPARE stmt_indice;

SET @indice_existe = (SELECT COUNT(*) FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'dashVisaoGeral' AND index_name = 'idx_dashgeral_ano_modalidade');
SET @sql_indice = IF(@indice_existe = 0,
    'CREATE INDEX idx_dashgeral_ano_modalidade ON dashVisaoGeral (anoCenso, modalidadeEnsino)', 'SELECT 1');
PREPARE stmt_indice FROM @sql_indice;
EXECUTE stmt_indice;
DEALLOCATE PREPARE stmt_indice;

SET @indice_existe = (SELECT COUNT(*) FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'dashRetencao' AND index_name = 'idx_dashretencao_ano_modalidade');
SET @sql_indice = IF(@indice_existe = 0,
    'CREATE INDEX idx_dashretencao_ano_modalidade ON dashRetencao (anoCenso, modalidadeEnsino)', 'SELECT 1');
PREPARE stmt_indice FROM @sql_indice;
EXECUTE stmt_indice;
DEALLOCATE PREPARE stmt_indice;

SET @indice_existe = (SELECT COUNT(*) FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'dashExpansao' AND index_name = 'idx_dashexpansao_ano_modalidade');
SET @sql_indice = IF(@indice_existe = 0,
    'CREATE INDEX idx_dashexpansao_ano_modalidade ON dashExpansao (anoCenso, modalidadeEnsino)', 'SELECT 1');
PREPARE stmt_indice FROM @sql_indice;
EXECUTE stmt_indice;
DEALLOCATE PREPARE stmt_indice;

DROP PROCEDURE IF EXISTS atualizarResumoDashboard;
DELIMITER $$
CREATE PROCEDURE atualizarResumoDashboard()
SQL SECURITY INVOKER
rotina: BEGIN
    DECLARE bloqueio INT DEFAULT 0;
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        IF bloqueio = 1 THEN DO RELEASE_LOCK('minerva-importacao-censo'); END IF;
        RESIGNAL;
    END;

    -- A gente usa o mesmo bloqueio do importador para não atualizar os resumos no meio de uma carga.
    -- Se o Java já tiver esse bloqueio na mesma conexão, ele consegue chamar a rotina normalmente.
    SELECT GET_LOCK('minerva-importacao-censo', 0) INTO bloqueio;
    IF COALESCE(bloqueio, 0) <> 1 THEN LEAVE rotina; END IF;

    START TRANSACTION;
    DELETE FROM dashboardResumoAnual;
    DELETE FROM dashboardResumoCurso;

    INSERT INTO dashboardResumoCurso (
        anoCenso, cursoChave, fkCurso, registros, registrosComVagas, registrosComOferta,
        vagasOfertadas, inscritos, ingressantes, matriculas, concluintes,
        matriculas0a17, matriculas18a24, matriculas25a29, matriculas30a34,
        matriculas35a39, matriculas40a49, matriculas50a59, matriculas60Mais
    )
    SELECT anoCenso, COALESCE(fkCurso, -2147483649), fkCurso, COUNT(*),
           COUNT(vagasOfertadas), COUNT(CASE WHEN vagasOfertadas > 0 THEN 1 END),
           SUM(vagasOfertadas), SUM(inscritos), SUM(ingressantes), SUM(matriculas), SUM(concluintes),
           SUM(matriculas0a17), SUM(matriculas18a24), SUM(matriculas25a29), SUM(matriculas30a34),
           SUM(matriculas35a39), SUM(matriculas40a49), SUM(matriculas50a59), SUM(matriculas60Mais)
    FROM dadosCurso GROUP BY anoCenso, fkCurso;

    INSERT INTO dashboardResumoAnual (
        anoCenso, registros, vagasOfertadas, inscritos, ingressantes, matriculas, concluintes, instituicoes,
        matriculas0a17, matriculas18a24, matriculas25a29, matriculas30a34,
        matriculas35a39, matriculas40a49, matriculas50a59, matriculas60Mais
    )
    SELECT anoCenso, SUM(registros), SUM(vagasOfertadas), SUM(inscritos), SUM(ingressantes),
           SUM(matriculas), SUM(concluintes),
           CASE WHEN SUM(registrosComVagas) = 0 THEN NULL ELSE COUNT(DISTINCT CASE
               WHEN registrosComOferta > 0 THEN CASE WHEN codigoIes > 0 THEN CONCAT('codigo:', codigoIes)
               ELSE CONCAT('registro:', idInstituicao) END END) END,
           SUM(matriculas0a17), SUM(matriculas18a24), SUM(matriculas25a29), SUM(matriculas30a34),
           SUM(matriculas35a39), SUM(matriculas40a49), SUM(matriculas50a59), SUM(matriculas60Mais)
    FROM vw_dashboard_cursos GROUP BY anoCenso;

    UPDATE dashboardResumoControle r CROSS JOIN (
        SELECT COUNT(*) AS arquivos, COALESCE(SUM(ultimaLinha), 0) AS linhas,
               COALESCE(SUM(concluida), 0) AS concluidas, MAX(atualizadoEm) AS ultimaImportacao
        FROM importacaoCenso
    ) carga SET r.arquivos = carga.arquivos, r.linhas = carga.linhas, r.concluidas = carga.concluidas,
        r.ultimaImportacao = carga.ultimaImportacao,
        r.ultimoIdDadosCurso = (SELECT COALESCE(MAX(idDadosCurso), 0) FROM dadosCurso),
        r.atualizadoEm = CURRENT_TIMESTAMP(6)
    WHERE r.id = 1;

    -- Aqui a gente confirma tudo junto, para o dashboard receber os resumos completos.
    COMMIT;
    DO RELEASE_LOCK('minerva-importacao-censo');
END$$
DELIMITER ;

-- Se o banco já tiver dados, essa chamada prepara os resumos sem precisar importar tudo de novo.
CALL atualizarResumoDashboard();

-- Executado pelo servico migracoes antes do Node, inclusive em volumes existentes.
-- Instalacoes novas ja recebem a coluna em 001. Reaplicacoes preservam os dados.
SET @minerva_perfil_sql = IF(
    (SELECT COUNT(*) FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuario' AND COLUMN_NAME = 'perfil') = 0,
    'ALTER TABLE usuario ADD COLUMN perfil ENUM(''comum'', ''adm'') NOT NULL DEFAULT ''comum''',
    'SELECT 1'
);
PREPARE minerva_perfil FROM @minerva_perfil_sql;
EXECUTE minerva_perfil;
DEALLOCATE PREPARE minerva_perfil;

CREATE TABLE IF NOT EXISTS sessaoUsuario (
    tokenHash CHAR(64) PRIMARY KEY,
    fkUsuario INT NOT NULL,
    dtExpiracao DATETIME NOT NULL,
    INDEX idx_sessao_expiracao (dtExpiracao),
    CONSTRAINT fk_sessao_usuario FOREIGN KEY (fkUsuario) REFERENCES usuario(idUsuario) ON DELETE CASCADE
);

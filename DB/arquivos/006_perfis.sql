-- Migra a coluna ENUM antiga para a tabela de perfis sem perder os usuarios existentes.
CREATE TABLE IF NOT EXISTS perfil (
    idPerfil INT PRIMARY KEY auto_increment,
    nome VARCHAR(50) NOT NULL UNIQUE
);

INSERT INTO perfil (idPerfil, nome) VALUES
    (1, 'comum'),
    (2, 'adm')
ON DUPLICATE KEY UPDATE nome = VALUES(nome);

SET @minerva_fk_perfil_existe = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuario' AND COLUMN_NAME = 'fkPerfil'
);
SET @minerva_add_fk_perfil = IF(
    @minerva_fk_perfil_existe = 0,
    'ALTER TABLE usuario ADD COLUMN fkPerfil INT NULL',
    'SELECT 1'
);
PREPARE minerva_add_fk_perfil FROM @minerva_add_fk_perfil;
EXECUTE minerva_add_fk_perfil;
DEALLOCATE PREPARE minerva_add_fk_perfil;

SET @minerva_coluna_perfil_existe = (
    SELECT COUNT(*) FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuario' AND COLUMN_NAME = 'perfil'
);
SET @minerva_migrar_perfil = IF(
    @minerva_coluna_perfil_existe = 1,
    'UPDATE usuario u JOIN perfil p ON p.nome = CASE WHEN u.perfil = ''adm'' THEN ''adm'' ELSE ''comum'' END SET u.fkPerfil = p.idPerfil',
    'UPDATE usuario SET fkPerfil = COALESCE(fkPerfil, 1)'
);
PREPARE minerva_migrar_perfil FROM @minerva_migrar_perfil;
EXECUTE minerva_migrar_perfil;
DEALLOCATE PREPARE minerva_migrar_perfil;

ALTER TABLE usuario MODIFY fkPerfil INT NOT NULL DEFAULT 1;

SET @minerva_fk_usuario_perfil_existe = (
    SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'usuario'
      AND CONSTRAINT_NAME = 'fk_usuario_perfil' AND CONSTRAINT_TYPE = 'FOREIGN KEY'
);
SET @minerva_add_fk_usuario_perfil = IF(
    @minerva_fk_usuario_perfil_existe = 0,
    'ALTER TABLE usuario ADD CONSTRAINT fk_usuario_perfil FOREIGN KEY (fkPerfil) REFERENCES perfil(idPerfil) ON DELETE CASCADE',
    'SELECT 1'
);
PREPARE minerva_add_fk_usuario_perfil FROM @minerva_add_fk_usuario_perfil;
EXECUTE minerva_add_fk_usuario_perfil;
DEALLOCATE PREPARE minerva_add_fk_usuario_perfil;

SET @minerva_drop_coluna_perfil = IF(
    @minerva_coluna_perfil_existe = 1,
    'ALTER TABLE usuario DROP COLUMN perfil',
    'SELECT 1'
);
PREPARE minerva_drop_coluna_perfil FROM @minerva_drop_coluna_perfil;
EXECUTE minerva_drop_coluna_perfil;
DEALLOCATE PREPARE minerva_drop_coluna_perfil;

-- A exclusao de um perfil personalizado tambem remove seus usuarios e chamados.
SET @minerva_fk_chamados_usuario_existe = (
    SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'chamados'
      AND CONSTRAINT_NAME = 'fk_chamados_usuario' AND CONSTRAINT_TYPE = 'FOREIGN KEY'
);
SET @minerva_remover_fk_chamados_usuario = IF(
    @minerva_fk_chamados_usuario_existe = 1,
    'ALTER TABLE chamados DROP FOREIGN KEY fk_chamados_usuario',
    'SELECT 1'
);
PREPARE minerva_remover_fk_chamados_usuario FROM @minerva_remover_fk_chamados_usuario;
EXECUTE minerva_remover_fk_chamados_usuario;
DEALLOCATE PREPARE minerva_remover_fk_chamados_usuario;

SET @minerva_adicionar_fk_chamados_usuario =
    'ALTER TABLE chamados ADD CONSTRAINT fk_chamados_usuario FOREIGN KEY (fkUsuario) REFERENCES usuario(idUsuario) ON DELETE CASCADE';
PREPARE minerva_adicionar_fk_chamados_usuario FROM @minerva_adicionar_fk_chamados_usuario;
EXECUTE minerva_adicionar_fk_chamados_usuario;
DEALLOCATE PREPARE minerva_adicionar_fk_chamados_usuario;

SET @minerva_fk_chamados_responsavel_existe = (
    SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'chamados'
      AND CONSTRAINT_NAME = 'fk_chamados_responsavel' AND CONSTRAINT_TYPE = 'FOREIGN KEY'
);
SET @minerva_remover_fk_chamados_responsavel = IF(
    @minerva_fk_chamados_responsavel_existe = 1,
    'ALTER TABLE chamados DROP FOREIGN KEY fk_chamados_responsavel',
    'SELECT 1'
);
PREPARE minerva_remover_fk_chamados_responsavel FROM @minerva_remover_fk_chamados_responsavel;
EXECUTE minerva_remover_fk_chamados_responsavel;
DEALLOCATE PREPARE minerva_remover_fk_chamados_responsavel;

SET @minerva_adicionar_fk_chamados_responsavel =
    'ALTER TABLE chamados ADD CONSTRAINT fk_chamados_responsavel FOREIGN KEY (fkResponsavel) REFERENCES usuario(idUsuario) ON DELETE SET NULL';
PREPARE minerva_adicionar_fk_chamados_responsavel FROM @minerva_adicionar_fk_chamados_responsavel;
EXECUTE minerva_adicionar_fk_chamados_responsavel;
DEALLOCATE PREPARE minerva_adicionar_fk_chamados_responsavel;

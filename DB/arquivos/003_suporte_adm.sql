-- A conversao do antigo ENUM perfil para a tabela perfil acontece em 006_perfis.sql.
-- Este arquivo permanece responsavel pela tabela de sessoes em volumes existentes.

CREATE TABLE IF NOT EXISTS sessaoUsuario (
    tokenHash CHAR(64) PRIMARY KEY,
    fkUsuario INT NOT NULL,
    dtExpiracao DATETIME NOT NULL,
    INDEX idx_sessao_expiracao (dtExpiracao),
    CONSTRAINT fk_sessao_usuario FOREIGN KEY (fkUsuario) REFERENCES usuario(idUsuario) ON DELETE CASCADE
);

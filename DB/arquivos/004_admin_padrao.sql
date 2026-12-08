-- Conta administrativa inicial do projeto, com acesso ao Suporte ADM.
-- O marcador impede recriar a conta ou restaurar credenciais em atualizacoes.
CREATE TABLE IF NOT EXISTS migracaoSistema (
    versao VARCHAR(64) PRIMARY KEY,
    aplicadaEm DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

START TRANSACTION;

SET @minerva_criar_admin = NOT EXISTS (
    SELECT 1 FROM migracaoSistema WHERE versao = '004_admin_padrao'
);

INSERT INTO usuario (nome, email, senha, sts, fkPerfil)
SELECT 'Administrador Minerva', 'admin@minerva.com', 'Minerva@2026!', 1, p.idPerfil
FROM perfil p
WHERE p.nome = 'adm' AND @minerva_criar_admin;

INSERT INTO migracaoSistema (versao)
SELECT '004_admin_padrao' WHERE @minerva_criar_admin;

COMMIT;

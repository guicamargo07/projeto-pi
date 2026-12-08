-- Carga demonstrativa idempotente para a tela de Suporte ADM.
CREATE TABLE IF NOT EXISTS migracaoSistema (
    versao VARCHAR(64) PRIMARY KEY,
    aplicadaEm DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

START TRANSACTION;

SET @minerva_seed_chamados = NOT EXISTS (
    SELECT 1 FROM migracaoSistema WHERE versao = '007_chamados_iniciais'
);

INSERT INTO chamados
    (titulo, descricao, detalhe, categoria, prioridade, sts, dtAbertura, dtAtualizacao, dtFechamento, fkUsuario)
SELECT dados.titulo, dados.descricao, dados.detalhe, dados.categoria, dados.prioridade,
       dados.sts, dados.dtAbertura, dados.dtAtualizacao, dados.dtFechamento, u.idUsuario
FROM (
    SELECT 'Indicador de matriculas divergente' AS titulo,
           'O total exibido no painel geral nao coincide com o relatorio exportado.' AS descricao,
           'Validar a atualizacao do resumo do dashboard para o ano mais recente.' AS detalhe,
           'indicadores' AS categoria, 3 AS prioridade, 2 AS sts,
           NOW() - INTERVAL 1 DAY AS dtAbertura, NOW() - INTERVAL 3 HOUR AS dtAtualizacao,
           NULL AS dtFechamento
    UNION ALL
    SELECT 'Arquivo de censo nao carregado',
           'A importacao do arquivo de instituicoes terminou com erro.',
           'Conferir o formato da planilha e executar a importacao novamente.',
           'arquivos', 3, 1, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 1 DAY, NULL
    UNION ALL
    SELECT 'Duvida sobre acesso ao dashboard',
           'Gostaria de entender quais filtros podem ser combinados na visao de expansao.',
           'Enviar orientacao sobre filtros de ano, regiao e modalidade.',
           'outros', 1, 3, NOW() - INTERVAL 4 DAY, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 2 DAY
    UNION ALL
    SELECT 'Atualizacao de email da conta',
           'Preciso atualizar o email usado para receber notificacoes do sistema.',
           'Confirmar os dados da conta e orientar a alteracao de email.',
           'conta', 2, 4, NOW() - INTERVAL 6 DAY, NOW() - INTERVAL 5 DAY, NOW() - INTERVAL 5 DAY
    UNION ALL
    SELECT 'Sugestao para exportacao de dados',
           'Seria util exportar os resultados filtrados em formato CSV.',
           'Registrar a sugestao para avaliacao do time do produto.',
           'outros', 2, 1, NOW() - INTERVAL 8 DAY, NOW() - INTERVAL 8 DAY, NULL
) AS dados
JOIN usuario u ON u.email = 'admin@minerva.com'
WHERE @minerva_seed_chamados;

INSERT INTO migracaoSistema (versao)
SELECT '007_chamados_iniciais' WHERE @minerva_seed_chamados;

COMMIT;

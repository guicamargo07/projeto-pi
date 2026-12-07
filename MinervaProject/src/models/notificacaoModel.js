var database = require("../database/config");

function obterResumoHoje() {
    return database.executar(`
        SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS dia,
            COUNT(*) AS total,
            COALESCE(SUM(sts = 'CONCLUIDO'), 0) AS sucesso,
            COALESCE(SUM(sts = 'ERRO'), 0) AS erro
        FROM logs
        WHERE origem = 'Notificacao'
            AND dtRegistro >= CURDATE()
            AND dtRegistro < DATE_ADD(CURDATE(), INTERVAL 1 DAY)`, []);
}

function listarEventosHoje() {
    return database.executar(`
        SELECT idLog, sts AS status, detalhe AS mensagem, dtRegistro
        FROM logs
        WHERE origem = 'Notificacao'
            AND dtRegistro >= CURDATE()
            AND dtRegistro < DATE_ADD(CURDATE(), INTERVAL 1 DAY)
        ORDER BY dtRegistro DESC, idLog DESC`, []);
}

function listarEnviadasSlack() {
    return database.executar(`
        SELECT idLog, detalhe AS mensagem, dtRegistro
        FROM logs
        WHERE origem = 'Slack' AND sts = 'CONCLUIDO' AND detalhe IS NOT NULL
        ORDER BY dtRegistro DESC, idLog DESC
        LIMIT 100`, []);
}

module.exports = { obterResumoHoje, listarEventosHoje, listarEnviadasSlack };

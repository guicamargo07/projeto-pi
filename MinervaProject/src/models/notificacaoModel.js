var database = require("../database/config");

function listarEnviadasSlack() {
    return database.executar(`
        SELECT idLog, detalhe AS mensagem, dtRegistro
        FROM logs
        WHERE origem = 'Slack' AND sts = 'CONCLUIDO' AND detalhe IS NOT NULL
        ORDER BY dtRegistro DESC, idLog DESC
        LIMIT 100`, []);
}

module.exports = { listarEnviadasSlack };

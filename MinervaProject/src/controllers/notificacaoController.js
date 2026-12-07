var notificacaoModel = require("../models/notificacaoModel");

async function listarEnviadasSlack(req, res) {
    try {
        var resultados = await Promise.all([
            notificacaoModel.obterResumoHoje(),
            notificacaoModel.listarEventosHoje(),
            notificacaoModel.listarEnviadasSlack()
        ]);
        return res.json({
            resumo: resultados[0][0],
            eventosHoje: resultados[1],
            notificacoes: resultados[2]
        });
    }
    catch (erro) {
        console.error("Erro ao listar notificações administrativas:", erro.code || "ERRO_INTERNO");
        return res.status(500).json({ mensagem: "Não foi possível carregar as notificações. Tente novamente." });
    }
}

module.exports = { listarEnviadasSlack };

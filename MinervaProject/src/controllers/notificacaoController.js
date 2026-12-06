var notificacaoModel = require("../models/notificacaoModel");

async function listarEnviadasSlack(req, res) {
    try { return res.json(await notificacaoModel.listarEnviadasSlack()); }
    catch (erro) {
        console.error("Erro ao listar notificações administrativas:", erro.code || "ERRO_INTERNO");
        return res.status(500).json({ mensagem: "Não foi possível carregar as notificações. Tente novamente." });
    }
}

module.exports = { listarEnviadasSlack };

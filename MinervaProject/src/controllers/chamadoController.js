var chamadoModel = require("../models/chamadoModel");

function obterIdUsuario(valor) {
    if (typeof valor !== "number" && (typeof valor !== "string" || !/^\d+$/.test(valor))) {
        return null;
    }

    var idUsuario = Number(valor);
    return Number.isInteger(idUsuario) && idUsuario > 0 && idUsuario <= 2147483647 ? idUsuario : null;
}

async function abrir(req, res) {
    var dados = req.body || {};
    var titulo = typeof dados.assuntoServer === "string" ? dados.assuntoServer.trim() : "";
    var categoria = typeof dados.categoriaServer === "string" ? dados.categoriaServer.trim() : "";
    var descricao = typeof dados.descricaoServer === "string" ? dados.descricaoServer.trim() : "";
    var idUsuario = req.usuario.idUsuario;
    if (dados.idUsuarioServer !== undefined && obterIdUsuario(dados.idUsuarioServer) === null) {
        return res.status(400).json({ mensagem: "Usuário inválido." });
    }
    if (dados.idUsuarioServer !== undefined && Number(dados.idUsuarioServer) !== idUsuario) {
        return res.status(403).json({ mensagem: "Você só pode abrir chamados para sua própria conta." });
    }

    if (!titulo || titulo.length > 150) {
        return res.status(400).json({ mensagem: "Informe um assunto com até 150 caracteres." });
    }
    if (!["indicadores", "arquivos", "conta", "notificacoes", "outros"].includes(categoria)) {
        return res.status(400).json({ mensagem: "Selecione uma categoria válida." });
    }
    if (!descricao) {
        return res.status(400).json({ mensagem: "Informe a descrição do chamado." });
    }
    if (Buffer.byteLength(descricao, "utf8") > 65535) {
        return res.status(400).json({ mensagem: "A descrição é muito longa. Reduza o texto e tente novamente." });
    }
    try {
        var resultado = await chamadoModel.abrir(titulo, descricao, categoria, idUsuario);
        return res.status(201).json(resultado);
    } catch (erro) {
        console.error("Erro ao abrir chamado:", erro.code || "ERRO_INTERNO");
        if (erro.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(400).json({ mensagem: "Usuário não encontrado. Faça login novamente." });
        }
        return res.status(500).json({ mensagem: "Não foi possível enviar o chamado. Tente novamente." });
    }
}

async function listar(req, res) {
    var idUsuario = req.params.idUsuario === undefined ? req.usuario.idUsuario : obterIdUsuario(req.params.idUsuario);

    if (idUsuario === null) {
        return res.status(400).json({ mensagem: "Usuário inválido. Faça login novamente." });
    }
    if (idUsuario !== req.usuario.idUsuario) {
        return res.status(403).json({ mensagem: "Você só pode consultar seus próprios chamados." });
    }

    try {
        var resultado = await chamadoModel.listar(idUsuario);
        return res.json(resultado);
    } catch (erro) {
        console.error("Erro ao listar chamados:", erro.code || "ERRO_INTERNO");
        return res.status(500).json({ mensagem: "Não foi possível carregar seus chamados. Tente novamente." });
    }
}

async function listarTodos(req, res) {
    try { return res.json(await chamadoModel.listarTodos()); }
    catch (erro) {
        console.error("Erro ao listar chamados administrativos:", erro.code || "ERRO_INTERNO");
        return res.status(500).json({ mensagem: "Não foi possível carregar os chamados. Tente novamente." });
    }
}

async function atualizarStatus(req, res) {
    var id = obterIdUsuario(req.params.idChamado);
    var status = obterIdUsuario(req.body?.sts);
    if (id === null || ![1, 2, 3, 4].includes(status)) {
        return res.status(400).json({ mensagem: "Informe um chamado válido e um status entre 1 e 4." });
    }
    try {
        await chamadoModel.atualizarStatus(id, status);
        var registros = await chamadoModel.obter(id);
        if (!registros.length) return res.status(404).json({ mensagem: "Chamado não encontrado." });
        return res.json(registros[0]);
    } catch (erro) {
        console.error("Erro ao atualizar chamado:", erro.code || "ERRO_INTERNO");
        return res.status(500).json({ mensagem: "Não foi possível confirmar o status. Atualize os chamados antes de tentar novamente." });
    }
}

async function excluir(req, res) {
    var id = obterIdUsuario(req.params.idChamado);
    if (id === null) return res.status(400).json({ mensagem: "Chamado inválido." });
    try {
        var resultado = await chamadoModel.excluir(id);
        if (!resultado.affectedRows) return res.status(404).json({ mensagem: "Chamado não encontrado." });
        return res.json({ idChamado: id, mensagem: "Chamado excluído." });
    } catch (erro) {
        console.error("Erro ao excluir chamado:", erro.code || "ERRO_INTERNO");
        return res.status(500).json({ mensagem: "Não foi possível excluir o chamado. Tente novamente." });
    }
}

module.exports = {
    abrir,
    listar,
    listarTodos,
    atualizarStatus,
    excluir
};

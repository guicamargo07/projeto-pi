var usuarioModel = require("../models/usuarioModel");

function obterId(valor) {
    if (typeof valor !== "number" && (typeof valor !== "string" || !/^[1-9]\d*$/.test(valor))) return null;
    var id = Number(valor);
    return Number.isSafeInteger(id) && id <= 2147483647 ? id : null;
}

function texto(valor, maximo) {
    return typeof valor === "string" && valor.trim().length > 0 && valor.length <= maximo;
}

function nomeValido(valor) {
    return texto(valor, 50) && !["comum", "adm"].includes(valor.trim().toLowerCase());
}

function tratarErro(res, erro) {
    console.error("Erro na administracao de perfis:", erro.code || "ERRO_INTERNO");
    if (erro.code === "ER_DUP_ENTRY") return res.status(409).json({ mensagem: "Ja existe um perfil ou email com esse valor." });
    return res.status(500).json({ mensagem: "Nao foi possivel concluir a operacao. Tente novamente." });
}

async function listar(req, res) {
    try { return res.json(await usuarioModel.listarPerfis()); }
    catch (erro) { return tratarErro(res, erro); }
}

async function criar(req, res) {
    var nome = req.body?.nome;
    if (!nomeValido(nome)) return res.status(400).json({ mensagem: "Informe um nome de perfil valido (ate 50 caracteres)." });
    try {
        var resultado = await usuarioModel.criarPerfil(nome.trim());
        return res.status(201).json({ idPerfil: resultado.insertId, nome: nome.trim() });
    } catch (erro) { return tratarErro(res, erro); }
}

async function renomear(req, res) {
    var id = obterId(req.params.idPerfil);
    var nome = req.body?.nome;
    if (id === null || id <= 2) return res.status(400).json({ mensagem: "Os perfis comum e adm sao protegidos." });
    if (!nomeValido(nome)) return res.status(400).json({ mensagem: "Informe um nome de perfil valido (ate 50 caracteres)." });
    try {
        var resultado = await usuarioModel.atualizarPerfil(id, nome.trim());
        if (!resultado.affectedRows) return res.status(404).json({ mensagem: "Perfil nao encontrado." });
        return res.json({ idPerfil: id, nome: nome.trim() });
    } catch (erro) { return tratarErro(res, erro); }
}

async function excluir(req, res) {
    var id = obterId(req.params.idPerfil);
    if (id === null || id <= 2) return res.status(400).json({ mensagem: "Os perfis comum e adm nao podem ser excluidos." });
    try {
        var resultado = await usuarioModel.excluirPerfil(id);
        if (!resultado.affectedRows) return res.status(404).json({ mensagem: "Perfil nao encontrado." });
        return res.json({ idPerfil: id, mensagem: "Perfil e usuarios vinculados foram excluidos." });
    } catch (erro) { return tratarErro(res, erro); }
}

async function criarUsuario(req, res) {
    var id = obterId(req.params.idPerfil);
    var nome = req.body?.nome;
    var email = req.body?.email;
    var senha = req.body?.senha;
    if (id === null || id <= 2) return res.status(400).json({ mensagem: "Escolha um perfil personalizado." });
    if (!texto(nome, 100) || !texto(email, 150) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        !texto(senha, 255) || senha.length < 9) {
        return res.status(400).json({ mensagem: "Informe nome, email valido e senha com pelo menos 9 caracteres." });
    }
    try {
        var resultado = await usuarioModel.cadastrarComPerfil(nome.trim(), email.trim(), senha, id);
        if (!resultado.affectedRows) return res.status(404).json({ mensagem: "Perfil nao encontrado." });
        return res.status(201).json({ mensagem: "Usuario criado com sucesso.", idUsuario: resultado.insertId });
    } catch (erro) { return tratarErro(res, erro); }
}

module.exports = { listar, criar, renomear, excluir, criarUsuario };

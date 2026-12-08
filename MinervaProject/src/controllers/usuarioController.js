var usuarioModel = require("../models/usuarioModel");
var sessaoModel = require("../models/sessaoModel");
var autenticacao = require("../middleware/autenticacao");

function dadosPublicos(usuario) {
    return { id: usuario.idUsuario, email: usuario.email, nome: usuario.nome, telefone: usuario.telefone,
        foto: usuario.foto, sts: usuario.sts, idPerfil: usuario.idPerfil, perfil: usuario.perfil,
        restrito: Number(usuario.idPerfil) > 2 };
}

function texto(valor, maximo) {
    return typeof valor === "string" && valor.trim().length > 0 && valor.length <= maximo;
}

function falha(res, erro) {
    // Não registrar corpo, SQL, tokens ou credenciais, inclusive em erros de consulta.
    console.error("Erro na operação de usuário:", erro.code || "ERRO_INTERNO");
    return res.status(erro.code === "ER_DUP_ENTRY" ? 409 : 500).json({ mensagem: erro.code === "ER_DUP_ENTRY"
        ? "Este email já está cadastrado." : "Não foi possível concluir a operação. Tente novamente." });
}

async function autenticar(req, res) {
    var { emailServer: email, senhaServer: senha } = req.body || {};
    if (!texto(email, 150) || !texto(senha, 255)) return res.status(400).json({ mensagem: "Informe email e senha válidos." });
    try {
        var resultado = await usuarioModel.autenticar(email.trim(), senha);
        if (resultado.length !== 1) return res.status(401).json({ mensagem: "Email e/ou senha inválidos." });
        if (Number(resultado[0].sts) !== 1) return res.status(403).json({ mensagem: "Esta conta está inativa." });
        await autenticacao.criarSessao(req, res, resultado[0].idUsuario);
        return res.json(dadosPublicos(resultado[0]));
    } catch (erro) { return falha(res, erro); }
}

async function cadastrar(req, res) {
    var { nomeServer: nome, emailServer: email, senhaServer: senha } = req.body || {};
    if (!texto(nome, 100) || !texto(email, 150) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !texto(senha, 255) || senha.length < 9) {
        return res.status(400).json({ mensagem: "Informe nome, email válido e senha com pelo menos 9 caracteres." });
    }
    try { return res.json(await usuarioModel.cadastrar(nome.trim(), email.trim(), senha)); }
    catch (erro) { return falha(res, erro); }
}

function sessao(req, res) { return res.json(dadosPublicos(req.usuario)); }

async function sair(req, res) {
    try {
        await autenticacao.encerrarSessao(req, res);
        return res.json({ mensagem: "Sessão encerrada." });
    } catch (erro) { return falha(res, erro); }
}

function titular(req, res) {
    var id = req.body?.idServer;
    if (id !== undefined && ((typeof id !== "number" && typeof id !== "string") ||
        !/^[1-9]\d*$/.test(String(id)) || !Number.isSafeInteger(Number(id)) || Number(id) > 2147483647)) {
        res.status(400).json({ mensagem: "Usuário inválido." });
        return false;
    }
    if (id !== undefined && Number(id) !== req.usuario.idUsuario) {
        res.status(403).json({ mensagem: "Você só pode alterar sua própria conta." });
        return false;
    }
    return true;
}

function alterar(campo, validar, executar) {
    return async function (req, res) {
        if (!titular(req, res)) return;
        var valor = req.body?.[campo];
        if (!validar(valor)) return res.status(400).json({ mensagem: "Informe um valor válido para este campo." });
        try {
            var resultado = await executar(req.usuario.idUsuario, valor);
            // Ao trocar a senha, revoga os outros dispositivos e preserva esta sessão.
            if (campo === "senhaServer") await sessaoModel.encerrarDoUsuario(req.usuario.idUsuario, req.sessaoHash);
            return res.json(resultado);
        } catch (erro) { return falha(res, erro); }
    };
}

var salvarFoto = alterar("salvarFotoServer", valor => typeof valor === "string" && /^[a-d]$/.test(valor), usuarioModel.updateFoto);
var salvarEmail = alterar("salvarEmailServer", valor => texto(valor, 150) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor), usuarioModel.updateEmail);
var salvarNome = alterar("salvarNomeServer", valor => texto(valor, 100), usuarioModel.updateNome);
var salvarTelefone = alterar("salvarTelefoneServer", valor => typeof valor === "string" && valor.length <= 20 && /^[\d\s()+-]*$/.test(valor), usuarioModel.updateTelefone);
var salvarSenha = alterar("senhaServer", valor => texto(valor, 255) && valor.length >= 9, usuarioModel.updateSenha);

async function deletarConta(req, res) {
    if (!titular(req, res)) return;
    try {
        var resultado = await usuarioModel.deletar(req.usuario.idUsuario);
        await sessaoModel.encerrarDoUsuario(req.usuario.idUsuario);
        await autenticacao.encerrarSessao(req, res);
        return res.json(resultado);
    } catch (erro) { return falha(res, erro); }
}

module.exports = { cadastrar, autenticar, sessao, sair, salvarFoto, salvarEmail, salvarTelefone, salvarNome, salvarSenha, deletarConta };

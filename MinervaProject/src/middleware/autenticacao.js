var crypto = require("node:crypto");
var sessaoModel = require("../models/sessaoModel");
var COOKIE = "minerva.sid";

function hashToken(req) {
    var cookie = (req.headers.cookie || "").split(";").map(parte => parte.trim()).find(parte => parte.startsWith(COOKIE + "="));
    var token = cookie ? cookie.slice(COOKIE.length + 1) : "";
    return /^[a-f0-9]{64}$/.test(token) ? crypto.createHash("sha256").update(token).digest("hex") : null;
}

function opcoesCookie(req) {
    return { httpOnly: true, sameSite: "lax", secure: req.secure || process.env.SESSION_COOKIE_SECURE === "true", path: "/" };
}

async function criarSessao(req, res, idUsuario) {
    var anterior = hashToken(req);
    if (anterior) await sessaoModel.encerrar(anterior);
    var token = crypto.randomBytes(32).toString("hex");
    var hash = crypto.createHash("sha256").update(token).digest("hex");
    var configurado = Number(process.env.SESSION_DURATION_MINUTES || 480);
    var minutos = Number.isInteger(configurado) && configurado > 0 && configurado <= 1440 ? configurado : 480;
    await sessaoModel.criar(hash, idUsuario, minutos);
    res.cookie(COOKIE, token, { ...opcoesCookie(req), maxAge: minutos * 60000 });
    res.set("Cache-Control", "no-store");
}

async function encerrarSessao(req, res) {
    var hash = hashToken(req);
    if (hash) await sessaoModel.encerrar(hash);
    res.clearCookie(COOKIE, opcoesCookie(req));
}

async function exigirSessao(req, res, next) {
    res.set("Cache-Control", "no-store");
    var hash = hashToken(req);
    if (!hash) return res.status(401).json({ mensagem: "Sessão expirada. Faça login novamente." });
    try {
        var usuarios = await sessaoModel.obter(hash);
        if (usuarios.length !== 1) {
            res.clearCookie(COOKIE, opcoesCookie(req));
            return res.status(401).json({ mensagem: "Sessão expirada. Faça login novamente." });
        }
        if (Number(usuarios[0].sts) !== 1) return res.status(403).json({ mensagem: "Esta conta está inativa." });
        req.usuario = usuarios[0];
        req.sessaoHash = hash;
        next();
    } catch (erro) {
        console.error("Erro ao verificar sessão:", erro.code || "ERRO_INTERNO");
        return res.status(500).json({ mensagem: "Não foi possível verificar sua sessão. Tente novamente." });
    }
}

function exigirAdm(req, res, next) {
    if (req.usuario.perfil !== "adm") return res.status(403).json({ mensagem: "Acesso restrito a administradores." });
    next();
}

async function redirecionarAdm(req, res, next) {
    res.set("Cache-Control", "no-store");
    var hash = hashToken(req);
    if (!hash) return next();
    try {
        var usuarios = await sessaoModel.obter(hash);
        if (usuarios.length === 1 && Number(usuarios[0].sts) === 1 && usuarios[0].perfil === "adm") {
            if (!["/suporteadm.html", "/notificacoesadm.html", "/confignotificacoesadm.html"].includes(req.path.toLowerCase())) {
                return res.redirect(303, "/notificacoesAdm.html");
            }
        }
        next();
    } catch (erro) {
        console.error("Erro ao verificar navegação:", erro.code || "ERRO_INTERNO");
        return res.status(500).json({ mensagem: "Não foi possível verificar sua sessão. Tente novamente." });
    }
}

function mesmaOrigem(req, res, next) {
    if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
    var origem = `${req.protocol}://${req.get("host")}`;
    var recebida = req.get("origin");
    var site = req.get("sec-fetch-site");
    var referer = req.get("referer");
    try {
        if ((recebida && recebida !== origem) || (site && !["same-origin", "none"].includes(site)) ||
            (!recebida && referer && new URL(referer).origin !== origem)) {
            return res.status(403).json({ mensagem: "Requisição de outra origem não permitida." });
        }
    } catch {
        return res.status(403).json({ mensagem: "Origem da requisição inválida." });
    }
    // JSON exige preflight em browsers externos. Não habilitar CORS com credenciais.
    if (!req.is("application/json")) return res.status(415).json({ mensagem: "Envie os dados em JSON." });
    next();
}

module.exports = { criarSessao, encerrarSessao, exigirSessao, exigirAdm, redirecionarAdm, mesmaOrigem };

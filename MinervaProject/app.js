var path = require("path");
var fs = require("node:fs");

// Java e Node usam o mesmo .env local. Variáveis injetadas pelo Compose prevalecem.
var caminho_env = process.env.MINERVA_ENV_FILE || path.join(__dirname, ".env");
require("dotenv").config({ path: caminho_env });

var express = require("express");
var PORTA_APP = process.env.APP_PORT;
var HOST_APP = process.env.APP_HOST;

var app = express();

var indexRouter = require("./src/routes/index");
var usuarioRouter = require("./src/routes/usuarios");
var chamadoRouter = require("./src/routes/chamados");
var dashboardRouter = require("./src/routes/dashboard");
var notificacoesRouter = require("./src/routes/notificacoes");
var relatoriosRouter = require("./src/routes/relatorios");
var perfisRouter = require("./src/routes/perfis");
var autenticacao = require("./src/middleware/autenticacao");

// Habilitar apenas atrás de um proxy HTTPS confiável que substitua X-Forwarded-*.
app.set("trust proxy", process.env.TRUST_PROXY === "1" ? 1 : false);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
var paginasAdm = {
    "/suporteadm.html": "suporteAdm.html",
    "/notificacoesadm.html": "notificacoesAdm.html",
    "/confignotificacoesadm.html": "configNotificacoesAdm.html",
    "/relatoriologs.html": "relatorioLogs.html",
    "/perfisadm.html": "perfisAdm.html"
};

function entregarPaginaAdm(req, res, arquivo) {
    autenticacao.exigirSessao(req, res, function () {
        autenticacao.exigirAdm(req, res, function () {
            if (!["GET", "HEAD"].includes(req.method)) return res.sendStatus(405);
            res.sendFile(path.join(__dirname, "public", arquivo));
        });
    });
}

function entregarPaginaSuporteAdm(req, res) {
    autenticacao.exigirSessao(req, res, function () {
        autenticacao.exigirSuporteAdm(req, res, function () {
            if (!["GET", "HEAD"].includes(req.method)) return res.sendStatus(405);
            res.sendFile(path.join(__dirname, "public", "suporteAdm.html"));
        });
    });
}

// Antes do static: protege também caminhos codificados, variações de caixa e de barra.
app.use(function (req, res, next) {
    var caminho;
    try {
        // NTFS permite acessar o conteúdo pelo sufixo ::$DATA.
        caminho = path.posix.normalize(decodeURIComponent(req.path).replace(/\\/g, "/").split(":")[0])
            .split("/").map(parte => parte.replace(/[. ]+$/g, "")).join("/").replace(/\/+$/, "").toLowerCase();
    } catch { return res.status(400).json({ mensagem: "Caminho inválido." }); }
    if (caminho === "/suporteadm.html") return entregarPaginaSuporteAdm(req, res);
    if (paginasAdm[caminho]) return entregarPaginaAdm(req, res, paginasAdm[caminho]);
    function continuar() {
        if (caminho === "" || /\.html?$/i.test(caminho)) return autenticacao.redirecionarAdm(req, res, next);
        next();
    }
    if (process.platform === "win32" && /\.html?$/i.test(caminho)) {
        // Resolve também eventuais nomes curtos 8.3 antes de deixar o static servir HTML.
        return fs.realpath.native(path.join(__dirname, "public", caminho), function (erro, real) {
            if (!erro) {
                var paginaAdm = Object.keys(paginasAdm).find(function (url) {
                    return real.toLowerCase() === path.join(__dirname, "public", paginasAdm[url]).toLowerCase();
                });
                if (paginaAdm) return entregarPaginaAdm(req, res, paginasAdm[paginaAdm]);
            }
            continuar();
        });
    }
    continuar();
});
app.use(express.static(path.join(__dirname, "public")));

app.use("/", indexRouter);
app.use("/usuarios", usuarioRouter);
app.use("/chamados", chamadoRouter);
app.use("/dashboard", dashboardRouter);
app.use("/notificacoes", notificacoesRouter);
app.use("/relatorios", relatoriosRouter);
app.use("/perfis", perfisRouter);

app.use(function (erro, req, res, next) {
    if (erro.type === "entity.parse.failed" || erro.type === "entity.too.large") {
        return res.status(erro.status || 400).json({ mensagem: "O JSON enviado é inválido ou excede o tamanho permitido." });
    }
    console.error("Erro na requisição:", erro.code || "ERRO_INTERNO");
    return res.status(500).json({ mensagem: "Não foi possível concluir a requisição." });
});

if (require.main === module) app.listen(PORTA_APP, function () {
    console.log(`
    ##   ##  ######   #####             ####       ##     ######     ##              ##  ##    ####    ######  
    ##   ##  ##       ##  ##            ## ##     ####      ##      ####             ##  ##     ##         ##  
    ##   ##  ##       ##  ##            ##  ##   ##  ##     ##     ##  ##            ##  ##     ##        ##   
    ## # ##  ####     #####    ######   ##  ##   ######     ##     ######   ######   ##  ##     ##       ##    
    #######  ##       ##  ##            ##  ##   ##  ##     ##     ##  ##            ##  ##     ##      ##     
    ### ###  ##       ##  ##            ## ##    ##  ##     ##     ##  ##             ####      ##     ##      
    ##   ##  ######   #####             ####     ##  ##     ##     ##  ##              ##      ####    ######  
    \n\n\n                                                                                                 
    Servidor do seu site já está rodando! Acesse o caminho a seguir para visualizar .: http://${HOST_APP}:${PORTA_APP} :. \n\n
    Você está rodando sua aplicação em ambiente de .:${process.env.AMBIENTE_PROCESSO}:. \n\n
    A conexão com o banco usa as variáveis do ambiente ou do arquivo .env configurado.\n`);
});

module.exports = app;

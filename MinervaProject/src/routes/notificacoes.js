var express = require("express");
var router = express.Router();

var notificacaoController = require("../controllers/notificacaoController");
var autenticacao = require("../middleware/autenticacao");

router.use(autenticacao.mesmaOrigem, autenticacao.exigirSessao);
router.get("/adm", autenticacao.exigirAdm, notificacaoController.listarEnviadasSlack);

module.exports = router;
